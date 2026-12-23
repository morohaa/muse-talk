// The on-screen keyboard, followed through the visual viewport.
//
// The root is fixed to the screen, so it does not shrink when the keyboard
// opens: the visual viewport does, and the browser pans it instead, which
// used to leave the bubble half hidden behind the composer and made the
// portrait jump. This hook writes the visible height and offset to CSS
// variables on the root (--app-height, --app-top, --kb-height) so the layout
// is computed from the space actually visible, and reports whether the
// keyboard is open so the skin can compact itself (the .keyboard-open rules
// in style.ts). Updates are throttled to one per frame; the CSS transitions
// smooth whatever steps the browser reports.
//
// The room background is locked in pixels (--bg-width, --bg-height): the
// size recorded with no keyboard up, never updated while one is. Viewport
// units cannot do this — the host WebView resizes the layout viewport when
// the keyboard opens, so even 100lvh changes under it and the picture is
// re-cropped (the moon and the window frame jump). A locked pixel box keeps
// object-fit: cover cropping to the same rectangle; the keyboard only
// covers the picture's lower part. The lock is re-recorded only when the
// geometry really changes with no keyboard up: a width change (rotation,
// split screen), or a taller viewport than the one recorded (the page
// loaded with browser chrome showing, since scrolled away). A width change
// that arrives while the viewport is keyboard-short is not trusted — hosts
// do that too — and is picked up once the keyboard closes.
import { useEffect, useState, type RefObject } from "react";

/** A viewport shorter than this much is a keyboard, not browser chrome. */
const KEYBOARD_MIN = 120;

export function useKeyboardViewport(root: RefObject<HTMLElement | null>): boolean {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const element = root.current;
    const viewport = window.visualViewport;
    if (!element || !viewport) return;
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
      setOpen(coarse.matches && keyboard > KEYBOARD_MIN);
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

  return open;
}
