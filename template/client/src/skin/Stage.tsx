// The character: her face, and what she is saying.
//
// The face stays where it is whatever she says: the stage gives it a row of
// its own, and the bubble grows downward in the row below.
//
// Inside the round frame the portrait itself is gently alive — a
// pseudo-Live2D rig over the flat face images: idle breathing and sway,
// random blinks (when the character has a closed-eye differential, see
// faces.blink in character.json), and a nod that follows the voice while
// she speaks. It is transform/opacity only, inside the portrait circle, so
// the keyboard and background choreography never feels it. The settings'
// motion switch (and prefers-reduced-motion) turns it fully off.
import { useEffect, useRef, useState } from "react";
import { character } from "../../../server/src/talk";
import { faceOf } from "../core/faces";
import { audioLevel, EMOTIONS, type Emotion, type TalkState } from "../core/talk";
import { STRINGS } from "./i18n";

type FacesConfig = { blink?: string; blinkEyeY?: number };

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/**
 * Drives the portrait rig and the halo's --level from one rAF loop. The
 * clock only advances while frames run (dt is clamped), so a hidden page
 * pauses the motion instead of jumping when it comes back.
 */
function usePortraitMotion(active: boolean, speaking: boolean, emotion: Emotion, hasBlink: boolean) {
  const portrait = useRef<HTMLDivElement | null>(null);
  const motion = useRef<HTMLDivElement | null>(null);
  const blink = useRef<HTMLImageElement | null>(null);
  const live = useRef({ speaking, emotion });
  live.current = { speaking, emotion };

  useEffect(() => {
    const frame = portrait.current;
    const rig = motion.current;
    if (!frame || !rig) return;
    if (!active) {
      rig.style.transform = "";
      if (blink.current) blink.current.style.opacity = "0";
      frame.style.setProperty("--level", "0");
      return;
    }
    let raf = 0;
    let last = performance.now();
    let clock = 0; // ms of motion time, pauses with the page
    let level = 0;
    let speakAmt = 0; // eases 0..1 so stopping never snaps back
    let nextBlink = 1600 + Math.random() * 2200;
    let blinkStart = -1;
    let blinkDur = 230;
    let doubleNext = false; // the blink about to happen is the second of a pair
    let pendingDouble = false;

    const scheduleBlink = (from: number) => {
      const slow = live.current.emotion === "sleepy" ? 1.9 : 1;
      nextBlink = from + (2500 + Math.random() * 3500) * slow;
    };

    const tick = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;
      clock += dt;
      const t = clock / 1000;
      const { speaking: isSpeaking, emotion: mood } = live.current;

      const target = isSpeaking ? audioLevel() : 0;
      level += (target - level) * (target > level ? 0.45 : 0.14);
      speakAmt += ((isSpeaking ? 1 : 0) - speakAmt) * Math.min(1, dt / 180);
      frame.style.setProperty("--level", (speakAmt * level).toFixed(3));

      const breath = Math.sin((2 * Math.PI * t) / 3.8);
      const sway = Math.sin((2 * Math.PI * t) / 7.3 + 1.3);
      const drift = Math.sin((2 * Math.PI * t) / 9.1);
      // The nod follows the voice's loudness; with no voice (text replies)
      // a soft speaking rhythm carries it instead.
      const rhythm = 0.5 + 0.5 * Math.sin((2 * Math.PI * t) / 0.46);
      const nod = speakAmt * (level * 1.1 + 0.22 * rhythm);
      const scale = 1.02 + 0.005 * breath + speakAmt * level * 0.006;
      const x = 0.32 * drift + 0.18 * sway;
      const y = -0.38 * breath + nod;
      const rot = 0.45 * sway + speakAmt * 0.3 * Math.sin((2 * Math.PI * t) / 0.92);
      rig.style.transform = `translate(${x.toFixed(3)}%, ${y.toFixed(3)}%) rotate(${rot.toFixed(3)}deg) scale(${scale.toFixed(4)})`;

      const blinkEl = blink.current;
      if (hasBlink && blinkEl) {
        if (blinkStart < 0 && clock >= nextBlink) {
          if (mood === "laugh") {
            scheduleBlink(clock); // her eyes are already closed laughing
          } else {
            blinkStart = clock;
            blinkDur = mood === "sleepy" ? 340 : 230;
            pendingDouble = !doubleNext && Math.random() < 0.18;
            doubleNext = false;
          }
        }
        if (blinkStart >= 0) {
          const p = (clock - blinkStart) / blinkDur;
          if (p >= 1 || mood === "laugh") {
            blinkStart = -1;
            blinkEl.style.opacity = "0";
            if (pendingDouble && mood !== "laugh") {
              pendingDouble = false;
              doubleNext = true;
              nextBlink = clock + 90;
            } else {
              pendingDouble = false;
              scheduleBlink(clock);
            }
          } else {
            blinkEl.style.opacity = Math.sin(Math.PI * p).toFixed(3);
          }
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      rig.style.transform = "";
      if (blink.current) blink.current.style.opacity = "0";
      frame.style.setProperty("--level", "0");
    };
  }, [active, hasBlink]);

  return { portrait, motion, blink };
}

export function Stage({ state }: { state: TalkState }) {
  const { mood, emotion, line, lineTranslation, subtitlesOn } = state;
  const t = STRINGS[state.lang];
  const greetingTranslation = (character as { greetingTranslation?: string }).greetingTranslation;
  const subtitle = line ? lineTranslation : greetingTranslation;

  // The optional closed-eye differential (faces.blink in character.json, a
  // path under client/src/ that build.mjs copies into dist/assets/, like
  // profile.voiceSample). Only its feathered eye band is ever shown, over
  // whichever expression is up, so brows and mouth keep the emotion. No
  // file configured (or it fails to load) simply means no blinking.
  const faces = (character as { faces?: FacesConfig }).faces;
  const blinkPath = faces?.blink?.trim();
  const [blinkFailed, setBlinkFailed] = useState(false);
  const blinkSrc =
    blinkPath && !blinkFailed
      ? new URL(`./assets/${blinkPath.split("/").at(-1)}`, self.location.href).href
      : null;
  const eyeY = Math.min(80, Math.max(20, faces?.blinkEyeY ?? 50));
  const eyeMask = `radial-gradient(ellipse 36% 14% at 50% ${eyeY}%, black 55%, transparent 78%)`;

  const reduced = usePrefersReducedMotion();
  const active = state.motionOn && !reduced;
  const { portrait, motion, blink } = usePortraitMotion(active, mood === "speaking", emotion, blinkSrc !== null);

  return (
    <main className="stage">
      <div
        className={`portrait is-${mood}${active ? " motion-on" : ""}`}
        ref={portrait}
        role="img"
        aria-label={character.name}
      >
        <div className="halo" />
        <div className="faces">
          <div className="motion" ref={motion}>
            {/* All ten stay loaded, one over another, so that a change is a clean crossfade. */}
            {EMOTIONS.map((e) => (
              <img key={e} className={e === emotion ? "face shown" : "face"} src={faceOf(e)} alt="" />
            ))}
            {blinkSrc && (
              <img
                ref={blink}
                className="blink-layer"
                src={blinkSrc}
                alt=""
                aria-hidden="true"
                onError={() => setBlinkFailed(true)}
                style={{ WebkitMaskImage: eyeMask, maskImage: eyeMask }}
              />
            )}
          </div>
        </div>
      </div>
      <div className="speech">
        <div className="bubble" aria-live="polite">
          {mood === "waiting" ? (
            <span className="dots" role="img" aria-label={t.thinking}>
              <i />
              <i />
              <i />
            </span>
          ) : (
            <div key={line ?? "greeting"} className="bubble-text">
              <p>{line ?? character.greeting}</p>
              {subtitlesOn && subtitle && <p className="subtitle">{subtitle}</p>}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
