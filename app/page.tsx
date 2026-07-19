"use client";

import { useState } from "react";
import { makeRoomCode } from "@/lib/game/ids";
import { HomeScreen } from "@/components/screens/HomeScreen";
import { RoomScreen } from "@/components/screens/RoomScreen";

type Session = { code: string; name: string };

export default function Page() {
  const [session, setSession] = useState<Session | null>(null);

  if (!session) {
    return (
      <HomeScreen
        onCreate={(name) => setSession({ code: makeRoomCode(), name })}
        onJoin={(name, code) => setSession({ code, name })}
      />
    );
  }

  return (
    <RoomScreen
      roomCode={session.code}
      name={session.name}
      onLeave={() => setSession(null)}
    />
  );
}
