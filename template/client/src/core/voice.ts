// The voice of one reply, sentence by sentence.
//
// The agent makes each sentence's voice with irodori-cpu and leaves it as
// shared/voice/turn-<id>-<n>.wav; readVoice gives it once it is there. When a
// sentence's voice is late, or the voice server is starting or has failed,
// chibi-tts reads that sentence and the rest of the reply, so that one reply
// never goes back and forth between two voices. With the spare voice turned
// off in the settings, the page instead keeps waiting for the character's own
// voice (the caller allows up to a minute a sentence) and shows the sentence
// as text only if it still does not come.
import { api } from "../api";
import { voiceFileName, type Segment } from "../../../server/src/talk";
import { decodePcm, decodeWav } from "./audio";

export type VoiceSource = "irodori" | "chibi" | "text";
/** A sentence ready to be said; without a buffer it is only shown. */
export type Voice = { buffer: AudioBuffer | null; source: VoiceSource };

const POLL_MS = 450;
const SILENT: Voice = { buffer: null, source: "text" };

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** The voice server's state from speak-reply.py's status.json, if it says. */
export function voiceServerState(status: string | null): string | null {
  if (!status) return null;
  try {
    const { state } = JSON.parse(status) as { state?: string };
    return state ?? null;
  } catch {
    return null;
  }
}

/** Whether the voice server cannot speak soon, from speak-reply.py's status.json. */
function serverIsAway(status: string | null): boolean {
  const state = voiceServerState(status);
  return state === "starting" || state === "error";
}

/**
 * The agent's voice for a sentence, or null if it does not come within `wait`
 * ms. `waitThrough` keeps waiting while the voice server starts, for when the
 * spare voice is off and there is nothing to fall back to.
 */
async function agentVoice(
  name: string,
  wait: number,
  live: () => boolean,
  waitThrough = false,
): Promise<AudioBuffer | null> {
  const deadline = Date.now() + wait;
  while (live()) {
    try {
      const file = await api.readVoice({ name });
      if (file.found) return await decodeWav(file.audio);
      if (!waitThrough && serverIsAway(file.status)) return null;
    } catch {
      // asked again until the deadline
    }
    if (Date.now() > deadline) return null;
    await sleep(POLL_MS);
  }
  return null;
}

async function spareVoice(text: string): Promise<Voice> {
  try {
    const speech = await api.chibiSpeak({ text });
    if (speech.ok) return { buffer: decodePcm(speech.audio, speech.sampleRate), source: "chibi" };
  } catch {
    // shown without a voice
  }
  return SILENT;
}

/**
 * Gets a reply's sentences one at a time. `live` says whether they are still
 * wanted. With `spareOn` false, a late sentence is never read by chibi-tts:
 * it waits the full `wait` for the character's voice, then shows as text.
 */
export function replyVoice(turnId: number, segments: Segment[], live: () => boolean, spareOn = true) {
  let spare = false;
  return async (index: number, wait: number): Promise<Voice> => {
    const segment = segments[index];
    if (!segment) return SILENT;
    if (!spare) {
      const buffer = await agentVoice(voiceFileName(turnId, index), wait, live, !spareOn);
      if (buffer) return { buffer, source: "irodori" };
      if (!spareOn) return SILENT;
      spare = true;
    }
    return live() ? spareVoice(segment.text) : SILENT;
  };
}
