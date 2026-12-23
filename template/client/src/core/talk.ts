// The conversation, as the skin sees it: one store that sends what the user
// says, waits for the character's reply, and says it sentence by sentence with
// the face following each sentence's emotion.
//
// The skin reads the state with useTalk() and calls the methods of `talk`.
import { useSyncExternalStore } from "react";
import { api } from "../api";
import { EMOTIONS, voiceConfigured, type Emotion, type Segment } from "../../../server/src/talk";
import { audioLevel, audioReady, playBuffer, stopAudio, unlockAudio } from "./audio";
import { replyVoice, sleep, voiceServerState, type VoiceSource } from "./voice";

export { audioLevel, EMOTIONS };
export type { Emotion, Segment, VoiceSource };

export type Turn = {
  id: number;
  userText: string;
  createdAt: string;
  dispatched: boolean;
  segments: Segment[] | null;
  repliedAt: string | null;
  error: string | null;
};

export type Mood = "idle" | "waiting" | "speaking";

/**
 * What the status line under her name says. The mood covers thinking and
 * speaking; warming and voicing refine the waits around them, and listening
 * is the microphone's. The skin picks one by priority.
 */
export type Status = Mood | "warming" | "voicing" | "listening";

/** The interface language. Replies stay Japanese, with Chinese subtitles. */
export type Lang = "zh" | "ja";

export type TalkState = {
  loaded: boolean;
  turns: Turn[];
  mood: Mood;
  emotion: Emotion;
  /** The sentence being said, or the last one said. */
  line: string | null;
  /** The Chinese subtitle of that sentence, if it has one. */
  lineTranslation: string | null;
  /** The turn being said. */
  speakingTurn: number | null;
  /** The voice saying it: the character's own, the spare one, or none. */
  voiceSource: VoiceSource | null;
  /** What went wrong, for the user to read. */
  notice: string | null;
  /** A reply is ready, but the browser allows sound only after a tap. */
  needsTap: boolean;
  voiceOn: boolean;
  /** Whether a late sentence falls back to the spare voice, or waits. */
  spareVoiceOn: boolean;
  /** Whether Chinese subtitles show under each sentence. */
  subtitlesOn: boolean;
  /** Whether the portrait breathes, blinks and nods along (pseudo-Live2D). */
  motionOn: boolean;
  lang: Lang;
  /** The microphone's language: Chinese via the browser, Japanese offline. */
  micLang: Lang;
  /** False in silent mode: no voice is set, so nothing is spoken at all. */
  voiceConfigured: boolean;
  /** The voice server is starting up (warmVoice asked, not ready yet). */
  warming: boolean;
  /** A reply's text is here and its voice is still being made. */
  voicing: boolean;
};

const FIRST_WAIT = 10_000; // ms for the first sentence's voice, from the reply's arrival
const NEXT_WAIT = 8_000; // ms for each later sentence's
const REPLAY_WAIT = 1_500; // ms when saying an old reply again: its files are there or gone
const SPARE_OFF_WAIT = 60_000; // ms a sentence may take when the spare voice is off: wait for her own voice
const POLL_REPLY = 1_000;
const REPLY_TIMEOUT = 120_000;
const RESUME_WITHIN = 3 * 60_000; // a reply still due when the page opens is waited for if this recent
const REST_AFTER = 5_000; // ms after a reply until the face is neutral again
const WARM_POLL = 2_000; // ms between checks while the voice server starts
const WARM_TIMEOUT = 90_000; // ms to keep saying the voice is being prepared

/** How long to show a sentence that has no voice. */
function readingTime(text: string): number {
  return 600 + text.length * 110;
}

class TalkStore {
  private state: TalkState = {
    loaded: false,
    turns: [],
    mood: "idle",
    emotion: "neutral",
    line: null,
    lineTranslation: null,
    speakingTurn: null,
    voiceSource: null,
    notice: null,
    needsTap: false,
    voiceOn: true,
    spareVoiceOn: true,
    subtitlesOn: true,
    motionOn: true,
    lang: "zh",
    micLang: "zh",
    voiceConfigured,
    warming: false,
    voicing: false,
  };
  private listeners = new Set<() => void>();
  private opened = false;
  /** Counts what the character is asked to do; only the latest run goes on. */
  private run = 0;
  private onTap: (() => void) | null = null;
  private restTimer: ReturnType<typeof setTimeout> | undefined;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  get = () => this.state;

  private set(patch: Partial<TalkState>) {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) listener();
  }

  private putTurn(turn: Turn) {
    const { turns } = this.state;
    const known = turns.some((t) => t.id === turn.id);
    this.set({ turns: known ? turns.map((t) => (t.id === turn.id ? turn : t)) : [...turns, turn] });
  }

  /** End whatever is going on, and start a new run. Returns whether it is still the latest. */
  private begin(): () => boolean {
    const run = ++this.run;
    clearTimeout(this.restTimer);
    stopAudio();
    if (this.state.voicing) this.set({ voicing: false });
    this.onTap?.();
    return () => run === this.run;
  }

  /** A notice in the interface language. */
  private text(zh: string, ja: string): string {
    return this.state.lang === "ja" ? ja : zh;
  }

  private fail(notice: string) {
    this.set({ mood: "idle", emotion: "troubled", notice, voicing: false });
  }

  // ----- opening -----

  /** Call once, when the skin mounts. */
  async load() {
    if (this.opened) return;
    this.opened = true;
    this.warm();
    document.addEventListener("visibilitychange", this.warm);
    try {
      const { turns, settings } = await api.getState({});
      this.set({
        loaded: true,
        turns: turns as Turn[],
        voiceOn: settings.voice !== "off",
        spareVoiceOn: settings.spareVoice !== "off",
        subtitlesOn: settings.subtitles !== "off",
        motionOn: settings.motion !== "off",
        lang: settings.lang === "ja" ? "ja" : "zh",
        micLang: settings.micLang === "ja" ? "ja" : "zh",
      });
    } catch (error) {
      this.fail(this.text(`没能读出对话(${String(error)})`, `会話を読み込めませんでした(${String(error)})`));
      return;
    }
    const last = this.state.turns.at(-1);
    const due = last && last.dispatched && !last.segments;
    if (due && this.state.mood === "idle" && Date.now() - Date.parse(last.createdAt) < RESUME_WITHIN) {
      const live = this.begin();
      this.set({ mood: "waiting", emotion: "thinking" });
      await this.waitForReply(last.id, live);
    }
  }

  /** Ask for the voice to be made ready; the server decides whether it is due. */
  private warm = () => {
    if (!voiceConfigured || document.visibilityState !== "visible") return;
    void (async () => {
      let started = false;
      try {
        started = (await api.warmVoice({})).started;
      } catch {
        // Only a head start: without it, the first reply uses the spare voice.
      }
      if (started) this.set({ warming: true });
      await this.followWarming(started);
    })();
  };

  private warmingPoll = false;

  /**
   * Follow the voice server's start in status.json (read through readVoice
   * with a name no turn uses), so the status line can say the voice is being
   * prepared until it is ready. `asked` keeps waiting for the start to show
   * up at all; without it, one check is enough to catch a start already
   * under way from an earlier visit.
   */
  private async followWarming(asked: boolean) {
    if (this.warmingPoll) return;
    this.warmingPoll = true;
    try {
      const deadline = Date.now() + WARM_TIMEOUT;
      for (;;) {
        const file = await api.readVoice({ name: "turn-0-0.wav" }).catch(() => null);
        const server = voiceServerState(file?.status ?? null);
        if (server === "starting") this.set({ warming: true });
        else if (server === "ready" || server === "error") break;
        else if (!asked) break; // nothing starting, and we did not ask for it
        if (Date.now() > deadline) break;
        await sleep(WARM_POLL);
      }
    } finally {
      this.warmingPoll = false;
      if (this.state.warming) this.set({ warming: false });
    }
  }

  // ----- talking -----

  /** Call from a tap or a key press, so that sound is unlocked too. */
  async send(text: string) {
    const userText = text.trim();
    if (!userText || this.state.mood === "waiting") return;
    void this.unlock();
    const live = this.begin();
    this.set({ mood: "waiting", emotion: "thinking", line: null, lineTranslation: null, speakingTurn: null, notice: null });
    try {
      const turn = (await api.talk({ text: userText })).turn as Turn;
      if (!live()) return;
      this.putTurn(turn);
      if (turn.dispatched) await this.waitForReply(turn.id, live);
      else this.fail(turn.error ?? this.text("没能送到 Muse", "Muse に届きませんでした"));
    } catch (error) {
      if (live()) this.fail(this.text(`没能送出去(${String(error)})`, `送れませんでした(${String(error)})`));
    }
  }

  private async waitForReply(turnId: number, live: () => boolean) {
    const deadline = Date.now() + REPLY_TIMEOUT;
    while (Date.now() < deadline) {
      await sleep(POLL_REPLY);
      const reply = await api.getTurn({ turnId }).catch(() => null); // a missed poll is asked again
      if (!live()) return;
      if (!reply) continue;
      const turn = reply.turn as Turn | null;
      if (!turn) break;
      if (turn.segments) {
        this.putTurn(turn);
        await this.say(turn, FIRST_WAIT);
        return;
      }
    }
    this.fail(this.text("回复没有送到。再跟她说一次试试。", "返事が届きませんでした。もう一度話しかけてみてください。"));
  }

  /** Say an old reply again. */
  replay(turnId: number) {
    const turn = this.state.turns.find((t) => t.id === turnId);
    if (!turn?.segments || this.state.mood === "waiting") return;
    void this.unlock();
    void this.say(turn, REPLAY_WAIT, true);
  }

  /** Stop saying the reply. */
  stop() {
    if (this.state.mood !== "speaking") return;
    this.begin();
    this.rest();
  }

  /** Call from a tap: allows sound, and lets a reply that waits for it go on. */
  async unlock() {
    if (await unlockAudio()) this.onTap?.();
  }

  async setVoice(on: boolean) {
    this.set(on ? { voiceOn: on } : { voiceOn: on, warming: false, voicing: false });
    if (!on) stopAudio();
    await api.setSetting({ key: "voice", value: on ? "on" : "off" });
  }

  async setSpareVoice(on: boolean) {
    this.set({ spareVoiceOn: on });
    await api.setSetting({ key: "spareVoice", value: on ? "on" : "off" });
  }

  async setSubtitles(on: boolean) {
    this.set({ subtitlesOn: on });
    await api.setSetting({ key: "subtitles", value: on ? "on" : "off" });
  }

  async setMotion(on: boolean) {
    this.set({ motionOn: on });
    await api.setSetting({ key: "motion", value: on ? "on" : "off" });
  }

  async setLang(lang: Lang) {
    this.set({ lang });
    await api.setSetting({ key: "lang", value: lang });
  }

  async setMicLang(micLang: Lang) {
    this.set({ micLang });
    await api.setSetting({ key: "micLang", value: micLang });
  }

  async clearHistory() {
    this.begin();
    this.rest();
    this.set({ line: null, lineTranslation: null, emotion: "neutral", notice: null });
    await api.clearHistory({});
    this.set({ turns: [] });
  }

  // ----- saying a reply -----

  private async say(turn: Turn, firstWait: number, replay = false) {
    const segments = turn.segments ?? [];
    const live = this.begin();
    const spareOn = this.state.spareVoiceOn;
    const voiceOf = replyVoice(turn.id, segments, live, spareOn);
    // With the spare voice off, a fresh reply waits for her own voice instead
    // of falling back; a replay keeps its short wait, its files are there or gone.
    const waitFor = (wait: number) => (spareOn || replay ? wait : Math.max(wait, SPARE_OFF_WAIT));
    const fetch = (index: number, wait: number) =>
      this.state.voiceOn && voiceConfigured ? voiceOf(index, waitFor(wait)) : null;

    const voiced = () => this.state.voiceOn && voiceConfigured && !replay;
    let next = fetch(0, firstWait);
    for (const [index, segment] of segments.entries()) {
      // The text is here; until its voice lands, the status line says so.
      // A replay's files are there or gone, so it does not claim this.
      if (voiced()) this.set({ voicing: true });
      const voice = await next;
      if (!live()) return;
      this.set({ voicing: false });
      if (voice?.buffer && !audioReady()) await this.tap();
      if (!live()) return;
      // The next sentence's voice is fetched while this one plays.
      next = index + 1 < segments.length ? fetch(index + 1, NEXT_WAIT) : null;
      if (next && voiced()) this.set({ voicing: true });
      if (!live()) return;
      const buffer = this.state.voiceOn ? (voice?.buffer ?? null) : null;
      this.set({
        mood: "speaking",
        emotion: segment.emotion,
        line: segment.text,
        lineTranslation: segment.translation ?? null,
        speakingTurn: turn.id,
        voiceSource: buffer ? (voice?.source ?? null) : "text",
        notice: null,
      });
      await (buffer ? playBuffer(buffer) : sleep(readingTime(segment.text)));
      if (!live()) return;
    }
    this.rest();
  }

  /** Wait until the user taps, or something else begins. */
  private async tap() {
    this.set({ needsTap: true });
    await new Promise<void>((resolve) => {
      this.onTap = resolve;
    });
    this.onTap = null;
    this.set({ needsTap: false });
  }

  private rest() {
    this.set({ mood: "idle", speakingTurn: null, voiceSource: null, voicing: false });
    this.restTimer = setTimeout(() => this.set({ emotion: "neutral" }), REST_AFTER);
  }
}

export const talk = new TalkStore();

export function useTalk(): TalkState {
  return useSyncExternalStore(talk.subscribe, talk.get, talk.get);
}
