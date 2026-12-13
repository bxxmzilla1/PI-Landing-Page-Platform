import { headers } from "next/headers";
import Markdown from "react-markdown";
import { SiteFooter, SiteHeader } from "./SiteChrome";
import { getPublicSettings } from "@/lib/settings";
import { renderLegal, type LegalDoc } from "@/lib/legal";
import { siteUrl } from "@/lib/request";

export default async function LegalPage({ doc }: { doc: LegalDoc }) {
  const [s, h] = await Promise.all([getPublicSettings(), headers()]);
  const md = await renderLegal(doc, {
    brand: s.brandName,
    siteUrl: siteUrl(h),
    callbackPhone: s.callbackPhoneDisplay,
  });

  return (
    <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column", background: "#FFFFFF" }}>
      <SiteHeader brand={s.brandName} />
      <main style={{ flex: 1, width: "100%", maxWidth: 720, margin: "0 auto", padding: "32px 20px 48px", boxSizing: "border-box" }}>
        <article className="legal">
          <Markdown>{md}</Markdown>
        </article>
      </main>
      <SiteFooter brand={s.brandName} />
    </div>
  );
}
