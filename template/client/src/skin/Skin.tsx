// The default skin, 窓辺 (by the window): a room whose light follows the time
// of day, the character's face with a glow that follows her voice, a speech
// bubble, and a text field.
//
// This folder is the whole look, and the part to change for a new one. What it
// may use of the rest is listed in skills/muse-talk/references/skin.md.
import { useCallback, useEffect, useState } from "react";
import { character } from "../../../server/src/talk";
import { faceOf } from "../core/faces";
import { talk, useTalk, type Mood } from "../core/talk";
import { Composer } from "./Composer";
import { ICONS } from "./icons";
import { LogPanel, MemoryPanel, SettingsPanel } from "./panels";
import { Room, useScene } from "./scene";
import { Stage } from "./Stage";
import { CSS } from "./style";

const PANELS = [
  { name: "log", label: "これまでの会話" },
  { name: "memory", label: "覚えていること" },
  { name: "settings", label: "設定" },
] as const;

type PanelName = (typeof PANELS)[number]["name"];

const STATUS: Record<Mood, string> = { idle: "お話しできます", waiting: "考えています", speaking: "話しています" };

export function Skin() {
  const state = useTalk();
  const { scene, choice, choose } = useScene();
  const [panel, setPanel] = useState<PanelName | null>(null);
  const close = useCallback(() => setPanel(null), []);

  useEffect(() => {
    document.title = character.title;
    void talk.load();
  }, []);

  return (
    <div className={`mt scene-${scene} ${panel ? "has-panel" : ""}`} lang="ja">
      <style>{CSS}</style>
      <Room scene={scene} />

      <header className="topbar">
        <div className="who">
          <img src={faceOf("neutral")} alt="" />
          <div>
            <h1>{character.name}</h1>
            <p className={`is-${state.mood}`}>{STATUS[state.mood]}</p>
          </div>
        </div>
        <nav>
          {PANELS.map(({ name, label }) => (
            <button
              key={name}
              className="round glass"
              aria-label={label}
              aria-expanded={panel === name}
              onClick={() => setPanel(panel === name ? null : name)}
            >
              {ICONS[name]}
            </button>
          ))}
        </nav>
      </header>

      <Stage mood={state.mood} emotion={state.emotion} line={state.line} />
      <Composer state={state} />

      {panel === "log" && <LogPanel state={state} onClose={close} />}
      {panel === "memory" && <MemoryPanel onClose={close} />}
      {panel === "settings" && (
        <SettingsPanel voiceOn={state.voiceOn} scene={choice} onScene={choose} onClose={close} />
      )}
    </div>
  );
}
