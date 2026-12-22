"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { browser } from "react-dom";
import { AnswerGrid } from "@/components/AnswerGrid";
import { Countdown } from "@/components/Countdown";
import { Leaderboard } from "@/components/Leaderboard";
import { post } from "@/lib/client";
import type { GameState } from "@/lib/game";
import { categoryLabel, dictionary, errorText, type Dictionary } from "@/lib/i18n";
import { clearPlayer, readPlayer, writePlayer, type StoredPlayer } from "@/lib/storage";
import { useGame } from "@/lib/useGame";
import { useDocumentLanguage, usePreferredLanguage } from "@/lib/usePreferredLanguage";

export function PlayRoom({ code }: { code: string }) {
  use(browser("The player token is kept in this browser's localStorage."));
  const [player, setPlayer] = useState<StoredPlayer | null>(() => readPlayer(code));
  const { state, fresh, notFound, offline, clockOffset, refresh } = useGame(code, {
    playerToken: player?.token,
  });

  // Before the game has loaded, use this browser's language.
  const [preferred] = usePreferredLanguage();
  const language = state?.settings.language ?? preferred;
  const t = dictionary(language);
  useDocumentLanguage(language);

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
            <p className="big">{t.noGameWithCode(code)}</p>
            <p className="muted">{t.checkCode}</p>
            <Link className="btn" href="/join">
              {t.tryAnotherCode}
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
              <p className="big">{t.gameEnded}</p>
              <Link className="btn" href="/">
                {t.backToStart}
              </Link>
            </div>
          ) : (
            <JoinForm
              code={code}
              t={t}
              language={language}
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
      <TopBar me={state.me} t={t} />
      <div className="play-main">
        <PlayerStage
          state={state}
          t={t}
          token={player.token}
          clockOffset={clockOffset}
          refresh={refresh}
        />
      </div>
      {offline && <div className="offline">{t.reconnecting}</div>}
    </main>
  );
}

function TopBar({ me, t }: { me?: GameState["me"]; t?: Dictionary }) {
  return (
    <header className="play-top">
      <span className="brand">
        MB <span>Quiz</span>
      </span>
      {me && (
        <span className="chip">
          {me.name} · {t ? t.pts(me.score) : me.score}
        </span>
      )}
    </header>
  );
}

function JoinForm({
  code,
  t,
  language,
  onJoined,
}: {
  code: string;
  t: Dictionary;
  language: GameState["settings"]["language"];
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
          setError(err instanceof Error ? err.message : t.couldNotJoin);
          setBusy(false);
        }
      }}
    >
      <h2>{t.joinGame(code)}</h2>
      <div className="field">
        <label htmlFor="name">{t.yourName}</label>
        <input
          id="name"
          className="input"
          maxLength={20}
          autoComplete="nickname"
          placeholder={t.namePlaceholder}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
      </div>
      <button className="btn big" disabled={busy || !name.trim()}>
        {busy ? t.joining : t.letsPlay}
      </button>
      {error && <p className="error">{errorText(language, error)}</p>}
    </form>
  );
}

function PlayerStage({
  state,
  t,
  token,
  clockOffset,
  refresh,
}: {
  state: GameState;
  t: Dictionary;
  token: string;
  clockOffset: number;
  refresh: () => Promise<void>;
}) {
  const me = state.me!;
  const round = state.round;
  const language = state.settings.language;
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const send = async (url: string, data: unknown) => {
    setPending(true);
    setError(null);
    try {
      await post(url, data, { playerToken: token });
    } catch (e) {
      setError(e instanceof Error ? e.message : t.somethingWrong);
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
          <p className="big">{t.youreIn(me.name)}</p>
          <p className="muted">{t.lookAtScreen}</p>
          <p className="muted">{t.playersJoined(state.players.length)}</p>
        </div>
      );

    case "voting":
      if (!round) break;
      return (
        <div className="stack">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div>
              <RoundLabel state={state} t={t} />
              <h2 className="brand" style={{ fontSize: "1.6rem" }}>
                {t.pickCategory}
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
                <span>{categoryLabel(language, c.id, c.name)}</span>
                {me.votedCategoryId === c.id && <span aria-label={t.yourVote}>✓</span>}
              </button>
            ))}
          </div>
          <p className="muted" style={{ textAlign: "center", margin: 0 }}>
            {me.votedCategoryId ? t.voteSaved : t.tapToVote}
          </p>
          {error && <p className="error">{errorText(language, error)}</p>}
        </div>
      );

    case "loading":
      return (
        <div className="card status-card">
          <div className="spinner" />
          <p className="big">
            {round?.categoryName
              ? categoryLabel(language, round.categoryId, round.categoryName)
              : t.getReady}
          </p>
          <p className="muted">
            {state.settings.customPrompt ? t.writingQuestion : t.gettingQuestion}
          </p>
        </div>
      );

    case "question":
    case "locked":
      if (me.answered) return <AnswerLocked t={t} />;
      if (state.status === "locked" || !round?.answers) {
        return (
          <div className="card status-card">
            <div className="emoji">⏰</div>
            <p className="big">{t.timesUp}</p>
            <p className="muted">{t.waitForAnswer}</p>
          </div>
        );
      }
      return (
        <div className="stack">
          <div className="row" style={{ justifyContent: "space-between", flexWrap: "nowrap" }}>
            <div>
              <RoundLabel state={state} t={t} />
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
          {error && <p className="error">{errorText(language, error)}</p>}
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
              {me.correct ? t.correctPlusOne : me.answerIndex == null ? t.noAnswer : t.notThisTime}
            </p>
            {correctText && !me.correct && (
              <p className="muted" style={{ margin: 0 }}>
                {t.answerWas} <b>{correctText}</b>
              </p>
            )}
            <p style={{ margin: 0, fontWeight: 800 }}>
              {t.points(me.score)} · {t.rankOf(me.rank, state.players.length)}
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
            <p className="big">{me.rank === 1 ? t.youWon : t.youFinished(me.rank)}</p>
            <p className="muted" style={{ margin: 0 }}>
              {t.points(me.score)}
            </p>
            <Link className="btn" href="/">
              {t.playAgain}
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

function RoundLabel({ state, t }: { state: GameState; t: Dictionary }) {
  return (
    <p className="muted" style={{ margin: "0 0 0.2rem", fontWeight: 800 }}>
      {t.roundOf(state.roundNo, state.settings.maxRounds)}
    </p>
  );
}

function AnswerLocked({ t }: { t: Dictionary }) {
  return (
    <div className="card status-card">
      <div className="emoji">🔒</div>
      <p className="big">{t.answerLocked}</p>
      <p className="muted">{t.waitForReveal}</p>
    </div>
  );
}
