# Guess Who Said It 🎭

A browser party game for office teams. Everyone answers the same prompt
**anonymously**, the answers get shuffled, and you guess who said what. Two guess
rounds, then one no-pressure "share" round — a coffee-break bonding game where the
content is the players themselves.

- **No skill required**, ~3–4 minutes a round, plays great on phones.
- **No game server** — realtime is coordinated peer-to-peer over [Ably](https://ably.com),
  with one player acting as host (and automatic host migration if they drop).
- **Deterministic, inspectable scoring.** No AI judges anything.

## Quick start

```bash
npm install
cp .env.example .env.local     # then paste your Ably API key
npm run dev                    # http://localhost:3000
```

Open the app in a few tabs (or share the room code with your team), create a
room, and play.

### Ably key

The app needs an Ably API key (the free tier is plenty for a prototype). It's used
**server-side only** — the browser fetches short-lived tokens from
`/api/ably-token`, so the key never ships to clients. Put it in `.env.local`:

```
ABLY_API_KEY=your_ably_key_here
```

## How a round works

1. Everyone sees the same prompt and types a short answer, submitted anonymously.
2. Answers are shuffled and shown to the room.
3. Everyone matches each answer to a player.
4. Reveal, one card at a time.
5. **Scoring:** +2 for each player you correctly identify, +1 for every other
   player who failed to identify you. Plus two per-round awards — **Most
   Predictable** and **Biggest Mystery**.

**Share rounds** (every third round) skip guessing and scoring entirely, and
authorship is never revealed. **Skip tokens** (2 per player) and a private, whole-
room **intimacy dial** (light / medium / deep — the lowest pick wins) keep it safe.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Local dev server |
| `npm test` | Unit tests (the pure game core) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build` | Production build (typechecks + lints) |
| `npm run lint` | ESLint |

## Deploy on Vercel

1. Push this repo to GitHub/GitLab/Bitbucket and import it into Vercel.
2. Add the `ABLY_API_KEY` environment variable in the project settings.
3. Deploy. `/api/ably-token` runs as a serverless function; the rest is static.

## Project layout

```
app/            Next.js App Router — page shell + /api/ably-token
components/      UI (playful-pop): screens/ + ui/ primitives
lib/game/        Pure, unit-tested game logic (scoring, prompts, host election)
lib/net/         Ably transport + host state machine + the useRoom hook
legacy/          The original single-file vanilla-JS prototype (reference)
```

See [AGENTS.md](AGENTS.md) for the architecture in depth, the anonymity protocol,
and how to extend the game.

---

Nothing is persisted — answers live only in memory and the Ably channel for the
session. What's said in the room stays in the room.
