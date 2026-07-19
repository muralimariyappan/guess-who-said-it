<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# AGENTS.md

Guidance for humans and AI agents working in this repo. Read this before making
changes — it explains the architecture, where the seams are, and the invariants
that keep the game correct.

## What this is

**Guess Who Said It** — a browser party game for office teams. Everyone answers
the same prompt anonymously; answers are shuffled; players guess who wrote each
one; reveal + scoring. Some rounds are "share" rounds: no guessing, no scoring,
authorship never revealed — a bonding breather.

There is **no game server**. Realtime state is coordinated peer-to-peer over a
single [Ably](https://ably.com) channel, with one client acting as host.

## Stack

- **Next.js 16 (App Router) + React 19 + TypeScript**, deployed on Vercel.
- **Tailwind CSS v4** for styling (playful-pop theme in `app/globals.css`).
- **Motion** (`motion/react`) for animation; **canvas-confetti** for celebrations.
- **Ably v2** for realtime. The API key stays server-side; the browser gets
  short-lived tokens from `app/api/ably-token/route.ts`.
- **Vitest** for unit tests (the pure game core).

## Architecture — three layers, strictly separated

The single most important rule: **keep game logic, transport, and UI apart.**
This is what makes the game testable and refactorable.

```
lib/game/      PURE logic. No Ably, no React, no DOM. Deterministic + unit-tested.
lib/net/       TRANSPORT. Ably wiring + host state machine. Bridges game <-> React.
components/    UI. Renders a snapshot; calls actions. Knows nothing about Ably.
app/           Next.js routes: the page shell + the token endpoint.
```

### `lib/game/` — the pure core (test everything here)

| File | Responsibility |
|---|---|
| `types.ts` | All shared types (`GameState`, `Answer`, `Awards`, messages…). |
| `config.ts` | Timers, tiers, prompt cadence, palette-independent constants. |
| `prompts.ts` | The prompt bank + `getNextPrompt()` — **the AI-generator seam**. |
| `scoring.ts` | `computeScores()` — deterministic, inspectable, unit-tested. |
| `host.ts` | `electHost()` — earliest presence timestamp wins. |
| `machine.ts` | Phase helpers + `createLobbyState()` + `displayLabels()`. |
| `rng.ts` | `shuffle()` with an injectable RNG (deterministic in tests). |
| `ids.ts` | Browser id/code generators (Web Crypto). Not pure — kept isolated. |

Every function here is pure (randomness is injected), so tests never touch the
network. If you add logic, add it here and test it — don't bury it in the engine
or a component.

### `lib/net/` — the transport + host authority

- `roomEngine.ts` — `RoomEngine`, a framework-agnostic class that owns the two
  Ably connections, presence, the host state machine, message collection, timers,
  and reveal pacing. It emits an immutable `RoomSnapshot` via a callback.
- `useRoom.ts` — a thin React hook that mounts a `RoomEngine` and streams its
  snapshot into state, exposing a stable `actions` facade.

### `components/` — the UI

- `screens/RoomScreen.tsx` switches on `snapshot.state.phase`.
- `screens/*` are one file per phase; `ui/*` are primitives (`BlobAvatar`,
  `Button`, `Timer`, confetti…). Components receive `snap` + `actions` and never
  import `roomEngine` directly (use the `useRoom` types).

## The anonymity protocol (do not break this)

Each player opens **two** Ably connections:

1. **Identity** (`clientId` set) — presence + `state` + `reveal` messages.
2. **Anonymous** (no `clientId`) — `answer`, `guess`, `tier` messages carry **no
   sender identity in the envelope**, so no client (including the host) can tell
   who wrote what.

Flow: answers are published anonymously with a random `secret`; at REVEAL each
player publishes `{ secret, clientId, guesses }` on their **identity** connection
so everyone assembles the same `secret -> author` map and scores identically.
Share rounds simply never publish the reveal — the map is never assembled.

A player could lie about their secret at reveal. Accepted for an office game;
v1 has no commit-reveal hashing (noted in `roomEngine.ts`).

## Host authority & migration

- Host = member with the **earliest presence timestamp** (`electHost`). This
  unifies room creation and migration: the creator is naturally earliest, and if
  they drop, the next-earliest promotes itself. Every client computes the same
  winner — no election messages.
- Every client collects answers/guesses/reveals as they arrive, so a promoted
  host already has the data to finish the round.
- **State is versioned.** `GameState.version` increments on every `hostSet`;
  clients ignore any snapshot older than the one they hold (`applyState`). This
  keeps state monotonic despite out-of-order or echoed messages. If you add a new
  host transition, route it through `hostSet` so the version bumps.

## State machine

```
LOBBY -> TIER_PICK -> ANSWER -> [GUESS] -> REVEAL -> SCORES -> (next round | END)
```

- There is **no PROMPT phase** — the round intro is a client-side animation
  (`RoundIntro`) that shows the round number/type but *not* the prompt, so the
  question first appears on the answer screen.
- `GUESS` is skipped on share rounds. `ANSWER` = 90s, `GUESS` = 60s (backstops;
  rounds also auto-advance when everyone acts, and the host has manual buttons).

## Common tasks

```bash
npm run dev        # local dev at http://localhost:3000
npm test           # vitest (the pure core)
npm run typecheck  # tsc --noEmit
npm run build      # production build (also typechecks + lints)
npm run lint
```

- **Add/curate prompts:** edit `PROMPTS` in `lib/game/prompts.ts`. Keep tiers
  inclusive (no assumptions about marriage, kids, alcohol, religion, wealth).
- **Swap in AI-generated prompts:** implement inside `getNextPrompt()` — it's the
  only place prompt selection happens.
- **Change scoring:** edit `computeScores()` and update `scoring.test.ts`. Scores
  must stay deterministic and inspectable — never model-scored.
- **Restyle:** the theme lives in `app/globals.css` (`@theme` tokens + `.chunky`
  helpers) and `components/ui/colors.ts` (blob palette).

## Testing notes

- Unit tests cover scoring, prompt cadence/tiers, host election, and machine
  helpers. Add a test for any logic change in `lib/game/`.
- For manual end-to-end testing in dev, `window.__engine` exposes the live
  `RoomEngine` (dev-only; tree-shaken from production). Drive a fast round from
  the console with `__engine.startTierPick()`, `.submitAnswer()`, etc.
- Real multi-tab play is the ultimate check: open several tabs, play a light
  guess -> medium guess -> deep share sequence, and close the host tab mid-round
  to confirm migration.

## Deploy (Vercel)

1. Push to a Git repo connected to Vercel.
2. Set `ABLY_API_KEY` in Project -> Settings -> Environment Variables.
3. Deploy. The token endpoint (`/api/ably-token`) is a Node serverless function;
   everything else is static/client.

## Out of scope for v1 (Phase-2 backlog)

Adaptive escalation, prompt-quality scoring, an AI impostor answer, callback
prompts, team-flavored packs, post-round AI roast. All of these hang off the
`getNextPrompt()` seam and the existing scoring — none require a server.

## The prototype

The original single-file vanilla-JS prototype lives in `legacy/index.html` for
behavior reference. The Next.js app reproduces its logic (now unit-tested) with a
redesigned UI and server-side token auth.
