// The character: her face, and what she is saying.
//
// The face stays where it is whatever she says: the stage gives it a row of
// its own, and the bubble grows downward in the row below.
import { useEffect, useRef } from "react";
import { character } from "../../../server/src/talk";
import { faceOf } from "../core/faces";
import { audioLevel, EMOTIONS, type Emotion, type Mood } from "../core/talk";

/** Writes the voice's loudness to --level on the element, every frame. */
function useVoiceLevel(active: boolean) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!active || !element) return;
    let level = 0;
    let frame = requestAnimationFrame(function tick() {
      level = level * 0.7 + audioLevel() * 0.3;
      element.style.setProperty("--level", level.toFixed(3));
      frame = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(frame);
      element.style.setProperty("--level", "0");
    };
  }, [active]);
  return ref;
}

export function Stage({ mood, emotion, line }: { mood: Mood; emotion: Emotion; line: string | null }) {
  const portrait = useVoiceLevel(mood === "speaking");
  return (
    <main className="stage">
      <div className={`portrait is-${mood}`} ref={portrait} role="img" aria-label={character.name}>
        <div className="halo" />
        <div className="faces">
          {/* All ten stay loaded, one over another, so that a change is a clean crossfade. */}
          {EMOTIONS.map((e) => (
            <img key={e} className={e === emotion ? "shown" : ""} src={faceOf(e)} alt="" />
          ))}
        </div>
      </div>
      <div className="speech">
        <div className="bubble" aria-live="polite">
          {mood === "waiting" ? (
            <span className="dots" role="img" aria-label="考え中">
              <i />
              <i />
              <i />
            </span>
          ) : (
            <p key={line}>{line ?? character.greeting}</p>
          )}
        </div>
      </div>
    </main>
  );
}
