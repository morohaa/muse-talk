// The character's face for each emotion. Muse writes these ten files when it
// makes the character (see SKILL.md); every emotion needs its file, because the
// bundler resolves the imports when it builds.
import type { Emotion } from "../../../server/src/talk";
import angry from "../character/faces/angry.webp";
import happy from "../character/faces/happy.webp";
import laugh from "../character/faces/laugh.webp";
import neutral from "../character/faces/neutral.webp";
import sad from "../character/faces/sad.webp";
import shy from "../character/faces/shy.webp";
import sleepy from "../character/faces/sleepy.webp";
import surprised from "../character/faces/surprised.webp";
import thinking from "../character/faces/thinking.webp";
import troubled from "../character/faces/troubled.webp";

export const FACES: Record<Emotion, string> = {
  neutral,
  happy,
  laugh,
  shy,
  surprised,
  sad,
  angry,
  thinking,
  troubled,
  sleepy,
};

export function faceOf(emotion: string): string {
  return FACES[emotion as Emotion] ?? neutral;
}
