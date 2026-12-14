import { getSettingsFresh } from "@/lib/settings";
import IntegrationsView from "@/components/admin/IntegrationsView";

export default async function IntegrationsPage() {
  const s = await getSettingsFresh();
  return (
    <IntegrationsView
      webhookUrl={s?.webhookUrl ?? ""}
      hasSecret={!!s?.webhookSecret}
      pixelId={s?.metaPixelId ?? ""}
      testEventCode={s?.metaTestEventCode ?? ""}
      hasToken={!!s?.metaCapiToken}
      openaiPixelId={s?.openaiPixelId ?? ""}
      openaiPixelDebug={s?.openaiPixelDebug ?? false}
      hasOpenaiKey={!!s?.openaiCapiKey}
    />
  );
}
