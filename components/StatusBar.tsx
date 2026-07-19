import type { RoomSnapshot } from "@/lib/net/useRoom";

export function StatusBar({ snap }: { snap: RoomSnapshot }) {
  const hostName = snap.currentHost ? snap.labels[snap.currentHost] ?? "—" : "—";
  return (
    <div className="mb-4 flex items-center justify-between gap-2 text-sm font-bold">
      <span className="chunky-sm inline-flex items-center gap-2 bg-white px-3 py-1">
        <span className="inline-block h-2.5 w-2.5 rounded-full bg-mint" />
        <span className="tracking-widest">{snap.roomCode}</span>
      </span>
      <span className="text-ink/50">
        {snap.members.length} in room · host: {hostName}
        {snap.isHost ? " (you)" : ""}
      </span>
    </div>
  );
}
