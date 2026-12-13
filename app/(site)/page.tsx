import { cookies, headers } from "next/headers";
import Quiz from "@/components/Quiz";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { getPublicSettings } from "@/lib/settings";
import { clientIp } from "@/lib/request";
import { detectState } from "@/lib/geo";
import { DQ_COOKIE, VISITOR_COOKIE, isBlocked } from "@/lib/blocklist";

export default async function Home() {
  const [h, jar, s] = await Promise.all([headers(), cookies(), getPublicSettings()]);
  const ip = clientIp(h);

  let blocked = jar.get(DQ_COOKIE)?.value === "1";
  if (!blocked) {
    try {
      blocked = await isBlocked({ ip, cookieId: jar.get(VISITOR_COOKIE)?.value });
    } catch (err) {
      console.error("Block check failed", err);
    }
  }
  const detectedState = blocked ? null : await detectState(h, ip);

  return (
    <div className="site-shell">
      <SiteHeader brand={s.brandName} />
      <Quiz
        brand={s.brandName}
        theme={s.theme}
        callbackPhone={s.callbackPhone}
        callbackPhoneDisplay={s.callbackPhoneDisplay}
        detectedState={detectedState}
        initiallyBlocked={blocked}
      />
      <SiteFooter brand={s.brandName} newTab />
    </div>
  );
}
