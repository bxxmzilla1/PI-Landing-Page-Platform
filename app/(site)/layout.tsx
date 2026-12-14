import { headers } from "next/headers";
import MetaPixel from "@/components/MetaPixel";
import OpenAIPixel from "@/components/OpenAIPixel";
import { getPublicSettings } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getPublicSettings();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <>
      {children}
      {s.metaPixelId && <MetaPixel pixelId={s.metaPixelId} nonce={nonce} />}
      {s.openaiPixelId && <OpenAIPixel pixelId={s.openaiPixelId} debug={s.openaiPixelDebug} nonce={nonce} />}
    </>
  );
}
