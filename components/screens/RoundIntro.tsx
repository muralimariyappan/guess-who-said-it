"use client";

import { motion } from "motion/react";
import type { RoundType } from "@/lib/game/types";
import { BlobAvatar } from "@/components/ui/BlobAvatar";

/** A quick, animated round intro. It shows the round number and type but NOT the
 *  prompt — so the question makes its first appearance on the answer screen
 *  (no more seeing it twice). */
export function RoundIntro({
  round,
  roundType,
  myId,
}: {
  round: number;
  roundType: RoundType | null;
  myId: string;
}) {
  const share = roundType === "share";
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-cream/95 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0, rotate: -25 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 200, damping: 11 }}
      >
        <BlobAvatar id={myId} mood={share ? "idle" : "think"} size={130} wiggle />
      </motion.div>
      <motion.div
        initial={{ y: 22, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.14 }}
        className="text-center"
      >
        <div className="font-display text-6xl font-bold">Round {round}</div>
        <div
          className={`mt-3 inline-block rounded-full px-5 py-1.5 text-lg font-extrabold uppercase tracking-wide ${
            share ? "bg-mint/20 text-mint" : "bg-grape/20 text-grape"
          }`}
        >
          {share ? "Share round" : "Guess round"}
        </div>
        <p className="mt-3 font-bold text-ink/50">
          {share ? "Just to share — no points, no guessing." : "Write something clever…"}
        </p>
      </motion.div>
    </motion.div>
  );
}
