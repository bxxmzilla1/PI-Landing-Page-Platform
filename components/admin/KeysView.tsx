"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createApiKey, revokeApiKey } from "@/app/admin/actions";
import { Button, Card, Input, Label, PageHeader, td, th } from "./ui";

type Key = { id: string; name: string; display: string; createdAt: string; lastUsedAt: string | null; revoked: boolean };

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "Never";

export default function KeysView({ keys }: { keys: Key[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [newKey, setNewKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  function generate() {
    startTransition(async () => {
      const r = await createApiKey(name);
      if (r.ok) {
        setNewKey(r.key);
        setCopied(false);
        setName("");
        router.refresh();
      }
    });
  }

  return (
    <div className="flex max-w-[820px] flex-col gap-5 px-5 py-7 lg:px-8">
      <PageHeader title="API keys" subtitle="Your platform uses a key to fetch leads. Keys are shown once, then only the first characters." />

      <Card className="flex flex-wrap items-end gap-[10px] !p-[18px]">
        <div className="flex min-w-[240px] flex-1 flex-col gap-1.5">
          <Label htmlFor="kn">Key name</Label>
          <Input id="kn" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. My platform" maxLength={80} />
        </div>
        <Button onClick={generate} disabled={pending}>
          Generate key
        </Button>
      </Card>

      {newKey && (
        <div className="flex flex-col gap-2 rounded-[14px] border-[1.5px] border-[#FCD34D] bg-[#FFFBEB] p-4">
          <div className="text-sm font-extrabold text-[#92400E]">Copy this key now. You won&apos;t see it again.</div>
          <div className="flex flex-wrap gap-2">
            <code className="min-w-[300px] flex-1 break-all rounded-lg border border-[#FDE68A] bg-white px-3 py-[10px] text-sm">{newKey}</code>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(newKey);
                setCopied(true);
              }}
              className="h-10 rounded-lg border-[1.5px] border-[#FCD34D] bg-white px-[14px] font-bold text-[#92400E]"
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-[14px] border border-line bg-white">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <thead>
            <tr>
              <th className={`${th} pl-4`}>Name</th>
              <th className={th}>Key</th>
              <th className={th}>Created</th>
              <th className={th}>Last used</th>
              <th className={`${th} pr-4`} />
            </tr>
          </thead>
          <tbody>
            {keys.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted">
                  No keys yet.
                </td>
              </tr>
            )}
            {keys.map((k) => (
              <tr key={k.id} className="border-t border-[#EEF2F6]" style={{ opacity: k.revoked ? 0.45 : 1 }}>
                <td className={`${td} pl-4 font-bold`}>{k.name}</td>
                <td className={td}>
                  <code>{k.display}…</code>
                </td>
                <td className={`${td} text-muted`} suppressHydrationWarning>
                  {fmt(k.createdAt)}
                </td>
                <td className={`${td} text-muted`} suppressHydrationWarning>
                  {fmt(k.lastUsedAt)}
                </td>
                <td className={`${td} pr-4 text-right`}>
                  <Button
                    variant="danger"
                    disabled={k.revoked || pending}
                    onClick={() => {
                      if (confirm(`Revoke "${k.name}"? Requests using it will get 401 immediately.`)) {
                        startTransition(async () => {
                          await revokeApiKey(k.id);
                          router.refresh();
                        });
                      }
                    }}
                  >
                    {k.revoked ? "Revoked" : "Revoke"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
