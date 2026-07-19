import confetti from "canvas-confetti";

const CANDY = ["#ff6b6b", "#7c5cff", "#26c6a3", "#ffc93c", "#46b7ff", "#ff8fb1"];

/** A celebratory two-cannon burst — used when scores land. */
export function celebrate() {
  const base = { colors: CANDY, disableForReducedMotion: true };
  confetti({ ...base, particleCount: 70, spread: 65, angle: 60, origin: { x: 0, y: 0.7 } });
  confetti({ ...base, particleCount: 70, spread: 65, angle: 120, origin: { x: 1, y: 0.7 } });
  setTimeout(() => {
    confetti({ ...base, particleCount: 50, spread: 100, startVelocity: 35, origin: { x: 0.5, y: 0.4 } });
  }, 220);
}

/** A small pop near a point (0..1 coords) — used as each answer flips open. */
export function popAt(x: number, y: number) {
  confetti({
    colors: CANDY,
    particleCount: 22,
    spread: 55,
    startVelocity: 26,
    scalar: 0.85,
    disableForReducedMotion: true,
    origin: { x, y },
  });
}
