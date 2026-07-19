import { CODE_ALPHABET, CODE_LENGTH } from "./config";

/**
 * Browser-side id helpers (use the Web Crypto API). Kept out of the pure modules
 * so those stay deterministic and unit-testable.
 */

function randomBytes(n: number): Uint8Array {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return a;
}

/** Anonymous answer id. crypto.randomUUID needs a secure context; fall back if absent. */
export function genSecret(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return [...randomBytes(16)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

function rand4(): string {
  return [...randomBytes(3)].map((x) => x.toString(36)).join("").slice(0, 4);
}

/** 4 uppercase letters, no I/O so it's unambiguous when read aloud. */
export function makeRoomCode(): string {
  const b = randomBytes(CODE_LENGTH);
  return [...b].map((x) => CODE_ALPHABET[x % CODE_ALPHABET.length]).join("");
}

/**
 * clientId must be unique so two players with the same name don't collide in
 * presence/reveal. The human-readable name lives in presence data; this is just
 * a stable per-connection id.
 */
export function makeClientId(name: string): string {
  const slug =
    (name || "").trim().replace(/[^a-zA-Z0-9]/g, "").slice(0, 12) || "player";
  return `${slug}-${rand4()}`;
}
