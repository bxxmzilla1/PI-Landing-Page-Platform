import { prisma } from "@/lib/prisma";
import { KEY_PREFIX } from "@/lib/apiauth";
import KeysView from "@/components/admin/KeysView";

export default async function KeysPage() {
  const keys = await prisma.apiKey.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <KeysView
      keys={keys.map((k) => ({
        id: k.id,
        name: k.name,
        display: `${KEY_PREFIX}${k.prefix}`,
        createdAt: k.createdAt.toISOString(),
        lastUsedAt: k.lastUsedAt?.toISOString() ?? null,
        revoked: !!k.revokedAt,
      }))}
    />
  );
}
