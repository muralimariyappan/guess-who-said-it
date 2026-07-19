import { describe, expect, it } from "vitest";
import {
  createLobbyState,
  displayLabels,
  inRound,
  isShareRound,
  skipsGuess,
} from "../machine";

describe("machine helpers", () => {
  it("marks every third round as a share round", () => {
    expect(isShareRound(1)).toBe(false);
    expect(isShareRound(2)).toBe(false);
    expect(isShareRound(3)).toBe(true);
    expect(isShareRound(6)).toBe(true);
  });

  it("share rounds skip the guess phase", () => {
    expect(skipsGuess("share")).toBe(true);
    expect(skipsGuess("guess")).toBe(false);
    expect(skipsGuess(null)).toBe(false);
  });

  it("disambiguates duplicate display names", () => {
    const labels = displayLabels({ a1: "Alex", a2: "Alex", b1: "Bob" });
    expect(labels.b1).toBe("Bob");
    expect(new Set([labels.a1, labels.a2])).toEqual(new Set(["Alex (1)", "Alex (2)"]));
  });

  it("knows who is in the current round", () => {
    const s = createLobbyState("host");
    expect(inRound(s, "x")).toBe(false);
    s.roster = ["x", "y"];
    expect(inRound(s, "x")).toBe(true);
    expect(inRound(s, "z")).toBe(false);
    expect(inRound(null, "x")).toBe(false);
  });
});
