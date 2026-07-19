import { describe, expect, it } from "vitest";
import { PROMPTS, getNextPrompt, roomTierFromPicks } from "../prompts";

const rng0 = () => 0; // deterministic: always the first of the pool
const lightIds = PROMPTS.filter((p) => p.tier === "light").map((p) => p.id);

describe("getNextPrompt — cadence", () => {
  it("runs two guess rounds, then a share round", () => {
    const at = (round: number) =>
      getNextPrompt({ round, roomTier: "deep", playedPromptIds: [] }, rng0)!.roundType;
    expect(at(0)).toBe("guess"); // round 1
    expect(at(1)).toBe("guess"); // round 2
    expect(at(2)).toBe("share"); // round 3
    expect(at(5)).toBe("share"); // round 6
  });
});

describe("getNextPrompt — tier rules", () => {
  it("never uses deep prompts in a guess round", () => {
    for (let i = 0; i < 30; i++) {
      const pick = getNextPrompt(
        { round: 0, roomTier: "deep", playedPromptIds: [] },
        Math.random,
      )!;
      expect(pick.prompt.tier).not.toBe("deep");
    }
  });

  it("uses deep prompts in a share round when the room allows it", () => {
    const pick = getNextPrompt({ round: 2, roomTier: "deep", playedPromptIds: [] }, rng0)!;
    expect(pick.roundType).toBe("share");
    expect(pick.prompt.tier).toBe("deep");
  });

  it("respects a lower cap and falls back for share rounds", () => {
    const guess = getNextPrompt({ round: 0, roomTier: "light", playedPromptIds: [] }, rng0)!;
    expect(guess.prompt.tier).toBe("light");

    const share = getNextPrompt({ round: 2, roomTier: "light", playedPromptIds: [] }, rng0)!;
    expect(share.roundType).toBe("share");
    expect(share.prompt.tier).toBe("light"); // deepest allowed
  });

  it("does not repeat a played prompt until the pool is exhausted", () => {
    const played = lightIds.slice(0, lightIds.length - 1);
    const pick = getNextPrompt({ round: 0, roomTier: "light", playedPromptIds: played }, rng0)!;
    expect(pick.prompt.id).toBe(lightIds[lightIds.length - 1]);
  });

  it("recycles when every eligible prompt has been played", () => {
    const pick = getNextPrompt({ round: 0, roomTier: "light", playedPromptIds: lightIds }, rng0);
    expect(pick).not.toBeNull();
    expect(pick!.prompt.tier).toBe("light");
  });
});

describe("prompt bank integrity", () => {
  it("has unique ids", () => {
    const ids = PROMPTS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("keeps every prompt reasonably short", () => {
    for (const p of PROMPTS) expect(p.text.length).toBeLessThanOrEqual(95);
  });
});

describe("roomTierFromPicks — lowest pick wins", () => {
  it("takes the minimum tier", () => {
    expect(roomTierFromPicks(["deep", "medium", "light"])).toBe("light");
    expect(roomTierFromPicks(["deep", "deep"])).toBe("deep");
    expect(roomTierFromPicks(["medium", "deep"])).toBe("medium");
  });
  it("defaults to light with no picks", () => {
    expect(roomTierFromPicks([])).toBe("light");
  });
});
