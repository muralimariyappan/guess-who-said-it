import { describe, expect, it } from "vitest";
import { computeScores } from "../scoring";
import type { Answer, GuessMap, RevealMap } from "../types";

const answers: Answer[] = [
  { secret: "sA", text: "Spotify", skipped: false },
  { secret: "sB", text: "Instagram", skipped: false },
  { secret: "sC", text: "Slack", skipped: false },
];
const reveals: RevealMap = { sA: "Alex", sB: "Bob", sC: "Cara" };
const roster = ["Alex", "Bob", "Cara"];

describe("computeScores", () => {
  it("matches the hand-verified asymmetric scenario", () => {
    // Alex & Bob identify the others correctly; Cara guesses everyone wrong.
    const guessesBy: Record<string, GuessMap> = {
      Alex: { sB: "Bob", sC: "Cara" },
      Bob: { sA: "Alex", sC: "Cara" },
      Cara: { sA: "Bob", sB: "Cara" },
    };
    const { roundScores, awards } = computeScores(answers, reveals, guessesBy, roster);

    // Alex: +4 (2 correct) +1 (Cara failed to ID Alex) = 5
    // Bob:  +4 (2 correct) +1 (Cara failed to ID Bob)  = 5
    // Cara: 0 correct, both others ID'd Cara            = 0
    expect(roundScores).toEqual({ Alex: 5, Bob: 5, Cara: 0 });

    // Cara was identified by everyone (100%); Alex/Bob only 50%.
    expect(awards.mostPredictable).toEqual({ id: "Cara", pct: 1 });
    expect(awards.biggestMystery?.pct).toBe(0.5);
    expect(awards.stats.Cara).toEqual({ correct: 2, total: 2, pct: 1 });
    expect(awards.stats.Alex).toEqual({ correct: 1, total: 2, pct: 0.5 });
  });

  it("excludes skipped answers in both directions", () => {
    const withSkip: Answer[] = [
      { secret: "sA", text: "Spotify", skipped: false },
      { secret: "sB", text: "", skipped: true }, // Bob passed
    ];
    // Bob passed, so his secret is never revealed as authored.
    const skipReveals: RevealMap = { sA: "Alex" };
    const guessesBy: Record<string, GuessMap> = {
      // Alex correctly IDs no one but shouldn't be able to "identify" a pass.
      Alex: { sB: "Bob" },
      // Bob wrongly guesses Alex's real answer.
      Bob: { sA: "Cara" },
    };
    const { roundScores } = computeScores(withSkip, skipReveals, guessesBy, ["Alex", "Bob"]);
    // Alex guessed a passed card → no +2. Bob failed to ID Alex → Alex +1.
    expect(roundScores.Alex).toBe(1);
    // Bob passed → earns no +1s, and his 1 wrong guess earns him nothing.
    expect(roundScores.Bob).toBe(0);
  });

  it("gives no rule-2 points when everyone identifies everyone", () => {
    const guessesBy: Record<string, GuessMap> = {
      Alex: { sB: "Bob", sC: "Cara" },
      Bob: { sA: "Alex", sC: "Cara" },
      Cara: { sA: "Alex", sB: "Bob" },
    };
    const { roundScores, awards } = computeScores(answers, reveals, guessesBy, roster);
    // Each guesser: 2 correct = +4. No one failed → no +1s.
    expect(roundScores).toEqual({ Alex: 4, Bob: 4, Cara: 4 });
    expect(awards.stats.Alex.pct).toBe(1);
  });

  it("handles nobody guessing (all zero, no awards) safely", () => {
    const { roundScores, awards } = computeScores(answers, reveals, {}, roster);
    expect(roundScores).toEqual({ Alex: 0, Bob: 0, Cara: 0 });
    expect(awards.mostPredictable).toBeNull();
    expect(awards.biggestMystery).toBeNull();
  });

  it("counts a self-guess correctly and never self-scores rule 2", () => {
    // Alex correctly guesses their own answer (+2). No one else guesses.
    const guessesBy: Record<string, GuessMap> = { Alex: { sA: "Alex" } };
    const { roundScores } = computeScores(answers, reveals, guessesBy, roster);
    expect(roundScores.Alex).toBe(2); // +2 for self-id, no self rule-2
  });
});
