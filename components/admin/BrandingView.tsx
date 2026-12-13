"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveBranding } from "@/app/admin/actions";
import { THEMES, getTheme, type ThemeId } from "@/lib/themes";
import Mascot from "../Mascot";
import { ShieldIcon } from "../BrandMark";
import { Button, Card, Input, Label, PageHeader, StatusMsg } from "./ui";

export default function BrandingView(props: { brandName: string; themeId: string; callbackPhone: string }) {
  const router = useRouter();
  const [brand, setBrand] = useState(props.brandName);
  const [themeId, setThemeId] = useState<ThemeId>(getTheme(props.themeId).id);
  const [phone, setPhone] = useState(props.callbackPhone);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const t = getTheme(themeId);
  const label = brand.trim() || "Your Brand";

  function save() {
    setMsg(null);
    startTransition(async () => {
      const r = await saveBranding({ brandName: brand, themeId, callbackPhone: phone });
      setMsg(r.ok ? { ok: true, text: r.message ?? "Saved" } : { ok: false, text: r.error });
      if (r.ok) router.refresh();
    });
  }

  return (
    <div className="flex max-w-[1180px] flex-col gap-5 px-5 py-7 lg:px-8">
      <PageHeader title="Branding" subtitle="Shown on the landing page header, footer, consent text and legal pages." />

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-4">
          <Card className="flex flex-col gap-2">
            <Label htmlFor="bn">Brand name</Label>
            <Input
              id="bn"
              value={brand}
              maxLength={80}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Type any name, e.g. Accident Help Desk"
              className="h-[46px] text-base font-semibold"
            />
          </Card>

          <Card className="flex flex-col gap-3">
            <h2 className="m-0 text-[15px] font-extrabold">Site color</h2>
            <p className="-mt-1.5 mb-0 text-[13px] text-muted">Changes the buttons, progress bar, selected answers and the mascot&apos;s colors.</p>
            <div className="flex flex-wrap gap-[14px]" role="radiogroup" aria-label="Site color">
              {THEMES.map((th) => {
                const on = th.id === themeId;
                return (
                  <button
                    key={th.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setThemeId(th.id)}
                    className="flex flex-col items-center gap-1.5 border-0 bg-transparent p-0 text-xs font-bold text-body"
                  >
                    <span
                      className="h-11 w-11 rounded-full border-[3px] border-white"
                      style={{ background: th.primary, boxShadow: `0 0 0 2.5px ${on ? "#13233A" : "#E3E8EF"}` }}
                    />
                    {th.label}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-[14px]">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cb">Call-back number</Label>
              <Input id="cb" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(555) 555-0100" />
            </div>
            <div className="col-span-full rounded-[10px] border border-line bg-canvas px-[14px] py-3 text-[13px] leading-normal text-body">
              <strong className="text-ink">Legal pages are built in.</strong> Your Privacy Policy and Terms are live at{" "}
              <a href="/privacy" target="_blank" rel="noopener" className="text-dark">
                /privacy
              </a>{" "}
              and{" "}
              <a href="/terms" target="_blank" rel="noopener" className="text-dark">
                /terms
              </a>{" "}
              and fill in your brand name and call-back number automatically.
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={save} disabled={pending} className="px-[22px]">
                Save branding
              </Button>
              <StatusMsg msg={msg} />
            </div>
          </Card>
        </div>

        <div className="flex flex-[1_1_300px] flex-col items-center gap-[10px]">
          <div className="text-[13px] font-bold text-muted">Live preview</div>
          <div className="box-border h-[692px] w-[320px] overflow-hidden rounded-[44px] border-[10px] border-ink bg-white" aria-hidden="true">
            <div className="flex h-[844px] w-[390px] origin-top-left scale-[0.7692] flex-col bg-white text-ink">
              <div className="flex h-14 shrink-0 items-center border-b border-line px-5">
                <div className="flex items-center gap-2 text-lg font-extrabold">
                  <ShieldIcon color={t.primary} />
                  {label}
                </div>
              </div>
              <div className="flex-1 px-5 py-6">
                <div className="flex flex-col items-center gap-[18px] pt-6 text-center">
                  <Mascot expression="waving" colors={t} />
                  <div className="text-[30px] font-extrabold leading-[1.15] tracking-[-.02em]">Hurt in an accident that wasn&apos;t your fault?</div>
                  <div className="text-[17px] leading-normal text-body">
                    Answer a few quick questions to see if you may qualify for a free case review with a local injury attorney.
                  </div>
                  <div
                    className="mt-2 flex h-[58px] w-full items-center justify-center rounded-2xl text-lg font-extrabold tracking-[.02em] text-white"
                    style={{ background: t.primary, boxShadow: `0 4px 0 ${t.dark}` }}
                  >
                    Get started
                  </div>
                </div>
              </div>
              <div className="shrink-0 border-t border-line px-5 pb-4 pt-3 text-left text-[11px] leading-[1.45] text-[#5A6A80]">
                {label} is not a law firm and does not give legal advice. We connect people with participating attorneys. Attorney advertising.{" "}
                <span className="text-ink underline">Privacy</span> · <span className="text-ink underline">Terms</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
