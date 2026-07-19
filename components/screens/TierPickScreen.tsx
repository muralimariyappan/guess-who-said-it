"use client";

import { motion } from "motion/react";
import type { RoomActions, RoomSnapshot } from "@/lib/net/useRoom";
import type { Tier } from "@/lib/game/types";
import { TIER_META } from "@/lib/game/config";
import { Button } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";

const TIERS: Tier[] = ["light", "medium", "deep"];

export function TierPickScreen({ snap, actions }: { snap: RoomSnapshot; actions: RoomActions }) {
  if (snap.local.submittedTier) {
    return (
      <div>
        <h2 className="text-3xl">Locked in 🤫</h2>
        <p className="mt-1 font-semibold text-ink/60">
          Your pick stays private — nobody sees what anyone chose. The room uses the{" "}
          <b>lowest</b> pick.
        </p>
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="chunky mt-5 flex flex-col items-center gap-2 py-10 text-center"
        >
          <div className="text-5xl">🔒</div>
          <p className="font-bold text-ink/60">Waiting for others…</p>
          <p className="text-sm font-bold text-ink/40">
            {snap.state.tierCount} of {snap.members.length} picked
          </p>
        </motion.div>
        {snap.isHost && (
          <div className="mt-6 border-t-2 border-dashed border-ink/15 pt-5">
            <Button variant="ghost" full onClick={actions.finishTierPick}>
              Everyone&apos;s picked →
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-3xl">How deep is the room today?</h2>
      <p className="mt-1 font-semibold text-ink/60">
        Pick the deepest you&apos;re comfortable with. It&apos;s <b>private</b>. The game uses the
        lowest pick in the room, and never shows who picked what.
      </p>
      <div className="mt-5 flex flex-col gap-3">
        {TIERS.map((t, i) => (
          <motion.button
            key={t}
            initial={{ x: -16, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.06 * i }}
            whileTap={{ scale: 0.98 }}
            onClick={() => actions.submitTier(t)}
            className="chunky flex items-center justify-between gap-3 bg-white p-4 text-left"
          >
            <span>
              <span className="flex items-center gap-2">
                <span className="text-2xl">{TIER_META[t].emoji}</span>
                <span className="font-display text-xl font-bold">{TIER_META[t].name}</span>
              </span>
              <span className="mt-1 block text-sm font-semibold text-ink/55">
                {TIER_META[t].blurb}
              </span>
            </span>
            <Tag kind={t}>{t}</Tag>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
