import type { Answer, AuthorStat, Awards, GuessMap, RevealMap } from "./types";

export type ScoreResult = {
  roundScores: Record<string, number>;
  awards: Awards;
};

/**
 * Deterministic, inspectable scoring — no model, no opinions.
 *
 *   +2 for each player you correctly identify.
 *   +1 for every OTHER player who failed to identify you.
 *
 * Skipped ("passed") answers are excluded in both directions: the skipper earns
 * no +1s, and nobody earns +2 for "identifying" a pass.
 *
 * @param answers   the round's answers (shuffled; may include skips)
 * @param reveals   secret -> authorClientId, assembled from reveal messages
 * @param guessesBy voterClientId -> (secret -> guessedClientId)
 * @param roster    clientIds that were in the round
 */
export function computeScores(
  answers: Answer[],
  reveals: RevealMap,
  guessesBy: Record<string, GuessMap>,
  roster: string[],
): ScoreResult {
  // Only answers with a revealed author count (excludes passes + no-shows).
  const real = answers.filter((a) => !a.skipped && reveals[a.secret]);
  const authorOf: RevealMap = {};
  for (const a of real) authorOf[a.secret] = reveals[a.secret];

  const voters = Object.keys(guessesBy);
  const roundScores: Record<string, number> = {};
  for (const c of roster) roundScores[c] = 0;
  const bump = (c: string, n: number) => {
    roundScores[c] = (roundScores[c] || 0) + n;
  };

  // Rule 1: +2 per correct identification.
  for (const v of voters) {
    const g = guessesBy[v] || {};
    let correct = 0;
    for (const a of real) {
      if (g[a.secret] && g[a.secret] === authorOf[a.secret]) correct++;
    }
    bump(v, 2 * correct);
  }

  // Rule 2: +1 per OTHER player who failed to identify you (+ award stats).
  const stats: Record<string, AuthorStat> = {};
  for (const a of real) {
    const author = authorOf[a.secret];
    let correctId = 0;
    let total = 0;
    for (const v of voters) {
      if (v === author) continue; // you never score yourself
      total++;
      if ((guessesBy[v] || {})[a.secret] === author) correctId++;
      else bump(author, 1);
    }
    stats[author] = { correct: correctId, total, pct: total ? correctId / total : 0 };
  }

  // Awards: Most Predictable (highest % identified), Biggest Mystery (lowest %).
  // Only rank authors who were actually guessed on — pct is meaningless otherwise.
  const awards: Awards = { mostPredictable: null, biggestMystery: null, stats };
  const authors = Object.keys(stats).filter((a) => stats[a].total > 0);
  if (authors.length) {
    const sorted = authors.slice().sort((x, y) => stats[y].pct - stats[x].pct);
    awards.mostPredictable = { id: sorted[0], pct: stats[sorted[0]].pct };
    if (authors.length > 1) {
      const last = sorted[sorted.length - 1];
      awards.biggestMystery = { id: last, pct: stats[last].pct };
    }
  }

  return { roundScores, awards };
}
