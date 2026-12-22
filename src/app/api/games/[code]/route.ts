import { handle, hostToken, playerToken, type CodeContext } from "@/lib/api";
import { getState } from "@/lib/game";

export const dynamic = "force-dynamic";
// Moving from voting to a question can wait on OpenTDB's rate limit.
// Loading an AI question (with web search) runs after the response.
export const maxDuration = 120;

export async function GET(request: Request, context: CodeContext) {
  const { code } = await context.params;
  return handle(() =>
    getState(code, { hostToken: hostToken(request), playerToken: playerToken(request) }),
  );
}
