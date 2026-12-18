import type { PlayerView } from "@/lib/game";
import type { Dictionary } from "@/lib/i18n";

/** Top three places; players tied on score share a place. */
export function Podium({ players, t }: { players: PlayerView[]; t: Dictionary }) {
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
            <div className="pts">{t.pts(group[0].score)}</div>
            <div className="block">{i + 1}</div>
          </div>
        );
      })}
    </div>
  );
}
