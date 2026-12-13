import { prisma } from "@/lib/prisma";
import { leadWhere, parseLeadFilters } from "@/lib/admin-leads";
import { formatPhoneDisplay } from "@/lib/phone";
import type { AnswerRecord } from "@/lib/quiz";
import LeadsView, { type AdminLead } from "@/components/admin/LeadsView";

const MAX_ROWS = 500;

export default async function LeadsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = parseLeadFilters(await searchParams);
  const where = leadWhere(filters);
  const statWhere = leadWhere({ ...filters, status: "all" });

  const [rows, nQual, nDq, nSent] = await Promise.all([
    prisma.lead.findMany({ where, orderBy: { createdAt: "desc" }, take: MAX_ROWS }),
    prisma.lead.count({ where: { ...statWhere, status: "qualified" } }),
    prisma.lead.count({ where: { ...statWhere, status: "disqualified" } }),
    prisma.lead.count({ where: { ...statWhere, status: "qualified", deliveredAt: { not: null } } }),
  ]);

  const ips = [...new Set(rows.map((r) => r.ip).filter((v): v is string => !!v))];
  const phones = [...new Set(rows.map((r) => r.phone).filter((v): v is string => !!v))];
  const blocks = await prisma.blockedVisitor.findMany({
    where: { OR: [{ leadId: { in: rows.map((r) => r.id) } }, { ip: { in: ips } }, { phone: { in: phones } }] },
    select: { leadId: true, ip: true, phone: true },
  });
  const blockedLeadIds = new Set(blocks.map((b) => b.leadId));
  const blockedIps = new Set(blocks.map((b) => b.ip));
  const blockedPhones = new Set(blocks.map((b) => b.phone));

  const leads: AdminLead[] = rows.map((r) => ({
    id: r.id,
    createdAt: r.createdAt.toISOString(),
    status: r.status,
    disqualifyReason: r.disqualifyReason,
    fullName: r.fullName,
    phone: r.phone,
    phoneDisplay: r.phone ? formatPhoneDisplay(r.phone) : null,
    state: r.state,
    accidentType: r.accidentType,
    answers: (r.answers ?? []) as AnswerRecord[],
    consentAt: r.consentAt?.toISOString() ?? null,
    consentVersion: r.consentVersion,
    ip: r.ip,
    utmSource: ((r.utm ?? {}) as Record<string, string>).utm_source ?? null,
    deliveredAt: r.deliveredAt?.toISOString() ?? null,
    deliveryAttempts: r.deliveryAttempts,
    lastDeliveryError: r.lastDeliveryError,
    ackedAt: r.ackedAt?.toISOString() ?? null,
    blocked: blockedLeadIds.has(r.id) || (!!r.ip && blockedIps.has(r.ip)) || (!!r.phone && blockedPhones.has(r.phone)),
  }));

  return <LeadsView leads={leads} filters={filters} stats={{ nQual, nDq, nSent }} truncated={rows.length === MAX_ROWS} />;
}
