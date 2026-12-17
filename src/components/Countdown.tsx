"use client";

import { useEffect, useState } from "react";

export function useSecondsLeft(endsAt: number | null, clockOffset: number): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (endsAt == null) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [endsAt]);
  if (endsAt == null) return null;
  return Math.max(0, Math.ceil((endsAt - (now + clockOffset)) / 1000));
}

export function Countdown({
  endsAt,
  clockOffset,
  total,
  size = "lg",
}: {
  endsAt: number | null;
  clockOffset: number;
  total: number;
  size?: "lg" | "sm";
}) {
  const left = useSecondsLeft(endsAt, clockOffset);
  if (left == null) return null;
  const pct = total > 0 ? Math.min(100, (left / total) * 100) : 0;
  return (
    <div className={`countdown countdown-${size}${left <= 5 ? " urgent" : ""}`}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="50" r="44" className="track" />
        <circle
          cx="50"
          cy="50"
          r="44"
          className="bar"
          strokeDasharray={`${(pct / 100) * 276.5} 276.5`}
        />
      </svg>
      <span>{left}</span>
    </div>
  );
}
