import { NextResponse } from "next/server";
import { dbConfigured } from "@/lib/db";
import { getMatches } from "@/lib/scores";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!dbConfigured()) return NextResponse.json({ matches: [], status: "not_configured", updatedAt: null });
  return NextResponse.json(await getMatches());
}
