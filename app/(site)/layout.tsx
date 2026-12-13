import { headers } from "next/headers";
import MetaPixel from "@/components/MetaPixel";
import { getPublicSettings } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getPublicSettings();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <>
      {children}
      {s.metaPixelId && <MetaPixel pixelId={s.metaPixelId} nonce={nonce} />}
    </>
  );
}
