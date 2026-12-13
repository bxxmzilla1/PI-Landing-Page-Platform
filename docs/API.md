# Lead API

This site delivers leads to your platform two ways. Use either or both:

1. **Push (webhook):** every new qualified lead is `POST`ed to your URL as soon as it's submitted.
2. **Pull (REST):** fetch leads on your own schedule with an API key.

Base URL below is `https://YOUR-DOMAIN`. All responses are JSON. All timestamps are ISO 8601 in UTC.

---

## Lead object

Both the webhook and the pull API use the same shape.

```json
{
  "id": "cm4x9k2p50000abcd1234efgh",
  "createdAt": "2026-12-12T21:41:07.123Z",
  "status": "qualified",
  "disqualifyReason": null,
  "contact": {
    "fullName": "Jane Smith",
    "firstName": "Jane",
    "lastName": "Smith",
    "phone": "+15555550123"
  },
  "accident": {
    "when": "In the last 30 days",
    "type": "Car",
    "injured": "Yes, I was hurt",
    "treatment": "ER or hospital",
    "fault": "The other driver",
    "lawyerStatus": "No, not yet",
    "state": "Texas"
  },
  "answers": [
    { "questionKey": "when", "question": "When did the accident happen?", "answer": "In the last 30 days" },
    { "questionKey": "type", "question": "What kind of accident was it?", "answer": "Car" },
    { "questionKey": "injured", "question": "Was anyone hurt?", "answer": "Yes, I was hurt" },
    { "questionKey": "treatment", "question": "Have you seen a doctor for your injuries?", "answer": "ER or hospital" },
    { "questionKey": "fault", "question": "Who caused the accident?", "answer": "The other driver" },
    { "questionKey": "lawyer", "question": "Have you hired a lawyer for this accident?", "answer": "No, not yet" }
  ],
  "consent": {
    "text": "By checking this box, I agree that Your Brand and its participating law firm may call and text me ...",
    "version": "v1-2026-12-12",
    "at": "2026-12-12T21:41:07.120Z",
    "ip": "203.0.113.42",
    "userAgent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) ...",
    "pageUrl": "https://YOUR-DOMAIN/?utm_source=facebook&utm_campaign=tx-auto"
  },
  "tracking": {
    "utm": { "utm_source": "facebook", "utm_campaign": "tx-auto" },
    "fbclid": "IwAR3...",
    "fbp": "fb.1.1733000000000.1234567890",
    "fbc": "fb.1.1733000000000.IwAR3..."
  },
  "delivery": {
    "deliveredAt": null,
    "attempts": 0,
    "ackedAt": null
  }
}
```

Notes:

- `phone` is always E.164 (`+1` and 10 digits).
- `status` is `qualified` or `disqualified`. Disqualified leads have no contact details and only the answers given up to the disqualifying one; `disqualifyReason` holds that answer. They are never pushed by webhook.
- `answers` holds the exact question and answer text the visitor saw, in order. The state is in `accident.state`.

---

## 1. Webhook (push)

Set the URL in **Admin → Integrations → Platform webhook**. For each new qualified lead we send:

```http
POST /your/webhook/path HTTP/1.1
Content-Type: application/json
X-Event: lead.created
X-Lead-Id: cm4x9k2p50000abcd1234efgh
X-Signature: sha256=5d2c0f6c1e...

{
  "event": "lead.created",
  "test": false,
  "sentAt": "2026-12-12T21:41:08.002Z",
  "lead": { ...lead object... }
}
```

- Respond with any **2xx** within 8 seconds to confirm receipt.
- On a network error, timeout, 408, 429 or 5xx we retry **3 more times** (after about 1s, 3s and 9s). Other 4xx responses are not retried.
- Failed deliveries can be resent from the admin (Leads → select lead → **Resend to platform**).
- The same lead can arrive more than once (for example after a manual resend). Use `lead.id` (or the `X-Lead-Id` header) to de-duplicate.
- The admin's **Send test lead** button sends a fake lead with `"test": true` and an id starting with `test_`. Ignore or discard those.

### Verifying the signature

`X-Signature` is `sha256=` followed by the hex HMAC-SHA256 of the **raw request body**, keyed with the signing secret shown in Admin → Integrations (starts with `whsec_`). Always verify against the raw bytes, before parsing JSON.

Node.js (Express):

```js
import crypto from "node:crypto";
import express from "express";

const app = express();
const SECRET = process.env.LEAD_WEBHOOK_SECRET; // whsec_...

app.post("/api/leads/incoming", express.raw({ type: "application/json" }), (req, res) => {
  const header = req.get("X-Signature") || "";
  const expected = "sha256=" + crypto.createHmac("sha256", SECRET).update(req.body).digest("hex");

  const a = Buffer.from(header);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).send("bad signature");
  }

  const { event, test, lead } = JSON.parse(req.body.toString("utf8"));
  if (test) return res.sendStatus(200);

  // ...save the lead, keyed by lead.id...
  res.sendStatus(200);
});

app.listen(3000);
```

Next.js route handler:

```ts
import crypto from "node:crypto";

export async function POST(req: Request) {
  const raw = await req.text();
  const expected = "sha256=" + crypto.createHmac("sha256", process.env.LEAD_WEBHOOK_SECRET!).update(raw).digest("hex");
  const got = req.headers.get("x-signature") ?? "";
  if (got.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(expected))) {
    return new Response("bad signature", { status: 401 });
  }
  const { lead } = JSON.parse(raw);
  // ...save lead...
  return new Response("ok");
}
```

If the secret is regenerated in the admin, the old one stops working immediately.

---

## 2. Pull API

Create a key in **Admin → API keys**. The full key (`pk_live_...`) is shown once. Send it on every request:

```
Authorization: Bearer pk_live_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

Unknown or revoked keys get `401 {"error":"unauthorized"}`.

### List leads

```
GET /api/v1/leads?since=<ISO date>&status=qualified&limit=100&cursor=<id>&unacked=true
```

| Parameter | Default     | Description |
|-----------|-------------|-------------|
| `since`   | (none)      | Only leads created at or after this time, e.g. `2026-12-01T00:00:00Z`. |
| `status`  | `qualified` | `qualified`, `disqualified` or `all`. |
| `limit`   | `100`       | 1 to 500. |
| `cursor`  | (none)      | The `nextCursor` from the previous page. |
| `unacked` | `false`     | `true` returns only leads you haven't acknowledged yet. |

Results are ordered oldest first.

```bash
curl -s "https://YOUR-DOMAIN/api/v1/leads?since=2026-12-01T00:00:00Z&status=qualified&limit=100" \
  -H "Authorization: Bearer $LEAD_API_KEY"
```

```json
{
  "data": [ { ...lead object... }, { ...lead object... } ],
  "nextCursor": "cm4x9k2p50000abcd1234efgh"
}
```

When `nextCursor` is `null` there are no more pages. Otherwise pass it back as `cursor` (keep the other parameters the same).

### Get one lead

```bash
curl -s "https://YOUR-DOMAIN/api/v1/leads/cm4x9k2p50000abcd1234efgh" \
  -H "Authorization: Bearer $LEAD_API_KEY"
```

```json
{ "data": { ...lead object... } }
```

`404 {"error":"not_found"}` if the id doesn't exist.

### Acknowledge a lead

Marks the lead as received by your platform (sets `delivery.ackedAt`). Safe to call more than once.

```bash
curl -s -X POST "https://YOUR-DOMAIN/api/v1/leads/cm4x9k2p50000abcd1234efgh/ack" \
  -H "Authorization: Bearer $LEAD_API_KEY"
```

```json
{ "ok": true, "id": "cm4x9k2p50000abcd1234efgh", "ackedAt": "2026-12-12T21:45:00.000Z" }
```

### Suggested polling loop

```js
async function pollLeads() {
  let cursor = null;
  do {
    const url = new URL("https://YOUR-DOMAIN/api/v1/leads");
    url.searchParams.set("unacked", "true");
    url.searchParams.set("limit", "100");
    if (cursor) url.searchParams.set("cursor", cursor);

    const res = await fetch(url, { headers: { Authorization: `Bearer ${process.env.LEAD_API_KEY}` } });
    if (!res.ok) throw new Error(`Lead API ${res.status}`);
    const { data, nextCursor } = await res.json();

    for (const lead of data) {
      await saveLead(lead); // your code
      await fetch(`https://YOUR-DOMAIN/api/v1/leads/${lead.id}/ack`, {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.LEAD_API_KEY}` },
      });
    }
    cursor = nextCursor;
  } while (cursor);
}
```

Note: when paging with `unacked=true` while acknowledging as you go, the cursor still works because it points to a lead id, not an offset.
