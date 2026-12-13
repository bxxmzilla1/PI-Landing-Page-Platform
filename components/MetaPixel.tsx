import Script from "next/script";

/**
 * Meta Pixel base code. Fires PageView with an event_id and mirrors it to
 * /api/track so the Conversions API copy is deduplicated.
 */
export default function MetaPixel({ pixelId, nonce }: { pixelId: string; nonce?: string }) {
  if (!/^\d{5,20}$/.test(pixelId)) return null;
  const code = `
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init', ${JSON.stringify(pixelId)});
(function(){
  var id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
  fbq('track', 'PageView', {}, { eventID: id });
  try {
    fetch('/api/track', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'PageView', eventId: id, url: location.href }) });
  } catch (e) {}
})();`;
  return (
    <Script id="meta-pixel" strategy="afterInteractive" nonce={nonce}>
      {code}
    </Script>
  );
}
