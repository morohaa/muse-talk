// The default skin's stylesheet, as a string the skin puts in a <style>.
// The colors are tokens on .mt, set per scene, so that the first blocks alone
// can change the whole look.
export const CSS = `
/* Registered so the keyboard-progress variables themselves can transition:
   visualViewport resize arrives in steps on some hosts, and the 220ms
   smoothing turns those steps back into a continuous glide, opening and
   closing alike. Where @property is unsupported the element transitions
   below still smooth the same properties. This pairing — registered
   variables transitioning on the root AND 160ms transitions on the
   elements — is the device-verified combination (see keyboard.ts); do
   not drop either layer. */
@property --kb-t { syntax: "<number>"; inherits: true; initial-value: 0; }
@property --portrait-size { syntax: "<length>"; inherits: true; initial-value: 200px; }
@property --stage-top { syntax: "<length>"; inherits: true; initial-value: 100px; }
.mt {
  transition: --kb-t 220ms ease, --portrait-size 220ms ease, --stage-top 220ms ease;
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
  /* Fixed to the screen: the host adds its own insets around the page, so a
     page as tall as the viewport would slide under its header. */
  position: fixed;
  inset: 0;
  /* Exactly the visual viewport: with the keyboard up, the page ends above
     it instead of sliding underneath (see keyboard.ts). */
  height: var(--vv-h, 100dvh);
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
/* The background is its own fixed, full-screen layer: it does not follow the
   keyboard-shrunk page height, so it stays perfectly still while the
   portrait, bubble and composer animate above it. The shade rides with it,
   keeping the same dimming as with no keyboard. */
.room { position: fixed; inset: 0; z-index: 0; }
/* Drawn at the locked full-screen pixel size, anchored to the top: the
   keyboard only crops the lower half away, it never re-crops the image. */
.room-layer {
  position: absolute; top: 0; left: 50%; transform: translateX(-50%);
  width: var(--bg-w, 100vw); height: var(--bg-h, 100lvh);
  opacity: 0; transition: opacity 1.6s;
  background-image: var(--room-portrait);
  background-size: cover;
  background-position: 50% 0;
  background-repeat: no-repeat;
}
@media (min-aspect-ratio: 1/1) { .room-layer { background-image: var(--room-landscape); } }
/* With the keyboard up the viewport can turn "landscape" by aspect ratio;
   the room must not swap to the landscape image mid-transition. */
.kb-open .room-layer { background-image: var(--room-portrait); }
.room-layer.shown { opacity: 1; }
/* The shade gradient is sized to the locked height too, not the keyboard's. */
.room .shade { position: absolute; top: 0; left: 0; right: 0; height: var(--bg-h, 100lvh); background: var(--shade); }

/* ---------- top bar ---------- */
.topbar { position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: calc(12px + env(safe-area-inset-top)) 16px 8px; }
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
   top spacer arrives as --stage-top pixels from keyboard.ts (the old fr
   rows, computed there so it can interpolate with the keyboard). */
.stage { position: relative; z-index: 1; isolation: isolate; display: grid; grid-template-rows: minmax(0, var(--stage-top, 18dvh)) auto minmax(0, 1fr); justify-items: center; padding: 0 20px calc(52px - 42px * var(--kb-t, 0)); transition: padding 160ms ease; }
.portrait { --size: var(--portrait-size, clamp(110px, min(56vw, calc(var(--vv-h, 100dvh) * 0.34)), 280px)); grid-row: 2; position: relative; width: var(--size); height: var(--size); padding: 6px; border-radius: 50%; background: var(--rim); box-shadow: 0 18px 50px rgba(0, 0, 0, 0.32); transition: width 160ms ease, height 160ms ease; }

.halo { position: absolute; inset: -24%; z-index: -1; border-radius: 50%; background: radial-gradient(circle, var(--halo) 40%, transparent 70%); opacity: calc(0.3 + var(--level, 0) * 0.7); transform: scale(calc(0.94 + var(--level, 0) * 0.16)); }
.is-waiting .halo { animation: think 2.4s ease-in-out infinite; }
@keyframes think { 50% { opacity: 0.75; transform: scale(1.04); } }
.faces { position: relative; width: 100%; height: 100%; overflow: hidden; border-radius: 50%; isolation: isolate; }
/* The pseudo-Live2D rig (Stage.tsx): breathing, sway and the speaking nod
   move this inner layer only, never the frame, the bubble or the room. */
.motion { position: absolute; inset: 0; }
.motion-on .motion { will-change: transform; }
/* The new face fades in over the old one, which leaves only once it is covered. */
.faces img.face { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity 0s 0.26s; }
.faces img.face.shown { z-index: 1; opacity: 1; transition: opacity 0.26s; }
/* With motion on, the arriving expression settles with a hint of rebound. */
.motion-on .faces img.face.shown { animation: face-pop 0.26s ease-out; }
@keyframes face-pop { 0% { transform: scale(0.985); } 60% { transform: scale(1.008); } 100% { transform: scale(1); } }
/* The closed-eye differential, masked to a feathered eye band (Stage.tsx
   sets the mask); its opacity is driven frame by frame while blinking. */
.faces img.blink-layer { position: absolute; inset: 0; z-index: 2; width: 100%; height: 100%; object-fit: cover; opacity: 0; pointer-events: none; }

.speech { grid-row: 3; display: flex; justify-content: center; width: 100%; min-height: 0; padding-top: calc(24px - 14px * var(--kb-t, 0)); transition: padding 160ms ease; }
.bubble {
  position: relative; display: grid; align-self: flex-start; place-items: center; width: min(100%, 520px); min-height: 64px; max-height: 100%;
  grid-template-rows: minmax(0, 1fr);
  padding: calc(16px - 6px * var(--kb-t, 0)) calc(22px - 6px * var(--kb-t, 0)); border-radius: 24px; background: var(--bubble); color: var(--on-bubble); text-align: center; box-shadow: 0 14px 40px rgba(0, 0, 0, 0.22); transition: padding 160ms ease;
}
.bubble::before { content: ""; position: absolute; top: -9px; left: calc(50% - 11px); width: 22px; height: 10px; background: var(--bubble); clip-path: polygon(50% 0, 100% 100%, 0 100%); }
/* Scrolls inside the bubble when the row is short (keyboard open, long
   line), instead of spilling past its bottom edge behind the composer. */
.bubble-text { min-height: 0; max-height: 100%; overflow-y: auto; overscroll-behavior: contain; animation: appear 0.25s ease-out; }
.bubble p { font-size: calc(17px - 2px * var(--kb-t, 0)); line-height: calc(1.75 - 0.15 * var(--kb-t, 0)); overflow-wrap: anywhere; word-break: auto-phrase; text-wrap: balance; }
/* The Chinese subtitle under a sentence: smaller and fainter, never spoken. */
.bubble .subtitle { margin-top: calc(4px - 1px * var(--kb-t, 0)); color: color-mix(in srgb, var(--on-bubble) 58%, transparent); font-size: calc(13.5px - 1px * var(--kb-t, 0)); line-height: calc(1.6 - 0.1 * var(--kb-t, 0)); }
@keyframes appear { from { opacity: 0; } }
.dots { display: flex; gap: 7px; }
.dots i { width: 9px; height: 9px; border-radius: 50%; background: #8a93ab; animation: hop 1.2s ease-in-out infinite; }
.dots i:nth-child(2) { animation-delay: 0.15s; }
.dots i:nth-child(3) { animation-delay: 0.3s; }
@keyframes hop { 0%, 60%, 100% { opacity: 0.45; } 30% { opacity: 1; transform: translateY(-5px); } }

/* ---------- the composer ---------- */
.composer { position: relative; z-index: 3; width: 100%; max-width: 668px; margin: 0 auto; padding: 0 14px calc(14px - 6px * var(--kb-t, 0) + env(safe-area-inset-bottom)); transition: padding 160ms ease; }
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

/* Keyboard layout is continuous, not a binary class: keyboard.ts sets
   --kb-t (0 = no keyboard, 1 = fully up) plus --stage-top/--portrait-size
   in pixels from the visual viewport on every resize, and the rules above
   interpolate with calc(). The foreground therefore rides the keyboard's
   own animation frame by frame, opening and closing alike, instead of a
   class flipping mid-rise and a transition chasing it. */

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
.voice-sample-track { flex: 1; height: 6px; border-radius: 999px; background: var(--fill); overflow: hidden; cursor: pointer; touch-action: none; }
.voice-sample-track > div { height: 100%; border-radius: inherit; background: var(--accent); }
.voice-wave { flex: 1; display: flex; align-items: center; gap: 2px; height: 40px; padding: 4px 2px; cursor: pointer; touch-action: none; }
.voice-wave span { flex: 1; min-width: 2px; border-radius: 999px; background: color-mix(in srgb, var(--muted) 45%, transparent); }
.voice-wave span.is-played { background: var(--accent); }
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
