"use client";

import { useMemo, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { STATE_NAMES } from "@/lib/states";
import type { AnswerRecord } from "@/lib/quiz";
import { blockLead, deleteLead, resendLead } from "@/app/admin/actions";
import { Button, StatusMsg, StatusPill, td, th } from "./ui";

export type AdminLead = {
  id: string;
  createdAt: string;
  status: "qualified" | "disqualified";
  disqualifyReason: string | null;
  fullName: string | null;
  phone: string | null;
  phoneDisplay: string | null;
  state: string | null;
  accidentType: string | null;
  answers: AnswerRecord[];
  consentAt: string | null;
  consentVersion: string | null;
  ip: string | null;
  utmSource: string | null;
  deliveredAt: string | null;
  deliveryAttempts: number;
  lastDeliveryError: string | null;
  ackedAt: string | null;
  blocked: boolean;
};

type Filters = { status: "all" | "qualified" | "disqualified"; range: "today" | "7d" | "30d" | "all"; state: string };

function formatTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (d.toDateString() === now.toDateString()) return `Today ${time}`;
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return `Yesterday ${time}`;
  return `${d.toLocaleDateString([], { month: "short", day: "numeric" })}, ${time}`;
}

function delivery(l: AdminLead): { text: string; color: string } {
  if (l.status !== "qualified") return { text: "—", color: "#4A5A70" };
  if (l.deliveredAt) return { text: l.ackedAt ? "Sent · acked" : "Sent", color: "#15803D" };
  if (l.ackedAt) return { text: "Pulled · acked", color: "#15803D" };
  if (l.lastDeliveryError) return { text: l.deliveryAttempts > 0 ? "Failed" : "Not sent", color: "#B91C1C" };
  return { text: "Pending", color: "#4A5A70" };
}

export default function LeadsView({
  leads,
  filters,
  stats,
  truncated,
}: {
  leads: AdminLead[];
  filters: Filters;
  stats: { nQual: number; nDq: number; nSent: number };
  truncated: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [selId, setSelId] = useState<string | null>(leads[0]?.id ?? null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const sel = useMemo(() => leads.find((l) => l.id === selId) ?? leads[0] ?? null, [leads, selId]);

  function setFilter(patch: Partial<Filters>) {
    const next = { ...filters, ...patch };
    const qs = new URLSearchParams();
    if (next.status !== "all") qs.set("status", next.status);
    if (next.range !== "all") qs.set("range", next.range);
    if (next.state) qs.set("state", next.state);
    router.push(`${pathname}${qs.size ? `?${qs}` : ""}`);
  }

  const exportQs = new URLSearchParams();
  if (filters.status !== "all") exportQs.set("status", filters.status);
  if (filters.range !== "all") exportQs.set("range", filters.range);
  if (filters.state) exportQs.set("state", filters.state);

  function run(fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) {
    setMsg(null);
    startTransition(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: r.message ?? "Done" } : { ok: false, text: r.error ?? "Failed" });
      router.refresh();
    });
  }

  const pill = (on: boolean) =>
    `h-[38px] rounded-full border-[1.5px] px-[14px] text-[13px] font-bold ${on ? "border-ink bg-ink text-white" : "border-line bg-white text-ink"}`;
  const select = "h-[38px] rounded-[10px] border-[1.5px] border-line bg-white px-2 text-[13px] font-bold text-ink";

  return (
    <div className="flex flex-col lg:h-screen lg:flex-row">
      <main className="flex min-h-0 min-w-0 flex-1 flex-col gap-5 px-5 py-7 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="m-0 text-[26px] font-extrabold">Leads</h1>
            <p className="mt-1 text-sm text-muted">
              Click a lead to see every answer.{truncated && " Showing the newest 500. Use filters or export for more."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "qualified", "disqualified"] as const).map((s) => (
              <button key={s} type="button" className={pill(filters.status === s)} onClick={() => setFilter({ status: s })}>
                {s === "all" ? "All" : s === "qualified" ? "Qualified" : "Disqualified"}
              </button>
            ))}
            <label className="sr-only" htmlFor="f-range">
              Date range
            </label>
            <select id="f-range" className={select} value={filters.range} onChange={(e) => setFilter({ range: e.target.value as Filters["range"] })}>
              <option value="all">All time</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </select>
            <label className="sr-only" htmlFor="f-state">
              State
            </label>
            <select id="f-state" className={select} value={filters.state} onChange={(e) => setFilter({ state: e.target.value })}>
              <option value="">All states</option>
              {STATE_NAMES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <a
              href={`/api/admin/leads/export${exportQs.size ? `?${exportQs}` : ""}`}
              className="admin-btn flex h-[38px] items-center rounded-[10px] border-[1.5px] border-b-[3px] border-line bg-white px-[14px] text-[13px] font-bold text-ink no-underline"
            >
              Export CSV
            </a>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            ["Qualified", stats.nQual],
            ["Disqualified", stats.nDq],
            ["Sent to platform", stats.nSent],
          ].map(([label, n]) => (
            <div key={label} className="rounded-[14px] border border-line bg-white p-4">
              <div className="text-[13px] font-semibold text-muted">{label}</div>
              <div className="mt-1 text-[28px] font-extrabold">{n}</div>
            </div>
          ))}
        </div>

        <div className="soft-scroll min-h-[260px] flex-1 overflow-auto rounded-[14px] border border-line bg-white max-lg:max-h-[70vh]">
          <table className="w-full min-w-[620px] border-collapse text-sm">
            <thead>
              <tr className="sticky top-0 z-[1] bg-white shadow-[0_1px_0_#E3E8EF]">
                <th className={`${th} pl-4`}>Time</th>
                <th className={th}>Name</th>
                <th className={th}>State</th>
                <th className={th}>Accident</th>
                <th className={th}>Status</th>
                <th className={`${th} pr-4`}>Platform</th>
              </tr>
            </thead>
            <tbody>
              {leads.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted">
                    No leads match these filters yet.
                  </td>
                </tr>
              )}
              {leads.map((l) => {
                const d = delivery(l);
                const on = sel?.id === l.id;
                return (
                  <tr
                    key={l.id}
                    onClick={() => setSelId(l.id)}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSelId(l.id)}
                    tabIndex={0}
                    aria-selected={on}
                    className={`cursor-pointer border-t border-[#EEF2F6] outline-none hover:bg-[#F5F8FF] focus-visible:bg-tint ${on ? "bg-tint" : ""}`}
                  >
                    <td className={`${td} whitespace-nowrap pl-4 text-muted`} suppressHydrationWarning>
                      {formatTime(l.createdAt)}
                    </td>
                    <td className={`${td} font-bold`}>{l.fullName ?? "—"}</td>
                    <td className={td}>{l.state ?? "—"}</td>
                    <td className={td}>{l.accidentType ?? "—"}</td>
                    <td className={td}>
                      <StatusPill status={l.status} />
                    </td>
                    <td className={`${td} pr-4 text-[13px] font-semibold`} style={{ color: d.color }}>
                      {d.text}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </main>

      <aside aria-label="Lead details" className="soft-scroll flex shrink-0 flex-col gap-4 border-line bg-white px-[22px] py-7 max-lg:border-t lg:h-screen lg:w-[360px] lg:overflow-y-auto lg:border-l">
        <div className="text-xs font-bold uppercase tracking-[.06em] text-muted">Lead details</div>
        {!sel ? (
          <p className="text-sm text-muted">Select a lead to see the details.</p>
        ) : (
          <>
            <div className="flex items-start justify-between gap-[10px]">
              <h2 className="m-0 text-[22px] font-extrabold leading-tight">{sel.fullName ?? "Anonymous visitor"}</h2>
              <StatusPill status={sel.status} />
            </div>

            <div className="flex flex-col gap-[10px] rounded-xl border border-line bg-canvas p-[14px]">
              <div className="flex items-center gap-[10px]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style={{ stroke: "var(--c-primary)" }} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
                </svg>
                {sel.phone ? (
                  <a href={`tel:${sel.phone}`} className="text-[17px] font-extrabold no-underline">
                    {sel.phoneDisplay}
                  </a>
                ) : (
                  <span className="text-[17px] font-extrabold text-muted">Not collected</span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-[10px] text-[13px]">
                <Field label="Submitted">
                  <span suppressHydrationWarning>{formatTime(sel.createdAt)}</span>
                </Field>
                <Field label="State">{sel.state ?? "—"}</Field>
                <Field label="Platform">
                  <span style={{ color: delivery(sel).color }}>{delivery(sel).text}</span>
                </Field>
                <Field label="Consent">{sel.consentAt ? `Yes, recorded (${sel.consentVersion})` : "Not reached"}</Field>
                <Field label="IP">{sel.ip ?? "—"}</Field>
                <Field label="Source">{sel.utmSource ?? "—"}</Field>
              </div>
              {sel.status === "qualified" && sel.lastDeliveryError && !sel.deliveredAt && (
                <p className="m-0 break-words text-xs text-[#B91C1C]">
                  {sel.deliveryAttempts} attempt{sel.deliveryAttempts === 1 ? "" : "s"}. Last error: {sel.lastDeliveryError}
                </p>
              )}
              {sel.status === "disqualified" && sel.disqualifyReason && (
                <p className="m-0 text-xs text-muted">Disqualified by: {sel.disqualifyReason}</p>
              )}
            </div>

            <div className="text-[15px] font-extrabold">Answers</div>
            <div className="flex flex-col gap-[10px]">
              {sel.answers.map((a, i) => (
                <div key={a.questionKey} className="flex gap-[10px]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-tint text-xs font-extrabold text-dark">{i + 1}</span>
                  <div>
                    <div className="text-xs font-semibold text-muted">{a.question}</div>
                    <div className="mt-0.5 text-[15px] font-bold">{a.answer}</div>
                  </div>
                </div>
              ))}
              {sel.state && (
                <div className="flex gap-[10px]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-tint text-xs font-extrabold text-dark">{sel.answers.length + 1}</span>
                  <div>
                    <div className="text-xs font-semibold text-muted">What state did it happen in?</div>
                    <div className="mt-0.5 text-[15px] font-bold">{sel.state}</div>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-1 flex flex-col gap-2">
              {sel.status === "qualified" && (
                <Button disabled={pending} onClick={() => run(() => resendLead(sel.id))}>
                  Resend to platform
                </Button>
              )}
              <Button
                variant="secondary"
                disabled={pending || sel.blocked || (!sel.ip && !sel.phone)}
                onClick={() => {
                  if (confirm("Block this person's IP and phone? They'll see the 'not a match' screen if they come back.")) {
                    run(() => blockLead(sel.id));
                  }
                }}
              >
                {sel.blocked ? "Blocked" : "Block"}
              </Button>
              <Button
                variant="danger"
                disabled={pending}
                onClick={() => {
                  const who = sel.fullName ?? "this anonymous visitor";
                  const note = sel.blocked ? " They stay on the Blocked list until you remove them there." : "";
                  if (confirm(`Permanently delete the lead for ${who}? This can't be undone.${note}`)) {
                    const id = sel.id;
                    run(() => deleteLead(id));
                    setSelId(null);
                  }
                }}
              >
                Delete lead
              </Button>
              <StatusMsg msg={msg} />
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="font-semibold text-muted">{label}</div>
      <div className="mt-0.5 break-words font-bold">{children}</div>
    </div>
  );
}
