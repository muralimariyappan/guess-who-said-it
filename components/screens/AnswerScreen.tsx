"use client";

import { useState } from "react";
import { motion } from "motion/react";
import type { RoomActions, RoomSnapshot } from "@/lib/net/useRoom";
import { ANSWER_MAX, ANSWER_SECS } from "@/lib/game/config";
import { Button } from "@/components/ui/Button";
import { BlobAvatar } from "@/components/ui/BlobAvatar";
import { Timer } from "@/components/ui/Timer";
import { RoundBadge } from "./RoundBadge";

export function AnswerScreen({ snap, actions }: { snap: RoomSnapshot; actions: RoomActions }) {
  const [text, setText] = useState("");
  const s = snap.state;
  const share = s.roundType === "share";
  const tokens = snap.local.skipTokens;

  const counter = (
    <p className="mt-3 text-center text-sm font-bold text-ink/45">
      {s.answerCount} of {s.roster.length} answered
    </p>
  );

  if (snap.local.submittedAnswer) {
    const passed = snap.local.myAnswer?.skipped;
    return (
      <div>
        <RoundBadge state={s} />
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="chunky flex flex-col items-center gap-2 py-9 text-center"
        >
          <BlobAvatar id={snap.myClientId} mood={passed ? "idle" : "happy"} size={84} />
          <p className="mt-1 font-display text-2xl font-bold">
            {passed ? "You passed this one." : "Answer's in!"}
          </p>
          <p className="font-semibold text-ink/55">Nobody can see it&apos;s yours.</p>
          {counter}
        </motion.div>
        <Timer deadline={s.deadline} totalSecs={ANSWER_SECS} />
        {snap.isHost && (
          <div className="mt-6 border-t-2 border-dashed border-ink/15 pt-5">
            <Button variant="ghost" full onClick={actions.advanceFromAnswer}>
              Everyone&apos;s done →
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <RoundBadge state={s} />
      <motion.div
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="chunky p-5"
      >
        <p className="font-display text-2xl font-bold leading-tight">{s.prompt?.text}</p>

        {share && (
          <div className="chunky-sm mt-4 bg-mint/12 px-4 py-3 text-sm font-bold text-mint">
            Share round — just to share. No guessing, no points, and it&apos;s <b>never</b> revealed
            who said what.
          </div>
        )}

        <textarea
          className="field mt-4 min-h-28 w-full resize-none p-4 text-lg font-semibold"
          placeholder="Type your answer…"
          maxLength={ANSWER_MAX}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="mt-1.5 flex items-center justify-between text-xs font-bold text-ink/40">
          <span>🙈 anonymous</span>
          <span>
            {text.length}/{ANSWER_MAX}
          </span>
        </div>

        <div className="mt-4 flex gap-2">
          <Button variant="primary" className="flex-1" onClick={() => actions.submitAnswer(text)}>
            Submit
          </Button>
          <Button variant="ghost" onClick={actions.skipAnswer} disabled={tokens <= 0}>
            Skip · {tokens} left
          </Button>
        </div>
      </motion.div>
      {counter}
      <Timer deadline={s.deadline} totalSecs={ANSWER_SECS} />
      {snap.isHost && (
        <div className="mt-6 border-t-2 border-dashed border-ink/15 pt-5">
          <Button variant="ghost" full onClick={actions.advanceFromAnswer}>
            Everyone&apos;s done →
          </Button>
        </div>
      )}
    </div>
  );
}
