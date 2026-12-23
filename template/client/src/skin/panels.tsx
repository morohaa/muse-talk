// The panels: her profile card, the conversation so far, what the character
// remembers, and the settings. A sheet from the bottom on a phone, a card at
// the side on a wide screen. All words follow the interface language.
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { character, EMOTIONS, type Emotion } from "../../../server/src/talk";
import { api } from "../api";
import { ears } from "../core/ears";
import { FACES, faceOf } from "../core/faces";
import { talk, type Lang, type TalkState, type Turn } from "../core/talk";
import { ICONS } from "./icons";
import { STRINGS } from "./i18n";
import { SCENE_CHOICES, type SceneChoice } from "./scene";

function Panel({
  title,
  closeLabel,
  onClose,
  children,
}: {
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <section className="panel" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <button className="round" aria-label={closeLabel} onClick={onClose}>
            {ICONS.close}
          </button>
        </header>
        <div className="panel-body">{children}</div>
      </section>
    </>
  );
}

// ---------- her profile card ----------

/** The ten faces in a grid; tapping one shows it large above the grid. */
function FaceGallery({ lang }: { lang: Lang }) {
  const t = STRINGS[lang];
  const [selected, setSelected] = useState<Emotion | null>(null);
  return (
    <div className="profile-row">
      <h4>{t.profileFaces}</h4>
      {selected && (
        <figure className="face-large">
          <img src={FACES[selected]} alt={t.emotions[selected]} />
          <figcaption>{t.emotions[selected]}</figcaption>
        </figure>
      )}
      <div className="face-grid">
        {EMOTIONS.map((emotion) => (
          <button
            key={emotion}
            className="face-cell"
            aria-pressed={selected === emotion}
            aria-label={t.emotions[emotion]}
            onClick={() => setSelected(selected === emotion ? null : emotion)}
          >
            <img src={FACES[emotion]} alt="" loading="lazy" />
            <span>{t.emotions[emotion]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

const WAVE_BARS = 64;

/** Peak amplitude per bar, normalized to 0..1 (with a floor so silence
 * still shows a stub). Decodes the sample once with WebAudio; the context
 * is closed as soon as the peaks are out. */
async function waveformPeaks(src: string): Promise<{ peaks: number[]; duration: number }> {
  const response = await fetch(src);
  if (!response.ok) throw new Error(`voice sample fetch ${response.status}`);
  const bytes = await response.arrayBuffer();
  const Ctor =
    window.AudioContext ??
    (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) throw new Error("no AudioContext");
  const ctx = new Ctor();
  try {
    const buffer = await ctx.decodeAudioData(bytes);
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) =>
      buffer.getChannelData(i),
    );
    const per = Math.max(1, Math.floor(buffer.length / WAVE_BARS));
    const peaks = Array.from({ length: WAVE_BARS }, (_, bar) => {
      let peak = 0;
      const start = bar * per;
      const end = Math.min(buffer.length, start + per);
      // Stride through long buckets; a sample is seconds, not minutes.
      const step = Math.max(1, Math.floor((end - start) / 512));
      for (let i = start; i < end; i += step) {
        for (const data of channels) peak = Math.max(peak, Math.abs(data[i] ?? 0));
      }
      return peak;
    });
    const top = Math.max(...peaks, 0.01);
    return { peaks: peaks.map((p) => Math.max(0.08, p / top)), duration: buffer.duration };
  } finally {
    void ctx.close().catch(() => {});
  }
}

/** Plays the voice sample named by profile.voiceSample in character.json.
 * The file lives under client/src/ (e.g. character/voice-sample.wav);
 * build.mjs copies it into dist/assets/, so the page fetches it from there.
 * Progress is a waveform: tap or drag (touch included) to scrub. If the
 * sample cannot be decoded, the same scrubbing drives a plain track. */
function VoiceSample({ lang, path }: { lang: Lang; path: string }) {
  const t = STRINGS[lang];
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(0);
  const [duration, setDuration] = useState(0);
  const [peaks, setPeaks] = useState<number[] | null>(null);
  const [scrub, setScrub] = useState<number | null>(null); // 0..1 while dragging
  const scrubbing = useRef(false);
  const src = new URL(`./assets/${path.split("/").at(-1)}`, self.location.href).href;

  useEffect(() => () => audio.current?.pause(), []);
  useEffect(() => {
    let live = true;
    waveformPeaks(src).then(
      ({ peaks: next, duration: decoded }) => {
        if (!live) return;
        setPeaks(next);
        setDuration((old) => old || decoded);
      },
      () => {}, // decode failed: keep the plain track below
    );
    return () => {
      live = false;
    };
  }, [src]);

  const shown = scrub !== null && duration ? scrub * duration : now;
  const ratio = duration ? Math.min(1, shown / duration) : 0;

  function toggle() {
    const el = audio.current;
    if (!el) return;
    if (playing) {
      el.pause();
    } else {
      if (el.ended) el.currentTime = 0;
      void el.play().catch(() => setPlaying(false));
    }
  }

  function ratioAt(e: { clientX: number; currentTarget: HTMLElement }): number {
    const rect = e.currentTarget.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
  }
  function seekTo(next: number) {
    const el = audio.current;
    if (!el || !duration) return;
    el.currentTime = next * duration;
    setNow(el.currentTime);
  }
  const scrubHandlers = {
    onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      scrubbing.current = true;
      const next = ratioAt(e);
      setScrub(next);
      seekTo(next);
    },
    onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!scrubbing.current) return;
      const next = ratioAt(e);
      setScrub(next);
      seekTo(next); // live scrub: hear it move under the finger
    },
    onPointerUp: (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!scrubbing.current) return;
      scrubbing.current = false;
      seekTo(ratioAt(e));
      setScrub(null);
    },
    onPointerCancel: () => {
      scrubbing.current = false;
      setScrub(null);
    },
    onKeyDown: (e: ReactKeyboardEvent<HTMLDivElement>) => {
      if (!duration) return;
      const step = e.shiftKey ? 10 : 5;
      if (e.key === "ArrowRight") seekTo(Math.min(1, ratio + step / duration));
      else if (e.key === "ArrowLeft") seekTo(Math.max(0, ratio - step / duration));
      else if (e.key === "Home") seekTo(0);
      else if (e.key === "End") seekTo(1);
      else return;
      e.preventDefault();
    },
  };
  const sliderProps = {
    role: "slider" as const,
    tabIndex: 0,
    "aria-label": t.seekSample,
    "aria-valuemin": 0,
    "aria-valuemax": Math.round(duration),
    "aria-valuenow": Math.round(shown),
    "aria-valuetext": `${formatTime(shown)} / ${formatTime(duration)}`,
    ...scrubHandlers,
  };

  return (
    <div className="profile-row">
      <h4>{t.profileVoiceSample}</h4>
      <div className="voice-sample">
        <button
          className="round voice-sample-play"
          aria-label={playing ? t.pauseSample : t.playSample}
          aria-pressed={playing}
          onClick={toggle}
        >
          {playing ? ICONS.pause : ICONS.play}
        </button>
        {peaks ? (
          <div className="voice-wave" {...sliderProps}>
            {peaks.map((peak, i) => (
              <span
                key={i}
                className={(i + 0.5) / peaks.length <= ratio ? "is-played" : undefined}
                style={{ height: `${Math.round(peak * 100)}%` }}
              />
            ))}
          </div>
        ) : (
          <div className="voice-sample-track" {...sliderProps}>
            <div style={{ width: `${ratio * 100}%` }} />
          </div>
        )}
        <span className="voice-sample-time">
          {formatTime(shown)} / {formatTime(duration)}
        </span>
        <audio
          ref={audio}
          src={src}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            setNow(0);
          }}
          onTimeUpdate={(e) => {
            if (!scrubbing.current) setNow(e.currentTarget.currentTime);
          }}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        />
      </div>
    </div>
  );
}

export function ProfilePanel({
  lang,
  subtitlesOn,
  onMemories,
  onClose,
}: {
  lang: Lang;
  subtitlesOn: boolean;
  onMemories: () => void;
  onClose: () => void;
}) {
  const t = STRINGS[lang];
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    api.listMemories({}).then(
      (r) => setCount(r.memories.length),
      () => setCount(null),
    );
  }, []);
  // Optional in character.json: an older character file may not have them.
  const extra = character as {
    profile?: {
      intro?: Partial<Record<Lang, string>>;
      address?: Partial<Record<Lang, string>>;
      voiceSample?: string;
    };
    greetingTranslation?: string;
  };
  const profile = extra.profile;
  return (
    <Panel title={t.profile} closeLabel={t.close} onClose={onClose}>
      <div className="profile">
        <img src={faceOf("neutral")} alt="" />
        <h3>{character.name}</h3>
        {profile?.intro?.[lang] && <p className="profile-intro">{profile.intro[lang]}</p>}
        {profile?.address?.[lang] && (
          <div className="profile-row">
            <h4>{t.profileAddress}</h4>
            <p>{profile.address[lang]}</p>
          </div>
        )}
        <div className="profile-row">
          <h4>{t.profileGreeting}</h4>
          <p>{character.greeting}</p>
          {subtitlesOn && extra.greetingTranslation && (
            <p className="subtitle">{extra.greetingTranslation}</p>
          )}
        </div>
        <FaceGallery lang={lang} />
        {profile?.voiceSample && <VoiceSample lang={lang} path={profile.voiceSample} />}
        <button className="button profile-memories" onClick={onMemories}>
          {count ? t.profileMemories(count) : t.profileMemoriesEmpty}
        </button>
      </div>
    </Panel>
  );
}

// ---------- the conversation ----------

function Reply({
  turn,
  speaking,
  busy,
  lang,
  subtitlesOn,
}: {
  turn: Turn;
  speaking: boolean;
  busy: boolean;
  lang: Lang;
  subtitlesOn: boolean;
}) {
  const t = STRINGS[lang];
  if (!turn.segments) {
    return <p className="hint">{turn.error ? t.replyFailed(turn.error) : t.replyMissing}</p>;
  }
  return (
    <div className="reply">
      <img src={faceOf(turn.segments[0]?.emotion ?? "neutral")} alt="" />
      <div>
        <div className="reply-text">
          {turn.segments.map((s, i) => (
            <div key={i}>
              <p>{s.text}</p>
              {subtitlesOn && s.translation && <p className="subtitle">{s.translation}</p>}
            </div>
          ))}
        </div>
        <button className="button small" disabled={busy} onClick={() => (speaking ? talk.stop() : talk.replay(turn.id))}>
          {speaking ? ICONS.stop : ICONS.play}
          {speaking ? t.stop : t.replay}
        </button>
      </div>
    </div>
  );
}

export function LogPanel({ state, onClose }: { state: TalkState; onClose: () => void }) {
  const t = STRINGS[state.lang];
  const end = useRef<HTMLDivElement | null>(null);
  const last = state.turns.at(-1);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [last?.id, last?.repliedAt]);
  return (
    <Panel title={t.panels.log} closeLabel={t.close} onClose={onClose}>
      {state.loaded && state.turns.length === 0 && <p className="hint">{t.logEmpty}</p>}
      {state.turns.map((turn) => (
        <article key={turn.id}>
          <p className="said">{turn.userText}</p>
          <Reply
            turn={turn}
            speaking={state.speakingTurn === turn.id}
            busy={state.mood === "waiting"}
            lang={state.lang}
            subtitlesOn={state.subtitlesOn}
          />
        </article>
      ))}
      <div ref={end} />
    </Panel>
  );
}

// ---------- what she remembers ----------

type Memory = { id: number; text: string };

export function MemoryPanel({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const t = STRINGS[lang];
  const [memories, setMemories] = useState<Memory[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    api.listMemories({}).then(
      (r) => setMemories(r.memories),
      () => setFailed(true),
    );
  }, []);
  async function forget(id: number) {
    await api.forget({ id });
    setMemories((old) => old?.filter((m) => m.id !== id) ?? null);
  }
  return (
    <Panel title={t.panels.memory} closeLabel={t.close} onClose={onClose}>
      {failed && <p className="hint">{t.memoryFailed}</p>}
      {memories?.length === 0 && <p className="hint">{t.memoryEmpty(character.name)}</p>}
      <ul>
        {memories?.map((memory) => (
          <li key={memory.id}>
            <span>{memory.text}</span>
            <button className="button small" onClick={() => void forget(memory.id)}>
              {t.forget}
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

// ---------- settings ----------

function ClearHistory({ lang }: { lang: Lang }) {
  const t = STRINGS[lang];
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button className="button" onClick={() => setAsking(true)}>
        {t.clearHistory}
      </button>
    );
  }
  return (
    <div className="choices">
      <button className="button danger" onClick={() => void talk.clearHistory().then(() => setAsking(false))}>
        {t.clearAll}
      </button>
      <button className="button" onClick={() => setAsking(false)}>
        {t.cancel}
      </button>
    </div>
  );
}

function Switch({ label, checked, onClick }: { label: string; checked: boolean; onClick: () => void }) {
  return <button role="switch" className="switch" aria-checked={checked} aria-label={label} onClick={onClick} />;
}

export function SettingsPanel({
  state,
  scene,
  onScene,
  onClose,
}: {
  state: TalkState;
  scene: SceneChoice;
  onScene: (value: SceneChoice) => void;
  onClose: () => void;
}) {
  const t = STRINGS[state.lang];
  return (
    <Panel title={t.settings} closeLabel={t.close} onClose={onClose}>
      <div className="setting">
        <h3>
          {t.langLabel} / {state.lang === "zh" ? "表示言語" : "界面语言"}
        </h3>
        <div className="segments two" role="group" aria-label={t.langLabel}>
          <button aria-pressed={state.lang === "zh"} onClick={() => void talk.setLang("zh")}>
            中文
          </button>
          <button aria-pressed={state.lang === "ja"} onClick={() => void talk.setLang("ja")}>
            日本語
          </button>
        </div>
      </div>
      <div className="setting">
        <h3>{t.micLangLabel}</h3>
        <p>{t.micLangHint}</p>
        <div className="segments two" role="group" aria-label={t.micLangLabel}>
          {(["zh", "ja"] as Lang[]).map((value) => (
            <button
              key={value}
              aria-pressed={state.micLang === value}
              onClick={() => {
                ears.stop(); // the running recognizer speaks the old language
                void talk.setMicLang(value);
              }}
            >
              {value === "zh" ? "中文" : "日本語"}
            </button>
          ))}
        </div>
      </div>
      {state.voiceConfigured ? (
        <>
          <div className="setting inline">
            <div>
              <h3>{t.voice}</h3>
              <p>{t.voiceHint}</p>
            </div>
            <Switch label={t.voice} checked={state.voiceOn} onClick={() => void talk.setVoice(!state.voiceOn)} />
          </div>
          <div className="setting inline">
            <div>
              <h3>{t.spareVoiceSetting}</h3>
              <p>{t.spareVoiceHint}</p>
            </div>
            <Switch
              label={t.spareVoiceSetting}
              checked={state.spareVoiceOn}
              onClick={() => void talk.setSpareVoice(!state.spareVoiceOn)}
            />
          </div>
        </>
      ) : (
        <div className="setting">
          <h3>{t.voiceNotSet}</h3>
          <p>{t.voiceNotSetHint}</p>
        </div>
      )}
      <div className="setting inline">
        <div>
          <h3>{t.subtitles}</h3>
          <p>{t.subtitlesHint}</p>
        </div>
        <Switch
          label={t.subtitles}
          checked={state.subtitlesOn}
          onClick={() => void talk.setSubtitles(!state.subtitlesOn)}
        />
      </div>
      <div className="setting inline">
        <div>
          <h3>{t.motion}</h3>
          <p>{t.motionHint}</p>
        </div>
        <Switch label={t.motion} checked={state.motionOn} onClick={() => void talk.setMotion(!state.motionOn)} />
      </div>
      <div className="setting">
        <h3>{t.roomTime}</h3>
        <p>{t.roomTimeHint}</p>
        <div className="segments" role="group" aria-label={t.roomTime}>
          {SCENE_CHOICES.map(({ value }) => (
            <button key={value} aria-pressed={scene === value} onClick={() => onScene(value)}>
              {t.scene[value]}
            </button>
          ))}
        </div>
      </div>
      <div className="setting">
        <h3>{t.history}</h3>
        <p>{t.historyHint(character.name)}</p>
        <ClearHistory lang={state.lang} />
      </div>
    </Panel>
  );
}
