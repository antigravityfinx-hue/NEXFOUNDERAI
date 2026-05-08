import { NextResponse } from "next/server";

import { fail, ok, type ApiResponse } from "@/lib/api/response";
import { getSqlPool } from "@/lib/database/client";

type CheckStatus = "ok" | "fail";

type HealthData = {
  status: "ok" | "degraded";
  timestamp: string;
  checks: {
    env: {
      status: CheckStatus;
      provider: "openrouter" | "google";
      missing: string[];
      openRouterKeysConfigured: number;
    };
    database: {
      status: CheckStatus;
      message: string;
    };
  };
};

function readProvider(): "openrouter" | "google" {
  const provider = (process.env.AI_PROVIDER || "openrouter").toLowerCase();
  return provider === "google" ? "google" : "openrouter";
}

function getMissingEnvVars(provider: "openrouter" | "google"): string[] {
  const baseRequired = ["DATABASE_URL", "JWT_SECRET"];
  const providerRequired =
    provider === "google"
      ? ["GEMINI_API_KEY", "GEMINI_MODEL"]
      : ["OPENROUTER_API_KEY", "OPENROUTER_BASE_URL", "OPENROUTER_SITE_URL", "OPENROUTER_APP_NAME", "GEMINI_MODEL"];

  return [...baseRequired, ...providerRequired].filter((name) => !process.env[name]?.trim());
}

function countOpenRouterKeys(): number {
  return [
    process.env.OPENROUTER_API_KEY,
    process.env.OPENROUTER_API_KEY_2,
    process.env.OPENROUTER_API_KEY_3,
  ].filter((key) => Boolean(key?.trim())).length;
}

function isAuthorized(request: Request): boolean {
  const requiredToken = process.env.HEALTHCHECK_TOKEN;
  if (!requiredToken) {
    return true;
  }

  const incomingToken = request.headers.get("x-health-token") || request.headers.get("authorization")?.replace("Bearer ", "");
  return incomingToken === requiredToken;
}

export async function GET(request: Request): Promise<NextResponse<ApiResponse<HealthData>>> {
  if (!isAuthorized(request)) {
    return NextResponse.json(fail("UNAUTHORIZED", "Invalid health check token."), {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const provider = readProvider();
  const missingEnv = getMissingEnvVars(provider);

  let dbStatus: CheckStatus = "ok";
  let dbMessage = "Database connection is healthy.";

  try {
    const pool = await getSqlPool();
    await pool.request().query("SELECT 1 AS ok");
  } catch (error) {
    dbStatus = "fail";
    dbMessage = error instanceof Error ? error.message : "Database health check failed.";
  }

  const envStatus: CheckStatus = missingEnv.length === 0 ? "ok" : "fail";
  const overallStatus = envStatus === "ok" && dbStatus === "ok" ? "ok" : "degraded";

  const data: HealthData = {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    checks: {
      env: {
        status: envStatus,
        provider,
        missing: missingEnv,
        openRouterKeysConfigured: countOpenRouterKeys(),
      },
      database: {
        status: dbStatus,
        message: dbMessage,
      },
    },
  };

  return NextResponse.json(ok(data), {
    status: overallStatus === "ok" ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
