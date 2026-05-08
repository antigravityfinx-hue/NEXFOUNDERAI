import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

import { fail, ok, type ApiResponse } from "@/lib/api/response";
import { userSettingsSchema, type UserSettings } from "@/lib/database/schemas";
import { DatabaseServiceError, getUserSettings, upsertUserSettings } from "@/lib/database/service";

type JwtPayload = { sub: string; email: string; role: string };

function verifySession(request: Request): string | null {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;

  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(/nf_session=([^;]+)/);
  const token = match?.[1] ?? request.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return null;

  try {
    const payload = jwt.verify(token, secret) as JwtPayload;
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

export async function GET(request: Request): Promise<NextResponse<ApiResponse<UserSettings>>> {
  const userId = verifySession(request);
  if (!userId) {
    return NextResponse.json(fail("UNAUTHORIZED", "Not authenticated."), { status: 401 });
  }

  try {
    const settings = await getUserSettings(userId);
    return NextResponse.json(ok(settings));
  } catch (error) {
    if (error instanceof DatabaseServiceError) {
      return NextResponse.json(fail(error.code, error.message), { status: 502 });
    }
    return NextResponse.json(fail("INTERNAL_ERROR", "Unexpected server error."), { status: 500 });
  }
}

export async function PUT(request: Request): Promise<NextResponse<ApiResponse<UserSettings>>> {
  const userId = verifySession(request);
  if (!userId) {
    return NextResponse.json(fail("UNAUTHORIZED", "Not authenticated."), { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = userSettingsSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        fail("INVALID_INPUT", "Validation failed.", parsed.error.issues[0]?.message),
        { status: 400 }
      );
    }

    const settings = await upsertUserSettings(userId, parsed.data);
    return NextResponse.json(ok(settings));
  } catch (error) {
    if (error instanceof DatabaseServiceError) {
      return NextResponse.json(fail(error.code, error.message), { status: 502 });
    }
    return NextResponse.json(fail("INTERNAL_ERROR", "Unexpected server error."), { status: 500 });
  }
}
