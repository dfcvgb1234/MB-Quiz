"use client";

/** Device-local tokens so a refresh or a locked phone rejoins the same game. */
const hostKey = (code: string) => `mbquiz-host-${code}`;
const playerKey = (code: string) => `mbquiz-player-${code}`;

export type StoredPlayer = { token: string; playerId: string; name: string };

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export const readHostToken = (code: string) => read<string>(hostKey(code));
export const writeHostToken = (code: string, token: string) =>
  localStorage.setItem(hostKey(code), JSON.stringify(token));

export const readPlayer = (code: string) => read<StoredPlayer>(playerKey(code));
export const writePlayer = (code: string, player: StoredPlayer) =>
  localStorage.setItem(playerKey(code), JSON.stringify(player));
export const clearPlayer = (code: string) => localStorage.removeItem(playerKey(code));
