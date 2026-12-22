import { after } from "next/server";
import { sql } from "@/lib/db";
import { isLanguage, type Language } from "@/lib/i18n";
import { newGameCode, newId, newToken, randomIndex, shuffle } from "@/lib/ids";
import {
  CATEGORIES,
  categoryName,
  DIFFICULTIES,
  fetchQuestion,
  requestToken,
  type Category,
  type Difficulty,
} from "@/lib/opentdb";
import { BOOLEAN_ANSWERS, translateQuestion } from "@/lib/translate";
import {
  cleanPrompt,
  generateCategories,
  GenerateError,
  generateQuestion,
  type CustomCategory,
} from "@/lib/generate";

/** lobby → voting → loading → question → locked → revealed → voting … → finished */
export type Status =
  | "lobby"
  | "voting"
  | "loading"
  | "question"
  | "locked"
  | "revealed"
  | "finished";

export const GAME_TTL_MS = 8 * 60 * 60 * 1000;
export const MAX_PLAYERS = 60;
export const OPTIONS_PER_VOTE = 4;
const LOADING_STALE_MS = 45_000;
/** AI questions use web search, which can take a while. */
const CUSTOM_LOADING_STALE_MS = 90_000;
const loadingStaleMs = (game: GameRow) =>
  game.custom_prompt ? CUSTOM_LOADING_STALE_MS : LOADING_STALE_MS;

/** For every setting, 0 means "no limit": no point target, no round limit, no timer. */
export const LIMITS = {
  targetScore: { min: 1, max: 50 },
  maxRounds: { min: 1, max: 100 },
  roundSeconds: { min: 5, max: 120 },
  voteSeconds: { min: 5, max: 60 },
};

export class GameError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

type GameRow = {
  id: string;
  code: string;
  host_token: string;
  status: Status;
  target_score: number;
  max_rounds: number;
  difficulty: Difficulty;
  language: Language;
  round_seconds: number;
  vote_seconds: number;
  opentdb_token: string | null;
  round_no: number;
  phase_started_at: string | Date | null;
  phase_ends_at: string | Date | null;
  last_error: string | null;
  custom_prompt: string | null;
  custom_categories: CustomCategory[] | null;
  created_at: string | Date;
};

/** A category offered in a vote. Custom ones also carry their Danish name. */
type RoundCategory = Category & { da?: string };

type PlayerRow = {
  id: string;
  name: string;
  token: string;
  score: number;
  created_at: string | Date;
};

type RoundRow = {
  id: string;
  round_no: number;
  category_options: RoundCategory[];
  category_id: number | null;
  category_name: string | null;
  question: string | null;
  question_type: string | null;
  difficulty: string | null;
  answers: string[] | null;
  correct_index: number | null;
};

export type PlayerView = { id: string; name: string; score: number; rank: number };

export type GameState = {
  code: string;
  status: Status;
  serverNow: number;
  settings: {
    /** 0 = no point target. */
    targetScore: number;
    /** 0 = unlimited rounds. */
    maxRounds: number;
    difficulty: Difficulty;
    /** Language of every screen in this game, questions included. */
    language: Language;
    roundSeconds: number;
    voteSeconds: number;
    /** The host's prompt for an AI-written game, or null for OpenTDB questions. */
    customPrompt: string | null;
    /** The AI category pool, named in the game's language. */
    customCategories: string[] | null;
  };
  roundNo: number;
  /** True during the last round when there is a round limit. */
  isFinalRound: boolean;
  /** null when the current phase has no timer. */
  phaseEndsAt: number | null;
  error: string | null;
  players: PlayerView[];
  round: null | {
    categoryOptions: Array<Category & { votes: number }>;
    votesCast: number;
    categoryId: number | null;
    categoryName: string | null;
    question: string | null;
    questionType: string | null;
    difficulty: string | null;
    answers: string[] | null;
    answeredCount: number;
    /** Only after reveal. */
    correctIndex: number | null;
    /** Only after reveal: how many picked each answer. */
    answerCounts: number[] | null;
  };
  /** Present when a valid player token was sent. */
  me: null | {
    id: string;
    name: string;
    score: number;
    rank: number;
    votedCategoryId: number | null;
    answered: boolean;
    /** Only after reveal. */
    answerIndex: number | null;
    correct: boolean | null;
  };
  isHost: boolean;
};

const ms = (v: string | Date | null | undefined): number | null =>
  v == null ? null : new Date(v).getTime();
const iso = (t: number) => new Date(t).toISOString();

function clampInt(v: unknown, min: number, max: number): number | undefined {
  if (v === undefined || v === null || v === "") return undefined;
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return undefined;
  return Math.min(max, Math.max(min, n));
}

/** Like clampInt, but 0 (or less) means "unlimited" and is kept as 0. */
function clampOrZero(v: unknown, range: { min: number; max: number }): number | undefined {
  const n = clampInt(v, 0, range.max);
  if (n === undefined || n === 0) return n;
  return Math.max(range.min, n);
}

/** A deadline `seconds` from `start`, or null when the timer is unlimited (0). */
const deadline = (start: number, seconds: number) =>
  seconds > 0 ? iso(start + seconds * 1000) : null;

// ---------- loading ----------

async function loadGame(code: string): Promise<GameRow> {
  const clean = String(code ?? "").replace(/\D/g, "");
  if (clean.length !== 6) throw new GameError("Game not found", 404);
  const [game] = await sql<GameRow>("select * from games where code = $1", [clean]);
  if (!game || Date.now() - (ms(game.created_at) ?? 0) > GAME_TTL_MS) {
    throw new GameError("Game not found", 404);
  }
  return game;
}

function assertHost(game: GameRow, hostToken: string | null | undefined) {
  if (!hostToken || hostToken !== game.host_token) {
    throw new GameError("Only the host can do that", 403);
  }
}

async function loadPlayer(game: GameRow, token: string | null | undefined) {
  if (!token) throw new GameError("Join the game first", 401);
  const [player] = await sql<PlayerRow>(
    "select * from players where game_id = $1 and token = $2",
    [game.id, token],
  );
  if (!player) throw new GameError("Join the game first", 401);
  return player;
}

async function currentRound(game: GameRow): Promise<RoundRow | null> {
  if (game.round_no === 0) return null;
  const [round] = await sql<RoundRow>(
    "select * from rounds where game_id = $1 and round_no = $2",
    [game.id, game.round_no],
  );
  return round ?? null;
}

async function playerCount(gameId: string): Promise<number> {
  const [row] = await sql<{ n: number }>(
    "select count(*)::int as n from players where game_id = $1",
    [gameId],
  );
  return row?.n ?? 0;
}

// ---------- create / join / settings ----------

export async function createGame(
  rawLanguage?: unknown,
  rawPrompt?: unknown,
): Promise<{ code: string; hostToken: string }> {
  const language: Language = isLanguage(rawLanguage) ? rawLanguage : "en";
  const prompt = cleanPrompt(rawPrompt);
  let customCategories: CustomCategory[] | null = null;
  if (prompt) {
    try {
      customCategories = await generateCategories(prompt);
    } catch (error) {
      if (error instanceof GenerateError) throw new GameError(error.message, 502);
      throw error;
    }
  }
  const token = prompt ? null : await requestToken();
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = newGameCode();
    const hostToken = newToken();
    const cutoff = iso(Date.now() - GAME_TTL_MS);
    // Reuse a code only once its old game has expired.
    await sql("delete from games where code = $1 and created_at < $2", [code, cutoff]);
    const rows = await sql<{ code: string }>(
      `insert into games (id, code, host_token, opentdb_token, language, custom_prompt, custom_categories)
       values ($1, $2, $3, $4, $5, $6, $7) on conflict (code) do nothing returning code`,
      [
        newId(),
        code,
        hostToken,
        token,
        language,
        prompt || null,
        customCategories ? JSON.stringify(customCategories) : null,
      ],
    );
    if (rows.length > 0) return { code, hostToken };
  }
  throw new GameError("Could not create a game, try again", 503);
}

export async function joinGame(
  code: string,
  rawName: string,
): Promise<{ playerId: string; token: string; name: string }> {
  const game = await loadGame(code);
  if (game.status === "finished") throw new GameError("This game has ended", 409);
  const name = String(rawName ?? "").replace(/\s+/g, " ").trim().slice(0, 20);
  if (!name) throw new GameError("Enter a name");
  const players = await sql<{ name: string }>(
    "select name from players where game_id = $1",
    [game.id],
  );
  if (players.length >= MAX_PLAYERS) throw new GameError("This game is full", 409);
  if (players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
    throw new GameError("That name is taken in this game", 409);
  }
  const playerId = newId();
  const token = newToken();
  await sql(
    "insert into players (id, game_id, name, token) values ($1, $2, $3, $4)",
    [playerId, game.id, name, token],
  );
  return { playerId, token, name };
}

export async function updateSettings(
  code: string,
  hostToken: string | null,
  patch: Record<string, unknown>,
): Promise<void> {
  const game = await loadGame(code);
  assertHost(game, hostToken);
  if (game.status !== "lobby") throw new GameError("Settings are locked once the game starts", 409);
  const target = clampOrZero(patch.targetScore, LIMITS.targetScore);
  const maxRounds = clampOrZero(patch.maxRounds, LIMITS.maxRounds);
  const round = clampOrZero(patch.roundSeconds, LIMITS.roundSeconds);
  const vote = clampOrZero(patch.voteSeconds, LIMITS.voteSeconds);
  const difficulty = DIFFICULTIES.includes(patch.difficulty as Difficulty)
    ? (patch.difficulty as Difficulty)
    : undefined;
  const language = isLanguage(patch.language) ? patch.language : undefined;
  await sql(
    `update games set
       target_score = coalesce($2, target_score),
       round_seconds = coalesce($3, round_seconds),
       vote_seconds = coalesce($4, vote_seconds),
       difficulty = coalesce($5, difficulty),
       max_rounds = coalesce($6, max_rounds),
       language = coalesce($7, language)
     where id = $1`,
    [
      game.id,
      target ?? null,
      round ?? null,
      vote ?? null,
      difficulty ?? null,
      maxRounds ?? null,
      language ?? null,
    ],
  );
}

export async function removePlayer(
  code: string,
  hostToken: string | null,
  playerId: string,
): Promise<void> {
  const game = await loadGame(code);
  assertHost(game, hostToken);
  await sql("delete from players where game_id = $1 and id = $2", [game.id, playerId]);
}

// ---------- phases ----------

async function startVoting(game: GameRow, fromStatuses: Status[]): Promise<boolean> {
  const roundNo = game.round_no + 1;
  const now = Date.now();
  const claimed = await sql(
    `update games set status = 'voting', round_no = $2, phase_started_at = $3,
       phase_ends_at = $4, last_error = null
     where id = $1 and round_no = $5 and status = any($6::text[]) returning id`,
    [
      game.id,
      roundNo,
      iso(now),
      deadline(now, game.vote_seconds),
      game.round_no,
      fromStatuses,
    ],
  );
  if (claimed.length === 0) return false;
  const pool: RoundCategory[] = game.custom_categories?.length
    ? game.custom_categories.map((c) => ({ id: c.id, name: c.en, da: c.da }))
    : CATEGORIES;
  const options = shuffle(pool).slice(0, OPTIONS_PER_VOTE);
  await sql(
    `insert into rounds (id, game_id, round_no, category_options)
     values ($1, $2, $3, $4) on conflict (game_id, round_no) do nothing`,
    [newId(), game.id, roundNo, JSON.stringify(options)],
  );
  return true;
}

async function voteTallies(round: RoundRow): Promise<Map<number, number>> {
  const rows = await sql<{ category_id: number; n: number }>(
    "select category_id, count(*)::int as n from votes where round_id = $1 group by category_id",
    [round.id],
  );
  return new Map(rows.map((r) => [r.category_id, r.n]));
}

/** Most votes wins; a tie (or no votes) is settled at random among the leaders. */
function pickCategory(options: Category[], tallies: Map<number, number>): Category {
  const best = Math.max(...options.map((o) => tallies.get(o.id) ?? 0));
  const leaders = options.filter((o) => (tallies.get(o.id) ?? 0) === best);
  return leaders[randomIndex(leaders.length)];
}

/** voting → loading. Only one caller wins the claim. */
async function claimLoading(game: GameRow): Promise<boolean> {
  const now = Date.now();
  const claimed = await sql(
    `update games set status = 'loading', phase_started_at = $2, phase_ends_at = null
     where id = $1 and round_no = $3 and (status = 'voting' or (status = 'loading' and phase_started_at < $4))
     returning id`,
    [game.id, iso(now), game.round_no, iso(now - loadingStaleMs(game))],
  );
  return claimed.length > 0;
}

/** loading → question: picks the category and fetches the question. */
async function loadQuestion(game: GameRow): Promise<void> {
  const round = await currentRound(game);
  if (!round) return;

  let category: RoundCategory;
  if (round.category_id != null) {
    category = round.category_options.find((c) => c.id === round.category_id) ?? {
      id: round.category_id,
      name: round.category_name ?? categoryName(round.category_id),
    };
  } else {
    category = pickCategory(round.category_options, await voteTallies(round));
    await sql("update rounds set category_id = $2, category_name = $3 where id = $1", [
      round.id,
      category.id,
      category.name,
    ]);
  }

  try {
    const custom = Boolean(game.custom_prompt);
    const q = custom
      ? await generateQuestion({
          prompt: game.custom_prompt ?? "",
          category: category.name,
          difficulty: game.difficulty,
          language: game.language,
          previous: await previousQuestions(game),
        })
      : await fetchQuestion({
          categoryId: category.id,
          difficulty: game.difficulty,
          token: game.opentdb_token,
        });
    const answers =
      q.type === "boolean" ? ["True", "False"] : shuffle([q.correct, ...q.incorrect]);
    const correctIndex = answers.indexOf(q.correct);
    // AI questions are written in the game's language already; only True/False is fixed.
    // Translated answers keep their order, so the correct index still holds.
    // If translation is unavailable, the round goes ahead in English.
    const translated = custom
      ? {
          question: q.question,
          answers:
            q.type === "boolean" && game.language !== "en"
              ? answers.map((a) => BOOLEAN_ANSWERS[game.language as "da"][a] ?? a)
              : answers,
        }
      : await translateQuestion(q, answers, game.language);
    await sql(
      `update rounds set question = $2, question_type = $3, difficulty = $4,
         answers = $5, correct_index = $6 where id = $1`,
      [
        round.id,
        translated?.question ?? q.question,
        q.type,
        q.difficulty,
        JSON.stringify(translated?.answers ?? answers),
        correctIndex,
      ],
    );
    const start = Date.now();
    await sql(
      `update games set status = 'question', phase_started_at = $2, phase_ends_at = $3, last_error = null
       where id = $1 and status = 'loading' and round_no = $4`,
      [game.id, iso(start), deadline(start, game.round_seconds), game.round_no],
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not get a question";
    // Back to a short vote window; the chosen category is kept and retried.
    await sql(
      `update games set status = 'voting', phase_ends_at = $2, last_error = $3
       where id = $1 and status = 'loading' and round_no = $4`,
      [game.id, iso(Date.now() + 6000), message, game.round_no],
    );
  }
}

/** Earlier questions in this game, so AI questions don't repeat. */
async function previousQuestions(game: GameRow): Promise<string[]> {
  const rows = await sql<{ question: string }>(
    "select question from rounds where game_id = $1 and question is not null order by round_no",
    [game.id],
  );
  return rows.map((r) => r.question);
}

async function lockQuestion(game: GameRow): Promise<void> {
  await sql(
    `update games set status = 'locked', phase_ends_at = $2
     where id = $1 and status = 'question' and round_no = $3`,
    [game.id, iso(Date.now()), game.round_no],
  );
}

/** Moves time-based phases along. Called on every read and write. */
async function advance(game: GameRow, force = false): Promise<GameRow> {
  const now = Date.now();
  const ends = ms(game.phase_ends_at);
  const started = ms(game.phase_started_at) ?? 0;

  if (game.status === "voting") {
    let ready = force || (ends != null && ends <= now);
    if (!ready && !game.last_error) {
      const round = await currentRound(game);
      const players = await playerCount(game.id);
      if (round && players > 0) {
        const [v] = await sql<{ n: number }>(
          "select count(*)::int as n from votes where round_id = $1",
          [round.id],
        );
        ready = (v?.n ?? 0) >= players;
      }
    }
    // The OpenTDB call can take a while, so it finishes after the response.
    if (ready && (await claimLoading(game))) after(loadQuestion(game).catch(console.error));
  } else if (game.status === "loading" && now - started > loadingStaleMs(game)) {
    if (await claimLoading(game)) after(loadQuestion(game).catch(console.error));
  } else if (game.status === "question") {
    let ready = force || (ends != null && ends <= now);
    if (!ready) {
      const round = await currentRound(game);
      const players = await playerCount(game.id);
      if (round && players > 0) {
        const [a] = await sql<{ n: number }>(
          "select count(*)::int as n from answers where round_id = $1",
          [round.id],
        );
        ready = (a?.n ?? 0) >= players;
      }
    }
    if (ready) await lockQuestion(game);
  } else {
    return game;
  }
  return loadGame(game.code);
}

// ---------- actions ----------

export async function startGame(code: string, hostToken: string | null): Promise<void> {
  const game = await loadGame(code);
  assertHost(game, hostToken);
  if (game.status !== "lobby") throw new GameError("The game has already started", 409);
  if ((await playerCount(game.id)) === 0) throw new GameError("Wait for at least one player");
  await startVoting(game, ["lobby"]);
}

export async function closeVoting(code: string, hostToken: string | null): Promise<void> {
  const game = await loadGame(code);
  assertHost(game, hostToken);
  if (game.status !== "voting") throw new GameError("Voting is not open", 409);
  await advance(game, true);
}

export async function castVote(
  code: string,
  playerToken: string | null,
  categoryId: number,
): Promise<void> {
  const game = await advance(await loadGame(code));
  const player = await loadPlayer(game, playerToken);
  if (game.status !== "voting") throw new GameError("Voting is closed", 409);
  const round = await currentRound(game);
  if (!round || !round.category_options.some((c) => c.id === categoryId)) {
    throw new GameError("Pick one of the categories shown");
  }
  await sql(
    `insert into votes (round_id, player_id, category_id) values ($1, $2, $3)
     on conflict (round_id, player_id) do update set category_id = excluded.category_id`,
    [round.id, player.id, categoryId],
  );
  await advance(game);
}

export async function submitAnswer(
  code: string,
  playerToken: string | null,
  answerIndex: number,
): Promise<void> {
  const game = await advance(await loadGame(code));
  const player = await loadPlayer(game, playerToken);
  if (game.status !== "question") throw new GameError("Time is up", 409);
  const round = await currentRound(game);
  if (!round?.answers || !Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex >= round.answers.length) {
    throw new GameError("Pick one of the answers");
  }
  const inserted = await sql(
    `insert into answers (round_id, player_id, answer_index, correct) values ($1, $2, $3, $4)
     on conflict (round_id, player_id) do nothing returning player_id`,
    [round.id, player.id, answerIndex, answerIndex === round.correct_index],
  );
  if (inserted.length === 0) throw new GameError("Your answer is already locked", 409);
  await advance(game);
}

export async function revealAnswer(code: string, hostToken: string | null): Promise<void> {
  const game = await loadGame(code);
  assertHost(game, hostToken);
  const claimed = await sql(
    `update games set status = 'revealed', phase_ends_at = null
     where id = $1 and round_no = $2 and status in ('question', 'locked') returning id`,
    [game.id, game.round_no],
  );
  if (claimed.length === 0) throw new GameError("Nothing to reveal right now", 409);
  const round = await currentRound(game);
  if (!round) return;
  await sql(
    `update players set score = score + 1
     where id in (select player_id from answers where round_id = $1 and correct)`,
    [round.id],
  );
}

export async function nextRound(code: string, hostToken: string | null): Promise<void> {
  const game = await loadGame(code);
  assertHost(game, hostToken);
  if (game.status !== "revealed") throw new GameError("Reveal the answer first", 409);
  const [top] = await sql<{ score: number }>(
    "select coalesce(max(score), 0)::int as score from players where game_id = $1",
    [game.id],
  );
  const targetReached = game.target_score > 0 && (top?.score ?? 0) >= game.target_score;
  const lastRoundPlayed = game.max_rounds > 0 && game.round_no >= game.max_rounds;
  if (targetReached || lastRoundPlayed) {
    await sql("update games set status = 'finished', phase_ends_at = null where id = $1 and status = 'revealed'", [game.id]);
    return;
  }
  await startVoting(game, ["revealed"]);
}

export async function endGame(code: string, hostToken: string | null): Promise<void> {
  const game = await loadGame(code);
  assertHost(game, hostToken);
  await sql("update games set status = 'finished', phase_ends_at = null where id = $1", [game.id]);
}

// ---------- state ----------

function rankPlayers(players: PlayerRow[]): PlayerView[] {
  const sorted = [...players].sort(
    (a, b) => b.score - a.score || (ms(a.created_at) ?? 0) - (ms(b.created_at) ?? 0),
  );
  let rank = 0;
  let last = -1;
  return sorted.map((p, i) => {
    if (p.score !== last) {
      rank = i + 1;
      last = p.score;
    }
    return { id: p.id, name: p.name, score: p.score, rank };
  });
}

export async function getState(
  code: string,
  opts: { hostToken?: string | null; playerToken?: string | null },
): Promise<GameState> {
  const game = await advance(await loadGame(code));
  const isHost = Boolean(opts.hostToken && opts.hostToken === game.host_token);
  const players = await sql<PlayerRow>("select * from players where game_id = $1", [game.id]);
  const ranked = rankPlayers(players);
  const round = await currentRound(game);
  const revealed = game.status === "revealed" || game.status === "finished";
  const language: Language = isLanguage(game.language) ? game.language : "en";
  /** A category's name in the game's language (custom categories carry their own). */
  const localName = (c: { name: string; da?: string }) =>
    language === "da" && c.da ? c.da : c.name;

  let roundView: GameState["round"] = null;
  let myVote: number | null = null;
  let myAnswer: { answer_index: number; correct: boolean } | null = null;
  const meRow = opts.playerToken ? players.find((p) => p.token === opts.playerToken) : undefined;

  if (round) {
    const tallies = await voteTallies(round);
    const answerRows = await sql<{ player_id: string; answer_index: number; correct: boolean }>(
      "select player_id, answer_index, correct from answers where round_id = $1",
      [round.id],
    );
    const showQuestion = !["voting", "loading"].includes(game.status);
    let answerCounts: number[] | null = null;
    if (revealed && round.answers) {
      answerCounts = round.answers.map(
        (_, i) => answerRows.filter((a) => a.answer_index === i).length,
      );
    }
    roundView = {
      categoryOptions: round.category_options.map((c) => ({
        id: c.id,
        name: localName(c),
        votes: tallies.get(c.id) ?? 0,
      })),
      votesCast: [...tallies.values()].reduce((a, b) => a + b, 0),
      categoryId: game.status === "voting" ? null : round.category_id,
      categoryName:
        game.status === "voting" || !round.category_name
          ? null
          : localName(
              round.category_options.find((c) => c.id === round.category_id) ?? {
                name: round.category_name,
              },
            ),
      question: showQuestion ? round.question : null,
      questionType: showQuestion ? round.question_type : null,
      difficulty: showQuestion ? round.difficulty : null,
      answers: showQuestion ? round.answers : null,
      answeredCount: answerRows.length,
      correctIndex: revealed ? round.correct_index : null,
      answerCounts,
    };
    if (meRow) {
      const [v] = await sql<{ category_id: number }>(
        "select category_id from votes where round_id = $1 and player_id = $2",
        [round.id, meRow.id],
      );
      myVote = v?.category_id ?? null;
      myAnswer = answerRows.find((a) => a.player_id === meRow.id) ?? null;
    }
  }

  const meRank = meRow ? ranked.find((p) => p.id === meRow.id) : undefined;

  return {
    code: game.code,
    status: game.status,
    serverNow: Date.now(),
    settings: {
      targetScore: game.target_score,
      maxRounds: game.max_rounds,
      difficulty: game.difficulty,
      language,
      roundSeconds: game.round_seconds,
      voteSeconds: game.vote_seconds,
      customPrompt: game.custom_prompt,
      customCategories: game.custom_categories
        ? game.custom_categories.map((c) => (language === "da" ? c.da : c.en))
        : null,
    },
    roundNo: game.round_no,
    isFinalRound: game.max_rounds > 0 && game.round_no >= game.max_rounds,
    phaseEndsAt: ms(game.phase_ends_at),
    error: isHost ? game.last_error : null,
    players: ranked,
    round: roundView,
    me: meRow
      ? {
          id: meRow.id,
          name: meRow.name,
          score: meRow.score,
          rank: meRank?.rank ?? ranked.length,
          votedCategoryId: myVote,
          answered: myAnswer != null,
          answerIndex: revealed && myAnswer ? myAnswer.answer_index : null,
          correct: revealed && myAnswer ? myAnswer.correct : null,
        }
      : null,
    isHost,
  };
}
