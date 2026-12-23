---
name: muse-talk
description: Make, update and change a Muse space (this fork adds Chinese subtitles, a Chinese/Japanese interface switch, a profile card, a silent mode, and pseudo-Live2D portrait motion) for talking with a character by voice — the character's face icons for ten emotions made by image generation, a voice made with irodori-cpu, replies from Muse's agent spoken sentence by sentence while the face changes. Use when given github.com/nyosegawa/muse-talk, or asked to make a space to talk with a character, a talking companion, an AI friend with a voice and face (話し相手のスペース、キャラと話せるスペース、声で話せる、muse-talk), or to change such a space's character, faces, voice or look (ガワ、見た目、立ち絵、顔、声を変えて). Not for reading text aloud once (use irodori-cpu's own skill) or for spaces with no character.
---

# muse-talk

This skill makes a space where the user talks with a character. The user types (or, in the Android app, speaks);
your Muse agent answers as the character in a task; each sentence of the reply carries an emotion, and the page shows
the face for that emotion while the sentence's voice plays.

How it works, so that you can fix it when something goes wrong:

- The page's `talk` action starts a task with `ctx.agent.spawnTask`. **Another agent** takes it, not the conversation
  you are in, so the prompt carries the character, the last turns and what the character remembers
  (`server/src/talk.ts`).
- That agent sends the sentences (`saveReply`), then runs `scripts/speak-reply.py`, which keeps `irodori-cpu serve`
  running in this VM and writes `<space>/shared/voice/turn-<id>-<n>.wav`. The space's privileged handler cannot run
  irodori-cpu itself: it starts afresh for every call, cannot see `~/.local/bin`, and cannot reach 127.0.0.1.
- The page reads each file as it lands (`readVoice`). A sentence whose voice does not come in time is read with
  chibi-tts inside the handler (`chibiSpeak`), from model files kept in `<space>/voice/chibi/`.
- Each sentence also carries a Simplified Chinese subtitle (`translation`), shown under the Japanese and never
  spoken. The interface itself switches between Chinese (the default) and Japanese in the settings; replies stay
  Japanese either way. Tapping the name plate at the top left opens the character's profile card, which shows
  all ten faces as a tappable grid and, when `profile.voiceSample` is set, a playable voice sample
  with a waveform progress bar the user can tap or drag to scrub.
- The portrait is gently alive (pseudo-Live2D): idle breathing and sway, random blinks, a nod that
  follows the voice while she speaks, and expression crossfades. A settings switch (on by default) turns
  it off, and prefers-reduced-motion stills it. Blinking needs one extra image, a closed-eye
  differential named by `faces.blink` in character.json; without it she simply does not blink.
- With `voice.irodori.voiceFile` empty or null the space is silent: replies are text, subtitles and faces only,
  with no spare voice and no waiting for voice files. Fill the path in to turn the whole voice flow back on.

| Where | What |
|---|---|
| `/home/hatch/muse-talk/` | a clone of this repository: `template/`, `scripts/`, this skill |
| `/home/hatch/workspace/ts-spaces/<slug>/` | the space (its folder, as your space tools make it) |
| `/home/hatch/irodori/voices/<id>.voice.gguf` | the character's voice, and `voices/notes.md` |
| `/home/hatch/muse-talk-data/<id>/` | the character's source images, kept for remaking faces |

Only `/home/hatch` survives a replaced VM; everything above is under it.

## 0. Every time: update the clone, read it from there

A page of GitHub you read on the web may be an old cache. Run this, then read this file again from the clone:

```sh
if [ -d /home/hatch/muse-talk/.git ]; then git -C /home/hatch/muse-talk pull -q --ff-only
else git clone -q --depth 1 https://github.com/nyosegawa/muse-talk /home/hatch/muse-talk; fi
git -C /home/hatch/muse-talk log -1 --format='%h %cI %s'
```

## Choose the workflow

| The user asks | Do |
|---|---|
| to make a space to talk with a character | [Make a new space](#make-a-new-space) |
| to change how the space looks (ガワ, 背景, 色, レイアウト) | read [references/skin.md](references/skin.md) |
| to change the character's face, or remake one expression | read [references/faces.md](references/faces.md), then rebuild |
| to change the voice | read [references/voice.md](references/voice.md), then `speak-reply.py --setup` |
| to change the character's name, personality or way of talking | edit `server/src/character.json` (fields below), rebuild |
| for the character to remember or forget something | call the space's `remember` action (`{ "text": ... }`), or `listMemories` and `forget` |
| to update the space to a newer muse-talk | [Update a space](#update-a-space) |
| why the voice does not come, or comes late | [When something goes wrong](#when-something-goes-wrong) |

## Make a new space

### 1. Say what you will do, once

Before anything else, tell the user in a few lines, and ask once to go ahead: you will install irodori-cpu and fetch
its model (about 1.7 GB, a few minutes) if they are not here, make about ten face images, make a voice (a few minutes,
and the user picks from candidates), and build a space. Muse checks requests that fetch and run code from outside;
one clear list lets the user approve it in one step.

### 2. Ask about the character

Ask only what you cannot decide. If the user wants the sample, use 逆瀬川ちゃん from
`/home/hatch/muse-talk/examples/sakasegawa/` (her faces are ready; skip step 3).

- Name, and an ASCII id for files (`sakasegawa`).
- How the character looks: an image the user attaches (best), or words.
- Personality and way of talking; first person (わたし, ぼく); what to call the user.
- The voice: the user's own recording, a recording of someone who agreed, or words (「明るく若い女性の声」).

### 3. Make the faces

Follow [references/faces.md](references/faces.md). The result is ten 512 px webp files, one per emotion, plus a
closed-eye `blink.webp` for the portrait's blinking, that the user has seen as one sheet and accepted.

### 4. Make the voice

Follow [references/voice.md](references/voice.md). The result is `/home/hatch/irodori/voices/<id>.voice.gguf`, which the
user has heard and accepted.

### 5. Build the space

Follow [references/space.md](references/space.md): make a TypeScript space with your usual tools, copy the template in,
write `character.json`, put the faces, fetch chibi-tts's models, build and publish.

`server/src/character.json` fields: `name`, `title` (the space's title), `userName`, `firstPerson`, `persona`,
`speakingStyle`, `greeting` (shown before the first reply), `greetingTranslation` (its Chinese subtitle),
`profile.intro` and `profile.address` (`{ "zh": ..., "ja": ... }`, for the profile card: a one-line introduction,
and how she addresses the user), `profile.voiceSample` (optional; a path under `client/src/`, usually
`character/voice-sample.wav` — put a short greeting clip in her voice there when you build the space, e.g. with
irodori-cpu's read-aloud script, and the profile card shows a play button for it; empty or missing hides the
section, and `client/build.mjs` copies the file into `dist/assets/`), `voice.irodori.voiceFile` (empty or null
for silent mode), `faces.blink` (optional; a path under `client/src/`, usually
`character/faces/blink.webp` — the closed-eye differential she blinks with, copied into `dist/assets/` by
`client/build.mjs` like the voice sample; empty or missing means no blinking, the rest of the portrait
motion still runs), `faces.blinkEyeY` (the eye center's vertical position in the cropped square, in
percent from the top; the sample character's is 57 — adjust it if the blink band misses her eyes),
`voice.chibi.voice` (`mio` or `yamato`), `voice.styleByEmotion` (how to speak each emotion, as irodori-cpu `instructions`),
`install.repoDir`, `install.spaceDir` (this space's folder).

Every reply sentence must carry its Simplified Chinese subtitle: `saveReply` segments are
`{ emotion, text, translation }`. The translation is displayed only; `speak-reply.py` reads the Japanese `text`
alone. In silent mode, skip `speak-reply.py` and the voice setup entirely (the reply prompt says so too); the
space works, and a voice can be added later by filling in `voiceFile` and rebuilding.

### 6. Start the voice and check one reply

```sh
python3 /home/hatch/muse-talk/scripts/speak-reply.py --config <space>/server/src/character.json --setup
```

It starts `irodori-cpu serve` with the character's voice (about 15 s). Then call the space's `talk` action yourself with
`{ "text": "はじめまして！" }` and, within a minute, check that `getTurn` has `segments` and that
`<space>/shared/voice/turn-<id>-1.wav` exists. If either is missing, see
[When something goes wrong](#when-something-goes-wrong) before handing over.

### 7. Hand it over

Tell the user, briefly:

- On a PC, type and press Enter; the character answers aloud. The PC app opens spaces in a frame without a microphone,
  so there is no microphone button there.
- In the Android app, the microphone button lets them talk by voice. The microphone language setting (「麦克风语言」,
  default Chinese) picks the recognizer: Chinese goes through the browser's own speech recognition (the system's
  service, needs the network; unsupported devices say so and suggest switching), Japanese runs the offline
  chibi-asr model, whose first tap downloads 18 MB for listening.
- Muse restarts its VM now and then, which stops irodori-cpu. Opening the space after ten minutes without talking starts a small
  task that gets the voice ready (about 20 s). A reply before that, or a sentence whose voice is late, is read in a
  spare voice (chibi-tts), unless the spare-voice setting is off, in which case it waits for her own voice.
- They can ask you to change the look, the faces, the voice, or to remember things.
- The settings switch the interface between Chinese and Japanese and turn the Chinese subtitles off (for listening
  practice); tapping her name plate opens her profile card. The settings also have a motion switch (「动态效果」, on by default: breathing, blinking and the speaking
nod; off restores the still portrait) and a spare-voice switch
  (`spareVoice`, on by default): off means a late sentence waits for her own voice (up to a minute) instead of
  falling back to chibi-tts, and shows as text only if it still does not come.

## Update a space

Pull the clone (step 0). Copy from `template/` only what [references/space.md](references/space.md) lists as core
(`client/src/core/`, `client/src/App.tsx`, `client/src/Widget.tsx`, `server/src/actions.ts`, `privileged.ts`, `schema.ts`, `talk.ts`, `client/build.mjs`, new
migrations). Do not overwrite `server/src/character.json` or `client/src/character/`: those are the
user's. For `client/src/skin/`, ask first: if the user never changed the look, copy the template's whole folder; if they
did, carry their changes over to it, since an old skin may use parts of core that have changed. Take away files the
template no longer has. Rebuild, and run `speak-reply.py --setup` if `scripts/` changed.

## When something goes wrong

| What the user sees | Look at | Usually |
|---|---|---|
| 「返事が届きませんでした」 | whether a task ran for the turn | spawnTask failed or the task agent did not call `saveReply`; try once more |
| always the spare voice | `<space>/shared/voice/status.json`, `/home/hatch/muse-talk/run/serve.log` | the server is down: run `speak-reply.py --setup`; or the voice file moved |
| the spare voice only in the first reply | when `irodori-cpu serve` was started | the user spoke before the voice was ready (`warmVoice` in `actions.ts` starts it when the page opens) |
| the spare voice takes seconds | `<space>/voice/chibi/` | the models are missing: run `scripts/fetch-chibi.py <space>` |
| the page reloads by itself after a reply | `actions.ts` | an action the agent calls must not call `ctx.invalidateQueries()` |
| the microphone button is missing on Android | `micSupport()` in `core/input.ts` | the screen gives no microphone; typing still works |
| Chinese voice input says it is unsupported, or needs the network | `startBrowser()` in `core/ears.ts` | the device has no SpeechRecognition service, or it cannot reach it; switch the microphone language to Japanese (offline) or type |

The voice files stay for a day; `speak-reply.py` removes older ones.
