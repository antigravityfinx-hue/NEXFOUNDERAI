import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

import { fail, ok, type ApiResponse } from "@/lib/api/response";
import { registerRequestSchema, type AuthResponse } from "@/lib/database/schemas";
import { DatabaseServiceError, registerUser } from "@/lib/database/service";

function readJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not configured.");
  return secret;
}

export async function POST(request: Request): Promise<NextResponse<ApiResponse<AuthResponse>>> {
  try {
    const body = await request.json();
    const parsed = registerRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        fail("INVALID_INPUT", "Validation failed.", parsed.error.issues[0]?.message),
        { status: 400 }
      );
    }

    const user = await registerUser(parsed.data);

    const token = jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      readJwtSecret(),
      { expiresIn: "7d" }
    );

    return NextResponse.json(ok<AuthResponse>({ user, token }), { status: 201 });
  } catch (error) {
    if (error instanceof DatabaseServiceError) {
      const status = error.code === "EMAIL_TAKEN" ? 409 : 502;
      return NextResponse.json(fail(error.code, error.message), { status });
    }
    return NextResponse.json(fail("INTERNAL_ERROR", "Unexpected server error."), { status: 500 });
  }
}
