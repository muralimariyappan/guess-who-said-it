/** Bright, distinct blob colors. Each player gets a stable one from their id. */
export const PLAYER_COLORS = [
  "#ff6b6b", // coral
  "#7c5cff", // grape
  "#26c6a3", // mint
  "#ffb020", // amber
  "#46b7ff", // sky
  "#ff8fb1", // bubble
  "#a3d139", // lime
  "#ff9f45", // orange
  "#b06cff", // violet
  "#00c2cb", // teal
  "#f76d9b", // rose
  "#5ad1a0", // spring
];

export function colorFor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return PLAYER_COLORS[h % PLAYER_COLORS.length];
}
