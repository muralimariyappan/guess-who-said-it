"use client";

import { useEffect } from "react";
import { motion } from "motion/react";
import type { RoomSnapshot } from "@/lib/net/useRoom";
import { AppFrame } from "@/components/AppFrame";
import { Button } from "@/components/ui/Button";
import { BlobAvatar } from "@/components/ui/BlobAvatar";
import { celebrate } from "@/components/ui/confetti";

export function ConnectingScreen() {
  return (
    <AppFrame>
      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        <div className="flex gap-1">
          {["c1", "c2", "c3"].map((id, i) => (
            <motion.div
              key={id}
              animate={{ y: [0, -12, 0] }}
              transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
            >
              <BlobAvatar id={id} mood="happy" size={46} />
            </motion.div>
          ))}
        </div>
        <p className="font-display text-xl font-bold text-ink/60">Connecting…</p>
      </div>
    </AppFrame>
  );
}

export function ErrorScreen({ error, onLeave }: { error: string | null; onLeave: () => void }) {
  return (
    <AppFrame>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <BlobAvatar id="oops" mood="sad" size={90} />
        <h2 className="text-2xl">Couldn&apos;t connect</h2>
        <p className="max-w-xs font-semibold text-ink/55">{error ?? "Something went wrong."}</p>
        <Button variant="primary" onClick={onLeave}>
          ← Back to start
        </Button>
      </div>
    </AppFrame>
  );
}

export function WaitingScreen({ myId }: { myId: string }) {
  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="chunky flex flex-col items-center gap-2 py-10 text-center"
    >
      <BlobAvatar id={myId} mood="happy" size={80} wiggle />
      <p className="mt-1 font-display text-2xl font-bold">You&apos;re in! 👋</p>
      <p className="max-w-xs font-semibold text-ink/55">
        A round&apos;s already going. You&apos;ll join the next one.
      </p>
    </motion.div>
  );
}

export function EndScreen({ snap, onLeave }: { snap: RoomSnapshot; onLeave: () => void }) {
  useEffect(() => {
    celebrate();
    const t = setTimeout(celebrate, 500);
    return () => clearTimeout(t);
  }, []);

  const ids = Array.from(new Set([...snap.state.roster, ...Object.keys(snap.state.scores)])).sort(
    (a, b) => (snap.state.scores[b] ?? 0) - (snap.state.scores[a] ?? 0),
  );
  const winner = ids[0];

  return (
    <div className="text-center">
      <h2 className="text-4xl">That&apos;s a wrap! 🎉</h2>
      {winner && (
        <motion.div
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 11 }}
          className="mt-4 flex flex-col items-center gap-1"
        >
          <div className="text-4xl">👑</div>
          <BlobAvatar id={winner} mood="party" size={110} wiggle />
          <p className="mt-1 font-display text-2xl font-bold">{snap.labels[winner] ?? winner}</p>
          <p className="font-bold text-ink/50">wins with {snap.state.scores[winner] ?? 0} points</p>
        </motion.div>
      )}

      <div className="chunky mt-5 p-2 text-left">
        {ids.map((id, i) => (
          <div
            key={id}
            className="flex items-center gap-3 border-b-2 border-ink/8 px-2 py-2.5 last:border-none"
          >
            <span className="w-7 text-center font-display text-lg font-bold text-ink/40">{i + 1}</span>
            <BlobAvatar id={id} mood={i === 0 ? "party" : "idle"} size={34} />
            <span className="font-bold">{snap.labels[id] ?? id}</span>
            <span className="ml-auto font-display text-xl font-bold">{snap.state.scores[id] ?? 0}</span>
          </div>
        ))}
      </div>

      <Button variant="primary" full className="mt-6" onClick={onLeave}>
        Back to start
      </Button>
      <p className="mt-5 text-xs font-semibold text-ink/35">
        Nothing was saved. What was said in the room stays in the room.
      </p>
    </div>
  );
}
