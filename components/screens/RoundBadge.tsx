import { Pill, Tag } from "@/components/ui/Tag";
import { TIER_META } from "@/lib/game/config";
import type { GameState } from "@/lib/game/types";

export function RoundBadge({ state }: { state: GameState }) {
  if (!state.round) return null;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <Pill>Round {state.round}</Pill>
      <Tag kind={state.roundType === "share" ? "share" : "guess"}>
        {state.roundType === "share" ? "Share round" : "Guess round"}
      </Tag>
      {state.prompt && <Tag kind={state.prompt.tier}>{TIER_META[state.prompt.tier].name}</Tag>}
    </div>
  );
}
