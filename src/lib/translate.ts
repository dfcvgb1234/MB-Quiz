/**
 * Translates OpenTDB questions with the Claude API. Server-side only.
 * Needs ANTHROPIC_API_KEY. Without it, or if a call fails, the question stays
 * in English so a round is never blocked by translation.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaJSONSchemaOutputFormat } from "@anthropic-ai/sdk/helpers/beta/json-schema";
import type { Language } from "@/lib/i18n";
import type { TriviaQuestion } from "@/lib/opentdb";

const LANGUAGE_NAMES: Record<Exclude<Language, "en">, string> = { da: "Danish" };

/** True/False are fixed, so they are not sent to the model. */
const BOOLEAN_ANSWERS: Record<Exclude<Language, "en">, Record<string, string>> = {
  da: { True: "Sandt", False: "Falsk" },
};

let client: Anthropic | null = null;
function getClient(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  // The loading phase is retried after 45 s, so keep a single call well under that.
  client ??= new Anthropic({ timeout: 15_000, maxRetries: 1 });
  return client;
}

const SYSTEM = `You translate pub-quiz trivia questions from English for a live quiz game.
Rules:
- Translate the question and every answer into natural, everyday target-language wording that a player would read on a phone.
- Keep the meaning exact: the correct answer must still be correct and the wrong answers still wrong.
- Keep proper names, titles of films, books, songs and games, brand names, and code as they are commonly known in the target language. If a work is usually known by its English title there, keep the English title.
- Numbers, years and units stay the same value. Use the target language's number formatting.
- If the question depends on English wording (spelling, rhymes, letters, abbreviations), translate the rest and keep the English words it is about in quotes.
- Return exactly as many answers as you were given, in the same order.`;

export type TranslatedQuestion = { question: string; answers: string[] };

/**
 * Translates a question and its answers, keeping the answers' order so the
 * correct index stays valid. Returns null to fall back to English.
 */
export async function translateQuestion(
  q: Pick<TriviaQuestion, "question" | "type">,
  answers: string[],
  language: Language,
): Promise<TranslatedQuestion | null> {
  if (language === "en") return null;
  const anthropic = getClient();
  if (!anthropic) {
    console.warn("ANTHROPIC_API_KEY is not set, so questions stay in English");
    return null;
  }

  const boolean = q.type === "boolean";
  const fixedAnswers = boolean ? answers.map((a) => BOOLEAN_ANSWERS[language][a] ?? a) : null;
  const toTranslate = {
    question: q.question,
    answers: boolean ? [] : answers,
  };

  try {
    const response = await anthropic.beta.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      output_config: {
        effort: "low",
        format: betaJSONSchemaOutputFormat({
          type: "object",
          properties: {
            question: { type: "string" },
            answers: { type: "array", items: { type: "string" } },
          },
          required: ["question", "answers"],
          additionalProperties: false,
        }),
      },
      // A declined request is re-run on Anthropic's recommended fallback model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: `Translate into ${LANGUAGE_NAMES[language]}.\n\n${JSON.stringify(toTranslate)}`,
        },
      ],
    });

    if (response.stop_reason === "refusal") {
      console.warn("Translation was refused", response.stop_details);
      return null;
    }
    const out = response.parsed_output;
    if (!out || !out.question.trim()) return null;
    if (fixedAnswers) return { question: out.question.trim(), answers: fixedAnswers };
    if (out.answers.length !== answers.length || out.answers.some((a) => !a.trim())) {
      console.warn("Translation returned the wrong number of answers, keeping English");
      return null;
    }
    return { question: out.question.trim(), answers: out.answers.map((a) => a.trim()) };
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      console.error("Translation failed: ANTHROPIC_API_KEY was rejected");
    } else if (error instanceof Anthropic.RateLimitError) {
      console.error("Translation failed: rate limited");
    } else if (error instanceof Anthropic.APIError) {
      console.error(`Translation failed: API error ${error.status}`, error.message);
    } else {
      console.error("Translation failed", error);
    }
    return null;
  }
}
