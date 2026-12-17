import { GameError } from "@/lib/game";

export type CodeContext = { params: Promise<{ code: string }> };

export function hostToken(request: Request): string | null {
  return request.headers.get("x-host-token");
}

export function playerToken(request: Request): string | null {
  return request.headers.get("x-player-token");
}

export async function body(request: Request): Promise<Record<string, unknown>> {
  try {
    const data = await request.json();
    return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

/** Runs a handler and turns GameErrors into JSON error replies. */
export async function handle(fn: () => Promise<unknown>): Promise<Response> {
  try {
    const result = await fn();
    return json(result ?? { ok: true });
  } catch (error) {
    if (error instanceof GameError) return json({ error: error.message }, error.status);
    console.error(error);
    return json({ error: "Something went wrong" }, 500);
  }
}
