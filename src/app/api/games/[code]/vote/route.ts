import { body, handle, playerToken, type CodeContext } from "@/lib/api";
import { castVote } from "@/lib/game";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request, context: CodeContext) {
  const { code } = await context.params;
  const data = await body(request);
  return handle(() => castVote(code, playerToken(request), Number(data.categoryId)));
}
