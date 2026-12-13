import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/admin-auth";
import { leadWhere, parseLeadFilters } from "@/lib/admin-leads";

const COLUMNS = [
  "id", "createdAt", "status", "disqualifyReason", "fullName", "phone", "state",
  "accidentWhen", "accidentType", "injured", "treatment", "fault", "lawyerStatus",
  "consentVersion", "consentAt", "ip", "utm_source", "utm_medium", "utm_campaign",
  "fbclid", "deliveredAt", "deliveryAttempts", "lastDeliveryError", "ackedAt",
] as const;

function cell(v: unknown): string {
  if (v === null || v === undefined) return "";
  let s = v instanceof Date ? v.toISOString() : String(v);
  // Neutralize spreadsheet formulas
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const filters = parseLeadFilters(Object.fromEntries(url.searchParams));
  const rows = await prisma.lead.findMany({ where: leadWhere(filters), orderBy: { createdAt: "desc" }, take: 50_000 });

  const lines = [COLUMNS.join(",")];
  for (const r of rows) {
    const utm = (r.utm ?? {}) as Record<string, string>;
    const rec: Record<string, unknown> = { ...r, utm_source: utm.utm_source, utm_medium: utm.utm_medium, utm_campaign: utm.utm_campaign };
    lines.push(COLUMNS.map((c) => cell(rec[c])).join(","));
  }

  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="leads-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
