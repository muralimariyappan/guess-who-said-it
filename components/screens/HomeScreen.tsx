"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { AppFrame } from "@/components/AppFrame";
import { Button } from "@/components/ui/Button";
import { BlobAvatar } from "@/components/ui/BlobAvatar";

const HERO = ["home-a", "home-b", "home-c", "home-d"];

export function HomeScreen({
  onCreate,
  onJoin,
  error,
}: {
  onCreate: (name: string) => void;
  onJoin: (name: string, code: string) => void;
  error?: string | null;
}) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const msg = localError ?? error;

  const create = () => {
    if (!name.trim()) return setLocalError("Pop your name in first.");
    onCreate(name.trim());
  };
  const join = () => {
    if (!name.trim()) return setLocalError("Pop your name in first.");
    if (!/^[A-Za-z]{4}$/.test(code.trim())) return setLocalError("Room codes are 4 letters.");
    onJoin(name.trim(), code.trim().toUpperCase());
  };

  return (
    <AppFrame>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="mb-4 flex justify-center gap-1">
          {HERO.map((id, i) => (
            <motion.div
              key={id}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.08 * i, type: "spring", stiffness: 260, damping: 14 }}
            >
              <BlobAvatar id={id} mood={i === 1 ? "party" : i === 2 ? "happy" : "idle"} size={60} wiggle />
            </motion.div>
          ))}
        </div>

        <h1 className="text-center text-4xl">Guess Who Said It</h1>
        <p className="mx-auto mt-2 max-w-sm text-center font-semibold text-ink/60">
          Everyone answers the same prompt, anonymously. Then you guess who said what. Best on a
          coffee break, out loud, together.
        </p>

        {msg && (
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="chunky-sm mx-auto mt-4 max-w-sm bg-coral/15 px-4 py-2 text-center font-bold text-coral"
          >
            {msg}
          </motion.div>
        )}

        <div className="chunky mx-auto mt-5 flex max-w-sm flex-col gap-3 p-5">
          <label className="text-sm font-bold text-ink/50">Your name</label>
          <input
            className="field px-4 py-3 text-lg font-semibold"
            placeholder="e.g. Alex"
            maxLength={24}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setLocalError(null);
            }}
          />
          <Button variant="primary" full onClick={create}>
            🎉 Create a room
          </Button>

          <div className="my-1 flex items-center gap-3 text-xs font-bold text-ink/35">
            <div className="h-0.5 flex-1 rounded bg-ink/10" />
            or join one
            <div className="h-0.5 flex-1 rounded bg-ink/10" />
          </div>

          <input
            className="field px-4 py-3 text-center text-2xl font-extrabold tracking-[0.4em] uppercase"
            placeholder="CODE"
            maxLength={4}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase());
              setLocalError(null);
            }}
          />
          <Button variant="sun" full onClick={join}>
            Join room →
          </Button>
        </div>

        <p className="mt-6 text-center text-xs font-semibold text-ink/35">
          Prototype · no accounts · nothing is saved after you close the tab
        </p>
      </motion.div>
    </AppFrame>
  );
}
