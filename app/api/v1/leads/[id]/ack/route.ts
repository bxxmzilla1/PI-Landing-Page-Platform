import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateApiKey } from "@/lib/apiauth";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authenticateApiKey(req);
  if (auth.error) return auth.error;

  const { id } = await params;
  const lead = await prisma.lead.findUnique({ where: { id }, select: { id: true, ackedAt: true } });
  if (!lead) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const ackedAt = lead.ackedAt ?? new Date();
  if (!lead.ackedAt) await prisma.lead.update({ where: { id }, data: { ackedAt } });
  return NextResponse.json({ ok: true, id, ackedAt: ackedAt.toISOString() });
}
