import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { isOwner } from "@/lib/auth";

const Body = z.object({
  status: z.enum(["active", "saved", "dismissed", "archived", "in_production"]).optional(),
  editorial_override: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isOwner())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid body" }, { status: 400 });
  const update: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.editorial_override) { update.score = 90; update.score_tier = "priority"; update.urgency = "Record now"; }
  const { error } = await db().from("stories").update(update).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
