# Changing the look (the skin)

Everything the user sees is in `<space>/client/src/skin/`. When the user asks for another look, change these files, and
nothing else. `client/src/core/` holds the conversation, the voice and the microphone; a change there breaks replies, and
an update of muse-talk overwrites it.

| File | What |
|---|---|
| `Skin.tsx` | the whole: the room, the top bar, the stage, the composer, the panels |
| `Stage.tsx` | the face and the bubble |
| `Composer.tsx` | the text field, the microphone, the button that sends or stops, and the messages above them |
| `panels.tsx` | the conversation so far, what she remembers, the settings |
| `scene.tsx`, `assets/` | the background for day, evening and night |
| `style.ts` | the stylesheet, as a string; the colors are tokens in its first blocks |
| `icons.tsx` | the icons |
| `keyboard.ts` | follows the on-screen keyboard through the visual viewport (`--app-height`/`--app-top`/`--bg-width`/`--bg-height`/`--kb-height` on the root, `.keyboard-open` class) |

A change of colors needs only the tokens in `style.ts`; another background only `assets/` and those tokens.

## What the skin gets from core

| Import | Gives |
|---|---|
| `useTalk()` from `../core/talk` | `mood` (`idle`, `waiting`, `speaking`), `emotion`, `line` (the sentence being said), `turns` (the history), `speakingTurn`, `voiceSource` (`irodori`, `chibi`, `text`), `notice` (what went wrong), `needsTap`, `voiceOn`, `loaded` |
| `talk` from `../core/talk` | `load()`, `send(text)`, `stop()`, `replay(turnId)`, `unlock()`, `setVoice(on)`, `clearHistory()` |
| `audioLevel()` from `../core/talk` | how loud the voice is now, 0 to about 1; read it every frame to move with the voice |
| `EMOTIONS` from `../core/talk`, `faceOf(emotion)` from `../core/faces` | the ten emotions, and the face image for each |
| `useEars()`, `ears` from `../core/ears` | the microphone: `status`, `partial`, `progress`, `error`; `start()`, `stop()` |
| `micSupport()` from `../core/input` | whether this screen can use a microphone at all |
| `character` from `../../../server/src/talk` | the name, greeting and the rest of `character.json` |
| `api` from `../api` | `listMemories`, `forget`, and the other actions |

The skin must call `talk.load()` once when it mounts, call `talk.send()` (or `talk.unlock()`) from a tap or key press so
that sound is allowed, and show `needsTap` as a button that calls `talk.unlock()`: a reply that arrives before any tap
cannot play until then.

## Keep these

- The text field carries `{...FIELDS.talk.text}` (see space.md); the build checks it.
- On a PC the space runs in a frame with no microphone and no clipboard. Do not make anything depend on either: show the
  microphone button only when `micSupport().usable`, and show text to select instead of a copy button.
- Show which voice is speaking when it is the spare one (`voiceSource === "chibi"`), so that the other voice does not
  surprise the user.
- Keep the face where it is, whatever she says: give it a place that does not depend on the length of the sentence, and
  float messages over the stage instead of putting them in the flow.
- Keep all ten faces in the page, one over another, and switch which is shown. Changing one image's `src` flickers.
- The host draws a rectangular focus frame on text fields. Turn it off on the field, and show the focus on the shape
  around it.
- Keep the root fixed to the screen (`position: fixed; inset: 0`). The host adds insets around the page, so a root of
  `100dvh` is taller than the screen, and its top slides under Muse's header. The one exception is the keyboard:
  `keyboard.ts` sets `--app-height`/`--app-top` from the visual viewport so the root covers the visible space, and
  `--kb-t` (0 closed to 1 open, from how far the viewport has shrunk) drives the compaction: portrait size, stage
  spacer, paddings and type sizes are `calc()` interpolations on it in `style.ts`, so the bubble and its subtitle
  stay whole above the composer and the foreground glides with the keyboard in both directions. Do not compact with
  binary `.keyboard-open` rules instead — flipping the stage to its compact end state partway through the rise was
  the jump on opening (closing only looked smooth because the growing viewport drove it); the class remains as a
  threshold signal for binary needs, toggled in the same frame as the variables. Keep the transition that smooths it:
  the host WebView delivers visual viewport resizes in steps, not per frame, so the raw interpolation jumps step by
  step and flashes in both directions. `--kb-t`/`--app-height`/`--app-top` are registered with `@property` and
  transition on the root (`.kb-smooth`, 220ms ease-out, touch only), smoothing every `calc()` in sync; where
  `@property` is unsupported, `.kb-fallback` transitions the root's height/top and each compacting element instead.
  Never stack both — element transitions on top of the variable transition lag and ghost. The background is not
  part of that animation: its layer is plain `fixed; inset: 0` and may shrink, but the picture is painted at a
  `background-size` locked to the pixel size recorded with no keyboard up (`--bg-width`/`--bg-height` from
  `keyboard.ts`, re-recorded only on a width change with no keyboard up), anchored `50% 0`, and the shade's gradient
  is sized to the locked height too. Viewport units will not hold it still — the host WebView resizes the layout
  viewport when the keyboard opens, so even `100lvh` changes and the picture is re-cropped; and do not size the layer
  itself in locked pixels or compensate it with `--app-top`, which in the host pushed the picture out of the visible
  space entirely. Locked as a drawn size, the picture and its shade stay put while only the foreground glides.
- The phone is the main screen (portrait, about 390 px wide); check that nothing overflows there, and that the text field
  stays above the keyboard and the safe area (`env(safe-area-inset-bottom)`).

## Images

Use image generation for backgrounds and decorations; ask for no people, no text, and a calm, low-detail middle where
the face and the bubble go. The default skin has a room by a window for day, evening and night, each in portrait (for
phones) and landscape (for wide screens), as webp under 100 KB. Import images from `assets/` so that the bundler emits
them; do not link to outside URLs.

The default skin, 窓辺, is the reference for how the parts fit together. Read it before writing a new one.
