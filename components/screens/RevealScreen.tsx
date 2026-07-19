"use client";

import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import type { RoomActions, RoomSnapshot } from "@/lib/net/useRoom";
import { Button } from "@/components/ui/Button";
import { BlobAvatar } from "@/components/ui/BlobAvatar";
import { popAt } from "@/components/ui/confetti";
import { RoundBadge } from "./RoundBadge";

export function RevealScreen({ snap, actions }: { snap: RoomSnapshot; actions: RoomActions }) {
  const s = snap.state;
  const share = s.roundType === "share";
  const prevIndex = useRef(0);

  // A little confetti pop each time a new card flips open (guess rounds).
  useEffect(() => {
    if (!share && s.revealIndex > prevIndex.current) popAt(0.5, 0.4);
    prevIndex.current = s.revealIndex;
  }, [s.revealIndex, share]);

  return (
    <div>
      <RoundBadge state={s} />
      <h2 className="text-3xl">{share ? "What the room shared 💛" : "The big reveal 🎭"}</h2>
      <p className="mt-1 font-semibold text-ink/60">
        {share ? "These stay anonymous — always. Just read, nod, and enjoy." : "One at a time…"}
      </p>

      <div className="mt-4 flex flex-col gap-3">
        {s.answers.map((a, i) => {
          const shown = i < s.revealIndex;
          if (!shown) {
            return (
              <div
                key={a.secret}
                className="chunky-sm flex items-center justify-center gap-2 bg-white/60 py-5 opacity-70"
              >
                <BlobAvatar id={`mystery-${i}`} mood="shush" size={30} />
                <span className="font-display text-lg font-bold text-ink/30">•••</span>
              </div>
            );
          }
          if (a.skipped) {
            return (
              <div key={a.secret} className="chunky-sm bg-white/60 px-4 py-4 text-center">
                <span className="font-semibold text-ink/40 italic">— passed —</span>
              </div>
            );
          }
          const author = share ? null : s.reveals[a.secret];
          return (
            <motion.div
              key={a.secret}
              initial={{ rotateX: -80, opacity: 0, y: 8 }}
              animate={{ rotateX: 0, opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 220, damping: 18 }}
              style={{ transformOrigin: "top" }}
              className="chunky p-4"
            >
              <p className="text-lg font-bold break-words">{a.text}</p>
              {!share && (
                <div className="mt-3 flex items-center gap-2 border-t-2 border-dashed border-ink/10 pt-3">
                  {author ? (
                    <>
                      <BlobAvatar id={author} mood="party" size={38} />
                      <span className="font-display text-lg font-bold">
                        {snap.labels[author] ?? author}
                      </span>
                    </>
                  ) : (
                    <span className="font-bold text-ink/35">revealing…</span>
                  )}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {snap.isHost && (
        <div className="mt-6 border-t-2 border-dashed border-ink/15 pt-5">
          <Button variant="ghost" full onClick={actions.skipReveal}>
            Skip to scores →
          </Button>
        </div>
      )}
    </div>
  );
}
