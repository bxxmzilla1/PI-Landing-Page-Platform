"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { unblock } from "@/app/admin/actions";
import { Button, PageHeader, td, th } from "./ui";

type Row = { id: string; ip: string | null; phone: string | null; reason: string; createdAt: string };

export default function BlockedView({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex max-w-[820px] flex-col gap-5 px-5 py-7 lg:px-8">
      <PageHeader
        title="Blocked"
        subtitle={
          <>
            One row per person turned away by the quiz or blocked by you. Their IP and phone (if they gave one) are both blocked, and they see the
            &quot;not a match&quot; screen if they come back. IP blocks expire after 30 days.
          </>
        }
      />
      <div className="overflow-x-auto rounded-[14px] border border-line bg-white">
        <table className="w-full min-w-[520px] border-collapse text-sm">
          <thead>
            <tr>
              <th className={`${th} pl-4`}>IP address</th>
              <th className={th}>Phone</th>
              <th className={th}>Reason</th>
              <th className={th}>Date</th>
              <th className={`${th} pr-4`} />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted">
                  Nobody is blocked.
                </td>
              </tr>
            )}
            {rows.map((b) => (
              <tr key={b.id} className="border-t border-[#EEF2F6]">
                <td className={`${td} pl-4`}>
                  <code>{b.ip ?? "—"}</code>
                </td>
                <td className={td}>
                  <code>{b.phone ?? "—"}</code>
                </td>
                <td className={td}>{b.reason}</td>
                <td className={`${td} text-muted`} suppressHydrationWarning>
                  {new Date(b.createdAt).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}
                </td>
                <td className={`${td} pr-4 text-right`}>
                  <Button
                    variant="secondary"
                    className="!h-[34px] !px-3 !text-[13px]"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        await unblock(b.id);
                        router.refresh();
                      })
                    }
                  >
                    Remove
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="m-0 text-[13px] text-muted">
        Removing a row unblocks the IP and phone. A visitor who was turned away on this device also has a 90-day browser cookie, so they may need
        to use a different browser.
      </p>
    </div>
  );
}
