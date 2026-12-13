"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldIcon } from "../BrandMark";

const TABS = [
  { href: "/admin/leads", label: "Leads" },
  { href: "/admin/keys", label: "API keys" },
  { href: "/admin/integrations", label: "Integrations" },
  { href: "/admin/branding", label: "Branding" },
  { href: "/admin/blocked", label: "Blocked" },
];

export default function AdminNav({ brand }: { brand: string }) {
  const path = usePathname();
  return (
    <aside className="flex shrink-0 flex-col gap-1 border-b border-line bg-white px-[14px] py-4 lg:h-screen lg:w-[240px] lg:border-b-0 lg:border-r lg:py-5">
      <div className="flex items-center gap-2 px-[10px] pb-3 pt-1 text-[17px] font-extrabold lg:pb-[18px]">
        <ShieldIcon />
        <span className="truncate">{brand}</span>
        <span className="rounded-full bg-tint px-[7px] py-[3px] text-[11px] font-bold text-dark">Admin</span>
      </div>
      <nav className="flex gap-1 overflow-x-auto lg:flex-col">
        {TABS.map((t) => {
          const on = path.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={on ? "page" : undefined}
              className={`flex h-11 shrink-0 items-center rounded-[10px] px-3 text-[15px] font-bold no-underline hover:bg-[#EEF3FB] ${
                on ? "bg-tint text-dark" : "text-body"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>
      <div className="hidden flex-1 lg:block" />
      <form action="/api/admin/logout" method="post">
        <button type="submit" className="h-10 w-full rounded-[10px] border-0 bg-transparent px-3 text-left text-sm font-semibold text-muted hover:bg-[#EEF3FB]">
          Log out
        </button>
      </form>
    </aside>
  );
}
