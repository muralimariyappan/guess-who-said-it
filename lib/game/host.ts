import type { PresenceMember } from "./types";

/**
 * The host is simply the member with the earliest presence timestamp
 * (clientId breaks ties). This unifies room creation and host migration into
 * one deterministic rule: the creator is naturally earliest, and when they
 * leave, the next-earliest promotes itself — every client computes the same
 * winner with no election messages.
 */
export function electHost(members: PresenceMember[]): string | null {
  if (!members.length) return null;
  return members
    .slice()
    .sort(
      (a, b) =>
        a.timestamp - b.timestamp || (a.clientId < b.clientId ? -1 : 1),
    )[0].clientId;
}
