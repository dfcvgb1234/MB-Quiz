"use client";

import Link from "next/link";
import { use, useState } from "react";
import { browser } from "react-dom";
import { AnswerGrid } from "@/components/AnswerGrid";
import { Countdown } from "@/components/Countdown";
import { Leaderboard } from "@/components/Leaderboard";
import { Podium } from "@/components/Podium";
import { QrCode } from "@/components/QrCode";
import { post } from "@/lib/client";
import type { GameState } from "@/lib/game";
import { readHostToken } from "@/lib/storage";
import { useGame } from "@/lib/useGame";

// 0 means "no limit" for every one of these.
const TARGETS = [0, 3, 5, 7, 10, 15, 20, 25, 30];
const MAX_ROUNDS = [0, 3, 5, 10, 15, 20, 25, 30, 40, 50];
const ROUND_SECONDS = [0, 10, 15, 20, 30, 45, 60];
const VOTE_SECONDS = [0, 10, 15, 20, 30];

const secondsLabel = (n: number) => (n === 0 ? "Unlimited" : `${n} seconds`);

/** How the game ends, in words. */
function endConditionText(s: { targetScore: number; maxRounds: number }): string {
  if (s.targetScore > 0 && s.maxRounds > 0) {
    return `First to ${s.targetScore} points, or most points after ${s.maxRounds} rounds.`;
  }
  if (s.targetScore > 0) return `First to ${s.targetScore} points wins.`;
  if (s.maxRounds > 0) return `Most points after ${s.maxRounds} rounds wins.`;
  return "No limit: the host ends the game whenever they like.";
}
const DIFFICULTY_LABELS: Record<string, string> = {
  any: "Mixed",
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

export function HostRoom({ code }: { code: string }) {
  use(browser("The host token is kept in this browser's localStorage."));
  const [hostToken] = useState(() => readHostToken(code));
  const { state, notFound, offline, clockOffset, refresh } = useGame(code, { hostToken });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const act = async (url: string, data: unknown) => {
    setBusy(true);
    setError(null);
    try {
      await post(url, data, { hostToken });
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };
  const action = (name: string, extra: Record<string, unknown> = {}) =>
    act(`/api/games/${code}/action`, { action: name, ...extra });

  if (notFound) {
    return (
      <main className="center-screen">
        <div className="card stack">
          <h2>Game {code} was not found</h2>
          <p className="muted">It may have ended or expired.</p>
          <Link className="btn" href="/">
            Back to start
          </Link>
        </div>
      </main>
    );
  }
  if (!state) {
    return (
      <main className="center-screen">
        <div className="spinner" />
      </main>
    );
  }
  if (!state.isHost) {
    return (
      <main className="center-screen">
        <div className="card stack">
          <h2>This screen is not the host of game {code}</h2>
          <p className="muted">Only the browser that created the game can run it.</p>
          <Link className="btn" href={`/play/${code}`}>
            Join as a player instead
          </Link>
        </div>
      </main>
    );
  }

  const shownError = error ?? state.error;

  return (
    <main className="host">
      <header className="host-top">
        <h1 className="brand">
          MB <span>Quiz</span>
        </h1>
        {state.status !== "lobby" && (
          <div className="row">
            {state.settings.targetScore > 0 && (
              <span className="chip">🎯 First to {state.settings.targetScore}</span>
            )}
            {state.roundNo > 0 && (
              <span className="chip">
                Round {state.roundNo}
                {state.settings.maxRounds > 0 ? ` of ${state.settings.maxRounds}` : ""}
              </span>
            )}
            <span className="host-code">
              Code <b>{state.code}</b>
            </span>
          </div>
        )}
      </header>

      <Stage state={state} clockOffset={clockOffset} busy={busy} act={act} action={action} />

      <footer className="host-controls">
        {shownError && <p className="error">{shownError}</p>}
        <Controls state={state} busy={busy} action={action} />
      </footer>
      {offline && <div className="offline">Reconnecting…</div>}
    </main>
  );
}

type Act = (url: string, data: unknown) => Promise<void>;
type Action = (name: string, extra?: Record<string, unknown>) => Promise<void>;

function Controls({ state, busy, action }: { state: GameState; busy: boolean; action: Action }) {
  const target = state.settings.targetScore;
  const gameOver =
    state.isFinalRound || (target > 0 && state.players.some((p) => p.score >= target));
  switch (state.status) {
    case "lobby":
      return (
        <button
          className="btn big"
          disabled={busy || state.players.length === 0}
          onClick={() => action("start")}
        >
          {state.players.length === 0 ? "Waiting for players…" : "Start game"}
        </button>
      );
    case "voting":
      return (
        <>
          <EndButton busy={busy} action={action} />
          <button className="btn big" disabled={busy} onClick={() => action("close-voting")}>
            Close voting
          </button>
        </>
      );
    case "question":
    case "locked":
      return (
        <>
          <EndButton busy={busy} action={action} />
          <button className="btn big" disabled={busy} onClick={() => action("reveal")}>
            Reveal answer
          </button>
        </>
      );
    case "revealed":
      return (
        <>
          <EndButton busy={busy} action={action} />
          <button className="btn big" disabled={busy} onClick={() => action("next")}>
            {gameOver ? "Show the winner" : "Next round"}
          </button>
        </>
      );
    case "finished":
      return (
        <Link className="btn big" href="/">
          New game
        </Link>
      );
    default:
      return null;
  }
}

function EndButton({ busy, action }: { busy: boolean; action: Action }) {
  return (
    <button
      className="btn ghost"
      disabled={busy}
      onClick={() => {
        if (confirm("End the game now and show the final results?")) void action("end");
      }}
    >
      End game
    </button>
  );
}

function Stage({
  state,
  clockOffset,
  busy,
  act,
  action,
}: {
  state: GameState;
  clockOffset: number;
  busy: boolean;
  act: Act;
  action: Action;
}) {
  const round = state.round;
  const target = state.settings.targetScore;

  if (state.status === "lobby") {
    return <Lobby state={state} busy={busy} act={act} action={action} />;
  }

  if (state.status === "finished") {
    return (
      <section className="stage">
        <h2 className="stage-title" style={{ textAlign: "center" }}>
          🏆 Final results
        </h2>
        <Podium players={state.players} />
        <div className="card" style={{ maxWidth: 720, width: "100%", margin: "0 auto" }}>
          <Leaderboard players={state.players} target={target} limit={50} />
        </div>
      </section>
    );
  }

  if (state.status === "voting" && round) {
    const max = Math.max(1, ...round.categoryOptions.map((c) => c.votes));
    return (
      <section className="stage">
        <div className="stage-head">
          <h2 className="stage-title">Vote for the next category</h2>
          <Countdown
            endsAt={state.phaseEndsAt}
            clockOffset={clockOffset}
            total={state.settings.voteSeconds}
          />
        </div>
        <div className="categories">
          {round.categoryOptions.map((c) => (
            <div key={c.id} className="category">
              <span className="fill" style={{ width: `${(c.votes / max) * 100}%` }} />
              <span>{c.name}</span>
              <span className="votes">{c.votes}</span>
            </div>
          ))}
        </div>
        <p className="muted" style={{ fontSize: "1.3rem", fontWeight: 800, margin: 0 }}>
          {round.votesCast} of {state.players.length} voted · ties are settled at random
        </p>
      </section>
    );
  }

  if (state.status === "loading") {
    return (
      <section className="center-screen">
        <div className="stack" style={{ justifyItems: "center" }}>
          <p className="muted" style={{ fontSize: "1.4rem", fontWeight: 800, margin: 0 }}>
            The room picked
          </p>
          <h2 className="stage-title">{round?.categoryName ?? "…"}</h2>
          <div className="spinner" />
        </div>
      </section>
    );
  }

  if (round?.question && round.answers) {
    const revealed = state.status === "revealed";
    return (
      <section className="with-side">
        <div className="stage">
          <div className="stage-head">
            <div className="row">
              <span className="chip">{round.categoryName}</span>
              {round.difficulty && (
                <span className={`chip diff-${round.difficulty}`}>
                  {DIFFICULTY_LABELS[round.difficulty] ?? round.difficulty}
                </span>
              )}
            </div>
            {state.status === "question" && (
              <Countdown
                endsAt={state.phaseEndsAt}
                clockOffset={clockOffset}
                total={state.settings.roundSeconds}
              />
            )}
          </div>
          <div className="card">
            <p className="question-text">{round.question}</p>
          </div>
          <AnswerGrid
            answers={round.answers}
            correctIndex={revealed ? round.correctIndex : null}
            counts={revealed ? round.answerCounts : null}
          />
          {!revealed && (
            <p className="muted" style={{ fontSize: "1.3rem", fontWeight: 800, margin: 0 }}>
              {state.status === "locked"
                ? round.answeredCount >= state.players.length
                  ? "✅ Everyone has answered! "
                  : "⏰ Time's up! "
                : ""}
              {round.answeredCount} of {state.players.length} answered
            </p>
          )}
        </div>
        <aside className="card">
          <h2>Leaderboard</h2>
          <Leaderboard players={state.players} target={target} />
        </aside>
      </section>
    );
  }

  return (
    <section className="center-screen">
      <div className="spinner" />
    </section>
  );
}

function Lobby({
  state,
  busy,
  act,
  action,
}: {
  state: GameState;
  busy: boolean;
  act: Act;
  action: Action;
}) {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const host = origin.replace(/^https?:\/\//, "");
  const setSetting = (key: string, value: string | number) =>
    act(`/api/games/${state.code}/settings`, { [key]: value });
  const s = state.settings;

  return (
    <section className="lobby">
      <div className="stack">
        <div className="card join-hero">
          <QrCode text={`${origin}/play/${state.code}`} />
          <div className="stack" style={{ gap: "0.4rem" }}>
            <p className="muted" style={{ fontSize: "1.3rem", fontWeight: 800, margin: 0 }}>
              Join at <b style={{ color: "var(--navy)" }}>{host}</b> with code
            </p>
            <div className="big-code">{state.code}</div>
            <p className="muted" style={{ margin: 0 }}>Or scan the QR code with your phone.</p>
          </div>
        </div>
        <div className="card">
          <h2>
            Players <span className="muted">({state.players.length})</span>
          </h2>
          {state.players.length === 0 ? (
            <p className="muted">Waiting for players to join…</p>
          ) : (
            <div className="players">
              {state.players.map((p) => (
                <span key={p.id} className="chip">
                  {p.name}
                  <button
                    aria-label={`Remove ${p.name}`}
                    title="Remove player"
                    disabled={busy}
                    onClick={() => action("kick", { playerId: p.id })}
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="card stack">
        <h2>Game settings</h2>
        <div className="settings">
          <div className="field">
            <label htmlFor="target">Points to win</label>
            <select
              id="target"
              className="input"
              value={s.targetScore}
              disabled={busy}
              onChange={(e) => setSetting("targetScore", Number(e.target.value))}
            >
              {withValue(TARGETS, s.targetScore).map((n) => (
                <option key={n} value={n}>
                  {n === 0 ? "No target" : n}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="rounds">Number of rounds</label>
            <select
              id="rounds"
              className="input"
              value={s.maxRounds}
              disabled={busy}
              onChange={(e) => setSetting("maxRounds", Number(e.target.value))}
            >
              {withValue(MAX_ROUNDS, s.maxRounds).map((n) => (
                <option key={n} value={n}>
                  {n === 0 ? "Unlimited" : n}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="difficulty">Difficulty</label>
            <select
              id="difficulty"
              className="input"
              value={s.difficulty}
              disabled={busy}
              onChange={(e) => setSetting("difficulty", e.target.value)}
            >
              {Object.entries(DIFFICULTY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="round">Time to answer</label>
            <select
              id="round"
              className="input"
              value={s.roundSeconds}
              disabled={busy}
              onChange={(e) => setSetting("roundSeconds", Number(e.target.value))}
            >
              {withValue(ROUND_SECONDS, s.roundSeconds).map((n) => (
                <option key={n} value={n}>
                  {secondsLabel(n)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="vote">Time to vote</label>
            <select
              id="vote"
              className="input"
              value={s.voteSeconds}
              disabled={busy}
              onChange={(e) => setSetting("voteSeconds", Number(e.target.value))}
            >
              {withValue(VOTE_SECONDS, s.voteSeconds).map((n) => (
                <option key={n} value={n}>
                  {secondsLabel(n)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p style={{ margin: 0, fontWeight: 800 }}>{endConditionText(s)}</p>
        <p className="muted" style={{ margin: 0 }}>
          Each round the players vote on a category, then answer a question from the Open Trivia
          Database. One point per correct answer.
          {s.voteSeconds === 0 || s.roundSeconds === 0
            ? " Without a timer, a step ends when everyone is done or when you move on."
            : ""}
        </p>
      </div>
    </section>
  );
}

function withValue(options: number[], value: number): number[] {
  return options.includes(value) ? options : [...options, value].sort((a, b) => a - b);
}
