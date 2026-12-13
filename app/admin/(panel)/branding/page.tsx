import { getSettingsFresh } from "@/lib/settings";
import { formatPhoneDisplay } from "@/lib/phone";
import BrandingView from "@/components/admin/BrandingView";

export default async function BrandingPage() {
  const s = await getSettingsFresh();
  return (
    <BrandingView
      brandName={s?.brandName ?? "Your Brand"}
      themeId={s?.themeId ?? "blue"}
      callbackPhone={s?.callbackPhone ? formatPhoneDisplay(s.callbackPhone) : ""}
    />
  );
}
