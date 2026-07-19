"use client";

import { useEffect } from "react";
import { motion } from "motion/react";
import type { RoomActions, RoomSnapshot } from "@/lib/net/useRoom";
import type { AwardEntry } from "@/lib/game/types";
import { Button } from "@/components/ui/Button";
import { BlobAvatar } from "@/components/ui/BlobAvatar";
import { celebrate } from "@/components/ui/confetti";
import { RoundBadge } from "./RoundBadge";

function AwardCard({
  label,
  emoji,
  entry,
  name,
}: {
  label: string;
  emoji: string;
  entry: AwardEntry | null;
  name: string;
}) {
  if (!entry) return null;
  return (
    <motion.div
      initial={{ scale: 0.85, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 240, damping: 15 }}
      className="chunky flex flex-1 items-center gap-3 p-3"
    >
      <BlobAvatar id={entry.id} mood="party" size={44} />
      <div>
        <div className="text-xs font-extrabold tracking-wide text-ink/45 uppercase">
          {emoji} {label}
        </div>
        <div className="font-display text-lg font-bold">{name}</div>
        <div className="text-xs font-bold text-ink/40">{Math.round(entry.pct * 100)}% guessed you</div>
      </div>
    </motion.div>
  );
}

export function ScoresScreen({ snap, actions }: { snap: RoomSnapshot; actions: RoomActions }) {
  const s = snap.state;
  const share = s.roundType === "share";

  useEffect(() => {
    if (!share) celebrate();
  }, [share]);

  const ids = Array.from(new Set([...s.roster, ...Object.keys(s.scores)])).sort(
    (a, b) => (s.scores[b] ?? 0) - (s.scores[a] ?? 0),
  );
  const awards = s.roundAwards;

  return (
    <div>
      <RoundBadge state={s} />
      <h2 className="text-3xl">{share ? "Standings" : "Scores! 🎉"}</h2>

      {share && (
        <div className="chunky-sm mt-3 bg-grape/10 px-4 py-3 font-bold text-grape">
          Share round — no points. Standings carry over.
        </div>
      )}

      {awards && (awards.mostPredictable || awards.biggestMystery) && (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <AwardCard
            label="Most Predictable"
            emoji="🎯"
            entry={awards.mostPredictable}
            name={awards.mostPredictable ? snap.labels[awards.mostPredictable.id] ?? "" : ""}
          />
          <AwardCard
            label="Biggest Mystery"
            emoji="🕵️"
            entry={awards.biggestMystery}
            name={awards.biggestMystery ? snap.labels[awards.biggestMystery.id] ?? "" : ""}
          />
        </div>
      )}

      <div className="chunky mt-4 p-2">
        {ids.map((id, i) => {
          const delta = s.roundScores?.[id];
          return (
            <motion.div
              key={id}
              initial={{ x: -14, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.05 * i }}
              className="flex items-center gap-3 border-b-2 border-ink/8 px-2 py-2.5 last:border-none"
            >
              <span className="w-7 text-center font-display text-lg font-bold text-ink/40">
                {i + 1}
              </span>
              <BlobAvatar id={id} mood={i === 0 ? "party" : "idle"} size={38} />
              <span className="font-bold">
                {snap.labels[id] ?? id}
                {id === snap.myClientId && <span className="text-ink/40"> · you</span>}
              </span>
              <span className="ml-auto font-display text-2xl font-bold">
                {s.scores[id] ?? 0}
                {delta ? <span className="ml-1 text-base font-bold text-mint">+{delta}</span> : null}
              </span>
            </motion.div>
          );
        })}
      </div>

      {snap.isHost ? (
        <div className="mt-6 flex gap-2 border-t-2 border-dashed border-ink/15 pt-5">
          <Button variant="primary" className="flex-1" onClick={actions.nextRound}>
            Next round →
          </Button>
          <Button variant="ghost" onClick={actions.endGame}>
            End game
          </Button>
        </div>
      ) : (
        <div className="chunky-sm mt-6 bg-grape/10 px-4 py-3 text-center font-bold text-grape">
          Waiting for the host to start the next round…
        </div>
      )}
    </div>
  );
}
