"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  regenerateWebhookSecret,
  revealWebhookSecret,
  saveMeta,
  saveOpenAIPixel,
  saveWebhookUrl,
  sendOpenAITestEvent,
  sendTestEvent,
  sendTestLead,
  type ActionResult,
} from "@/app/admin/actions";
import { Button, Card, Input, Label, PageHeader, StatusMsg } from "./ui";

type Msg = { ok: boolean; text: string } | null;
const toMsg = (r: ActionResult, fallback: string): Msg => (r.ok ? { ok: true, text: r.message ?? fallback } : { ok: false, text: r.error });

export default function IntegrationsView(props: {
  webhookUrl: string;
  hasSecret: boolean;
  pixelId: string;
  testEventCode: string;
  hasToken: boolean;
  openaiPixelId: string;
  openaiPixelDebug: boolean;
  hasOpenaiKey: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [url, setUrl] = useState(props.webhookUrl);
  const [secret, setSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [hookMsg, setHookMsg] = useState<Msg>(null);

  const [pixelId, setPixelId] = useState(props.pixelId);
  const [testCode, setTestCode] = useState(props.testEventCode);
  const [token, setToken] = useState("");
  const [metaMsg, setMetaMsg] = useState<Msg>(null);

  const [oaiId, setOaiId] = useState(props.openaiPixelId);
  const [oaiDebug, setOaiDebug] = useState(props.openaiPixelDebug);
  const [oaiKey, setOaiKey] = useState("");
  const [oaiMsg, setOaiMsg] = useState<Msg>(null);

  const go = (fn: () => Promise<void>) => startTransition(fn);

  return (
    <div className="flex max-w-[820px] flex-col gap-5 px-5 py-7 lg:px-8">
      <PageHeader title="Integrations" subtitle="Where leads get sent, and your Meta and ChatGPT ads tracking." />

      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-[17px] font-extrabold">Platform webhook</h2>
        <p className="m-0 text-[13px] text-muted">
          Every qualified lead is POSTed here as JSON, signed with the secret below. See <code>docs/API.md</code> for the format.
        </p>
        <Label htmlFor="wh">Webhook URL</Label>
        <div className="-mt-1.5 flex flex-wrap gap-2">
          <Input
            id="wh"
            className="min-w-[260px] flex-1"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://your-platform.com/api/leads/incoming"
          />
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() =>
              go(async () => {
                setHookMsg(toMsg(await saveWebhookUrl(url), "Saved"));
                router.refresh();
              })
            }
          >
            Save URL
          </Button>
        </div>

        <Label>Signing secret</Label>
        <div className="-mt-1.5 flex flex-wrap gap-2">
          <code className="min-w-[260px] flex-1 break-all rounded-[10px] border border-line bg-canvas p-3 text-sm">
            {secret ?? (props.hasSecret ? "whsec_••••••••••••••••" : "Not set. Click Regenerate.")}
          </code>
          {props.hasSecret && !secret && (
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() =>
                go(async () => {
                  const r = await revealWebhookSecret();
                  if (r.ok) setSecret(r.secret);
                  else setHookMsg({ ok: false, text: r.error });
                })
              }
            >
              Reveal
            </Button>
          )}
          {secret && (
            <Button
              variant="secondary"
              onClick={async () => {
                await navigator.clipboard.writeText(secret);
                setCopied(true);
              }}
            >
              {copied ? "Copied" : "Copy"}
            </Button>
          )}
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => {
              if (props.hasSecret && !confirm("Regenerate the secret? Your platform must be updated with the new one or it will reject leads.")) return;
              go(async () => {
                const r = await regenerateWebhookSecret();
                setSecret(r.secret);
                setCopied(false);
                setHookMsg({ ok: true, text: "New secret created. Update your platform." });
                router.refresh();
              });
            }}
          >
            Regenerate
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-[10px]">
          <Button disabled={pending} onClick={() => go(async () => setHookMsg(toMsg(await sendTestLead(), "Delivered")))}>
            Send test lead
          </Button>
          <StatusMsg msg={hookMsg} />
        </div>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-[17px] font-extrabold">Meta Pixel and Conversions API</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="px">Pixel ID</Label>
            <Input id="px" inputMode="numeric" value={pixelId} onChange={(e) => setPixelId(e.target.value)} placeholder="123456789012345" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tc">Test event code</Label>
            <Input id="tc" value={testCode} onChange={(e) => setTestCode(e.target.value)} placeholder="TEST12345" />
          </div>
        </div>
        <Label htmlFor="ct">Conversions API access token</Label>
        <Input
          id="ct"
          type="password"
          autoComplete="off"
          className="-mt-1.5"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder={props.hasToken ? "Saved (leave blank to keep)" : "Paste token from Events Manager"}
        />
        <p className="m-0 text-[13px] text-muted">
          Events sent: PageView, ViewContent, Lead. Quiz answers are never sent to Meta. Clear the test event code once you&apos;re done testing,
          or live events will only show under Test events.
        </p>
        <div className="flex flex-wrap items-center gap-[10px]">
          <Button
            disabled={pending}
            onClick={() =>
              go(async () => {
                const r = await saveMeta({ pixelId, testEventCode: testCode, capiToken: token });
                setMetaMsg(toMsg(r, "Saved"));
                if (r.ok) setToken("");
                router.refresh();
              })
            }
          >
            Save
          </Button>
          <Button variant="secondary" disabled={pending} onClick={() => go(async () => setMetaMsg(toMsg(await sendTestEvent(), "Sent")))}>
            Send test event
          </Button>
          {props.hasToken && (
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => {
                if (!confirm("Remove the saved Conversions API token?")) return;
                go(async () => {
                  setMetaMsg(toMsg(await saveMeta({ pixelId, testEventCode: testCode, capiToken: "", clearToken: true }), "Token removed"));
                  router.refresh();
                });
              }}
            >
              Remove token
            </Button>
          )}
          <StatusMsg msg={metaMsg} />
        </div>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-[17px] font-extrabold">OpenAI (ChatGPT Ads) pixel and Conversions API</h2>
        <Label htmlFor="oai">Pixel ID</Label>
        <Input
          id="oai"
          className="-mt-1.5"
          autoComplete="off"
          value={oaiId}
          onChange={(e) => setOaiId(e.target.value)}
          placeholder="From Ads Manager → Conversions"
        />
        <Label htmlFor="oaik">Conversions API key</Label>
        <Input
          id="oaik"
          type="password"
          autoComplete="off"
          className="-mt-1.5"
          value={oaiKey}
          onChange={(e) => setOaiKey(e.target.value)}
          placeholder={props.hasOpenaiKey ? "Saved (leave blank to keep)" : "Paste API key from Ads Manager → Conversions"}
        />
        <label className="flex items-center gap-2 text-sm font-bold">
          <input type="checkbox" checked={oaiDebug} onChange={(e) => setOaiDebug(e.target.checked)} className="h-[18px] w-[18px] accent-[var(--c-primary)]" />
          Debug mode (logs pixel activity to the browser console)
        </label>
        <p className="m-0 text-[13px] text-muted">
          Browser events: page_viewed, lead_created. With an API key, lead_created is also sent from the server with the same event ID, so OpenAI
          counts it once. Only hashed phone and name, state, IP and browser info go to OpenAI, never quiz answers. Turn debug mode off once
          you&apos;ve confirmed events in Ads Manager.
        </p>
        <div className="flex flex-wrap items-center gap-[10px]">
          <Button
            disabled={pending}
            onClick={() =>
              go(async () => {
                const r = await saveOpenAIPixel({ pixelId: oaiId, debug: oaiDebug, capiKey: oaiKey });
                setOaiMsg(toMsg(r, "Saved"));
                if (r.ok) setOaiKey("");
                router.refresh();
              })
            }
          >
            Save
          </Button>
          <Button variant="secondary" disabled={pending} onClick={() => go(async () => setOaiMsg(toMsg(await sendOpenAITestEvent(), "Sent")))}>
            Send test event
          </Button>
          {props.hasOpenaiKey && (
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => {
                if (!confirm("Remove the saved OpenAI Conversions API key?")) return;
                go(async () => {
                  setOaiMsg(toMsg(await saveOpenAIPixel({ pixelId: oaiId, debug: oaiDebug, capiKey: "", clearKey: true }), "Key removed"));
                  router.refresh();
                });
              }}
            >
              Remove key
            </Button>
          )}
          <StatusMsg msg={oaiMsg} />
        </div>
      </Card>
    </div>
  );
}
