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
import { LanguageSwitch } from "@/components/LanguageSwitch";
import type { GameState } from "@/lib/game";
import { categoryLabel, dictionary, errorText, type Dictionary } from "@/lib/i18n";
import { readHostToken } from "@/lib/storage";
import { useGame } from "@/lib/useGame";
import { useDocumentLanguage, usePreferredLanguage } from "@/lib/usePreferredLanguage";

// 0 means "no limit" for every one of these.
const TARGETS = [0, 3, 5, 7, 10, 15, 20, 25, 30];
const MAX_ROUNDS = [0, 3, 5, 10, 15, 20, 25, 30, 40, 50];
const ROUND_SECONDS = [0, 10, 15, 20, 30, 45, 60];
const VOTE_SECONDS = [0, 10, 15, 20, 30];

const DIFFICULTY_VALUES = ["any", "easy", "medium", "hard"];

const secondsLabel = (t: Dictionary, n: number) => (n === 0 ? t.unlimited : t.seconds(n));

/** How the game ends, in words. */
function endConditionText(t: Dictionary, s: { targetScore: number; maxRounds: number }): string {
  if (s.targetScore > 0 && s.maxRounds > 0) return t.endTargetAndRounds(s.targetScore, s.maxRounds);
  if (s.targetScore > 0) return t.endTarget(s.targetScore);
  if (s.maxRounds > 0) return t.endRounds(s.maxRounds);
  return t.endNone;
}

export function HostRoom({ code }: { code: string }) {
  use(browser("The host token is kept in this browser's localStorage."));
  const [hostToken] = useState(() => readHostToken(code));
  const { state, notFound, offline, clockOffset, refresh } = useGame(code, { hostToken });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Before the game has loaded, use this browser's language.
  const [preferred] = usePreferredLanguage();
  const language = state?.settings.language ?? preferred;
  const t = dictionary(language);
  useDocumentLanguage(language);

  const act = async (url: string, data: unknown) => {
    setBusy(true);
    setError(null);
    try {
      await post(url, data, { hostToken });
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : t.somethingWrong);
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
          <h2>{t.gameNotFoundTitle(code)}</h2>
          <p className="muted">{t.gameMayHaveEnded}</p>
          <Link className="btn" href="/">
            {t.backToStart}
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
          <h2>{t.notHostTitle(code)}</h2>
          <p className="muted">{t.notHostBody}</p>
          <Link className="btn" href={`/play/${code}`}>
            {t.joinAsPlayer}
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
              <span className="chip">🎯 {t.firstTo(state.settings.targetScore)}</span>
            )}
            {state.roundNo > 0 && (
              <span className="chip">{t.roundOf(state.roundNo, state.settings.maxRounds)}</span>
            )}
            <span className="host-code">
              {t.code} <b>{state.code}</b>
            </span>
          </div>
        )}
      </header>

      <Stage state={state} t={t} clockOffset={clockOffset} busy={busy} act={act} action={action} />

      <footer className="host-controls">
        {shownError && <p className="error">{errorText(language, shownError)}</p>}
        <Controls state={state} t={t} busy={busy} action={action} />
      </footer>
      {offline && <div className="offline">{t.reconnecting}</div>}
    </main>
  );
}

type Act = (url: string, data: unknown) => Promise<void>;
type Action = (name: string, extra?: Record<string, unknown>) => Promise<void>;

function Controls({
  state,
  t,
  busy,
  action,
}: {
  state: GameState;
  t: Dictionary;
  busy: boolean;
  action: Action;
}) {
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
          {state.players.length === 0 ? t.waitingForPlayers : t.startGame}
        </button>
      );
    case "voting":
      return (
        <>
          <EndButton t={t} busy={busy} action={action} />
          <button className="btn big" disabled={busy} onClick={() => action("close-voting")}>
            {t.closeVoting}
          </button>
        </>
      );
    case "question":
    case "locked":
      return (
        <>
          <EndButton t={t} busy={busy} action={action} />
          <button className="btn big" disabled={busy} onClick={() => action("reveal")}>
            {t.revealAnswer}
          </button>
        </>
      );
    case "revealed":
      return (
        <>
          <EndButton t={t} busy={busy} action={action} />
          <button className="btn big" disabled={busy} onClick={() => action("next")}>
            {gameOver ? t.showWinner : t.nextRound}
          </button>
        </>
      );
    case "finished":
      return (
        <Link className="btn big" href="/">
          {t.newGame}
        </Link>
      );
    default:
      return null;
  }
}

function EndButton({ t, busy, action }: { t: Dictionary; busy: boolean; action: Action }) {
  return (
    <button
      className="btn ghost"
      disabled={busy}
      onClick={() => {
        if (confirm(t.confirmEnd)) void action("end");
      }}
    >
      {t.endGame}
    </button>
  );
}

function Stage({
  state,
  t,
  clockOffset,
  busy,
  act,
  action,
}: {
  state: GameState;
  t: Dictionary;
  clockOffset: number;
  busy: boolean;
  act: Act;
  action: Action;
}) {
  const round = state.round;
  const target = state.settings.targetScore;
  const language = state.settings.language;

  if (state.status === "lobby") {
    return <Lobby state={state} t={t} busy={busy} act={act} action={action} />;
  }

  if (state.status === "finished") {
    return (
      <section className="stage">
        <h2 className="stage-title" style={{ textAlign: "center" }}>
          🏆 {t.finalResults}
        </h2>
        <Podium players={state.players} t={t} />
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
          <h2 className="stage-title">{t.voteNextCategory}</h2>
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
              <span>{categoryLabel(language, c.id, c.name)}</span>
              <span className="votes">{c.votes}</span>
            </div>
          ))}
        </div>
        <p className="muted" style={{ fontSize: "1.3rem", fontWeight: 800, margin: 0 }}>
          {t.votedOf(round.votesCast, state.players.length)}
        </p>
      </section>
    );
  }

  if (state.status === "loading") {
    return (
      <section className="center-screen">
        <div className="stack" style={{ justifyItems: "center" }}>
          <p className="muted" style={{ fontSize: "1.4rem", fontWeight: 800, margin: 0 }}>
            {t.roomPicked}
          </p>
          <h2 className="stage-title">
            {round?.categoryName ? categoryLabel(language, round.categoryId, round.categoryName) : "…"}
          </h2>
          <div className="spinner" />
          {state.settings.customPrompt && (
            <p className="muted" style={{ fontSize: "1.2rem", fontWeight: 800, margin: 0 }}>
              {t.writingQuestion}
            </p>
          )}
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
              <span className="chip">
                {categoryLabel(language, round.categoryId, round.categoryName)}
              </span>
              {round.difficulty && (
                <span className={`chip diff-${round.difficulty}`}>
                  {t.difficulties[round.difficulty] ?? round.difficulty}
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
                  ? `✅ ${t.everyoneAnswered} `
                  : `⏰ ${t.timesUp} `
                : ""}
              {t.answeredOf(round.answeredCount, state.players.length)}
            </p>
          )}
        </div>
        <aside className="card">
          <h2>{t.leaderboard}</h2>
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
  t,
  busy,
  act,
  action,
}: {
  state: GameState;
  t: Dictionary;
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
              {t.joinAt} <b style={{ color: "var(--navy)" }}>{host}</b> {t.withCode}
            </p>
            <div className="big-code">{state.code}</div>
            <p className="muted" style={{ margin: 0 }}>{t.orScan}</p>
          </div>
        </div>
        <div className="card">
          <h2>
            {t.players} <span className="muted">({state.players.length})</span>
          </h2>
          {state.players.length === 0 ? (
            <p className="muted">{t.waitingForPlayersToJoin}</p>
          ) : (
            <div className="players">
              {state.players.map((p) => (
                <span key={p.id} className="chip">
                  {p.name}
                  <button
                    aria-label={t.removeName(p.name)}
                    title={t.removePlayer}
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
        {s.customPrompt && (
          <div className="card stack">
            <h2>{t.customTopic}</h2>
            <p style={{ margin: 0, fontWeight: 800 }}>“{s.customPrompt}”</p>
            {s.customCategories && (
              <>
                <span className="label muted">{t.aiCategories}</span>
                <div className="players">
                  {s.customCategories.map((name) => (
                    <span key={name} className="chip">
                      {name}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
      <div className="card stack">
        <h2>{t.gameSettings}</h2>
        <div className="field">
          <span className="label">{t.language}</span>
          <LanguageSwitch
            value={s.language}
            onChange={(language) => setSetting("language", language)}
            label={t.language}
            disabled={busy}
          />
        </div>
        <div className="settings">
          <div className="field">
            <label htmlFor="target">{t.pointsToWin}</label>
            <select
              id="target"
              className="input"
              value={s.targetScore}
              disabled={busy}
              onChange={(e) => setSetting("targetScore", Number(e.target.value))}
            >
              {withValue(TARGETS, s.targetScore).map((n) => (
                <option key={n} value={n}>
                  {n === 0 ? t.noTarget : n}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="rounds">{t.numberOfRounds}</label>
            <select
              id="rounds"
              className="input"
              value={s.maxRounds}
              disabled={busy}
              onChange={(e) => setSetting("maxRounds", Number(e.target.value))}
            >
              {withValue(MAX_ROUNDS, s.maxRounds).map((n) => (
                <option key={n} value={n}>
                  {n === 0 ? t.unlimited : n}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="difficulty">{t.difficulty}</label>
            <select
              id="difficulty"
              className="input"
              value={s.difficulty}
              disabled={busy}
              onChange={(e) => setSetting("difficulty", e.target.value)}
            >
              {DIFFICULTY_VALUES.map((value) => (
                <option key={value} value={value}>
                  {t.difficulties[value]}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="round">{t.timeToAnswer}</label>
            <select
              id="round"
              className="input"
              value={s.roundSeconds}
              disabled={busy}
              onChange={(e) => setSetting("roundSeconds", Number(e.target.value))}
            >
              {withValue(ROUND_SECONDS, s.roundSeconds).map((n) => (
                <option key={n} value={n}>
                  {secondsLabel(t, n)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="vote">{t.timeToVote}</label>
            <select
              id="vote"
              className="input"
              value={s.voteSeconds}
              disabled={busy}
              onChange={(e) => setSetting("voteSeconds", Number(e.target.value))}
            >
              {withValue(VOTE_SECONDS, s.voteSeconds).map((n) => (
                <option key={n} value={n}>
                  {secondsLabel(t, n)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p style={{ margin: 0, fontWeight: 800 }}>{endConditionText(t, s)}</p>
        <p className="muted" style={{ margin: 0 }}>
          {s.customPrompt ? t.customHowItWorks : t.howItWorks}
          {s.voteSeconds === 0 || s.roundSeconds === 0 ? t.noTimerNote : ""}
        </p>
        {s.customPrompt && (
          <p className="muted" style={{ margin: 0 }}>
            {t.aiNote}
          </p>
        )}
        {s.language !== "en" && !s.customPrompt && (
          <p className="muted" style={{ margin: 0 }}>
            {t.languageNote}
          </p>
        )}
      </div>
    </section>
  );
}

function withValue(options: number[], value: number): number[] {
  return options.includes(value) ? options : [...options, value].sort((a, b) => a - b);
}
