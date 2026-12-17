import type { PlayerView } from "@/lib/game";

/** Top three places; players tied on score share a place. */
export function Podium({ players }: { players: PlayerView[] }) {
  const places = [1, 2, 3].map((rank) => players.filter((p) => p.rank === rank));
  const order = [1, 0, 2]; // 2nd, 1st, 3rd
  return (
    <div className="podium">
      {order.map((i) => {
        const group = places[i];
        if (group.length === 0) return null;
        return (
          <div key={i} className={`step p${i + 1}`}>
            <div className="who">{group.map((p) => p.name).join(" & ")}</div>
            <div className="pts">{group[0].score} pts</div>
            <div className="block">{i + 1}</div>
          </div>
        );
      })}
    </div>
  );
}
