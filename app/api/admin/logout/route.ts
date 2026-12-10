import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { isSameOrigin } from "@/lib/security/request";

export function POST(req: NextRequest) {
  if (!isSameOrigin(req.headers)) {
    return new NextResponse(null, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  const response = new NextResponse(null, {
    status: 303,
    headers: { Location: "/admin/login", "Cache-Control": "no-store" },
  });
  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
