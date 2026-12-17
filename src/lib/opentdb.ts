/**
 * Open Trivia Database client (https://opentdb.com).
 * Server-side only. OpenTDB allows one request per IP every 5 seconds, so
 * rate-limit replies (code 5) are retried after a pause.
 */

export type Category = { id: number; name: string };

/** The OpenTDB category list (api_category.php). It rarely changes, so it is kept here. */
export const CATEGORIES: Category[] = [
  { id: 9, name: "General Knowledge" },
  { id: 10, name: "Books" },
  { id: 11, name: "Film" },
  { id: 12, name: "Music" },
  { id: 13, name: "Musicals & Theatres" },
  { id: 14, name: "Television" },
  { id: 15, name: "Video Games" },
  { id: 16, name: "Board Games" },
  { id: 17, name: "Science & Nature" },
  { id: 18, name: "Computers" },
  { id: 19, name: "Mathematics" },
  { id: 20, name: "Mythology" },
  { id: 21, name: "Sports" },
  { id: 22, name: "Geography" },
  { id: 23, name: "History" },
  { id: 24, name: "Politics" },
  { id: 25, name: "Art" },
  { id: 26, name: "Celebrities" },
  { id: 27, name: "Animals" },
  { id: 28, name: "Vehicles" },
  { id: 29, name: "Comics" },
  { id: 30, name: "Gadgets" },
  { id: 31, name: "Anime & Manga" },
  { id: 32, name: "Cartoons & Animations" },
];

export function categoryName(id: number): string {
  return CATEGORIES.find((c) => c.id === id)?.name ?? `Category ${id}`;
}

export type Difficulty = "easy" | "medium" | "hard" | "any";
export const DIFFICULTIES: Difficulty[] = ["any", "easy", "medium", "hard"];

export type TriviaQuestion = {
  question: string;
  type: "multiple" | "boolean";
  difficulty: string;
  correct: string;
  incorrect: string[];
};

const BASE = "https://opentdb.com";
const MOCK = process.env.OPENTDB_MOCK === "1";

type ApiResponse = {
  response_code: number;
  results?: Array<{
    type: string;
    difficulty: string;
    category: string;
    question: string;
    correct_answer: string;
    incorrect_answers: string[];
  }>;
  token?: string;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getJson(url: string): Promise<ApiResponse> {
  const res = await fetch(url, { cache: "no-store" });
  if (res.status === 429) return { response_code: 5 };
  if (!res.ok) throw new Error(`OpenTDB HTTP ${res.status}`);
  return (await res.json()) as ApiResponse;
}

/** Calls OpenTDB, waiting out rate limits (code 5) a few times. */
async function call(url: string): Promise<ApiResponse> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const data = await getJson(url);
    if (data.response_code !== 5) return data;
    await sleep(5200);
  }
  throw new Error("OpenTDB is rate limiting, try again in a moment");
}

/** A session token stops questions repeating within one game. Optional. */
export async function requestToken(): Promise<string | null> {
  if (MOCK) return "mock-token";
  try {
    const data = await getJson(`${BASE}/api_token.php?command=request`);
    return data.response_code === 0 && data.token ? data.token : null;
  } catch {
    return null;
  }
}

async function resetToken(token: string): Promise<void> {
  try {
    await call(
      `${BASE}/api_token.php?command=reset&token=${encodeURIComponent(token)}`,
    );
  } catch {
    // a fresh question without the token still works
  }
}

const decode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

/**
 * One random question in a category. If the chosen difficulty has none left,
 * falls back to any difficulty in that category.
 */
export async function fetchQuestion(opts: {
  categoryId: number;
  difficulty: Difficulty;
  token: string | null;
}): Promise<TriviaQuestion> {
  if (MOCK) return mockQuestion(opts.categoryId, opts.difficulty);

  const build = (difficulty: Difficulty, token: string | null) => {
    const params = new URLSearchParams({
      amount: "1",
      category: String(opts.categoryId),
      encode: "url3986",
    });
    if (difficulty !== "any") params.set("difficulty", difficulty);
    if (token) params.set("token", token);
    return `${BASE}/api.php?${params}`;
  };

  const attempts: Array<[Difficulty, string | null]> = [
    [opts.difficulty, opts.token],
  ];
  if (opts.difficulty !== "any") attempts.push(["any", opts.token]);

  for (let i = 0; i < attempts.length; i++) {
    const [difficulty, token] = attempts[i];
    let data = await call(build(difficulty, token));
    // 3 = token not found, 4 = token has used every question for this query.
    if (token && (data.response_code === 3 || data.response_code === 4)) {
      if (data.response_code === 4) await resetToken(token);
      await sleep(5200);
      data = await call(build(difficulty, data.response_code === 4 ? token : null));
    }
    const q = data.results?.[0];
    if (data.response_code === 0 && q) {
      return {
        question: decode(q.question),
        type: q.type === "boolean" ? "boolean" : "multiple",
        difficulty: decode(q.difficulty),
        correct: decode(q.correct_answer),
        incorrect: q.incorrect_answers.map(decode),
      };
    }
    // 1 = no results for this query: try the next, looser attempt.
    if (i < attempts.length - 1) await sleep(5200);
  }
  throw new Error("OpenTDB had no question for that category");
}

/** Offline questions for local testing (OPENTDB_MOCK=1). */
function mockQuestion(categoryId: number, difficulty: Difficulty): TriviaQuestion {
  const n = Math.floor(Math.random() * 1000);
  if (n % 3 === 0) {
    return {
      question: `Mock ${categoryName(categoryId)} #${n}: The answer to this one is "True".`,
      type: "boolean",
      difficulty: difficulty === "any" ? "easy" : difficulty,
      correct: "True",
      incorrect: ["False"],
    };
  }
  return {
    question: `Mock ${categoryName(categoryId)} #${n}: Which option is "Right answer"?`,
    type: "multiple",
    difficulty: difficulty === "any" ? "medium" : difficulty,
    correct: "Right answer",
    incorrect: ["Wrong one", "Also wrong", "Nope"],
  };
}
