import type { GameState, RoundType } from "./types";
import { SHARE_EVERY } from "./config";

/** Every SHARE_EVERY-th round is a share round (guess, guess, share, ...). */
export function isShareRound(round: number): boolean {
  return round % SHARE_EVERY === 0;
}

/** Share rounds skip the guess phase entirely. */
export function skipsGuess(roundType: RoundType | null): boolean {
  return roundType === "share";
}

/** A blank lobby snapshot, used before the host has published anything real. */
export function createLobbyState(hostClientId: string): GameState {
  return {
    version: 0,
    phase: "LOBBY",
    round: 0,
    roundType: null,
    hostClientId,
    roomTier: null,
    prompt: null,
    roster: [],
    names: {},
    answers: [],
    answerCount: 0,
    guessCount: 0,
    reveals: {},
    revealIndex: 0,
    scores: {},
    roundScores: null,
    roundAwards: null,
    playedPromptIds: [],
    deadline: 0,
    tierCount: 0,
  };
}

/**
 * Whether a client with `clientId` is a participant in the current round.
 * Late joiners aren't in the roster, so they wait out the round in a spectator
 * view and are folded into the next one.
 */
export function inRound(state: GameState | null, clientId: string): boolean {
  return !!state?.roster?.includes(clientId);
}

/** Build unique, disambiguated display labels (two "Alex"es become "Alex (1)" / "(2)"). */
export function displayLabels(names: Record<string, string>): Record<string, string> {
  const byName: Record<string, string[]> = {};
  for (const id of Object.keys(names).sort()) {
    const n = names[id];
    (byName[n] ||= []).push(id);
  }
  const labels: Record<string, string> = {};
  for (const [n, ids] of Object.entries(byName)) {
    ids.forEach((id, i) => {
      labels[id] = ids.length > 1 ? `${n} (${i + 1})` : n;
    });
  }
  return labels;
}
