// Talking by voice, on screens where the microphone works (the Android app).
//
// Two recognizers, picked by the microphone-language setting. Japanese runs
// offline: the microphone runs in a 16 kHz AudioContext, an AudioWorklet
// passes its samples straight to the ears worker (./ears.worker.ts) over a
// MessagePort, and the worker's chibi-asr model hears it. Chinese uses the
// browser's own SpeechRecognition (the system's service, so it needs the
// network), since chibi-asr only knows Japanese. Either way, the end of an
// utterance goes to talk.send(), and while the character is thinking or
// speaking the ears are muted: her voice from the speaker would otherwise be
// heard as the next thing the user said.
import { useSyncExternalStore } from "react";
import { talk } from "./talk";

export type EarsState = {
  status: "off" | "loading" | "listening" | "error";
  /** The utterance being heard, so far. */
  partial: string;
  /** Model download, 0 to 1, while loading. */
  progress: number;
  error: string | null;
};

// The browser's recognizer, as much of it as is used here. TypeScript's DOM
// library does not carry it under a stable name yet.
type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

// Passes the microphone to the MessagePort it is given, 1,024 samples (64 ms) at a time.
const WORKLET = `
class Mic extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = new Float32Array(1024);
    this.filled = 0;
    this.out = null;
    this.port.onmessage = ({ data }) => { if (data && data.port) this.out = data.port; };
  }
  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (!channel) return true;
    let i = 0;
    while (i < channel.length) {
      const take = Math.min(channel.length - i, this.buffer.length - this.filled);
      this.buffer.set(channel.subarray(i, i + take), this.filled);
      this.filled += take;
      i += take;
      if (this.filled === this.buffer.length) {
        if (this.out) { const copy = this.buffer.slice(); this.out.postMessage(copy, [copy.buffer]); }
        this.filled = 0;
      }
    }
    return true;
  }
}
registerProcessor("mic", Mic);
`;

const GUARD_MS = 700; // after she stops, the echo of her last word fades

class EarsStore {
  private state: EarsState = { status: "off", partial: "", progress: 0, error: null };
  private listeners = new Set<() => void>();
  private worker: Worker | null = null;
  private ready: Promise<void> | null = null;
  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private recognition: Recognition | null = null;
  /** The browser recognizer is paused while she thinks or speaks. */
  private recognitionPaused = false;
  private unmuteTimer: ReturnType<typeof setTimeout> | undefined;
  private unsubscribeTalk: (() => void) | null = null;
  /** Counts starts and stops, so that a stop during a start wins. */
  private session = 0;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  get = () => this.state;

  private set(patch: Partial<EarsState>) {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l();
  }

  private text(zh: string, ja: string): string {
    return talk.get().lang === "ja" ? ja : zh;
  }

  private async startWorker(): Promise<void> {
    if (this.ready) return this.ready;
    this.ready = (async () => {
      const res = await fetch(new URL("./assets/ears.worker.data", self.location.href));
      if (!res.ok) throw new Error(this.text(`没能读出听音程序(${res.status})`, `耳のプログラムを読めませんでした(${res.status})`));
      const code = await res.text();
      const worker = new Worker(URL.createObjectURL(new Blob([code], { type: "text/javascript" })), { type: "module" });
      this.worker = worker;
      await new Promise<void>((resolve, reject) => {
        worker.onmessage = (e: MessageEvent) => {
          const msg = e.data as { type: string; fraction?: number; text?: string; message?: string };
          if (msg.type === "progress") this.set({ progress: msg.fraction ?? 0 });
          else if (msg.type === "ready") resolve();
          else if (msg.type === "error") reject(new Error(msg.message));
          else if (msg.type === "partial") this.set({ partial: msg.text ?? "" });
          else if (msg.type === "final" && msg.text) {
            this.set({ partial: "" });
            void talk.send(msg.text);
          }
        };
        worker.onerror = (e) => reject(new Error(e.message || this.text("听音程序停了", "耳のプログラムが止まりました")));
        worker.postMessage({ type: "load" });
      });
    })().catch((error: unknown) => {
      this.ready = null;
      this.worker?.terminate();
      this.worker = null;
      throw error;
    });
    return this.ready;
  }

  /** Call from a tap. */
  async start() {
    if (this.state.status === "listening" || this.state.status === "loading") return;
    if (talk.get().micLang === "zh") this.startBrowser();
    else await this.startOffline();
  }

  /** Chinese, through the browser's own recognizer. */
  private startBrowser() {
    const Ctor = recognitionCtor();
    if (!Ctor) {
      this.set({
        status: "error",
        error: this.text(
          "这个设备不支持中文语音识别。可以把麦克风语言切到日语，或打字跟她说话。",
          "この端末では中国語の音声認識が使えません。マイクの言語を日本語に切り替えるか、文字で話しかけてください。",
        ),
      });
      return;
    }
    const session = ++this.session;
    void talk.unlock();
    const recognition = new Ctor();
    recognition.lang = "zh-CN";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    this.recognition = recognition;
    this.recognitionPaused = false;
    recognition.onresult = (event) => {
      if (session !== this.session || this.recognitionPaused) return;
      let partial = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript ?? "";
        if (result.isFinal) {
          const text = transcript.trim();
          if (text) void talk.send(text);
        } else partial += transcript;
      }
      this.set({ partial });
    };
    recognition.onerror = (event) => {
      if (session !== this.session) return;
      // Silence and our own pauses end a round without anything being wrong;
      // onend restarts the recognizer while it should be listening.
      if (event.error === "no-speech" || event.error === "aborted") return;
      this.session += 1;
      this.stopMicrophone();
      const message =
        event.error === "not-allowed" || event.error === "service-not-allowed"
          ? this.text("用不了麦克风。打字跟她说话吧。", "マイクを使えませんでした。文字で話しかけてください。")
          : event.error === "network"
            ? this.text(
                "中文语音识别需要联网，现在连不上。可以切到日语麦克风，或打字跟她说话。",
                "中国語の音声認識にはネット接続が必要です。マイクの言語を日本語に切り替えるか、文字で話しかけてください。",
              )
            : this.text(
                `中文语音识别出了问题(${event.error})。可以切到日语麦克风，或打字跟她说话。`,
                `中国語の音声認識で問題が起きました(${event.error})。マイクの言語を日本語に切り替えるか、文字で話しかけてください。`,
              );
      this.set({ status: "error", partial: "", error: message });
    };
    recognition.onend = () => {
      // The browser stops the recognizer on its own now and then; start it
      // again unless the user stopped it or she is thinking or speaking.
      if (session !== this.session || this.recognitionPaused || this.state.status !== "listening") return;
      try {
        recognition.start();
      } catch {
        // Already running; the next onend tries again.
      }
    };
    this.followTalk((muted) => {
      if (!muted && !this.recognitionPaused) return; // the guard timer after an idle start
      this.recognitionPaused = muted;
      if (muted) {
        this.set({ partial: "" });
        try {
          recognition.abort();
        } catch {
          // Not running; nothing to pause.
        }
      } else {
        try {
          recognition.start();
        } catch {
          // Already running.
        }
      }
    });
    try {
      if (!this.recognitionPaused) recognition.start();
    } catch (error) {
      this.session += 1;
      this.stopMicrophone();
      this.set({
        status: "error",
        error: this.text(
          `没能启动中文语音识别(${String(error)})。可以切到日语麦克风，或打字跟她说话。`,
          `中国語の音声認識を始められませんでした(${String(error)})。マイクの言語を日本語に切り替えるか、文字で話しかけてください。`,
        ),
      });
      return;
    }
    this.set({ status: "listening", error: null, partial: "" });
  }

  /** Japanese, through the offline chibi-asr model in the worker. */
  private async startOffline() {
    const session = ++this.session;
    const stopped = () => session !== this.session;
    this.set({ status: "loading", error: null, progress: 0 });
    void talk.unlock();
    try {
      // Ask for the microphone first, inside the tap, before the long model load.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      });
      if (stopped()) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.stream = stream;
      await this.startWorker();
      if (stopped()) return;
      const ctx = new AudioContext({ sampleRate: 16000 });
      this.context = ctx;
      await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" })));
      if (stopped()) return;
      const node = new AudioWorkletNode(ctx, "mic");
      const channel = new MessageChannel();
      node.port.postMessage({ port: channel.port1 }, [channel.port1]);
      this.worker?.postMessage({ type: "port", port: channel.port2 }, [channel.port2]);
      ctx.createMediaStreamSource(stream).connect(node);
      this.followTalk((muted) => this.worker?.postMessage({ type: "mute", value: muted }));
      this.set({ status: "listening" });
    } catch (error) {
      if (stopped()) return;
      this.stopMicrophone();
      const e = error as { name?: string; message?: string };
      const message =
        e.name === "NotAllowedError" || e.name === "SecurityError"
          ? this.text("用不了麦克风。打字跟她说话吧。", "マイクを使えませんでした。文字で話しかけてください。")
          : this.text(
              `没能准备好语音输入(${e.message ?? String(error)})`,
              `声で話しかける準備ができませんでした(${e.message ?? String(error)})`,
            );
      this.set({ status: "error", error: message });
    }
  }

  stop() {
    this.session += 1;
    this.stopMicrophone();
    this.set({ status: "off", partial: "" });
  }

  private stopMicrophone() {
    clearTimeout(this.unmuteTimer);
    this.unsubscribeTalk?.();
    this.unsubscribeTalk = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    void this.context?.close();
    this.context = null;
    if (this.recognition) {
      this.recognition.onresult = null;
      this.recognition.onerror = null;
      this.recognition.onend = null;
      try {
        this.recognition.abort();
      } catch {
        // Not running; nothing to stop.
      }
      this.recognition = null;
    }
    this.recognitionPaused = false;
    // The worker and its model stay, so that listening again starts at once.
  }

  /** Mute while the character thinks or speaks, and a moment after. */
  private followTalk(setMuted: (muted: boolean) => void) {
    let last: boolean | null = null;
    const apply = () => {
      const busy = talk.get().mood !== "idle";
      if (busy === last) return; // act on changes only; talk's state changes often while she speaks
      last = busy;
      clearTimeout(this.unmuteTimer);
      if (busy) setMuted(true);
      else this.unmuteTimer = setTimeout(() => setMuted(false), GUARD_MS);
    };
    apply();
    this.unsubscribeTalk = talk.subscribe(apply);
  }
}

export const ears = new EarsStore();

export function useEars(): EarsState {
  return useSyncExternalStore(ears.subscribe, ears.get, ears.get);
}
