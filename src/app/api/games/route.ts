import { body, handle, json } from "@/lib/api";
import { createGame } from "@/lib/game";
import { clientKey, rateLimit } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";
// A custom game waits for Claude to write its categories.
export const maxDuration = 60;

export async function POST(request: Request) {
  if (!rateLimit(`create:${clientKey(request)}`, { limit: 20, windowMs: 60_000 })) {
    return json({ error: "Too many new games, wait a minute" }, 429);
  }
  const data = await body(request);
  return handle(() => createGame(data.language, data.prompt));
}
