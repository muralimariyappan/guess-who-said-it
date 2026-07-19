"use client";

import { motion } from "motion/react";
import type { RoomActions, RoomSnapshot } from "@/lib/net/useRoom";
import { GUESS_SECS } from "@/lib/game/config";
import { Button } from "@/components/ui/Button";
import { BlobAvatar } from "@/components/ui/BlobAvatar";
import { Timer } from "@/components/ui/Timer";
import { RoundBadge } from "./RoundBadge";

export function GuessScreen({ snap, actions }: { snap: RoomSnapshot; actions: RoomActions }) {
  const s = snap.state;

  if (snap.local.submittedGuess) {
    return (
      <div>
        <RoundBadge state={s} />
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="chunky flex flex-col items-center gap-2 py-9 text-center"
        >
          <div className="text-5xl">🔒</div>
          <p className="font-display text-2xl font-bold">Guesses locked in!</p>
          <p className="text-sm font-bold text-ink/45">
            {s.guessCount} of {s.roster.length} guessed
          </p>
        </motion.div>
        <Timer deadline={s.deadline} totalSecs={GUESS_SECS} />
        {snap.isHost && (
          <div className="mt-6 border-t-2 border-dashed border-ink/15 pt-5">
            <Button variant="ghost" full onClick={actions.advanceFromGuess}>
              Everyone&apos;s guessed →
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <RoundBadge state={s} />
      <h2 className="text-3xl">Who said what? 🕵️</h2>
      <p className="mt-1 font-semibold text-ink/60">
        Match each answer to a person. You can pick anyone — including yourself. Bluffing is fair
        game.
      </p>

      <div className="mt-4 flex flex-col gap-3">
        {s.answers.map((a, i) => {
          if (a.skipped) {
            return (
              <div key={a.secret} className="chunky-sm bg-white/60 px-4 py-4 text-center">
                <span className="font-semibold text-ink/40 italic">— passed —</span>
              </div>
            );
          }
          const picked = snap.local.guessesDraft[a.secret];
          return (
            <motion.div
              key={a.secret}
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.04 * i }}
              className="chunky p-4"
            >
              <p className="text-lg font-bold break-words">{a.text}</p>
              <div className="mt-3 flex items-center gap-2">
                {picked && <BlobAvatar id={picked} mood="happy" size={34} />}
                <select
                  value={picked ?? ""}
                  onChange={(e) => actions.setGuess(a.secret, e.target.value)}
                  className="field flex-1 px-3 py-2.5 font-bold"
                >
                  <option value="">— who said this? —</option>
                  {s.roster.map((id) => (
                    <option key={id} value={id}>
                      {snap.labels[id] ?? id}
                    </option>
                  ))}
                </select>
              </div>
            </motion.div>
          );
        })}
      </div>

      <Button variant="primary" full className="mt-5" onClick={actions.submitGuess}>
        Lock in guesses 🔒
      </Button>
      <p className="mt-3 text-center text-sm font-bold text-ink/45">
        {s.guessCount} of {s.roster.length} guessed
      </p>
      <Timer deadline={s.deadline} totalSecs={GUESS_SECS} />
      {snap.isHost && (
        <div className="mt-6 border-t-2 border-dashed border-ink/15 pt-5">
          <Button variant="ghost" full onClick={actions.advanceFromGuess}>
            Everyone&apos;s guessed →
          </Button>
        </div>
      )}
    </div>
  );
}
