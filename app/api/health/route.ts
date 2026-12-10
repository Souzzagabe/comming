import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Endpoint para monitores externos (UptimeRobot, Better Stack...). Não expõe detalhes internos. */
export function GET() {
  return NextResponse.json(
    { status: "ok", time: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
