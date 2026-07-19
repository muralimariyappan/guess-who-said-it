import type { GameState, Prompt, RoundType, Tier } from "./types";
import { SHARE_EVERY, TIER_RANK } from "./config";

/**
 * The v1 prompt bank. Curated for inclusivity (no assumptions about marriage,
 * kids, alcohol, religion, wealth, or ability) and for tier fit:
 *  - light  → concrete + distinctive, so answers are fun to GUESS
 *  - medium → more personal but still safe and guessable
 *  - deep   → reflective and warm (share rounds only, never guessed/scored)
 */
export const PROMPTS: Prompt[] = [
  // light — warm-up, high guessability
  { id: "l1", tier: "light", text: "What did you do last Saturday?" },
  { id: "l2", tier: "light", text: "What's in your fridge right now that shouldn't be?" },
  { id: "l3", tier: "light", text: "Last thing you googled that wasn't work" },
  { id: "l4", tier: "light", text: "The weirdest job or gig you've ever had" },
  { id: "l5", tier: "light", text: "What's your go-to karaoke or shower song?" },
  { id: "l6", tier: "light", text: "The last photo you took on your phone — what is it?" },
  { id: "l7", tier: "light", text: "A snack you could happily eat every single day" },
  { id: "l8", tier: "light", text: "Your most-used emoji" },
  { id: "l9", tier: "light", text: "The show or movie you rewatch for comfort" },
  { id: "l10", tier: "light", text: "A small thing that instantly makes your day better" },
  { id: "l11", tier: "light", text: "What did you want to be when you were a kid?" },
  { id: "l12", tier: "light", text: "The oldest thing you still own and actually use" },
  { id: "l13", tier: "light", text: "Your most controversial food opinion" },
  { id: "l14", tier: "light", text: "Something near you right now that isn't work stuff" },
  { id: "l15", tier: "light", text: "The last thing that made you laugh out loud" },
  { id: "l16", tier: "light", text: "A free hour just appeared — how do you spend it?" },

  // medium — once the room is warm
  { id: "m1", tier: "medium", text: "A hobby nobody here knows you have" },
  { id: "m2", tier: "medium", text: "What did 18-year-old you think you'd be doing now?" },
  { id: "m3", tier: "medium", text: "Something you're a little obsessed with right now" },
  { id: "m4", tier: "medium", text: "The compliment you get most often" },
  { id: "m5", tier: "medium", text: "A skill you have that never comes up at work" },
  { id: "m6", tier: "medium", text: "Someone (famous or not) you'd love to share a meal with" },
  { id: "m7", tier: "medium", text: "What's a place that feels like home to you?" },
  { id: "m8", tier: "medium", text: "The best piece of advice you've ever gotten" },
  { id: "m9", tier: "medium", text: "Something you've changed your mind about over the years" },
  { id: "m10", tier: "medium", text: "A book, show, or song that has stuck with you" },
  { id: "m11", tier: "medium", text: "A topic you could give a 20-minute talk on with zero prep" },
  { id: "m12", tier: "medium", text: "A small risk you're really glad you took" },
  { id: "m13", tier: "medium", text: "Something you've gotten much better at over time" },
  { id: "m14", tier: "medium", text: "What would you do with an unexpected free week?" },

  // deep — share rounds only, never guessed or scored
  { id: "d1", tier: "deep", text: "Something you got completely wrong about someone" },
  { id: "d2", tier: "deep", text: "A mistake that ended up teaching you the most" },
  { id: "d3", tier: "deep", text: "What would you tell your younger self?" },
  { id: "d4", tier: "deep", text: "A person who changed the direction of your life" },
  { id: "d5", tier: "deep", text: "Something you're proud of that you rarely talk about" },
  { id: "d6", tier: "deep", text: "When did you last surprise yourself?" },
  { id: "d7", tier: "deep", text: "What does a good day look like for you now vs a few years ago?" },
  { id: "d8", tier: "deep", text: "A value you hold now that you didn't used to" },
  { id: "d9", tier: "deep", text: "Something you're still figuring out" },
  { id: "d10", tier: "deep", text: "Who are you grateful for right now, and why?" },
  { id: "d11", tier: "deep", text: "What helps you get through a hard week?" },
  { id: "d12", tier: "deep", text: "What's something you'd love to be remembered for?" },
];

export type PromptPick = { prompt: Prompt; roundType: RoundType };

/**
 * The single seam where an AI generator would later slot in. Given the current
 * room state it decides the next round's type (cadence: two guess rounds, then
 * one share round) and picks an unplayed prompt of an allowed tier.
 *
 * `rng` is injectable so the pick is deterministic in tests.
 * Returns `null` only if the bank has no prompt at all for the tier (never, in
 * practice, because pools recycle when exhausted).
 */
export function getNextPrompt(
  state: Pick<GameState, "round" | "roomTier" | "playedPromptIds">,
  rng: () => number = Math.random,
  bank: Prompt[] = PROMPTS,
): PromptPick | null {
  const nextRound = (state.round || 0) + 1;
  const isShare = nextRound % SHARE_EVERY === 0;
  const capRank = TIER_RANK[state.roomTier || "medium"];
  const played = new Set(state.playedPromptIds || []);

  if (isShare) {
    // Share rounds prefer the deepest tier the room allows; if the dial is below
    // 'deep', they fall back to the room's max tier — still a no-score breather.
    let pool = bank.filter((p) => TIER_RANK[p.tier] <= capRank && !played.has(p.id));
    if (!pool.length) pool = bank.filter((p) => TIER_RANK[p.tier] <= capRank); // recycle
    if (!pool.length) return null;
    const maxRank = Math.max(...pool.map((p) => TIER_RANK[p.tier]));
    pool = pool.filter((p) => TIER_RANK[p.tier] === maxRank);
    return { prompt: pickFrom(pool, rng), roundType: "share" };
  }

  // Guess rounds use light/medium only (deep is share-only), capped by the dial.
  let pool = bank.filter(
    (p) => p.tier !== "deep" && TIER_RANK[p.tier] <= capRank && !played.has(p.id),
  );
  if (!pool.length) {
    pool = bank.filter((p) => p.tier !== "deep" && TIER_RANK[p.tier] <= capRank); // recycle
  }
  if (!pool.length) return null;
  return { prompt: pickFrom(pool, rng), roundType: "guess" };
}

function pickFrom(pool: Prompt[], rng: () => number): Prompt {
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

/** Lowest pick wins — one person can quietly keep the room out of deep water. */
export function roomTierFromPicks(picks: Tier[]): Tier {
  if (!picks.length) return "light";
  const minRank = Math.min(...picks.map((t) => TIER_RANK[t]));
  return (Object.keys(TIER_RANK) as Tier[]).find((t) => TIER_RANK[t] === minRank)!;
}
