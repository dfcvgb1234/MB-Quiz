"use client";

export type Tokens = { hostToken?: string | null; playerToken?: string | null };

export function authHeaders(tokens: Tokens): Record<string, string> {
  const headers: Record<string, string> = {};
  if (tokens.hostToken) headers["x-host-token"] = tokens.hostToken;
  if (tokens.playerToken) headers["x-player-token"] = tokens.playerToken;
  return headers;
}

/** POSTs JSON and returns the parsed reply, throwing the server's error message. */
export async function post<T = unknown>(
  url: string,
  data: unknown,
  tokens: Tokens = {},
): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(tokens) },
    body: JSON.stringify(data ?? {}),
  });
  const reply = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(reply.error ?? `Request failed (${res.status})`);
  return reply as T;
}
