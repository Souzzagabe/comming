import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth/guard";
import { loadDashboard } from "@/lib/observability/aggregate";
import { parseRange } from "@/lib/observability/types";

/** Mesmos dados do painel em JSON, para integrações. Exige a sessão do admin. */
export async function GET(req: NextRequest) {
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401, headers });
  }
  const range = parseRange(req.nextUrl.searchParams.get("range"));
  return NextResponse.json(await loadDashboard(range), { headers });
}
