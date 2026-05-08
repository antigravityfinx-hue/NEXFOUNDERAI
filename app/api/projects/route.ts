import { NextResponse } from "next/server";

import { fail, ok, type ApiResponse } from "@/lib/api/response";
import { createStartupProject, DatabaseServiceError, listStartupProjects } from "@/lib/database/service";
import { saveProjectRequestSchema, type CreateProjectResponse, type SavedStartupProject } from "@/lib/database/schemas";
import { readOptionalActorId } from "@/lib/database/auth";

export async function GET(request: Request): Promise<NextResponse<ApiResponse<SavedStartupProject[]>>> {
  try {
    const url = new URL(request.url);
    const limitParam = Number(url.searchParams.get("limit") ?? "12");
    const ownerId = readOptionalActorId(request.headers);
    const projects = await listStartupProjects({
      ownerId,
      limit: Number.isFinite(limitParam) && limitParam > 0 ? limitParam : 12,
    });

    return NextResponse.json(ok(projects));
  } catch (error) {
    if (error instanceof DatabaseServiceError) {
      return NextResponse.json(fail(error.code, error.message, error.details), { status: 502 });
    }

    return NextResponse.json(fail("INTERNAL_ERROR", "Unexpected server error."), { status: 500 });
  }
}

export async function POST(request: Request): Promise<NextResponse<ApiResponse<CreateProjectResponse>>> {
  try {
    const body = await request.json();
    const parsed = saveProjectRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        fail("INVALID_INPUT", "Request payload validation failed.", parsed.error.issues[0]?.message),
        { status: 400 }
      );
    }

    const ownerId = readOptionalActorId(request.headers);
    const result = await createStartupProject(parsed.data, ownerId);
    return NextResponse.json(ok(result));
  } catch (error) {
    if (error instanceof DatabaseServiceError) {
      return NextResponse.json(fail(error.code, error.message, error.details), { status: 502 });
    }

    return NextResponse.json(fail("INTERNAL_ERROR", "Unexpected server error."), { status: 500 });
  }
}