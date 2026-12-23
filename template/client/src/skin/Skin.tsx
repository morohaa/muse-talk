// The default skin, 窓辺 (by the window): a room whose light follows the time
// of day, the character's face with a glow that follows her voice, a speech
// bubble, and a text field.
//
// This folder is the whole look, and the part to change for a new one. What it
// may use of the rest is listed in skills/muse-talk/references/skin.md.
import { useCallback, useEffect, useRef, useState } from "react";
import { character } from "../../../server/src/talk";
import { faceOf } from "../core/faces";
import { useEars } from "../core/ears";
import { talk, useTalk, type Status } from "../core/talk";
import { Composer } from "./Composer";
import { ICONS } from "./icons";
import { useKeyboardViewport } from "./keyboard";
import { STRINGS } from "./i18n";
import { LogPanel, MemoryPanel, ProfilePanel, SettingsPanel } from "./panels";
import { Room, useScene } from "./scene";
import { Stage } from "./Stage";
import { CSS } from "./style";

const PANELS = ["log", "memory", "settings"] as const;

type PanelName = (typeof PANELS)[number] | "profile";

export function Skin() {
  const state = useTalk();
  const hearing = useEars();
  // One status line, most pressing first. Listening only counts while she is
  // idle: the microphone stays on but is muted while she thinks or speaks,
  // so then her state is the truthful one. Warming and voicing need a voice
  // to prepare, so silent mode and voice-off never show them.
  const status: Status =
    hearing.status === "listening" && state.mood === "idle"
      ? "listening"
      : state.mood === "speaking"
        ? "speaking"
        : state.voicing && state.voiceOn && state.voiceConfigured
          ? "voicing"
          : state.mood === "waiting"
            ? "waiting"
            : state.warming && state.voiceOn && state.voiceConfigured
              ? "warming"
              : "idle";
  const { scene, choice, choose } = useScene();
  const root = useRef<HTMLDivElement | null>(null);
  const { open: keyboardOpen, smooth: keyboardSmooth } = useKeyboardViewport(root);
  const [panel, setPanel] = useState<PanelName | null>(null);
  const t = STRINGS[state.lang];
  const close = useCallback(() => setPanel(null), []);

  useEffect(() => {
    document.title = character.title;
    void talk.load();
  }, []);

  return (
    <div
      ref={root}
      className={`mt scene-${scene} ${panel ? "has-panel" : ""} ${keyboardOpen ? "keyboard-open" : ""} ${keyboardSmooth === null ? "" : keyboardSmooth ? "kb-smooth" : "kb-fallback"}`}
      lang={state.lang === "ja" ? "ja" : "zh-CN"}
    >
      <style>{CSS}</style>
      <Room scene={scene} />

      <header className="topbar">
        <button
          className="who"
          aria-label={t.profile}
          aria-expanded={panel === "profile"}
          onClick={() => setPanel(panel === "profile" ? null : "profile")}
        >
          <img src={faceOf("neutral")} alt="" />
          <div>
            <h1>{character.name}</h1>
            <p className={`is-${status}`}>{t.status[status]}</p>
          </div>
        </button>
        <nav>
          {PANELS.map((name) => (
            <button
              key={name}
              className="round glass"
              aria-label={t.panels[name]}
              aria-expanded={panel === name}
              onClick={() => setPanel(panel === name ? null : name)}
            >
              {ICONS[name]}
            </button>
          ))}
        </nav>
      </header>

      <Stage state={state} />
      <Composer state={state} />

      {panel === "profile" && (
        <ProfilePanel
          lang={state.lang}
          subtitlesOn={state.subtitlesOn}
          onMemories={() => setPanel("memory")}
          onClose={close}
        />
      )}
      {panel === "log" && <LogPanel state={state} onClose={close} />}
      {panel === "memory" && <MemoryPanel lang={state.lang} onClose={close} />}
      {panel === "settings" && <SettingsPanel state={state} scene={choice} onScene={choose} onClose={close} />}
    </div>
  );
}
