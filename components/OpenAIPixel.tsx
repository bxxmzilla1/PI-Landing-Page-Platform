import Script from "next/script";

const OPENAI_PIXEL_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

/**
 * ChatGPT Ads Measurement Pixel base code. Fires page_viewed on load;
 * the quiz fires lead_created on a qualified submission.
 */
export default function OpenAIPixel({ pixelId, debug, nonce }: { pixelId: string; debug: boolean; nonce?: string }) {
  if (!OPENAI_PIXEL_ID_RE.test(pixelId)) return null;
  const code = `
!function(w,d,s,u){if(w.oaiq)return;var q=function(){q.q.push(arguments)};q.q=[];w.oaiq=q;var j=d.createElement(s);j.async=1;j.src=u;var f=d.getElementsByTagName(s)[0];f.parentNode.insertBefore(j,f);}(window,document,"script","https://bzrcdn.openai.com/sdk/oaiq.min.js");
oaiq("init", ${JSON.stringify({ pixelId, debug })});
oaiq("measure", "page_viewed", { type: "contents" });`;
  return (
    <Script id="openai-pixel" strategy="afterInteractive" nonce={nonce}>
      {code}
    </Script>
  );
}
