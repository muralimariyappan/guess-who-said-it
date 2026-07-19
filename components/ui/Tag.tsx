type TagKind = "light" | "medium" | "deep" | "guess" | "share";

const KINDS: Record<TagKind, string> = {
  light: "bg-sky/20 text-sky",
  medium: "bg-grape/20 text-grape",
  deep: "bg-coral/20 text-coral",
  guess: "bg-grape/20 text-grape",
  share: "bg-mint/20 text-mint",
};

export function Tag({ kind, children }: { kind: TagKind; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wide ${KINDS[kind]}`}
    >
      {children}
    </span>
  );
}

export function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="chunky-sm inline-flex items-center gap-1.5 bg-white px-3 py-1 text-sm font-bold">
      {children}
    </span>
  );
}
