import { body, handle, json, type CodeContext } from "@/lib/api";
import { joinGame } from "@/lib/game";
import { clientKey, rateLimit } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: CodeContext) {
  const { code } = await context.params;
  if (!rateLimit(`join:${clientKey(request)}`, { limit: 60, windowMs: 60_000 })) {
    return json({ error: "Too many joins, wait a minute" }, 429);
  }
  const data = await body(request);
  return handle(() => joinGame(code, String(data.name ?? "")));
}
