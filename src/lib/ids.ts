import { randomBytes, randomInt } from "node:crypto";

export function newId(): string {
  return randomBytes(16).toString("hex");
}

export function newToken(): string {
  return randomBytes(24).toString("hex");
}

/** Six digits, never starting with 0 so it reads well on the big screen. */
export function newGameCode(): string {
  return String(randomInt(100_000, 1_000_000));
}

export function randomIndex(length: number): number {
  return randomInt(0, length);
}

export function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
