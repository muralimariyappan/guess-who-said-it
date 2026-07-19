"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { RoomEngine, type RoomSnapshot } from "./roomEngine";
import type { Tier } from "@/lib/game/types";

/**
 * Mounts a RoomEngine for the given room and streams its snapshot into React.
 * Actions are a stable facade that delegate to the live engine instance.
 */
export function useRoom(roomCode: string, name: string) {
  const [snap, setSnap] = useState<RoomSnapshot | null>(null);
  const ref = useRef<RoomEngine | null>(null);

  useEffect(() => {
    const engine = new RoomEngine({ roomCode, name }, setSnap);
    ref.current = engine;
    void engine.connect();

    // Dev-only handle for manual/e2e testing from the console. Tree-shaken out
    // of production builds.
    if (process.env.NODE_ENV !== "production") {
      (window as unknown as { __engine?: RoomEngine }).__engine = engine;
    }

    const onUnload = () => engine.destroy();
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      engine.destroy();
      ref.current = null;
    };
  }, [roomCode, name]);

  const actions = useMemo(
    () => ({
      startTierPick: () => ref.current?.startTierPick(),
      submitTier: (t: Tier) => ref.current?.submitTier(t),
      setDraftAnswer: (s: string) => ref.current?.setDraftAnswer(s),
      submitAnswer: (s: string) => ref.current?.submitAnswer(s),
      skipAnswer: () => ref.current?.skipAnswer(),
      setGuess: (secret: string, clientId: string) => ref.current?.setGuess(secret, clientId),
      submitGuess: () => ref.current?.submitGuess(),
      advanceFromAnswer: () => ref.current?.advanceFromAnswer(),
      advanceFromGuess: () => ref.current?.advanceFromGuess(),
      finishTierPick: () => ref.current?.finishTierPick(),
      skipReveal: () => ref.current?.skipReveal(),
      nextRound: () => ref.current?.nextRound(),
      endGame: () => ref.current?.endGame(),
    }),
    [],
  );

  return { snap, actions };
}

export type RoomActions = ReturnType<typeof useRoom>["actions"];
export type { RoomSnapshot };
