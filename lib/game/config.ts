import type { Tier } from "./types";

/** Timers (seconds). Auto-advance is a backstop — the host also has manual
 *  "everyone's done" controls and rounds advance the moment all players act. */
export const ANSWER_SECS = 90;
export const GUESS_SECS = 60;
export const TIER_SECS = 45;

/** Skip tokens per player, per session. No penalty, no explanation. */
export const SKIP_TOKENS = 2;

/** Max characters for an answer. */
export const ANSWER_MAX = 200;

/** Reveal pacing (ms). Deliberately slow — the reveal is the fun part. */
export const REVEAL_INITIAL = 1600;
export const REVEAL_STEP = 2200;
export const REVEAL_END_HOLD = 2600;

/** Client-side round-intro animation length (ms). Replaces the old, redundant
 *  "get ready" PROMPT phase — it shows the round number/type but NOT the prompt,
 *  so the question debuts on the answer screen. */
export const ROUND_INTRO_MS = 1800;

/** Every 3rd round is a share round: guess, guess, share, ... */
export const SHARE_EVERY = 3;

export const TIER_RANK: Record<Tier, number> = { light: 0, medium: 1, deep: 2 };

export const TIER_META: Record<
  Tier,
  { name: string; blurb: string; emoji: string }
> = {
  light: {
    name: "Light",
    blurb: "Warm-ups. Easy to guess, easy to laugh at.",
    emoji: "☀️",
  },
  medium: {
    name: "Medium",
    blurb: "A little more personal, once the room is warm.",
    emoji: "\u{1F31F}",
  },
  deep: {
    name: "Deep",
    blurb: "Share rounds only. Never guessed, never scored.",
    emoji: "\u{1F30A}",
  },
};

/** Room code alphabet — no I/O to avoid confusion when read aloud. */
export const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";
export const CODE_LENGTH = 4;
