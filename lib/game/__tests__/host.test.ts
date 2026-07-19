import { describe, expect, it } from "vitest";
import { electHost } from "../host";
import type { PresenceMember } from "../types";

const m = (clientId: string, timestamp: number): PresenceMember => ({
  clientId,
  name: clientId,
  timestamp,
});

describe("electHost", () => {
  it("picks the earliest presence timestamp (the creator)", () => {
    expect(electHost([m("Bob", 200), m("Alex", 100), m("Cara", 300)])).toBe("Alex");
  });

  it("breaks ties deterministically by clientId", () => {
    expect(electHost([m("Bob", 100), m("Alex", 100)])).toBe("Alex");
  });

  it("migrates to the next-earliest member when the host leaves", () => {
    const room = [m("Alex", 100), m("Bob", 200), m("Cara", 300)];
    const afterAlexLeaves = room.filter((x) => x.clientId !== "Alex");
    expect(electHost(afterAlexLeaves)).toBe("Bob");
  });

  it("returns null for an empty room", () => {
    expect(electHost([])).toBeNull();
  });
});
