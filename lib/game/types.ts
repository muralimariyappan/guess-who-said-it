/**
 * Shared game types. These describe the data that flows over Ably and the
 * host-authoritative snapshot every client renders from. Nothing in here
 * depends on Ably or React — the game core is deliberately transport-agnostic
 * and UI-agnostic so it can be unit-tested in isolation.
 */

export type Tier = "light" | "medium" | "deep";

export type Prompt = {
  id: string;
  text: string;
  tier: Tier;
};

/** A "guess" round is scored; a "share" round is a no-guess, no-score breather. */
export type RoundType = "guess" | "share";

/**
 * The host-owned state machine. Note: there is intentionally no "PROMPT" phase —
 * the round intro is a client-side animation, so the prompt only ever appears
 * once (on the ANSWER screen).
 */
export type Phase =
  | "LOBBY"
  | "TIER_PICK"
  | "ANSWER"
  | "GUESS"
  | "REVEAL"
  | "SCORES"
  | "END";

/** One anonymous answer. `secret` is a random id; the author is unknown until reveal. */
export type Answer = {
  secret: string;
  text: string;
  skipped: boolean;
};

/** secret -> guessed author clientId */
export type GuessMap = Record<string, string>;

/** secret -> revealed author clientId */
export type RevealMap = Record<string, string>;

/** Per-author guessability, used to compute awards. */
export type AuthorStat = {
  correct: number;
  total: number;
  pct: number;
};

export type AwardEntry = {
  id: string;
  pct: number;
};

export type Awards = {
  mostPredictable: AwardEntry | null;
  biggestMystery: AwardEntry | null;
  stats: Record<string, AuthorStat>;
};

/** The full snapshot the host publishes; every client renders from this. */
export type GameState = {
  /** Monotonic version — clients refuse to apply an older snapshot, which keeps
   *  state from regressing when messages arrive out of order or are echoed late. */
  version: number;
  phase: Phase;
  round: number;
  roundType: RoundType | null;
  hostClientId: string;
  roomTier: Tier | null;
  prompt: Prompt | null;
  roster: string[]; // clientIds locked into the current round
  names: Record<string, string>; // clientId -> display name (survives leaves)
  answers: Answer[]; // shuffled, present during GUESS/REVEAL
  answerCount: number;
  guessCount: number;
  reveals: RevealMap; // secret -> authorClientId (guess rounds only)
  revealIndex: number; // how many cards have flipped (paced reveal)
  scores: Record<string, number>; // cumulative
  roundScores: Record<string, number> | null;
  roundAwards: Awards | null;
  playedPromptIds: string[];
  deadline: number; // epoch ms for the current timer, or 0
  tierCount: number; // how many private tier picks are in
};

/** A presence member on the identity connection. */
export type PresenceMember = {
  clientId: string;
  name: string;
  timestamp: number;
};

/** Messages exchanged over the single room channel. */
export type AnswerMsg = { secret: string; text: string; skipped: boolean };
export type GuessMsg = { guesses: GuessMap };
export type TierMsg = { tier: Tier };
/** Reveal carries authorship (null if the player passed) AND their guesses,
 *  so every client assembles the same map and scores identically. */
export type RevealMsg = {
  clientId: string;
  secret: string | null;
  guesses: GuessMap;
};

export type ChannelEvent = "state" | "answer" | "guess" | "reveal" | "tier";
