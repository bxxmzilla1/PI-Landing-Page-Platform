import { prisma } from "@/lib/prisma";
import { formatPhoneDisplay } from "@/lib/phone";
import BlockedView from "@/components/admin/BlockedView";

export default async function BlockedPage() {
  const rows = await prisma.blockedVisitor.findMany({ orderBy: { createdAt: "desc" }, take: 1000 });
  return (
    <BlockedView
      rows={rows.map((r) => ({
        id: r.id,
        ip: r.ip,
        phone: r.phone ? formatPhoneDisplay(r.phone) : null,
        reason: r.reason,
        createdAt: r.createdAt.toISOString(),
      }))}
    />
  );
}
