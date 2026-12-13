import http from "node:http";
import https from "node:https";
import dns from "node:dns/promises";
import { isIP } from "node:net";
import { checkUrlSsrf } from "@proofbase/scanner";

const USER_AGENT = `ProofbaseBot/1.0 (+${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/bot)`;
export const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 5;
const HOST_REQUEST_INTERVAL_MS = 500;
const hostRequestSlots = new Map<string, number>();

export interface PinnedResponse {
  statusCode: number;
  headers: http.IncomingHttpHeaders;
  body: Buffer;
  bytes: number;
  truncated: boolean;
}

export function assertPublicTarget(url: URL, resolvedIps: string[]): void {
  const check = checkUrlSsrf(url, { resolvedIps });
  if (!check.allowed) throw new Error(`SSRF guard rejected target: ${check.reason}`);
}

export async function resolvePublicUrl(url: URL, signal?: AbortSignal): Promise<string[]> {
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Only HTTP and HTTPS URLs are supported.");
  if ((url.port && url.port !== "80" && url.port !== "443") || url.username || url.password) {
    throw new Error("Scans support only public websites on ports 80 and 443.");
  }
  if (signal?.aborted) throw new DOMException("Scan cancelled", "AbortError");
  const records = await dns.lookup(url.hostname, { all: true });
  const ips = records.map((record) => record.address);
  assertPublicTarget(url, ips);
  return ips;
}

export async function fetchPublicResponseOnce(
  rawUrl: string,
  options: { signal?: AbortSignal; headers?: Record<string, string | undefined> } = {}
): Promise<{ url: string; response: PinnedResponse }> {
  const url = new URL(rawUrl);
  const ips = await resolvePublicUrl(url, options.signal);
  await waitForHostRequestSlot(url.hostname, options.signal);
  const response = await fetchPinned(url, ips, options.signal, options.headers);
  return { url: url.toString(), response };
}

async function waitForHostRequestSlot(hostname: string, signal?: AbortSignal): Promise<void> {
  const host = hostname.toLowerCase();
  const now = Date.now();
  const slot = Math.max(now, hostRequestSlots.get(host) ?? now);
  const nextSlot = slot + HOST_REQUEST_INTERVAL_MS;
  hostRequestSlots.set(host, nextSlot);
  const delay = slot - now;
  if (delay > 0) {
    const timeoutSignal = signal ? AbortSignal.any([signal, AbortSignal.timeout(delay + 1_000)]) : AbortSignal.timeout(delay + 1_000);
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(done, delay);
      const onAbort = () => {
        clearTimeout(timer);
        timeoutSignal.removeEventListener("abort", onAbort);
        reject(new DOMException("Request cancelled", "AbortError"));
      };
      function done() {
        timeoutSignal.removeEventListener("abort", onAbort);
        resolve();
      }
      timeoutSignal.addEventListener("abort", onAbort, { once: true });
    });
  }
  const cleanupDelay = Math.max(0, nextSlot - Date.now());
  setTimeout(() => {
    if (hostRequestSlots.get(host) === nextSlot) hostRequestSlots.delete(host);
  }, cleanupDelay).unref();
}

export async function fetchPublicPage(rawUrl: string, signal?: AbortSignal): Promise<{ response: PinnedResponse; finalUrl: string }> {
  let currentUrl = rawUrl;
  for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
    const { response } = await fetchPublicResponseOnce(currentUrl, { signal });
    const location = response.headers.location;
    if (response.statusCode >= 300 && response.statusCode < 400 && location) {
      if (redirectCount === MAX_REDIRECTS) throw new Error("The website redirected too many times.");
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }
    return { response, finalUrl: currentUrl };
  }
  throw new Error("Could not fetch the website.");
}

async function fetchPinned(
  url: URL,
  ips: string[],
  signal?: AbortSignal,
  requestedHeaders: Record<string, string | undefined> = {}
): Promise<PinnedResponse> {
  const address = ips[0];
  if (!address) throw new Error("The host did not resolve to a public address.");
  const transport = url.protocol === "https:" ? https : http;
  const requestHeaders: Record<string, string> = { "User-Agent": USER_AGENT };
  for (const name of ["accept", "accept-language", "range"]) {
    const value = requestedHeaders[name];
    if (value && value.length < 512) requestHeaders[name] = value;
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    const chunks: Buffer[] = [];
    let bytes = 0;
    let truncated = false;
    const finish = (result: PinnedResponse) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    const request = transport.request(url, {
      method: "GET",
      headers: requestHeaders,
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15_000)]) : AbortSignal.timeout(15_000),
      servername: isIP(url.hostname) ? undefined : url.hostname,
      lookup: (_hostname, options, callback) => {
        const family = isIP(address);
        if (options.all) callback(null, [{ address, family }]);
        else callback(null, address, family);
      }
    }, (response) => {
      response.on("data", (chunk: Buffer | string) => {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        const remaining = MAX_RESPONSE_BYTES - bytes;
        if (buffer.length > remaining) {
          if (remaining > 0) chunks.push(buffer.subarray(0, remaining));
          bytes = MAX_RESPONSE_BYTES;
          truncated = true;
          response.destroy();
          finish({ statusCode: response.statusCode ?? 0, headers: response.headers, body: Buffer.concat(chunks), bytes, truncated });
          return;
        }
        chunks.push(buffer);
        bytes += buffer.length;
      });
      response.on("end", () => finish({ statusCode: response.statusCode ?? 0, headers: response.headers, body: Buffer.concat(chunks), bytes, truncated }));
      response.on("error", (error) => { if (!settled) { settled = true; reject(error); } });
    });
    request.on("error", (error) => { if (!settled) { settled = true; reject(error); } });
    request.end();
  });
}
