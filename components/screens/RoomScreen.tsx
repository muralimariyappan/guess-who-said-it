"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useRoom } from "@/lib/net/useRoom";
import { inRound } from "@/lib/game/machine";
import { ROUND_INTRO_MS } from "@/lib/game/config";
import { AppFrame } from "@/components/AppFrame";
import { StatusBar } from "@/components/StatusBar";
import { LobbyScreen } from "./LobbyScreen";
import { TierPickScreen } from "./TierPickScreen";
import { AnswerScreen } from "./AnswerScreen";
import { GuessScreen } from "./GuessScreen";
import { RevealScreen } from "./RevealScreen";
import { ScoresScreen } from "./ScoresScreen";
import { RoundIntro } from "./RoundIntro";
import {
  ConnectingScreen,
  EndScreen,
  ErrorScreen,
  WaitingScreen,
} from "./StatusScreens";

export function RoomScreen({
  roomCode,
  name,
  onLeave,
}: {
  roomCode: string;
  name: string;
  onLeave: () => void;
}) {
  const { snap, actions } = useRoom(roomCode, name);
  const phase = snap?.state.phase;
  const round = snap?.state.round;

  // Client-side round intro (replaces the old redundant "get ready" phase).
  const [introRound, setIntroRound] = useState<number | null>(null);
  useEffect(() => {
    if (phase === "ANSWER" && round) {
      setIntroRound(round);
      const t = setTimeout(() => setIntroRound(null), ROUND_INTRO_MS);
      return () => clearTimeout(t);
    }
    setIntroRound(null);
  }, [phase, round]);

  if (!snap || snap.status === "connecting") return <ConnectingScreen />;
  if (snap.status === "error") return <ErrorScreen error={snap.error} onLeave={onLeave} />;

  const s = snap.state;
  const iAmIn = inRound(s, snap.myClientId);
  const showIntro = phase === "ANSWER" && introRound === round;

  let body: React.ReactNode;
  switch (s.phase) {
    case "LOBBY":
      body = <LobbyScreen snap={snap} actions={actions} />;
      break;
    case "TIER_PICK":
      body = <TierPickScreen snap={snap} actions={actions} />;
      break;
    case "ANSWER":
      body = iAmIn ? (
        <AnswerScreen snap={snap} actions={actions} />
      ) : (
        <WaitingScreen myId={snap.myClientId} />
      );
      break;
    case "GUESS":
      body = iAmIn ? (
        <GuessScreen snap={snap} actions={actions} />
      ) : (
        <WaitingScreen myId={snap.myClientId} />
      );
      break;
    case "REVEAL":
      body = <RevealScreen snap={snap} actions={actions} />;
      break;
    case "SCORES":
      body = <ScoresScreen snap={snap} actions={actions} />;
      break;
    case "END":
      body = <EndScreen snap={snap} onLeave={onLeave} />;
      break;
  }

  return (
    <AppFrame>
      <StatusBar snap={snap} />
      <AnimatePresence mode="wait">
        <motion.div
          key={s.phase + (s.phase === "LOBBY" || s.phase === "END" ? "" : `-${round}`)}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {body}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {showIntro && round && (
          <RoundIntro round={round} roundType={s.roundType} myId={snap.myClientId} />
        )}
      </AnimatePresence>
    </AppFrame>
  );
}
