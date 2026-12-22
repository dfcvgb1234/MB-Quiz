import { body, handle, hostToken, type CodeContext } from "@/lib/api";
import {
  closeVoting,
  endGame,
  GameError,
  nextRound,
  removePlayer,
  revealAnswer,
  startGame,
} from "@/lib/game";

export const dynamic = "force-dynamic";
// Loading an AI question (with web search) runs after the response.
export const maxDuration = 120;

/** Host controls: start, close-voting, reveal, next, end, kick. */
export async function POST(request: Request, context: CodeContext) {
  const { code } = await context.params;
  const data = await body(request);
  const token = hostToken(request);
  return handle(async () => {
    switch (data.action) {
      case "start":
        return startGame(code, token);
      case "close-voting":
        return closeVoting(code, token);
      case "reveal":
        return revealAnswer(code, token);
      case "next":
        return nextRound(code, token);
      case "end":
        return endGame(code, token);
      case "kick":
        return removePlayer(code, token, String(data.playerId ?? ""));
      default:
        throw new GameError("Unknown action");
    }
  });
}
