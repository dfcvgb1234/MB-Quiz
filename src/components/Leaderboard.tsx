import type { PlayerView } from "@/lib/game";

export function Leaderboard({
  players,
  target,
  limit = 10,
  highlightId,
}: {
  players: PlayerView[];
  target: number;
  limit?: number;
  highlightId?: string;
}) {
  if (players.length === 0) return null;
  // Bars fill towards the target, or towards the leader when there is no target.
  const scale = target > 0 ? target : Math.max(1, ...players.map((p) => p.score));
  return (
    <ol className="leaderboard">
      {players.slice(0, limit).map((p) => (
        <li key={p.id} className={p.id === highlightId ? "me" : undefined}>
          <span className="rank">{p.rank}</span>
          <span className="name">{p.name}</span>
          <span className="meter" aria-hidden>
            <span style={{ width: `${Math.min(100, (p.score / scale) * 100)}%` }} />
          </span>
          <span className="score">{p.score}</span>
        </li>
      ))}
    </ol>
  );
}
