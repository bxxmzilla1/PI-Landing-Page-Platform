import "server-only";
import { unstable_cache, revalidateTag } from "next/cache";
import { prisma } from "./prisma";
import { getTheme, type Theme } from "./themes";
import { formatPhoneDisplay } from "./phone";

export const SETTINGS_TAG = "settings";

type SettingsRow = Awaited<ReturnType<typeof prisma.settings.findUnique>>;

const loadSettings = unstable_cache(
  async () => prisma.settings.findUnique({ where: { id: 1 } }),
  ["settings-row"],
  { revalidate: 60, tags: [SETTINGS_TAG] },
);

/** Full settings row, including encrypted secrets. Server only. Cached for 60s. */
export async function getSettingsRow(): Promise<SettingsRow> {
  try {
    return await loadSettings();
  } catch (err) {
    console.error("Failed to load settings", err);
    return null;
  }
}

/** Settings fresh from the database, for admin pages and delivery. */
export async function getSettingsFresh() {
  return prisma.settings.findUnique({ where: { id: 1 } });
}

export function invalidateSettings() {
  revalidateTag(SETTINGS_TAG);
}

export type PublicSettings = {
  brandName: string;
  theme: Theme;
  callbackPhone: string | null;
  callbackPhoneDisplay: string | null;
  metaPixelId: string | null;
  openaiPixelId: string | null;
  openaiPixelDebug: boolean;
};

/** Values safe to send to the browser. */
export async function getPublicSettings(): Promise<PublicSettings> {
  const s = await getSettingsRow();
  return {
    brandName: s?.brandName?.trim() || "Your Brand",
    theme: getTheme(s?.themeId),
    callbackPhone: s?.callbackPhone ?? null,
    callbackPhoneDisplay: s?.callbackPhone ? formatPhoneDisplay(s.callbackPhone) : null,
    metaPixelId: s?.metaPixelId || null,
    openaiPixelId: s?.openaiPixelId || null,
    openaiPixelDebug: s?.openaiPixelDebug ?? false,
  };
}
