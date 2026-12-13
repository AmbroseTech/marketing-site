import { NextResponse } from "next/server";

const SNIPPET_JS = `/* Proofbase cookie-free analytics & uptime snippet (<2 KB, respects DNT) */
(function(){
  if (typeof window === "undefined" || navigator.doNotTrack === "1") return;
  var s = document.currentScript;
  var siteId = s && s.getAttribute("data-site");
  if (!siteId) return;
  var payload = JSON.stringify({
    siteId: siteId,
    path: location.pathname,
    ref: document.referrer || "",
    ts: Date.now()
  });
  var endpoint = (s.getAttribute("data-endpoint") || location.origin) + "/api/healthz";
  if (navigator.sendBeacon) {
    navigator.sendBeacon(endpoint, payload);
  }
})();
`;

export async function GET() {
  return new NextResponse(SNIPPET_JS, {
    status: 200,
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=3600"
    }
  });
}
