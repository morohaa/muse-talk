// The on-screen keyboard, followed through the visual viewport.
//
// The root is fixed to the screen, so it does not shrink when the keyboard
// opens: the visual viewport does, and the browser pans it instead, which
// used to leave the bubble half hidden behind the composer and made the
// portrait jump. This hook writes the visible height and offset to CSS
// variables on the root (--app-height, --app-top, --kb-height) so the layout
// is computed from the space actually visible. Compaction is continuous,
// not a class flip: --kb-t is the keyboard's progress, 0 with no keyboard
// to 1 fully open, and style.ts interpolates the portrait size, spacings
// and type sizes with it, so the foreground glides in step with the
// keyboard in both directions. (A binary .keyboard-open compacting the
// stage in one frame, partway through the rise, was the visible jump on
// opening; closing looked smooth only because the growing viewport drove
// it. The class is still toggled, in the same frame as the variables, as
// a threshold signal for anything that truly is binary.) The animation
// is a CSS transition, and it has to be: the host WebView delivers visual
// viewport resizes in steps, not per frame, so the raw interpolation
// jumps step by step and flashes. Where @property is supported the
// registered variables transition on the root (.kb-smooth in style.ts),
// smoothing every calc() in sync; elsewhere the elements transition
// instead (.kb-fallback). Never both — stacked transitions lag and ghost.
//
// The room background's painting is locked in pixels (--bg-width,
// --bg-height): the size recorded with no keyboard up, never updated while
// one is, used as the background-size in style.ts. Viewport units cannot
// do this — the host WebView resizes the layout viewport when the keyboard
// opens, so even 100lvh changes under it and the picture is re-cropped
// (the moon and the window frame jump). Locked as a drawn size anchored
// to the top, the picture never re-crops or slides; a shorter layer only
// clips its lower part. The lock is re-recorded only when the
// geometry really changes with no keyboard up: a width change (rotation,
// split screen), or a taller viewport than the one recorded (the page
// loaded with browser chrome showing, since scrolled away). A width change
// that arrives while the viewport is keyboard-short is not trusted — hosts
// do that too — and is picked up once the keyboard closes.
import { useLayoutEffect, useState, type RefObject } from "react";

/** A viewport shorter than this much is a keyboard, not browser chrome. */
const KEYBOARD_MIN = 120;
/**
 * A fully open keyboard's height as a share of the full height, for
 * --kb-t. A taller panel (emoji, clipboard) saturates the progress at 1
 * partway up — the stage is already compact and the shrinking viewport
 * does the rest — and a shorter one compacts partway, which is all the
 * room it takes needs.
 */
const KEYBOARD_SHARE = 0.38;

export function useKeyboardViewport(root: RefObject<HTMLElement | null>): {
  open: boolean;
  /** True where @property can smooth the variables; null until known. */
  smooth: boolean | null;
} {
  const [open, setOpen] = useState(false);
  const [smooth, setSmooth] = useState<boolean | null>(null);

  // Layout effect, not effect: the variables are written before first
  // paint, so the root never shows its pre-keyboard default height, and
  // the mode class lands after that first write — first layout does not
  // animate in from the defaults.
  useLayoutEffect(() => {
    const element = root.current;
    const viewport = window.visualViewport;
    if (!element) return;
    if (!viewport) {
      // No visual viewport to follow: pin the height to the root's own
      // box so the 100dvh default in style.ts cannot overshoot the host's
      // insets, and take the element-transition fallback.
      element.style.setProperty("--app-height", `${element.clientHeight}px`);
      setSmooth(false);
      return;
    }
    setSmooth(typeof CSS !== "undefined" && "registerProperty" in CSS);
    const coarse = window.matchMedia("(pointer: coarse)");
    let frame = 0;
    // The tallest visible height at the current width: the height with no
    // keyboard. A width change is a rotation, so the baseline starts over —
    // but only one seen with no keyboard up (see below).
    let baseline = viewport.height;
    let width = viewport.width;
    // The background's locked pixel size, recorded from the first layout,
    // which has no keyboard up.
    let bgWidth = viewport.width;
    let bgHeight = viewport.height;

    const apply = () => {
      frame = 0;
      // A pinch zoom also shrinks the visual viewport; leave the layout be.
      if (viewport.scale > 1.01) return;
      const keyboardShort = coarse.matches && baseline - viewport.height > KEYBOARD_MIN;
      if (Math.abs(viewport.width - width) > 1 && !keyboardShort) {
        // Rotation or split screen with no keyboard up: start over and
        // re-record the background at the new geometry.
        width = viewport.width;
        baseline = viewport.height;
        bgWidth = viewport.width;
        bgHeight = viewport.height;
      }
      // Only a touch screen has a keyboard to allow for; elsewhere the
      // baseline simply tracks the window, so a desktop resize is not
      // mistaken for one and the background follows the window as before.
      baseline = coarse.matches ? Math.max(baseline, viewport.height) : viewport.height;
      if (!coarse.matches) {
        bgWidth = viewport.width;
        bgHeight = viewport.height;
      } else if (!keyboardShort && viewport.height > bgHeight + 1) {
        // Taller than recorded with no keyboard up (chrome scrolled away,
        // or the page loaded keyboard-short): the lock grows to the true
        // full height. It never shrinks while a keyboard is up.
        bgWidth = viewport.width;
        bgHeight = viewport.height;
      }
      const keyboard = Math.max(0, baseline - viewport.height);
      element.style.setProperty("--app-height", `${viewport.height}px`);
      element.style.setProperty("--app-top", `${viewport.offsetTop}px`);
      element.style.setProperty("--bg-width", `${bgWidth}px`);
      element.style.setProperty("--bg-height", `${bgHeight}px`);
      element.style.setProperty("--kb-height", `${keyboard}px`);
      const progress = coarse.matches
        ? Math.min(1, keyboard / (baseline * KEYBOARD_SHARE))
        : 0;
      element.style.setProperty("--kb-t", `${progress}`);
      // The class lands in this same frame as the variables above, not a
      // render later: a frame with the shrunken height but the uncompacted
      // stage (or the reverse) showed as a flash of doubled portrait and
      // bubble. The state still follows, so React's own className agrees
      // and later renders keep the class.
      const isOpen = coarse.matches && keyboard > KEYBOARD_MIN;
      element.classList.toggle("keyboard-open", isOpen);
      setOpen(isOpen);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };

    apply();
    viewport.addEventListener("resize", schedule);
    viewport.addEventListener("scroll", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      viewport.removeEventListener("resize", schedule);
      viewport.removeEventListener("scroll", schedule);
    };
  }, [root]);

  return { open, smooth };
}
