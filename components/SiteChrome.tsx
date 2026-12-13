import Link from "next/link";
import { ShieldIcon } from "./BrandMark";

export function SiteHeader({ brand }: { brand: string }) {
  return (
    <header style={{ height: 56, flexShrink: 0, display: "flex", alignItems: "center", padding: "0 20px", borderBottom: "1px solid #E3E8EF" }}>
      <Link href="/" style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, fontSize: 18, textDecoration: "none", color: "#13233A" }}>
        <ShieldIcon />
        {brand}
      </Link>
    </header>
  );
}

/** `newTab` keeps quiz progress when visitors open the legal pages mid-quiz. */
export function SiteFooter({ brand, newTab = false }: { brand: string; newTab?: boolean }) {
  const target = newTab ? { target: "_blank", rel: "noopener" } : {};
  return (
    <footer style={{ flexShrink: 0, padding: "12px 20px 16px", borderTop: "1px solid #E3E8EF", fontSize: 11, lineHeight: 1.45, color: "#5A6A80" }}>
      {brand} is not a law firm and does not give legal advice. We connect people with participating attorneys. Attorney advertising.{" "}
      <Link href="/privacy" {...target}>
        Privacy
      </Link>{" "}
      ·{" "}
      <Link href="/terms" {...target}>
        Terms
      </Link>
    </footer>
  );
}
