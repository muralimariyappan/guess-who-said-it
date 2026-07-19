"use client";

import { useEffect, useState } from "react";

export function Timer({ deadline, totalSecs }: { deadline: number; totalSecs: number }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  if (!deadline) return null;
  const remaining = Math.max(0, Math.ceil((deadline - now) / 1000));
  const pct = Math.max(0, Math.min(100, ((deadline - now) / 1000 / totalSecs) * 100));
  const low = remaining <= 10;

  return (
    <div className="mt-5">
      <div className="chunky-sm h-4 overflow-hidden bg-white p-0">
        <div
          className={`h-full rounded-r-full transition-[width] duration-300 ease-linear ${low ? "bg-coral" : "bg-mint"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-1.5 flex items-center justify-between text-sm font-bold text-ink/50">
        <span>time left</span>
        <span className={low ? "text-coral" : ""}>{remaining}s</span>
      </div>
    </div>
  );
}
