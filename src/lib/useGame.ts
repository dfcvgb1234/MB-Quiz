"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { authHeaders, type Tokens } from "@/lib/client";
import type { GameState } from "@/lib/game";

const POLL_MS = 900;

/**
 * Polls the game state about once a second (works across Vercel's serverless
 * instances), and refreshes right away after the player's own actions.
 */
export function useGame(code: string, tokens: Tokens) {
  const [snapshot, setSnapshot] = useState<{ state: GameState; key: string } | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [offline, setOffline] = useState(false);
  const [clockOffset, setClockOffset] = useState(0);
  const inFlight = useRef(false);
  const { hostToken, playerToken } = tokens;
  // Replies to requests sent with an older token (e.g. just before joining) are dropped.
  const tokenKey = `${hostToken ?? ""}|${playerToken ?? ""}`;
  const currentKey = useRef(tokenKey);
  useEffect(() => {
    currentKey.current = tokenKey;
  }, [tokenKey]);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const sent = Date.now();
      const res = await fetch(`/api/games/${encodeURIComponent(code)}`, {
        headers: authHeaders({ hostToken, playerToken }),
        cache: "no-store",
      });
      if (currentKey.current !== tokenKey) return;
      if (res.status === 404) {
        setNotFound(true);
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as GameState;
      if (currentKey.current !== tokenKey) return;
      const received = Date.now();
      setClockOffset(data.serverNow - (sent + received) / 2);
      setSnapshot({ state: data, key: tokenKey });
      setNotFound(false);
      setOffline(false);
    } catch {
      setOffline(true);
    } finally {
      inFlight.current = false;
    }
  }, [code, hostToken, playerToken, tokenKey]);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const loop = async () => {
      await refresh();
      if (!stopped) timer = setTimeout(loop, POLL_MS);
    };
    void loop();
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  return {
    state: snapshot?.state ?? null,
    /** True when the state was fetched with the current tokens. */
    fresh: snapshot?.key === tokenKey,
    notFound,
    offline,
    clockOffset,
    refresh,
  };
}
