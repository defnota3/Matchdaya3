import { NextResponse } from "next/server";
import { dbConfigured } from "@/lib/db";
import { getMatches } from "@/lib/scores";
import { isOwner } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isOwner())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!dbConfigured()) return NextResponse.json({ matches: [], status: "not_configured", updatedAt: null });
  return NextResponse.json(await getMatches());
}
