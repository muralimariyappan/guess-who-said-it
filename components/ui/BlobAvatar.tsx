import { colorFor } from "./colors";

export type Mood = "idle" | "happy" | "think" | "party" | "shush" | "sad";

const BODY =
  "M50 5C73 5 93 22 93 48C93 74 76 95 50 95C24 95 7 74 7 48C7 22 27 5 50 5Z";

/** A cute cartoon blob character. Color is derived from the player's id so each
 *  person is visually stable across the whole game. */
export function BlobAvatar({
  id,
  mood = "idle",
  size = 64,
  wiggle = false,
  className = "",
}: {
  id: string;
  mood?: Mood;
  size?: number;
  wiggle?: boolean;
  className?: string;
}) {
  const color = colorFor(id);
  const eyeY = mood === "think" ? 45 : 47;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`${wiggle ? "wiggle" : ""} ${className}`}
      style={{ overflow: "visible" }}
      role="img"
      aria-label="player avatar"
    >
      <path d={BODY} fill={color} stroke="#2a2436" strokeWidth={4} strokeLinejoin="round" />
      {/* cheeks */}
      <ellipse cx="30" cy="60" rx="7" ry="5" fill="#ff8fb1" opacity="0.55" />
      <ellipse cx="70" cy="60" rx="7" ry="5" fill="#ff8fb1" opacity="0.55" />

      {/* eyebrows for "think" */}
      {mood === "think" && (
        <>
          <path d="M28 34 L44 31" stroke="#2a2436" strokeWidth={3.5} strokeLinecap="round" />
          <path d="M56 31 L72 34" stroke="#2a2436" strokeWidth={3.5} strokeLinecap="round" />
        </>
      )}

      {/* eyes */}
      {mood === "happy" || mood === "party" ? (
        // happy closed-arc eyes ^ ^
        <>
          <path d={`M24 ${eyeY} q9 -11 18 0`} stroke="#2a2436" strokeWidth={4} fill="none" strokeLinecap="round" />
          <path d={`M58 ${eyeY} q9 -11 18 0`} stroke="#2a2436" strokeWidth={4} fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="34" cy={eyeY} r="8" fill="#fffdfa" stroke="#2a2436" strokeWidth={3} />
          <circle cx="66" cy={eyeY} r="8" fill="#fffdfa" stroke="#2a2436" strokeWidth={3} />
          <circle cx={mood === "shush" ? 34 : 35} cy={eyeY + 1} r="3.6" fill="#2a2436" />
          <circle cx={mood === "shush" ? 66 : 67} cy={eyeY + 1} r="3.6" fill="#2a2436" />
        </>
      )}

      {/* mouth */}
      {mood === "party" && (
        <path d="M38 66 q12 16 24 0 q-12 6 -24 0Z" fill="#2a2436" />
      )}
      {mood === "happy" && (
        <path d="M38 66 q12 12 24 0" stroke="#2a2436" strokeWidth={4} fill="none" strokeLinecap="round" />
      )}
      {mood === "idle" && (
        <path d="M40 67 q10 7 20 0" stroke="#2a2436" strokeWidth={4} fill="none" strokeLinecap="round" />
      )}
      {mood === "think" && (
        <circle cx="50" cy="69" r="4" fill="none" stroke="#2a2436" strokeWidth={3.5} />
      )}
      {mood === "shush" && (
        <>
          <ellipse cx="50" cy="69" rx="4" ry="5" fill="#2a2436" />
          <path d="M50 58 L50 80" stroke="#fffdfa" strokeWidth={3} strokeLinecap="round" opacity="0.9" />
        </>
      )}
      {mood === "sad" && (
        <path d="M40 71 q10 -7 20 0" stroke="#2a2436" strokeWidth={4} fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
}
