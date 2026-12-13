import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { getPublicSettings } from "@/lib/settings";
import { themeCssVars } from "@/lib/themes";
import "./globals.css";

const jakarta = localFont({
  src: "../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
  weight: "200 800",
  variable: "--font-jakarta",
  display: "swap",
});

// Every page reads settings (brand, theme, pixel) and a per-request CSP nonce.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getPublicSettings();
  return {
    title: `${s.brandName} | Free accident case check`,
    description: "Answer a few quick questions to see if you may qualify for a free case review with a local injury attorney.",
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFFFFF",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getPublicSettings();
  return (
    <html lang="en" className={jakarta.variable} style={themeCssVars(s.theme) as React.CSSProperties}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
