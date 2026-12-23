// The default skin's stylesheet, as a string the skin puts in a <style>.
// The colors are tokens on .mt, set per scene, so that the first blocks alone
// can change the whole look.
export const CSS = `
/* Registered so they can transition: keyboard.ts writes these from the
   visual viewport, whose resize events arrive in steps in the host
   WebView, not per frame — written raw, every calc() below jumps step by
   step and the stage flashes. As registered properties with a transition
   on .mt (see the keyboard section at the bottom), each step is smoothed
   into a glide that tracks the keyboard. Where @property is unsupported
   the variables still work, just unregistered, and .kb-fallback puts the
   transition on the elements instead. */
@property --kb-t { syntax: "<number>"; inherits: true; initial-value: 0; }
@property --app-height { syntax: "<length>"; inherits: true; initial-value: 0px; }
@property --app-top { syntax: "<length>"; inherits: true; initial-value: 0px; }
.mt {
  --text: #f4f5fb;
  --muted: rgba(236, 239, 250, 0.72);
  --glass: rgba(14, 19, 38, 0.55);
  --solid: #12172c;
  --fill: rgba(255, 255, 255, 0.09);
  --line: rgba(255, 255, 255, 0.14);
  --accent: #ffd38f;
  --on-accent: #2a1d08;
  --rim: conic-gradient(from 210deg, #c9d6ff, #6f86c9, #ffd38f, #c9d6ff);
  --halo: rgba(255, 214, 150, 0.6);
  --bubble: #f3f4f9;
  --on-bubble: #1c2233;
  --shade: linear-gradient(rgba(6, 9, 22, 0.5), transparent 26%, transparent 52%, rgba(6, 9, 22, 0.82));
  --base: #0b1024;
  /* Keyboard progress, 0 closed to 1 open, written by keyboard.ts from the
     visual viewport as the keyboard moves. Every compacting size below is
     a calc() interpolation on it, so opening and closing glide
     symmetrically; nothing flips at a threshold. The viewport's events
     arrive in steps, so the glide itself is the --kb-t transition on .mt
     (registered above), not the event rate. --app-height/--app-top get
     the same treatment, or the root's own height would step under the
     smoothed foreground. The defaults here only cover the moment before
     keyboard.ts first writes them (it does so before first paint). */
  --kb-t: 0;
  --app-height: 100dvh;
  --app-top: 0px;
  /* The portrait's size, interpolated between its resting clamp
     (110px..280px, 56vw / 34% of the visible height) and its keyboard
     clamp (64px..120px, 30vw / 18%). On the root, not the portrait, so
     the stage's spacer row can reckon with it too. */
  --portrait-size: clamp(
    calc(110px - 46px * var(--kb-t)),
    min(calc(56vw - 26vw * var(--kb-t)), calc(var(--app-height, 100dvh) * (0.34 - 0.16 * var(--kb-t)))),
    calc(280px - 160px * var(--kb-t))
  );

  /* Fixed to the screen: the host adds its own insets around the page, so a
     page as tall as the viewport would slide under its header. When the
     keyboard opens, keyboard.ts sets --app-height/--app-top from the visual
     viewport, so the root covers exactly the visible space instead of
     sliding under the keyboard; without them it is the whole screen. */
  position: fixed;
  inset: 0;
  top: var(--app-top, 0px);
  height: var(--app-height, auto);
  display: grid;
  grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr);
  overflow: hidden;
  background: var(--base);
  color: var(--text);
  font: 15px/1.6 "Hiragino Maru Gothic ProN", "M PLUS Rounded 1c", "Hiragino Sans", "Noto Sans JP", system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
}
.mt.scene-evening {
  --glass: rgba(48, 24, 52, 0.5);
  --solid: #2f1b35;
  --accent: #ffb990;
  --on-accent: #3a1606;
  --rim: conic-gradient(from 210deg, #ffe0cf, #b07ab8, #ffb48a, #ffe0cf);
  --halo: rgba(255, 180, 140, 0.6);
  --bubble: #fbf4f3;
  --shade: linear-gradient(rgba(40, 18, 40, 0.35), transparent 26%, transparent 52%, rgba(28, 12, 34, 0.78));
  --base: #3a2140;
}
.mt.scene-day {
  --text: #1b2234;
  --muted: #56607a;
  --glass: rgba(255, 255, 255, 0.72);
  --solid: #fcfdff;
  --fill: rgba(47, 79, 143, 0.07);
  --line: rgba(20, 32, 70, 0.12);
  --accent: #2f4f8f;
  --on-accent: #ffffff;
  --rim: conic-gradient(from 210deg, #ffffff, #9fb6e8, #2f4f8f, #ffffff);
  --halo: rgba(120, 160, 255, 0.5);
  --bubble: #ffffff;
  --shade: linear-gradient(rgba(255, 255, 255, 0.15), transparent 26%, transparent 52%, rgba(240, 244, 252, 0.7));
  --base: #eef2fa;
}

/* ---------- basics ---------- */
.mt *, .mt *::before, .mt *::after { box-sizing: border-box; }
/* :where keeps the resets weaker than every rule below. */
:where(.mt) :where(h1, h2, h3, p, ul) { margin: 0; padding: 0; font: inherit; list-style: none; }
:where(.mt) :where(button) { min-height: 0; margin: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
.mt button:disabled { cursor: default; opacity: 0.45; }
.mt :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.mt svg { width: 22px; height: 22px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.mt svg.solid { fill: currentColor; stroke: none; }

.round { display: grid; place-items: center; flex: none; width: 44px; height: 44px; border-radius: 50%; transition: background 0.2s, color 0.2s, opacity 0.2s, transform 0.15s; }
.button {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 40px; padding: 8px 18px;
  border-radius: 999px; background: var(--fill); font-size: 14px; line-height: 1.4; white-space: nowrap; transition: background 0.2s, transform 0.15s;
}
.mt .button svg { width: 18px; height: 18px; }
.button.small { min-height: 32px; padding: 5px 12px; font-size: 12px; color: var(--muted); }
.mt .button.small svg { width: 14px; height: 14px; }
.button.primary { background: var(--accent); color: var(--on-accent); font-weight: 700; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3); }
.button.danger { background: #c9403c; color: #fff; font-weight: 700; }
.round:not(:disabled):active, .button:not(:disabled):active { transform: scale(0.95); }
.glass, .who, .note { background: var(--glass); border: 1px solid var(--line); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); }
.said {
  width: fit-content; max-width: 84%; margin-left: auto; padding: 9px 15px; border-radius: 18px 18px 5px 18px;
  background: var(--accent); color: var(--on-accent); font-size: 14px; overflow-wrap: anywhere;
}

/* ---------- the room ---------- */
/* The layer itself is plain fixed inset: 0 and may shrink with the
   viewport; what is locked is the painting. background-size is the pixel
   size recorded with no keyboard up (--bg-width/--bg-height, see
   keyboard.ts), anchored to the top center, so the picture is drawn at
   exactly the same size and place whatever the keyboard does — a shorter
   layer only clips its lower part, never re-crops or slides it. (An
   earlier version sized the layer itself in locked pixels and compensated
   with --app-top; in the host WebView that pushed the picture out of the
   visible space entirely, leaving the flat --base color.) The max() pair
   is object-fit: cover spelled out for the 2:3 portrait art, so the
   locked size crops instead of stretching; the landscape query swaps in
   the 3:2 art and its formula. The shade's gradient is likewise sized to
   the locked height, so it does not compress and darken over the picture
   when the keyboard opens. The 100vw/100dvh fallbacks cover the first
   paint, before keyboard.ts writes the lock. It sits first in the root,
   under the top bar, stage, composer and panels, which paint over it. */
.room { position: fixed; inset: 0; overflow: hidden; }
.room .layer, .room .shade { position: absolute; inset: 0; background-repeat: no-repeat; background-position: 50% 0; }
.room .layer {
  background-image: var(--img-portrait);
  background-size: max(var(--bg-width, 100vw), calc(var(--bg-height, 100dvh) * 0.6667)) max(var(--bg-height, 100dvh), calc(var(--bg-width, 100vw) * 1.5));
  opacity: 0; transition: opacity 1.6s;
}
@media (min-aspect-ratio: 1/1) {
  .room .layer {
    background-image: var(--img-landscape);
    background-size: max(var(--bg-width, 100vw), calc(var(--bg-height, 100dvh) * 1.5)) max(var(--bg-height, 100dvh), calc(var(--bg-width, 100vw) * 0.6667));
  }
}
.room .layer.shown { opacity: 1; }
.room .shade { background-image: var(--shade); background-size: 100% var(--bg-height, 100dvh); }

/* ---------- top bar ---------- */
.topbar { position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: calc(12px - 4px * var(--kb-t) + env(safe-area-inset-top)) 16px calc(8px - 4px * var(--kb-t)); }
.who { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 5px 18px 5px 5px; border-radius: 999px; text-align: left; }
.who img { width: 38px; height: 38px; border-radius: 50%; object-fit: cover; }
.who > div { min-width: 0; }
.who h1 { overflow: hidden; font-size: 15px; font-weight: 700; line-height: 1.35; text-overflow: ellipsis; white-space: nowrap; }
.who p { display: flex; align-items: center; gap: 6px; min-width: 8.5em; color: var(--muted); font-size: 11px; line-height: 1.4; white-space: nowrap; }
.who p::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: #45c486; transition: background 0.3s; }
.who p.is-waiting::before, .who p.is-warming::before, .who p.is-voicing::before { background: var(--accent); animation: blink 1.2s ease-in-out infinite; }
.who p.is-speaking::before { background: #6ea8ff; }
.who p.is-listening::before { background: var(--accent); animation: blink 1.8s ease-in-out infinite; }
@keyframes blink { 50% { opacity: 0.3; } }
.topbar nav { display: flex; gap: 8px; }
.topbar .round[aria-expanded="true"] { background: var(--accent); color: var(--on-accent); }

/* ---------- the stage ---------- */
/* The rows do not depend on what is in them, so the face never moves. The
   top spacer is the smaller share of the leftover height, so the portrait
   and bubble sit a little above center and the bubble keeps the rest for
   long lines. The spacer is a length, not an fr share — fr cannot be
   interpolated in calc() — reckoned from the visible height minus the
   portrait and the bars around the stage (~184px: top bar, composer and
   the stage's own bottom padding), at 22.7% resting (the old 2.5fr of
   11fr) easing to 16.7% with the keyboard up (0.2fr of 1.2fr, a sliver:
   at a larger share a two-line line plus a two-line subtitle ended up a
   line short, sliding under the composer). The stage's bottom padding is
   the guaranteed gap between bubble and composer, 52px resting, 14px
   with the keyboard up. */
.stage {
  position: relative; isolation: isolate; display: grid; justify-items: center;
  grid-template-rows: minmax(0, calc(max(0px, var(--app-height, 100dvh) - var(--portrait-size) - 184px) * (0.227 - 0.06 * var(--kb-t)))) auto minmax(0, 1fr);
  padding: 0 20px calc(52px - 38px * var(--kb-t));
}
/* Sized by --portrait-size (see .mt), which follows the keyboard through
   the smoothed --kb-t; no transition of its own in .kb-smooth mode, or it
   would lag the variable and ghost (the fallback adds one — see below). */
.portrait { grid-row: 2; position: relative; width: var(--portrait-size); height: var(--portrait-size); padding: 6px; border-radius: 50%; background: var(--rim); box-shadow: 0 18px 50px rgba(0, 0, 0, 0.32); }
.halo { position: absolute; inset: -24%; z-index: -1; border-radius: 50%; background: radial-gradient(circle, var(--halo) 40%, transparent 70%); opacity: calc(0.3 + var(--level, 0) * 0.7); transform: scale(calc(0.94 + var(--level, 0) * 0.16)); }
.is-waiting .halo { animation: think 2.4s ease-in-out infinite; }
@keyframes think { 50% { opacity: 0.75; transform: scale(1.04); } }
.faces { position: relative; width: 100%; height: 100%; overflow: hidden; border-radius: 50%; isolation: isolate; }
/* The new face fades in over the old one, which leaves only once it is covered. */
.faces img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity 0s 0.22s; }
.faces img.shown { z-index: 1; opacity: 1; transition: opacity 0.22s; }

.speech { grid-row: 3; display: flex; justify-content: center; width: 100%; min-height: 0; padding-top: calc(24px - 14px * var(--kb-t)); }
.bubble {
  position: relative; display: grid; grid-template-rows: minmax(0, 1fr); align-self: flex-start; place-items: center; width: min(100%, 520px);
  min-height: calc(64px - 20px * var(--kb-t));
  /* Capped by the row and, as the keyboard rises, by a shrinking share of
     the visible height (38% fully open); longer lines scroll inside
     (.bubble-text) instead of spilling behind the composer. */
  max-height: min(100%, calc(var(--app-height, 100dvh) * (1 - 0.62 * var(--kb-t))));
  padding: calc(16px - 6px * var(--kb-t)) calc(22px - 6px * var(--kb-t));
  border-radius: 24px; background: var(--bubble); color: var(--on-bubble); text-align: center; box-shadow: 0 14px 40px rgba(0, 0, 0, 0.22);
}
.bubble::before { content: ""; position: absolute; top: -9px; left: calc(50% - 11px); width: 22px; height: 10px; background: var(--bubble); clip-path: polygon(50% 0, 100% 100%, 0 100%); }
/* Scrolls inside the bubble when the row is short (keyboard open, long
   line), instead of spilling past its bottom edge behind the composer. */
.bubble-text { min-height: 0; max-height: 100%; overflow-y: auto; overscroll-behavior: contain; animation: appear 0.25s ease-out; }
.bubble p { font-size: calc(17px - 1px * var(--kb-t)); line-height: calc(1.75 - 0.15 * var(--kb-t)); overflow-wrap: anywhere; word-break: auto-phrase; text-wrap: balance; }
/* The Chinese subtitle under a sentence: smaller and fainter, never spoken. */
.bubble .subtitle { margin-top: calc(4px - 1px * var(--kb-t)); color: color-mix(in srgb, var(--on-bubble) 58%, transparent); font-size: calc(13px - 0.5px * var(--kb-t)); line-height: calc(1.6 - 0.05 * var(--kb-t)); }
@keyframes appear { from { opacity: 0; } }
.dots { display: flex; gap: 7px; }
.dots i { width: 9px; height: 9px; border-radius: 50%; background: #8a93ab; animation: hop 1.2s ease-in-out infinite; }
.dots i:nth-child(2) { animation-delay: 0.15s; }
.dots i:nth-child(3) { animation-delay: 0.3s; }
@keyframes hop { 0%, 60%, 100% { opacity: 0.45; } 30% { opacity: 1; transform: translateY(-5px); } }

/* ---------- the composer ---------- */
.composer { position: relative; z-index: 3; width: 100%; max-width: 668px; margin: 0 auto; padding: 0 14px calc(14px - 4px * var(--kb-t) + env(safe-area-inset-bottom) * (1 - var(--kb-t))); }
.messages { position: absolute; right: 14px; bottom: 100%; left: 14px; display: flex; justify-content: center; padding-bottom: 10px; pointer-events: none; }
.messages > * { pointer-events: auto; animation: appear 0.25s ease-out; }
.messages .said { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.note { padding: 5px 14px; border-radius: 999px; font-size: 12px; text-align: center; }
.composer form { display: flex; align-items: center; gap: 4px; padding: 5px; border: 1px solid var(--line); border-radius: 999px; background: var(--solid); box-shadow: 0 10px 30px rgba(0, 0, 0, 0.22); transition: border-color 0.2s, box-shadow 0.2s; }
.composer form:focus-within { border-color: var(--accent); box-shadow: 0 10px 30px rgba(0, 0, 0, 0.22), 0 0 0 3px color-mix(in srgb, var(--accent) 24%, transparent); }
/* The whole pill shows the focus. The host's own focus frame on the field is a
   rectangle that does not fit it, and needs !important to go. */
.composer input, .composer input:focus, .composer input:focus-visible {
  flex: 1; min-width: 0; height: 44px; margin: 0; padding: 0 8px 0 16px; border: 0 !important; border-radius: 999px; outline: 0 !important; box-shadow: none !important;
  background: transparent !important; color: var(--text); font: inherit; font-size: 16px; -webkit-appearance: none; appearance: none;
}
.composer input::placeholder { color: var(--muted); opacity: 1; }
.act { background: var(--accent); color: var(--on-accent); }
.act:disabled { background: var(--fill); color: var(--muted); }
.mic { color: var(--muted); }
.mic.is-loading { color: var(--accent); animation: blink 1.2s ease-in-out infinite; }
.mic.is-listening { background: color-mix(in srgb, var(--accent) 20%, transparent); color: var(--accent); animation: listen 1.8s ease-in-out infinite; }
@keyframes listen { 50% { box-shadow: 0 0 0 5px color-mix(in srgb, var(--accent) 16%, transparent); } }

/* ---------- keyboard open ---------- */
/* There are no .keyboard-open layout rules: compaction is the --kb-t
   interpolation spread through the rules above (top bar, stage, portrait,
   bubble, composer), so the foreground moves with the keyboard instead of
   jumping to its compact end state partway through the rise. The class
   remains on the root as a threshold signal for binary needs only.
   The animation is the transition here. The host WebView delivers visual
   viewport resizes in steps, so without it the interpolation jumps step
   by step — opening and closing both, with a flash as the stage relayouts
   each step. In .kb-smooth mode (keyboard.ts found @property support) the
   registered variables themselves transition, smoothing every calc() at
   once and in sync; 220ms ease-out tracks the keyboard's own rise, each
   new step retargeting the glide. Without @property (.kb-fallback) an
   unregistered variable cannot interpolate — it would flip halfway — so
   the transition goes on the root's height/top and on each compacting
   element instead. The two modes never stack: element transitions on top
   of the variable transition lag and ghost. Touch only: a desktop window
   resize should stay instant. The mode class is added after keyboard.ts
   has written the variables once, so first layout does not animate. */
@media (pointer: coarse) {
  .mt.kb-smooth { transition: --kb-t 220ms ease-out, --app-height 220ms ease-out, --app-top 220ms ease-out; }
  .mt.kb-fallback { transition: height 220ms ease-out, top 220ms ease-out; }
  .mt.kb-fallback .topbar { transition: padding 220ms ease-out; }
  .mt.kb-fallback .stage { transition: grid-template-rows 220ms ease-out, padding 220ms ease-out; }
  .mt.kb-fallback .portrait { transition: width 220ms ease-out, height 220ms ease-out; }
  .mt.kb-fallback .speech { transition: padding-top 220ms ease-out; }
  .mt.kb-fallback .bubble { transition: min-height 220ms ease-out, max-height 220ms ease-out, padding 220ms ease-out; }
  .mt.kb-fallback .bubble p, .mt.kb-fallback .bubble .subtitle { transition: font-size 220ms ease-out, line-height 220ms ease-out, margin-top 220ms ease-out; }
  .mt.kb-fallback .composer { transition: padding 220ms ease-out; }
}

/* ---------- panels ---------- */
.scrim { position: absolute; inset: 0; z-index: 1; }
.panel {
  position: absolute; right: 0; bottom: 0; left: 0; z-index: 2; display: flex; flex-direction: column; max-height: 66%;
  padding: 12px 16px calc(84px + env(safe-area-inset-bottom)); border-top: 1px solid var(--line); border-radius: 26px 26px 0 0;
  background: var(--solid); box-shadow: 0 -16px 50px rgba(0, 0, 0, 0.28); animation: rise 0.28s cubic-bezier(0.2, 0.8, 0.2, 1);
}
@keyframes rise { from { opacity: 0; transform: translateY(24px); } }
.panel header { display: flex; align-items: center; justify-content: space-between; padding-left: 4px; }
.panel h2 { font-size: 16px; font-weight: 700; }
.panel-body { overflow-y: auto; overscroll-behavior: contain; padding: 4px; }
.hint { padding: 8px 0; color: var(--muted); font-size: 14px; }
.panel article { display: grid; gap: 10px; padding: 10px 0 14px; }
.reply { display: flex; align-items: flex-start; gap: 10px; max-width: 94%; }
.reply img { width: 36px; height: 36px; flex: none; border-radius: 50%; object-fit: cover; }
.reply-text { margin-bottom: 6px; padding: 9px 15px; border-radius: 5px 18px 18px 18px; background: var(--fill); font-size: 14px; overflow-wrap: anywhere; }
.reply-text .subtitle { color: var(--muted); font-size: 12px; line-height: 1.6; }
.panel li { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--line); font-size: 14px; }
.panel li:last-child { border-bottom: 0; }
.panel li span { min-width: 0; overflow-wrap: anywhere; }
.setting { display: grid; justify-items: start; padding: 14px 0; border-bottom: 1px solid var(--line); }
.setting:last-child { border-bottom: 0; }
.setting.inline { grid-template-columns: 1fr auto; align-items: center; gap: 16px; }
.setting h3 { font-weight: 700; }
.setting p { color: var(--muted); font-size: 13px; }
.setting > .button, .setting > .choices, .segments { margin-top: 10px; }
.choices { display: flex; gap: 8px; }
.segments { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; width: 100%; padding: 4px; border-radius: 14px; background: var(--fill); }
.segments button { min-height: 38px; border-radius: 10px; font-size: 14px; transition: background 0.2s; }
.segments button[aria-pressed="true"] { background: var(--accent); color: var(--on-accent); font-weight: 700; }
.segments.two { grid-template-columns: repeat(2, 1fr); }
/* ---------- her profile card ---------- */
.profile { display: grid; justify-items: center; gap: 6px; padding: 8px 4px 4px; text-align: center; }
.profile > img { width: 112px; height: 112px; border-radius: 50%; object-fit: cover; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25); }
.profile h3 { font-size: 18px; font-weight: 700; }
.profile-intro { color: var(--muted); font-size: 14px; }
.profile-row { width: 100%; margin-top: 10px; padding-top: 12px; border-top: 1px solid var(--line); text-align: left; }
.profile-row h4 { color: var(--muted); font-size: 12px; font-weight: 700; letter-spacing: 0.04em; }
.profile-row p { margin-top: 4px; font-size: 14px; overflow-wrap: anywhere; }
.profile-row .subtitle { color: var(--muted); font-size: 12px; }
.profile-memories { margin-top: 16px; }
.face-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-top: 10px; }
.face-cell { display: grid; justify-items: center; gap: 3px; padding: 4px 2px; border-radius: 12px; font-size: 11px; color: var(--muted); transition: background 0.2s, color 0.2s; }
.face-cell img { width: 100%; aspect-ratio: 1; border-radius: 50%; object-fit: cover; }
.face-cell[aria-pressed="true"] { background: var(--fill); color: var(--text); font-weight: 700; }
.face-large { display: grid; justify-items: center; gap: 4px; margin: 12px 0 2px; }
.face-large img { width: min(220px, 70vw); aspect-ratio: 1; border-radius: 24px; object-fit: cover; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25); }
.face-large figcaption { color: var(--muted); font-size: 13px; font-weight: 700; }
.voice-sample { display: flex; align-items: center; gap: 12px; margin-top: 10px; }
.voice-sample-play { flex: none; background: var(--accent); color: var(--on-accent); }
.voice-sample-track { flex: 1; height: 6px; border-radius: 999px; background: var(--fill); overflow: hidden; }
.voice-sample-track > div { height: 100%; border-radius: inherit; background: var(--accent); transition: width 0.25s linear; }
.voice-sample-time { flex: none; color: var(--muted); font-size: 12px; font-variant-numeric: tabular-nums; }
.switch { position: relative; width: 52px; height: 32px; border-radius: 999px; background: color-mix(in srgb, var(--muted) 40%, transparent); transition: background 0.2s; }
.switch::after { content: ""; position: absolute; top: 4px; left: 4px; width: 24px; height: 24px; border-radius: 50%; background: #fff; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25); transition: transform 0.2s; }
.switch[aria-checked="true"] { background: var(--accent); }
.switch[aria-checked="true"]::after { transform: translateX(20px); }

@media (min-width: 960px) {
  .scrim { display: none; }
  .panel { top: calc(72px + env(safe-area-inset-top)); right: 20px; bottom: 88px; left: auto; width: 380px; max-height: none; padding-bottom: 12px; border: 1px solid var(--line); border-radius: 24px; }
  .has-panel .stage { padding-right: 420px; }
}

@media (prefers-reduced-motion: reduce) {
  .mt, .mt *, .mt *::before { animation: none !important; transition: none !important; }
}
`;
