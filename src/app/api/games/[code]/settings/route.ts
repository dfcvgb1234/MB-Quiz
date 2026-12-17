import { body, handle, hostToken, type CodeContext } from "@/lib/api";
import { updateSettings } from "@/lib/game";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: CodeContext) {
  const { code } = await context.params;
  const data = await body(request);
  return handle(() => updateSettings(code, hostToken(request), data));
}
