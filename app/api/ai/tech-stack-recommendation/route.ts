import { NextResponse } from "next/server";

import { fail, ok, type ApiResponse } from "@/lib/api/response";
import { recommendTechStack, AiServiceError } from "@/lib/ai/service";
import { techStackRecommendationSchema, type TechStackRecommendationOutput } from "@/lib/ai/schemas";
import { checkRateLimit } from "@/lib/api/rate-limit";

const RATE_LIMIT = 10;
const WINDOW_MS = 60_000;

export async function POST(request: Request): Promise<NextResponse<ApiResponse<TechStackRecommendationOutput>>> {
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
    const parsed = techStackRecommendationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        fail("INVALID_INPUT", "Request payload validation failed.", parsed.error.issues[0]?.message),
        { status: 400 }
      );
    }

    const result = await recommendTechStack(parsed.data);

    return NextResponse.json(
      ok(result.data, { model: result.model, provider: result.provider, latencyMs: Date.now() - started })
    );
  } catch (error) {
    if (error instanceof AiServiceError || (error && typeof error === "object" && (error as { name?: string }).name === "AiServiceError")) {
      const aiError = error as { code?: string; message?: string; details?: string };
      return NextResponse.json(fail(aiError.code || "AI_SERVICE_ERROR", aiError.message || "AI service error", aiError.details), {
        status: 502,
      });
    }
    return NextResponse.json(
      fail("INTERNAL_ERROR", "Unexpected server error.", error instanceof Error ? error.message : String(error)),
      { status: 500 }
    );
  }
}
