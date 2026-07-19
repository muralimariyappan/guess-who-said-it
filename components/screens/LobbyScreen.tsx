"use client";

import { motion } from "motion/react";
import type { RoomActions, RoomSnapshot } from "@/lib/net/useRoom";
import { Button } from "@/components/ui/Button";
import { PlayerChip } from "@/components/ui/PlayerChip";

export function LobbyScreen({ snap, actions }: { snap: RoomSnapshot; actions: RoomActions }) {
  return (
    <div>
      <h2 className="text-3xl">Lobby</h2>
      <p className="mt-1 font-semibold text-ink/60">Read this code out loud so people can join:</p>

      <motion.div
        initial={{ scale: 0.9, rotate: -1, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 12 }}
        className="chunky mt-3 bg-gradient-to-br from-grape to-sky px-4 py-8 text-center"
      >
        <span className="font-display text-6xl font-bold tracking-[0.3em] text-white drop-shadow-[0_3px_0_rgba(42,36,54,0.35)]">
          {snap.roomCode}
        </span>
      </motion.div>

      <h3 className="mt-6 mb-3 text-xl">Who&apos;s here</h3>
      <div className="flex flex-wrap gap-2">
        {snap.members.map((m, i) => (
          <motion.div
            key={m.clientId}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.04 * i, type: "spring", stiffness: 300, damping: 16 }}
          >
            <PlayerChip
              id={m.clientId}
              name={snap.labels[m.clientId] ?? m.name}
              mood={m.clientId === snap.currentHost ? "party" : "happy"}
              note={
                m.clientId === snap.currentHost
                  ? m.clientId === snap.myClientId
                    ? "host · you"
                    : "host"
                  : m.clientId === snap.myClientId
                    ? "you"
                    : undefined
              }
            />
          </motion.div>
        ))}
      </div>

      {snap.isHost ? (
        <div className="mt-8 border-t-2 border-dashed border-ink/15 pt-6">
          <p className="mb-3 text-sm font-bold text-ink/50">
            You&apos;re the host. Start whenever the room&apos;s ready.
          </p>
          <Button variant="primary" full onClick={actions.startTierPick}>
            Start game 🚀
          </Button>
        </div>
      ) : (
        <div className="chunky-sm mt-8 bg-grape/10 px-4 py-3 text-center font-bold text-grape">
          Waiting for the host to start…
        </div>
      )}

      <p className="mt-6 text-center text-xs font-semibold text-ink/35">
        2 guess rounds, then 1 share round. Everyone can quietly cap how deep it goes.
      </p>
    </div>
  );
}
