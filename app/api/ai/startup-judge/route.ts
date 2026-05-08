import { NextResponse } from "next/server";
import { z } from "zod";

import { fail, ok, type ApiResponse } from "@/lib/api/response";
import { AVAILABLE_MODELS } from "@/lib/ai/models";
import { runJudge, type JudgeVerdict } from "@/lib/ai/ensemble";
import { AiClientError } from "@/lib/ai/client";
import { checkRateLimit } from "@/lib/api/rate-limit";

const RATE_LIMIT = 20;
const WINDOW_MS = 60_000;

const judgeRequestSchema = z.object({
  options: z
    .array(
      z.object({
        optionId: z.string().min(1),
        model: z.enum(AVAILABLE_MODELS),
        data: z.record(z.string(), z.unknown()),
      })
    )
    .min(1)
    .max(3),
  judgeModel: z.enum(AVAILABLE_MODELS),
  inputSummary: z.string().min(5).max(800),
});

export async function POST(request: Request): Promise<NextResponse<ApiResponse<JudgeVerdict>>> {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rateCheck = checkRateLimit(ip, RATE_LIMIT, WINDOW_MS);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      fail("RATE_LIMITED", "Too many requests. Please wait before retrying."),
      { status: 429, headers: { "Retry-After": String(Math.ceil(rateCheck.retryAfterMs / 1000)) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = judgeRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        fail("INVALID_INPUT", "Invalid judge request payload.", parsed.error.issues[0]?.message),
        { status: 400 }
      );
    }

    const { options, judgeModel, inputSummary } = parsed.data;

    const verdict = await runJudge(options, inputSummary, judgeModel);

    return NextResponse.json(ok(verdict));
  } catch (error) {
    if (error instanceof AiClientError) {
      const status = error.code === "INCONCLUSIVE_JUDGMENT" ? 422 : 502;
      return NextResponse.json(fail(error.code, error.message, error.details), { status });
    }
    return NextResponse.json(
      fail("INTERNAL_ERROR", "Judge model error.", error instanceof Error ? error.message : String(error)),
      { status: 500 }
    );
  }
}
