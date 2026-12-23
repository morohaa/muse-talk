// Where the user talks: the text field, the microphone where there is one, and
// one round button that sends, or stops the character while she speaks.
//
// Messages float above the field, over the stage, so that none of them moves
// the face or the bubble.
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { useState, type FormEvent, type ReactNode } from "react";
import type { Actions } from "../../../server/src/actions";
import { character } from "../../../server/src/talk";
import { ears, useEars, type EarsState } from "../core/ears";
import { micSupport } from "../core/input";
import { talk, type TalkState } from "../core/talk";
import { ICONS } from "./icons";
import { STRINGS, type Strings } from "./i18n";

const FIELDS = actionFields<typeof Actions>();
const MIC = micSupport();

/** The one message worth showing now, the most pressing first. */
function message(state: TalkState, hearing: EarsState, t: Strings): ReactNode {
  if (state.needsTap) {
    return (
      <button className="button primary" onClick={() => void talk.unlock()}>
        {ICONS.play}
        {t.tapToHear}
      </button>
    );
  }
  if (hearing.partial) return <p className="said">{hearing.partial}</p>;
  if (state.mood === "waiting") {
    const asked = state.turns.at(-1);
    return asked && !asked.segments ? <p className="said">{asked.userText}</p> : null;
  }
  if (state.notice) return <p className="note">{state.notice}</p>;
  if (hearing.status === "error") return <p className="note">{hearing.error}</p>;
  if (hearing.status === "loading") {
    const percent = Math.round(hearing.progress * 100);
    return <p className="note">{t.earsLoading}{percent > 0 && percent < 100 ? ` ${percent}%` : ""}</p>;
  }
  if (state.voiceSource === "chibi") return <p className="note">{t.spareVoice}</p>;
  return null;
}

export function Composer({ state }: { state: TalkState }) {
  const t = STRINGS[state.lang];
  const [draft, setDraft] = useState("");
  const hearing = useEars();
  const micOn = hearing.status === "listening" || hearing.status === "loading";
  const hasDraft = draft.trim() !== "";
  const canStop = state.mood === "speaking" && !hasDraft;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!hasDraft || state.mood === "waiting") return;
    void talk.send(draft);
    setDraft("");
  }

  return (
    <footer className="composer">
      <div className="messages" role="status">
        {message(state, hearing, t)}
      </div>
      <form onSubmit={submit}>
        <input
          {...FIELDS.talk.text}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            // The Enter that settles a Japanese conversion does not send.
            if (e.key === "Enter" && e.nativeEvent.isComposing) e.preventDefault();
          }}
          placeholder={hearing.status === "listening" ? t.listening : t.talkTo(character.name)}
          aria-label={t.talkTo(character.name)}
          enterKeyHint="send"
          autoComplete="off"
        />
        {MIC.usable && (
          <button
            type="button"
            className={`round mic is-${hearing.status}`}
            aria-label={micOn ? t.micStop : t.micStart}
            aria-pressed={micOn}
            onClick={() => (micOn ? ears.stop() : void ears.start())}
          >
            {ICONS.mic}
          </button>
        )}
        {canStop ? (
          <button key="stop" type="button" className="round act" aria-label={t.stopSpeaking} onClick={() => talk.stop()}>
            {ICONS.stop}
          </button>
        ) : (
          <button key="send" type="submit" className="round act" aria-label={t.send} disabled={!hasDraft || state.mood === "waiting"}>
            {ICONS.send}
          </button>
        )}
      </form>
    </footer>
  );
}
