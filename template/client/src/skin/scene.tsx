// The room behind the character: day, evening or night, by the clock or as chosen.
import { useEffect, useState, type CSSProperties } from "react";
import dayLandscape from "./assets/day-landscape.webp";
import dayPortrait from "./assets/day-portrait.webp";
import eveningLandscape from "./assets/evening-landscape.webp";
import eveningPortrait from "./assets/evening-portrait.webp";
import nightLandscape from "./assets/night-landscape.webp";
import nightPortrait from "./assets/night-portrait.webp";

const ROOMS = {
  day: { portrait: dayPortrait, landscape: dayLandscape },
  evening: { portrait: eveningPortrait, landscape: eveningLandscape },
  night: { portrait: nightPortrait, landscape: nightLandscape },
};

export type Scene = keyof typeof ROOMS;
export type SceneChoice = Scene | "auto";

/** Labels live in i18n.ts, with the rest of the interface's words. */
export const SCENE_CHOICES: { value: SceneChoice }[] = [
  { value: "auto" },
  { value: "day" },
  { value: "evening" },
  { value: "night" },
];

const STORAGE_KEY = "muse-talk:scene";

function sceneAt(date: Date): Scene {
  const hour = date.getHours();
  if (hour >= 6 && hour < 16) return "day";
  if (hour >= 16 && hour < 19) return "evening";
  return "night";
}

// The choice is this viewer's own, so it stays in the browser, where storage
// may be refused; it then holds until the page closes.
function savedChoice(): SceneChoice {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return SCENE_CHOICES.find((c) => c.value === saved)?.value ?? "auto";
  } catch {
    return "auto";
  }
}

export function useScene() {
  const [choice, setChoice] = useState(savedChoice);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  function choose(value: SceneChoice) {
    setChoice(value);
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // not kept
    }
  }
  return { scene: choice === "auto" ? sceneAt(now) : choice, choice, choose };
}

export function Room({ scene }: { scene: Scene }) {
  // Painted as a background, not an <img>: the layer is sized in locked
  // full-screen pixels (--bg-w/--bg-h from keyboard.ts) and anchored to
  // the top, so the keyboard only crops its lower half away and never
  // re-crops the picture. Both orientations ride along as custom
  // properties; the stylesheet's aspect-ratio query picks one, and
  // .kb-open forces the portrait one (see style.ts).
  return (
    <div className="room" aria-hidden="true">
      {(Object.keys(ROOMS) as Scene[]).map((name) => (
        <div
          key={name}
          className={`room-layer${name === scene ? " shown" : ""}`}
          style={
            {
              "--room-portrait": `url(${ROOMS[name].portrait})`,
              "--room-landscape": `url(${ROOMS[name].landscape})`,
            } as CSSProperties
          }
        />
      ))}
      <div className="shade" />
    </div>
  );
}
