// The on-screen keyboard, followed through the visual viewport.
//
// This is the device-verified implementation, aligned with the Esdeath
// space (and since ported to the Moroha space): after several rounds of
// flicker on a real phone, this exact combination is the one that held —
// JS computes the keyboard progress, the portrait size and the stage's top
// spacer as pixel variables on every visual-viewport event, the three
// variables are @property-registered and transition 220ms on the root, and
// the elements carry a 160ms transition of their own as the fallback where
// @property is unsupported. Do not "simplify" it back to calc()
// interpolation in the stylesheet, a binary compact class, rAF-throttled
// updates, or one transition layer instead of both: each of those was
// tried in one of the three copies (template and the two spaces drifted
// apart) and each flickered or jumped on device in one direction or the
// other. The copies must stay equivalent; change them together.
//
// The root is fixed to the screen, so it does not shrink when the keyboard
// opens: the visual viewport does. --vv-h is the height actually left
// above the keyboard, so the page ends there and the composer rides on
// top of the keyboard instead of the bubble sliding underneath it.
// --kb-t is the keyboard's progress, 0 closed to 1 open, over a full
// keyboard's roughly 40% of the screen height; style.ts interpolates the
// paddings and type sizes with it, while --portrait-size and --stage-top
// arrive already computed in pixels. The .kb-open class is the threshold
// signal for the one binary need — forcing the portrait room image,
// because with the keyboard up the viewport's aspect ratio can flip
// "landscape" and swap the background mid-transition — and it toggles in
// the same frame as the variables, with the state copy keeping it in
// React's className so re-renders keep it.
//
// The room background is locked at the full-screen pixel size
// (--bg-w/--bg-h): viewport units (even lvh) shrink with the keyboard in
// this host, which re-cropped the room image. Only a width change
// (rotation) re-records it; a taller height at the same width (keyboard
// closing after a rotated start) raises it, never the keyboard opening.
import { useEffect, useState, type RefObject } from "react";

export function useKeyboardViewport(root: RefObject<HTMLElement | null>): { open: boolean } {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const vv = window.visualViewport;
    const el = root.current;
    if (!vv || !el) return;
    let baseHeight = vv.height;
    let baseWidth = vv.width;
    let bgWidth = vv.width;
    let bgHeight = vv.height;
    const apply = () => {
      if (Math.abs(vv.width - baseWidth) > 1) {
        baseWidth = vv.width;
        baseHeight = vv.height;
        bgWidth = vv.width;
        bgHeight = vv.height;
      }
      baseHeight = Math.max(baseHeight, vv.height);
      bgHeight = Math.max(bgHeight, vv.height);
      el.style.setProperty("--bg-w", `${bgWidth}px`);
      el.style.setProperty("--bg-h", `${bgHeight}px`);
      el.style.setProperty("--vv-h", `${vv.height}px`);
      // Continuous keyboard progress: the foreground layout interpolates
      // with --kb-t (see style.ts), so it rides the keyboard's own
      // rise/fall instead of a binary class flipping mid-animation and a
      // CSS transition chasing it. A full keyboard covers roughly 40% of
      // the screen height.
      const shrink = Math.max(0, baseHeight - vv.height);
      const t = vv.width <= 820 ? Math.min(1, shrink / (0.4 * baseHeight)) : 0;
      const clamp = (lo: number, v: number, hi: number) => Math.min(hi, Math.max(lo, v));
      const big = clamp(110, Math.min(0.56 * vv.width, 0.34 * baseHeight), 280);
      const small = clamp(76, Math.min(0.3 * vv.width, 0.2 * baseHeight * 0.58), 120);
      const portrait = big + (small - big) * t;
      // Top spacer: the old fr rows (2.5/11 of the free height, 0.2/10
      // with the keyboard up), as pixels so it can interpolate.
      const stageHeight = vv.height - 68 - 72;
      const free = Math.max(0, stageHeight - portrait - (52 - 42 * t));
      const spacer = free * (2.5 / 11 + (0.2 / 10 - 2.5 / 11) * t);
      el.style.setProperty("--kb-t", t.toFixed(3));
      el.style.setProperty("--portrait-size", `${portrait.toFixed(1)}px`);
      el.style.setProperty("--stage-top", `${spacer.toFixed(1)}px`);
      const isOpen = vv.width <= 820 && baseHeight - vv.height > 120;
      // Toggle the class in the same frame as the height variables; the
      // state copy keeps it in React's className so re-renders keep it.
      el.classList.toggle("kb-open", isOpen);
      setOpen(isOpen);
    };
    apply();
    vv.addEventListener("resize", apply);
    vv.addEventListener("scroll", apply);
    return () => {
      vv.removeEventListener("resize", apply);
      vv.removeEventListener("scroll", apply);
    };
  }, [root]);

  return { open };
}
