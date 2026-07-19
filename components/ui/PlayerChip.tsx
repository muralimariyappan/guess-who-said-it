import { BlobAvatar, type Mood } from "./BlobAvatar";

export function PlayerChip({
  id,
  name,
  mood = "idle",
  note,
  size = 34,
}: {
  id: string;
  name: string;
  mood?: Mood;
  note?: string;
  size?: number;
}) {
  return (
    <span className="chunky-sm inline-flex items-center gap-2 bg-white py-1 pr-3 pl-1.5">
      <BlobAvatar id={id} mood={mood} size={size} />
      <span className="font-bold text-ink">{name}</span>
      {note && <span className="text-sm font-semibold text-ink/45">· {note}</span>}
    </span>
  );
}
