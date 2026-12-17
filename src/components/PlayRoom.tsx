"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { browser } from "react-dom";
import { AnswerGrid } from "@/components/AnswerGrid";
import { Countdown } from "@/components/Countdown";
import { Leaderboard } from "@/components/Leaderboard";
import { post } from "@/lib/client";
import type { GameState } from "@/lib/game";
import { clearPlayer, readPlayer, writePlayer, type StoredPlayer } from "@/lib/storage";
import { useGame } from "@/lib/useGame";

export function PlayRoom({ code }: { code: string }) {
  use(browser("The player token is kept in this browser's localStorage."));
  const [player, setPlayer] = useState<StoredPlayer | null>(() => readPlayer(code));
  const { state, fresh, notFound, offline, clockOffset, refresh } = useGame(code, {
    playerToken: player?.token,
  });

  // The stored token no longer matches a player (removed by the host): join again.
  const lost = Boolean(player && state && fresh && !state.me);
  useEffect(() => {
    if (lost) clearPlayer(code);
  }, [lost, code]);

  if (notFound) {
    return (
      <main className="play">
        <TopBar />
        <div className="play-main">
          <div className="card status-card">
            <div className="emoji">🤷</div>
            <p className="big">No game with code {code}</p>
            <p className="muted">Check the code on the big screen.</p>
            <Link className="btn" href="/join">
              Try another code
            </Link>
          </div>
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

  if (player && !lost && !state.me) {
    return (
      <main className="center-screen">
        <div className="spinner" />
      </main>
    );
  }

  if (!player || lost || !state.me) {
    return (
      <main className="play">
        <TopBar />
        <div className="play-main">
          {state.status === "finished" ? (
            <div className="card status-card">
              <p className="big">This game has ended</p>
              <Link className="btn" href="/">
                Back to start
              </Link>
            </div>
          ) : (
            <JoinForm
              code={code}
              onJoined={(p) => {
                writePlayer(code, p);
                setPlayer(p);
                void refresh();
              }}
            />
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="play">
      <TopBar me={state.me} />
      <div className="play-main">
        <PlayerStage state={state} token={player.token} clockOffset={clockOffset} refresh={refresh} />
      </div>
      {offline && <div className="offline">Reconnecting…</div>}
    </main>
  );
}

function TopBar({ me }: { me?: GameState["me"] }) {
  return (
    <header className="play-top">
      <span className="brand">
        MB <span>Quiz</span>
      </span>
      {me && (
        <span className="chip">
          {me.name} · {me.score} pts
        </span>
      )}
    </header>
  );
}

function JoinForm({
  code,
  onJoined,
}: {
  code: string;
  onJoined: (p: StoredPlayer) => void;
}) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="card stack"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          const res = await post<{ playerId: string; token: string; name: string }>(
            `/api/games/${code}/join`,
            { name },
          );
          onJoined(res);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Could not join");
          setBusy(false);
        }
      }}
    >
      <h2>Join game {code}</h2>
      <div className="field">
        <label htmlFor="name">Your name</label>
        <input
          id="name"
          className="input"
          maxLength={20}
          autoComplete="nickname"
          placeholder="e.g. Quiz Wizard"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
      </div>
      <button className="btn big" disabled={busy || !name.trim()}>
        {busy ? "Joining…" : "Let's play"}
      </button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}

function PlayerStage({
  state,
  token,
  clockOffset,
  refresh,
}: {
  state: GameState;
  token: string;
  clockOffset: number;
  refresh: () => Promise<void>;
}) {
  const me = state.me!;
  const round = state.round;
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const send = async (url: string, data: unknown) => {
    setPending(true);
    setError(null);
    try {
      await post(url, data, { playerToken: token });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      await refresh();
      setPending(false);
    }
  };

  switch (state.status) {
    case "lobby":
      return (
        <div className="card status-card">
          <div className="emoji">🎉</div>
          <p className="big">You&apos;re in, {me.name}!</p>
          <p className="muted">Look at the big screen. The game starts soon.</p>
          <p className="muted">
            {state.players.length} {state.players.length === 1 ? "player has" : "players have"} joined
          </p>
        </div>
      );

    case "voting":
      if (!round) break;
      return (
        <div className="stack">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div>
              <RoundLabel state={state} />
              <h2 className="brand" style={{ fontSize: "1.6rem" }}>
                Pick a category
              </h2>
            </div>
            <Countdown
              size="sm"
              endsAt={state.phaseEndsAt}
              clockOffset={clockOffset}
              total={state.settings.voteSeconds}
            />
          </div>
          <div className="categories">
            {round.categoryOptions.map((c) => (
              <button
                key={c.id}
                className={`category${me.votedCategoryId === c.id ? " selected" : ""}`}
                disabled={pending}
                onClick={() => send(`/api/games/${state.code}/vote`, { categoryId: c.id })}
              >
                <span>{c.name}</span>
                {me.votedCategoryId === c.id && <span aria-label="your vote">✓</span>}
              </button>
            ))}
          </div>
          <p className="muted" style={{ textAlign: "center", margin: 0 }}>
            {me.votedCategoryId ? "Vote saved. You can still change it." : "Tap to vote."}
          </p>
          {error && <p className="error">{error}</p>}
        </div>
      );

    case "loading":
      return (
        <div className="card status-card">
          <div className="spinner" />
          <p className="big">{round?.categoryName ?? "Get ready"}</p>
          <p className="muted">Getting the question…</p>
        </div>
      );

    case "question":
    case "locked":
      if (me.answered) return <AnswerLocked />;
      if (state.status === "locked" || !round?.answers) {
        return (
          <div className="card status-card">
            <div className="emoji">⏰</div>
            <p className="big">Time&apos;s up!</p>
            <p className="muted">Wait for the answer on the big screen.</p>
          </div>
        );
      }
      return (
        <div className="stack">
          <div className="row" style={{ justifyContent: "space-between", flexWrap: "nowrap" }}>
            <div>
              <RoundLabel state={state} />
              <p className="small-question" style={{ textAlign: "left" }}>
                {round.question}
              </p>
            </div>
            <Countdown
              size="sm"
              endsAt={state.phaseEndsAt}
              clockOffset={clockOffset}
              total={state.settings.roundSeconds}
            />
          </div>
          <AnswerGrid
            answers={round.answers}
            disabled={pending}
            onPick={(i) => send(`/api/games/${state.code}/answer`, { answerIndex: i })}
          />
          {error && <p className="error">{error}</p>}
        </div>
      );

    case "revealed": {
      const correctText =
        round?.answers && round.correctIndex != null ? round.answers[round.correctIndex] : null;
      const tone = me.correct ? "good" : me.answerIndex == null ? "" : "bad";
      return (
        <div className="stack">
          <div className={`card status-card ${tone}`}>
            <div className="emoji">{me.correct ? "✅" : me.answerIndex == null ? "😶" : "❌"}</div>
            <p className="big">
              {me.correct ? "Correct! +1" : me.answerIndex == null ? "No answer" : "Not this time"}
            </p>
            {correctText && !me.correct && (
              <p className="muted" style={{ margin: 0 }}>
                The answer was <b>{correctText}</b>
              </p>
            )}
            <p style={{ margin: 0, fontWeight: 800 }}>
              {me.score} {me.score === 1 ? "point" : "points"} · #{me.rank} of {state.players.length}
            </p>
          </div>
          <Leaderboard
            players={state.players}
            target={state.settings.targetScore}
            limit={5}
            highlightId={me.id}
          />
        </div>
      );
    }

    case "finished":
      return (
        <div className="stack">
          <div className={`card status-card ${me.rank === 1 ? "good" : ""}`}>
            <div className="emoji">{me.rank === 1 ? "🏆" : me.rank <= 3 ? "🥳" : "👏"}</div>
            <p className="big">{me.rank === 1 ? "You won!" : `You finished #${me.rank}`}</p>
            <p className="muted" style={{ margin: 0 }}>
              {me.score} {me.score === 1 ? "point" : "points"}
            </p>
            <Link className="btn" href="/">
              Play again
            </Link>
          </div>
          <Leaderboard
            players={state.players}
            target={state.settings.targetScore}
            limit={10}
            highlightId={me.id}
          />
        </div>
      );
  }

  return (
    <div className="center-screen">
      <div className="spinner" />
    </div>
  );
}

function RoundLabel({ state }: { state: GameState }) {
  return (
    <p className="muted" style={{ margin: "0 0 0.2rem", fontWeight: 800 }}>
      Round {state.roundNo}
      {state.settings.maxRounds > 0 ? ` of ${state.settings.maxRounds}` : ""}
    </p>
  );
}

function AnswerLocked() {
  return (
    <div className="card status-card">
      <div className="emoji">🔒</div>
      <p className="big">Answer locked</p>
      <p className="muted">Wait for the host to reveal the answer.</p>
    </div>
  );
}
