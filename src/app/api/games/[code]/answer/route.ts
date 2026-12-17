import { body, handle, playerToken, type CodeContext } from "@/lib/api";
import { submitAnswer } from "@/lib/game";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: CodeContext) {
  const { code } = await context.params;
  const data = await body(request);
  return handle(() => submitAnswer(code, playerToken(request), Number(data.answerIndex)));
}
