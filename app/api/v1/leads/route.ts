import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { authenticateApiKey } from "@/lib/apiauth";
import { serializeLead } from "@/lib/serialize";

export async function GET(req: Request) {
  const auth = await authenticateApiKey(req);
  if (auth.error) return auth.error;

  const url = new URL(req.url);
  const since = url.searchParams.get("since");
  const status = url.searchParams.get("status") ?? "qualified";
  const unacked = url.searchParams.get("unacked") === "true";
  const cursor = url.searchParams.get("cursor");
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 100) || 100, 1), 500);

  if (!["qualified", "disqualified", "all"].includes(status)) {
    return NextResponse.json({ error: "status must be qualified, disqualified or all" }, { status: 400 });
  }
  let sinceDate: Date | undefined;
  if (since) {
    sinceDate = new Date(since);
    if (Number.isNaN(sinceDate.getTime())) return NextResponse.json({ error: "since must be an ISO 8601 date" }, { status: 400 });
  }

  const and: Prisma.LeadWhereInput[] = [];
  if (status !== "all") and.push({ status: status as "qualified" | "disqualified" });
  if (sinceDate) and.push({ createdAt: { gte: sinceDate } });
  if (unacked) and.push({ ackedAt: null });

  // Keyset cursor: works even if the cursor lead no longer matches the filters (e.g. it was acked).
  if (cursor) {
    const c = await prisma.lead.findUnique({ where: { id: cursor }, select: { id: true, createdAt: true } });
    if (!c) return NextResponse.json({ error: "Invalid cursor" }, { status: 400 });
    and.push({ OR: [{ createdAt: { gt: c.createdAt } }, { createdAt: c.createdAt, id: { gt: c.id } }] });
  }

  const rows = await prisma.lead.findMany({
    where: { AND: and },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: limit + 1,
  });

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  return NextResponse.json({
    data: page.map(serializeLead),
    nextCursor: hasMore ? page[page.length - 1]!.id : null,
  });
}
