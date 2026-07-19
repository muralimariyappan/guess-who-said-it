import * as Ably from "ably";
import {
  ANSWER_SECS,
  GUESS_SECS,
  TIER_SECS,
  SKIP_TOKENS,
  REVEAL_INITIAL,
  REVEAL_STEP,
  REVEAL_END_HOLD,
} from "@/lib/game/config";
import type {
  Answer,
  GameState,
  GuessMap,
  PresenceMember,
  RevealMap,
  Tier,
} from "@/lib/game/types";
import { computeScores } from "@/lib/game/scoring";
import { electHost } from "@/lib/game/host";
import { getNextPrompt, roomTierFromPicks } from "@/lib/game/prompts";
import { createLobbyState, displayLabels, inRound } from "@/lib/game/machine";
import { shuffle } from "@/lib/game/rng";
import { genSecret, makeClientId } from "@/lib/game/ids";

const TOKEN_URL = "/api/ably-token";

export type LocalPlayerState = {
  skipTokens: number;
  tier: Tier | null;
  submittedTier: boolean;
  submittedAnswer: boolean;
  submittedGuess: boolean;
  myAnswer: { secret: string; skipped: boolean } | null;
  guessesDraft: GuessMap;
  draftAnswer: string;
};

export type RoomSnapshot = {
  status: "connecting" | "connected" | "error";
  error: string | null;
  roomCode: string;
  myClientId: string;
  currentHost: string | null;
  isHost: boolean;
  members: PresenceMember[];
  labels: Record<string, string>;
  state: GameState;
  local: LocalPlayerState;
};

/**
 * All the realtime + host-authority machinery, kept out of React. It ports the
 * behavior proven in the single-file prototype: two connections per player,
 * host = earliest presence (auto-migration), and every client assembling the
 * same scores locally. It calls `onChange` with an immutable-ish snapshot after
 * any change so a thin hook can render it.
 */
export class RoomEngine {
  readonly roomCode: string;
  readonly name: string;
  readonly myClientId: string;

  private identity!: Ably.Realtime;
  private anon!: Ably.Realtime;
  private idChannel!: Ably.RealtimeChannel;
  private anonChannel!: Ably.RealtimeChannel;

  private state: GameState;
  private presence: Record<string, PresenceMember> = {};
  private currentHost: string | null = null;
  private nameCache: Record<string, string> = {};

  private status: RoomSnapshot["status"] = "connecting";
  private error: string | null = null;

  private local: LocalPlayerState = {
    skipTokens: SKIP_TOKENS,
    tier: null,
    submittedTier: false,
    submittedAnswer: false,
    submittedGuess: false,
    myAnswer: null,
    guessesDraft: {},
    draftAnswer: "",
  };

  // Per-round working data — every client keeps these so any can become host.
  private collectedAnswers: Answer[] = [];
  private collectedSecrets = new Set<string>();
  private guessCountLocal = 0;
  private revealsAssembled: RevealMap = {};
  private guessesAssembled: Record<string, GuessMap> = {};
  private myRevealPublished = false;
  private tierCollected: Tier[] = [];

  private phaseTimer: ReturnType<typeof setTimeout> | null = null;
  private revealTimer: ReturnType<typeof setTimeout> | null = null;
  private pubTimer: ReturnType<typeof setTimeout> | null = null;
  private pubPending = false;
  private destroyed = false;

  constructor(
    opts: { roomCode: string; name: string },
    private onChange: (snap: RoomSnapshot) => void,
  ) {
    this.roomCode = opts.roomCode;
    this.name = opts.name;
    this.myClientId = makeClientId(opts.name);
    this.state = createLobbyState(this.myClientId);
  }

  // ---- lifecycle ----------------------------------------------------------

  async connect() {
    try {
      this.identity = new Ably.Realtime({
        authUrl: TOKEN_URL,
        authParams: { clientId: this.myClientId },
        clientId: this.myClientId,
        echoMessages: true,
      });
      this.anon = new Ably.Realtime({ authUrl: TOKEN_URL, echoMessages: true });

      await Promise.all([whenConnected(this.identity), whenConnected(this.anon)]);

      this.idChannel = this.identity.channels.get(`room:${this.roomCode}`);
      this.anonChannel = this.anon.channels.get(`room:${this.roomCode}`);

      await this.idChannel.subscribe(this.onMessage);
      this.idChannel.presence.subscribe(() => void this.refreshPresence());
      await this.idChannel.presence.enter({ name: this.name });
      await this.refreshPresence();

      this.status = "connected";
      this.emit();
      if (this.isHost()) this.publishState(true);
    } catch (e) {
      this.status = "error";
      this.error = e instanceof Error ? e.message : String(e);
      this.emit();
    }
  }

  destroy() {
    this.destroyed = true;
    this.clearHostTimers();
    if (this.pubTimer) clearTimeout(this.pubTimer);
    try {
      this.idChannel?.presence.leave();
    } catch {
      /* best effort */
    }
    try {
      this.identity?.close();
      this.anon?.close();
    } catch {
      /* best effort */
    }
  }

  // ---- snapshot / emit ----------------------------------------------------

  private isHost() {
    return this.currentHost != null && this.currentHost === this.myClientId;
  }

  private members(): PresenceMember[] {
    return Object.values(this.presence).sort((a, b) => a.timestamp - b.timestamp);
  }

  private computeLabels(): Record<string, string> {
    const src: Record<string, string> = {
      ...this.nameCache,
      ...this.state.names,
    };
    for (const id in this.presence) src[id] = this.presence[id].name;
    Object.assign(this.nameCache, src);
    return displayLabels(src);
  }

  private snapshotNames(): Record<string, string> {
    const out: Record<string, string> = { ...this.state.names };
    for (const id in this.presence) out[id] = this.presence[id].name;
    return out;
  }

  private emit() {
    if (this.destroyed) return;
    this.onChange({
      status: this.status,
      error: this.error,
      roomCode: this.roomCode,
      myClientId: this.myClientId,
      currentHost: this.currentHost,
      isHost: this.isHost(),
      members: this.members(),
      labels: this.computeLabels(),
      state: this.state,
      local: { ...this.local },
    });
  }

  // ---- messaging ----------------------------------------------------------

  private publishAnon(name: string, data: unknown) {
    this.anonChannel?.publish(name, data).catch((e) => console.error("anon publish", name, e));
  }
  private publishIdentity(name: string, data: unknown) {
    this.idChannel?.publish(name, data).catch((e) => console.error("id publish", name, e));
  }

  private onMessage = (msg: Ably.InboundMessage) => {
    const d = msg.data ?? {};
    switch (msg.name) {
      case "state":
        this.onRemoteState(msg);
        break;
      case "answer":
        this.collectAnswer(d);
        break;
      case "guess":
        this.collectGuess();
        break;
      case "reveal":
        this.collectReveal(d);
        break;
      case "tier":
        this.collectTier(d);
        break;
    }
  };

  private async refreshPresence() {
    let members: Ably.PresenceMessage[] = [];
    try {
      members = await this.idChannel.presence.get();
    } catch (e) {
      console.error("presence.get", e);
    }
    const next: Record<string, PresenceMember> = {};
    for (const m of members) {
      next[m.clientId!] = {
        clientId: m.clientId!,
        name: (m.data as { name?: string })?.name || m.clientId!,
        timestamp: m.timestamp,
      };
    }
    this.presence = next;
    this.recomputeHost();
    this.emit();
    if (this.isHost()) this.publishState(true); // newcomers sync immediately
  }

  private recomputeHost() {
    const wasHost = this.isHost();
    this.currentHost = electHost(this.members()) ?? this.myClientId;
    if (!wasHost && this.isHost()) this.resumeHostDuties();
  }

  private resumeHostDuties() {
    // Migration: pick up the last snapshot, claim host, and continue the phase.
    // hostSet bumps the version so every client accepts the new host's stream.
    this.hostSet({});
    this.armHostTimers();
  }

  private onRemoteState(msg: Ably.InboundMessage) {
    // Only trust state from the elected host (ignore a demoted host's late msgs).
    if (this.currentHost && msg.clientId && msg.clientId !== this.currentHost) return;
    this.applyState(msg.data as GameState);
  }

  private applyState(s: GameState) {
    // Refuse to regress: ignore snapshots older than what we've already applied.
    // This makes state application monotonic despite out-of-order / echoed msgs.
    if (s.version != null && s.version < (this.state.version ?? 0)) return;
    const prevRound = this.state.round;
    const prevPhase = this.state.phase;
    this.state = s;
    if (s.round !== prevRound) this.resetRoundLocals();
    if (s.phase === "TIER_PICK" && prevPhase !== "TIER_PICK") this.resetTierLocals();
    this.emit();
    if (
      s.phase === "REVEAL" &&
      s.roundType === "guess" &&
      !this.myRevealPublished &&
      inRound(s, this.myClientId)
    ) {
      this.publishMyReveal();
    }
  }

  private resetRoundLocals() {
    this.collectedAnswers = [];
    this.collectedSecrets = new Set();
    this.guessCountLocal = 0;
    this.revealsAssembled = {};
    this.guessesAssembled = {};
    this.myRevealPublished = false;
    this.local = {
      ...this.local,
      submittedAnswer: false,
      submittedGuess: false,
      myAnswer: null,
      guessesDraft: {},
      draftAnswer: "",
    };
  }

  private resetTierLocals() {
    this.tierCollected = [];
    this.local = { ...this.local, tier: null, submittedTier: false };
  }

  // ---- collection (all clients collect; any can be promoted to host) ------

  private collectAnswer(d: { secret: string; text: string; skipped: boolean }) {
    if (!d || this.collectedSecrets.has(d.secret)) return;
    this.collectedSecrets.add(d.secret);
    this.collectedAnswers.push({ secret: d.secret, text: d.text || "", skipped: !!d.skipped });
    if (this.isHost() && this.state.phase === "ANSWER") {
      this.hostSet({ answerCount: this.collectedAnswers.length }, false);
      if (this.collectedAnswers.length >= this.state.roster.length) this.advanceFromAnswer();
    }
  }

  private collectGuess() {
    this.guessCountLocal++;
    if (this.isHost() && this.state.phase === "GUESS") {
      this.hostSet({ guessCount: this.guessCountLocal }, false);
      if (this.guessCountLocal >= this.state.roster.length) this.advanceFromGuess();
    }
  }

  private collectReveal(d: { clientId: string; secret: string | null; guesses: GuessMap }) {
    if (!d) return;
    if (d.secret) this.revealsAssembled[d.secret] = d.clientId;
    if (d.guesses) this.guessesAssembled[d.clientId] = d.guesses;
    if (this.isHost() && this.state.phase === "REVEAL") {
      this.hostSet({ reveals: { ...this.revealsAssembled } }, false);
    }
  }

  private collectTier(d: { tier: Tier }) {
    if (this.isHost() && this.state.phase === "TIER_PICK") {
      this.tierCollected.push(d.tier);
      this.hostSet({ tierCount: this.tierCollected.length }, false);
      if (this.tierCollected.length >= this.members().length) this.finishTierPick();
    }
  }

  // ---- host state publishing ---------------------------------------------

  private publishState(force: boolean) {
    if (!this.isHost()) return;
    if (force) {
      if (this.pubTimer) clearTimeout(this.pubTimer);
      this.pubTimer = null;
      this.pubPending = false;
      this.publishIdentity("state", this.state);
      return;
    }
    if (this.pubTimer) {
      this.pubPending = true;
      return;
    }
    this.publishIdentity("state", this.state);
    this.pubTimer = setTimeout(() => {
      this.pubTimer = null;
      if (this.pubPending) {
        this.pubPending = false;
        this.publishIdentity("state", this.state);
      }
    }, 350);
  }

  private hostSet(partial: Partial<GameState>, force = true) {
    const ns: GameState = {
      ...this.state,
      ...partial,
      version: (this.state.version || 0) + 1,
      hostClientId: this.myClientId,
      names: this.snapshotNames(),
    };
    this.applyState(ns);
    this.publishState(force);
  }

  // ---- host timers --------------------------------------------------------

  private clearHostTimers() {
    if (this.phaseTimer) clearTimeout(this.phaseTimer);
    if (this.revealTimer) clearTimeout(this.revealTimer);
    this.phaseTimer = this.revealTimer = null;
  }

  private armHostTimers() {
    this.clearHostTimers();
    if (!this.isHost()) return;
    const left = Math.max(0, this.state.deadline - Date.now());
    if (this.state.phase === "ANSWER") this.phaseTimer = setTimeout(() => this.advanceFromAnswer(), left);
    else if (this.state.phase === "GUESS") this.phaseTimer = setTimeout(() => this.advanceFromGuess(), left);
    else if (this.state.phase === "TIER_PICK") this.phaseTimer = setTimeout(() => this.finishTierPick(), left);
    else if (this.state.phase === "REVEAL") this.armRevealPacing();
  }

  // ---- host: phase transitions -------------------------------------------

  startTierPick() {
    if (!this.isHost()) return;
    this.resetTierLocals();
    this.hostSet({ phase: "TIER_PICK", deadline: Date.now() + TIER_SECS * 1000, tierCount: 0 });
    this.armHostTimers();
  }

  finishTierPick() {
    if (!this.isHost() || this.state.phase !== "TIER_PICK") return;
    const roomTier = roomTierFromPicks(this.tierCollected);
    this.hostSet({ roomTier });
    this.startRound();
  }

  startRound() {
    if (!this.isHost()) return;
    const pick = getNextPrompt(this.state);
    if (!pick) {
      this.endGame();
      return;
    }
    // No PROMPT phase — the round intro is a client-side animation, so the
    // prompt only appears once (on the answer screen).
    this.hostSet({
      phase: "ANSWER",
      round: (this.state.round || 0) + 1,
      roundType: pick.roundType,
      prompt: pick.prompt,
      roster: Object.keys(this.presence),
      playedPromptIds: [...this.state.playedPromptIds, pick.prompt.id],
      answers: [],
      answerCount: 0,
      guessCount: 0,
      reveals: {},
      revealIndex: 0,
      roundScores: null,
      roundAwards: null,
      deadline: Date.now() + ANSWER_SECS * 1000,
    });
    this.armHostTimers();
  }

  advanceFromAnswer() {
    if (!this.isHost() || this.state.phase !== "ANSWER") return;
    this.clearHostTimers();
    const shuffled = shuffle(this.collectedAnswers);
    if (this.state.roundType === "guess") {
      this.hostSet({
        phase: "GUESS",
        answers: shuffled,
        deadline: Date.now() + GUESS_SECS * 1000,
        guessCount: 0,
      });
      this.armHostTimers();
    } else {
      this.enterReveal(shuffled);
    }
  }

  advanceFromGuess() {
    if (!this.isHost() || this.state.phase !== "GUESS") return;
    this.clearHostTimers();
    this.enterReveal(this.state.answers);
  }

  private enterReveal(answers: Answer[]) {
    this.hostSet({
      phase: "REVEAL",
      answers,
      revealIndex: 0,
      reveals: { ...this.revealsAssembled },
      deadline: 0,
    });
    this.armRevealPacing();
  }

  private armRevealPacing() {
    if (this.revealTimer) clearTimeout(this.revealTimer);
    if (!this.isHost() || this.state.phase !== "REVEAL") return;
    const total = this.state.answers.length;
    if (this.state.revealIndex >= total) {
      this.revealTimer = setTimeout(() => this.toScores(), REVEAL_END_HOLD);
      return;
    }
    const delay = this.state.revealIndex === 0 ? REVEAL_INITIAL : REVEAL_STEP;
    this.revealTimer = setTimeout(() => {
      if (!this.isHost() || this.state.phase !== "REVEAL") return;
      this.hostSet({
        revealIndex: this.state.revealIndex + 1,
        reveals: { ...this.revealsAssembled },
      });
      this.armRevealPacing();
    }, delay);
  }

  skipReveal() {
    if (!this.isHost() || this.state.phase !== "REVEAL") return;
    this.clearHostTimers();
    this.toScores();
  }

  private toScores() {
    if (!this.isHost()) return;
    this.clearHostTimers();
    let roundScores: Record<string, number> = {};
    let roundAwards = null as GameState["roundAwards"];
    const cumulative = { ...this.state.scores };
    if (this.state.roundType === "guess") {
      const res = computeScores(
        this.state.answers,
        this.revealsAssembled,
        this.guessesAssembled,
        this.state.roster,
      );
      roundScores = res.roundScores;
      roundAwards = res.awards;
      for (const c of this.state.roster) cumulative[c] = (cumulative[c] || 0) + (roundScores[c] || 0);
    } else {
      for (const c of this.state.roster) if (cumulative[c] == null) cumulative[c] = 0;
    }
    this.hostSet({ phase: "SCORES", roundScores, roundAwards, scores: cumulative });
  }

  nextRound() {
    if (this.isHost()) this.startRound();
  }

  endGame() {
    if (!this.isHost()) return;
    this.clearHostTimers();
    this.hostSet({ phase: "END" });
  }

  // ---- player actions -----------------------------------------------------

  setDraftAnswer(text: string) {
    this.local = { ...this.local, draftAnswer: text };
    // No emit — the input is uncontrolled locally; avoids re-render churn.
  }

  submitTier(tier: Tier) {
    if (this.local.submittedTier) return;
    this.local = { ...this.local, tier, submittedTier: true };
    this.publishAnon("tier", { tier });
    this.emit();
  }

  submitAnswer(text: string) {
    if (this.local.submittedAnswer) return;
    const trimmed = (text || "").trim().slice(0, 200);
    if (!trimmed) return;
    const secret = genSecret();
    this.local = { ...this.local, myAnswer: { secret, skipped: false }, submittedAnswer: true };
    // Published on the ANONYMOUS connection — nobody learns the author yet.
    this.publishAnon("answer", { secret, text: trimmed, skipped: false });
    this.emit();
  }

  skipAnswer() {
    if (this.local.submittedAnswer || this.local.skipTokens <= 0) return;
    const secret = genSecret();
    this.local = {
      ...this.local,
      skipTokens: this.local.skipTokens - 1,
      myAnswer: { secret, skipped: true },
      submittedAnswer: true,
    };
    this.publishAnon("answer", { secret, text: "", skipped: true });
    this.emit();
  }

  setGuess(secret: string, clientId: string) {
    const guessesDraft = { ...this.local.guessesDraft };
    if (clientId) guessesDraft[secret] = clientId;
    else delete guessesDraft[secret];
    this.local = { ...this.local, guessesDraft };
    this.emit();
  }

  submitGuess() {
    if (this.local.submittedGuess) return;
    this.local = { ...this.local, submittedGuess: true };
    this.publishAnon("guess", { guesses: this.local.guessesDraft });
    this.emit();
  }

  private publishMyReveal() {
    if (this.myRevealPublished) return;
    this.myRevealPublished = true;
    const mine = this.local.myAnswer;
    // Identity connection: reveal authorship (null if I passed — passes stay
    // anonymous) + my guesses so everyone scores identically. A player *could*
    // lie about their secret here; acceptable for an office game (v1 has no
    // commit-reveal hashing).
    this.publishIdentity("reveal", {
      clientId: this.myClientId,
      secret: mine && !mine.skipped ? mine.secret : null,
      guesses: this.local.guessesDraft,
    });
  }
}

function whenConnected(client: Ably.Realtime): Promise<void> {
  return new Promise((resolve, reject) => {
    if (client.connection.state === "connected") return resolve();
    client.connection.on((change) => {
      if (change.current === "connected") resolve();
      else if (change.current === "failed") reject(change.reason ?? new Error("connection failed"));
    });
  });
}
