import { NextResponse } from "next/server";

import { fail, ok, type ApiResponse } from "@/lib/api/response";
import { DatabaseServiceError, listProjectHistory, recordProjectHistory } from "@/lib/database/service";
import { createHistoryEntrySchema, type CreateHistoryEntryRequest, type ProjectHistoryEntry } from "@/lib/database/schemas";
import { readOptionalActorId } from "@/lib/database/auth";

export async function GET(request: Request): Promise<NextResponse<ApiResponse<ProjectHistoryEntry[]>>> {
  try {
    const url = new URL(request.url);
    const limitParam = Number(url.searchParams.get("limit") ?? "20");
    const ownerId = readOptionalActorId(request.headers);
    const history = await listProjectHistory({
      ownerId,
      limit: Number.isFinite(limitParam) && limitParam > 0 ? limitParam : 20,
    });

    return NextResponse.json(ok(history));
  } catch (error) {
    if (error instanceof DatabaseServiceError) {
      return NextResponse.json(fail(error.code, error.message, error.details), { status: 502 });
    }

    return NextResponse.json(fail("INTERNAL_ERROR", "Unexpected server error."), { status: 500 });
  }
}

export async function POST(request: Request): Promise<NextResponse<ApiResponse<ProjectHistoryEntry>>> {
  try {
    const body = await request.json();
    const parsed = createHistoryEntrySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        fail("INVALID_INPUT", "Request payload validation failed.", parsed.error.issues[0]?.message),
        { status: 400 }
      );
    }

    const ownerId = readOptionalActorId(request.headers);
    const historyEntry = await recordProjectHistory(parsed.data as CreateHistoryEntryRequest, ownerId);
    return NextResponse.json(ok(historyEntry));
  } catch (error) {
    if (error instanceof DatabaseServiceError) {
      return NextResponse.json(fail(error.code, error.message, error.details), { status: 502 });
    }

    return NextResponse.json(fail("INTERNAL_ERROR", "Unexpected server error."), { status: 500 });
  }
}