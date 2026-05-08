import { NextResponse } from "next/server";

import { fail, ok, type ApiResponse } from "@/lib/api/response";
import { AiServiceError, generateStartupBatch } from "@/lib/ai/service";
import { startupGenerationSchema, type StartupGenerationOutput } from "@/lib/ai/schemas";
import type { StartupGenerationBatch } from "@/lib/ai/ensemble";
import { checkRateLimit } from "@/lib/api/rate-limit";

const RATE_LIMIT = 10;
const WINDOW_MS = 60_000;

export async function POST(
  request: Request
): Promise<NextResponse<ApiResponse<StartupGenerationBatch<StartupGenerationOutput>>>> {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rateCheck = checkRateLimit(ip, RATE_LIMIT, WINDOW_MS);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      fail("RATE_LIMITED", "Too many requests. Please wait before retrying."),
      { status: 429, headers: { "Retry-After": String(Math.ceil(rateCheck.retryAfterMs / 1000)) } }
    );
  }

  const started = Date.now();

  try {
    const body = await request.json();
    const parsed = startupGenerationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        fail("INVALID_INPUT", "Request payload validation failed.", parsed.error.issues[0]?.message),
        { status: 400 }
      );
    }

    const batch = await generateStartupBatch(parsed.data);

    return NextResponse.json(ok(batch, { latencyMs: Date.now() - started }));
  } catch (error) {
    if (
      error instanceof AiServiceError ||
      (error && typeof error === "object" && (error as { name?: string }).name === "AiServiceError")
    ) {
      const aiError = error as { code?: string; message?: string; details?: string };
      return NextResponse.json(
        fail(aiError.code ?? "AI_SERVICE_ERROR", aiError.message ?? "AI service error", aiError.details),
        { status: 502 }
      );
    }
    return NextResponse.json(
      fail("INTERNAL_ERROR", "Unexpected server error.", error instanceof Error ? error.message : String(error)),
      { status: 500 }
    );
  }
}
