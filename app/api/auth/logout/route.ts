import { NextResponse } from "next/server";

import { ok, type ApiResponse } from "@/lib/api/response";

export async function POST(): Promise<NextResponse<ApiResponse<{ loggedOut: true }>>> {
  const response = NextResponse.json(ok({ loggedOut: true as const }));
  response.cookies.set("nf_session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
