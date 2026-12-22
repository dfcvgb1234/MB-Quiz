/**
 * Shared Claude API client. Server-side only. Needs ANTHROPIC_API_KEY.
 */
import Anthropic from "@anthropic-ai/sdk";

export const MODEL = "claude-opus-5-5";

/** Beta header for server-side fallbacks: a declined request is re-run on Anthropic's recommended fallback model. */
export const FALLBACK_BETA = "server-side-fallback-2026-07-01";

let client: Anthropic | null = null;

/** null when no API key is configured. Per-call timeouts are set by the caller. */
export function getClient(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  client ??= new Anthropic({ timeout: 15_000, maxRetries: 1 });
  return client;
}

export function logApiError(what: string, error: unknown) {
  if (error instanceof Anthropic.AuthenticationError) {
    console.error(`${what} failed: ANTHROPIC_API_KEY was rejected`);
  } else if (error instanceof Anthropic.RateLimitError) {
    console.error(`${what} failed: rate limited`);
  } else if (error instanceof Anthropic.APIError) {
    console.error(`${what} failed: API error ${error.status}`, error.message);
  } else {
    console.error(`${what} failed`, error);
  }
}
