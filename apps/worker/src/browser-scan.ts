import { chromium, type BrowserContext, type Route } from "playwright-core";
import type { ScanEvent, ScanEventFinding } from "@proofbase/scanner";
import { fetchPublicResponseOnce } from "./public-fetch.js";

const VIEWPORTS = [360, 768, 1440] as const;
const MAX_REQUESTS = 80;
const MAX_PAGE_WEIGHT_BYTES = 24 * 1024 * 1024;
const MAX_SCREENSHOT_BASE64_LENGTH = 1_400_000;
const NAVIGATION_TIMEOUT_MS = 20_000;
const RENDER_TIMEOUT_MS = 90_000;
const USER_AGENT = `ProofbaseBot/1.0 (+${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/bot)`;

export interface BrowserScanResult {
  available: boolean;
  reason?: string;
  capturedViewports: Array<360 | 768 | 1440>;
  requestCount: number;
  scriptCount: number;
  pageWeightBytes: number;
}

type Highlight = { x: number; y: number; width: number; height: number; label: string };

/** Only ordinary public web page requests are permitted through the renderer. */
export function isAllowedBrowserRequest(rawUrl: string, method = "GET"): boolean {
  if (method !== "GET") return false;
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    if (url.username || url.password) return false;
    if (url.port && url.port !== "80" && url.port !== "443") return false;
    return true;
  } catch {
    return false;
  }
}

export async function runBrowserScan(
  rawUrl: string,
  options: { signal?: AbortSignal; onEvent: (event: ScanEvent) => void }
): Promise<BrowserScanResult> {
  const result: BrowserScanResult = {
    available: false,
    capturedViewports: [],
    requestCount: 0,
    scriptCount: 0,
    pageWeightBytes: 0
  };
  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      timeout: 15_000,
      ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {})
    });
  } catch {
    result.reason = "Chromium is unavailable in this worker image; browser checks were skipped.";
    emitUnavailable(options.onEvent, result.reason);
    return result;
  }

  let context: BrowserContext | undefined;
  const failures: string[] = [];
  const responseErrors: Array<{ status: number; url: string }> = [];
  let requestLimitHit = false;
  let payloadLimitHit = false;
  let abortedRequests = 0;
  const renderSignal = options.signal
    ? AbortSignal.any([options.signal, AbortSignal.timeout(RENDER_TIMEOUT_MS)])
    : AbortSignal.timeout(RENDER_TIMEOUT_MS);

  try {
    context = await browser.newContext({
      userAgent: USER_AGENT,
      serviceWorkers: "block",
      acceptDownloads: false,
      javaScriptEnabled: true,
      viewport: { width: 360, height: 800 },
      deviceScaleFactor: 1,
      isMobile: false
    });
    await context.routeWebSocket("**/*", (socket) => {
      socket.close({ code: 1000, reason: "WebSocket connections are disabled during passive scans." });
    });
    await context.addInitScript(() => {
      Object.defineProperty(window, "RTCPeerConnection", {
        configurable: false,
        writable: false,
        value: class {
          constructor() { throw new Error("Peer connections are disabled during passive scans."); }
        }
      });
    });
    await context.route("**/*", async (route: Route) => {
      const request = route.request();
      const url = request.url();
      if (!isAllowedBrowserRequest(url, request.method())) {
        abortedRequests += 1;
        await route.abort("blockedbyclient").catch(() => undefined);
        return;
      }
      if (renderSignal.aborted) {
        await route.abort("aborted").catch(() => undefined);
        return;
      }
      result.requestCount += 1;
      if (request.resourceType() === "script") result.scriptCount += 1;
      if (result.requestCount > MAX_REQUESTS) {
        requestLimitHit = true;
        abortedRequests += 1;
        await route.abort("blockedbyclient").catch(() => undefined);
        return;
      }

      try {
        const { response } = await fetchPublicResponseOnce(url, {
          signal: renderSignal,
          headers: request.headers()
        });
        result.pageWeightBytes += response.bytes;
        if (result.pageWeightBytes > MAX_PAGE_WEIGHT_BYTES || response.truncated) {
          payloadLimitHit = true;
          abortedRequests += 1;
          await route.abort("blockedbyclient").catch(() => undefined);
          return;
        }
        if (response.statusCode >= 400) {
          responseErrors.push({ status: response.statusCode, url: stripQuery(url) });
        }
        await route.fulfill({
          status: response.statusCode,
          headers: toBrowserHeaders(response.headers),
          body: response.body
        });
      } catch {
        abortedRequests += 1;
        await route.abort(renderSignal.aborted ? "aborted" : "failed").catch(() => undefined);
      }
    });

    const page = await context.newPage();
    page.setDefaultNavigationTimeout(NAVIGATION_TIMEOUT_MS);
    page.setDefaultTimeout(4_000);
    page.on("console", (message) => {
      if (message.type() === "error" && failures.length < 8) failures.push(`Console: ${cleanText(message.text())}`);
    });
    page.on("pageerror", (error) => {
      if (failures.length < 8) failures.push(`JavaScript: ${cleanText(error.message)}`);
    });
    page.on("requestfailed", (request) => {
      if (failures.length < 8) failures.push(`Request failed: ${stripQuery(request.url())}`);
    });
    page.on("response", (response) => {
      if (response.status() >= 400 && responseErrors.length < 12) {
        responseErrors.push({ status: response.status(), url: stripQuery(response.url()) });
      }
    });
    page.on("dialog", (dialog) => { void dialog.dismiss().catch(() => undefined); });

    const navigation = await page.goto(rawUrl, { waitUntil: "domcontentloaded", timeout: NAVIGATION_TIMEOUT_MS });
    if (!navigation) failures.push("The browser did not receive a main-document response.");
    await page.waitForTimeout(400);

    for (const viewport of VIEWPORTS) {
      if (renderSignal.aborted) {
        if (options.signal?.aborted) throw new DOMException("Scan cancelled", "AbortError");
        break;
      }
      await page.setViewportSize({ width: viewport, height: 800 });
      await page.waitForTimeout(120);
      const inspection = await inspectViewport(page, viewport);
      const image = await page.screenshot({ type: "jpeg", quality: 48, animations: "disabled", timeout: 8_000 });
      const imageData = image.toString("base64");
      if (imageData.length > MAX_SCREENSHOT_BASE64_LENGTH) {
        options.onEvent({ type: "screenshot", viewport, status: "unavailable", reason: "The viewport capture exceeded the safe image size limit." });
        continue;
      }
      options.onEvent({ type: "screenshot", viewport, status: "captured", imageData, highlights: inspection.highlights, ...(inspection.firstImpression ? { firstImpression: inspection.firstImpression } : {}) });
      result.capturedViewports.push(viewport);
      emitViewportFindings(options.onEvent, rawUrl, viewport, inspection.highlights);
      if (inspection.firstImpression && inspection.firstImpression.score < 100) {
        options.onEvent({
          type: "finding", stage: "rendering", finding: {
            module: "uiUx", severity: "low", title: "First screen needs a closer review",
            explanation: `The rule-based first-screen check found ${[inspection.firstImpression.purposeClear, inspection.firstImpression.singleClearCallToAction, inspection.firstImpression.trustSignalsVisible, inspection.firstImpression.textReadable].filter(Boolean).length} of 4 visitor cues. Automated text and layout signals can miss meaning, so review the screenshot before making changes.`,
            fix: "Make the page purpose clear, give the visitor one obvious next action, surface trust information, and keep text readable.",
            evidence: { url: stripQuery(rawUrl), viewport, assessment: inspection.firstImpression }
          }
        });
      }
    }

    const uniqueErrors = [...new Set(failures)].slice(0, 5);
    for (const message of uniqueErrors) {
      emitFinding(options.onEvent, {
        module: "uiUx",
        severity: "medium",
        title: message.startsWith("Console:") || message.startsWith("JavaScript:") ? "Browser script error" : "Browser request failed",
        explanation: message,
        fix: "Open the page in a browser, inspect the reported script or request, and fix the failing asset or code path.",
        evidence: { url: stripQuery(rawUrl), detail: message }
      });
    }
    const distinctResponseErrors = responseErrors.filter((entry, index, all) => all.findIndex((other) => other.status === entry.status && other.url === entry.url) === index).slice(0, 8);
    for (const failure of distinctResponseErrors) {
      emitFinding(options.onEvent, {
        module: "uiUx",
        severity: failure.status >= 500 ? "high" : "medium",
        title: `Page request returned HTTP ${failure.status}`,
        explanation: `A browser-loaded resource returned HTTP ${failure.status}. Visitors may see missing content or a broken page element.`,
        fix: "Check the URL and server response for this resource, then restore it or update the page reference.",
        evidence: { url: failure.url, status: failure.status }
      });
    }
    if (requestLimitHit) options.onEvent({ type: "log", stage: "rendering", message: `The browser request budget of ${MAX_REQUESTS} was reached; later requests were blocked.`, level: "warning" });
    if (payloadLimitHit) options.onEvent({ type: "log", stage: "rendering", message: "The browser page-weight budget was reached; later or oversized responses were blocked.", level: "warning" });
    if (abortedRequests > 0) options.onEvent({ type: "log", stage: "rendering", message: `${abortedRequests} browser request(s) were blocked, failed, or exceeded scan limits.`, level: "info" });
    result.available = result.capturedViewports.length > 0;
    if (!result.available) result.reason = "Chromium opened the page but could not capture a viewport.";
    return result;
  } catch (error) {
    if (options.signal?.aborted) throw new DOMException("Scan cancelled", "AbortError");
    result.reason = error instanceof Error && error.name === "TimeoutError"
      ? "Browser rendering exceeded its 90 second time limit."
      : "The browser could not render this page safely.";
    const captured = new Set(result.capturedViewports);
    for (const viewport of VIEWPORTS) {
      if (!captured.has(viewport)) options.onEvent({ type: "screenshot", viewport, status: "unavailable", reason: result.reason });
    }
    return result;
  } finally {
    await context?.close().catch(() => undefined);
    await browser.close().catch(() => undefined);
  }
}

async function inspectViewport(page: Awaited<ReturnType<BrowserContext["newPage"]>>, viewport: 360 | 768 | 1440): Promise<{
  highlights: Highlight[];
  firstImpression?: { score: number; purposeClear: boolean; singleClearCallToAction: boolean; trustSignalsVisible: boolean; textReadable: boolean };
}> {
  try {
    return await page.evaluate((expectedViewport) => {
      const findings: Array<{ x: number; y: number; width: number; height: number; label: string }> = [];
      const seen = new Set<string>();
      const nodes = Array.from(document.querySelectorAll("body *")).slice(0, 5_000);
      for (const node of nodes) {
        if (findings.length >= 12) break;
        const element = node as HTMLElement;
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        if (rect.width <= 0 || rect.height <= 0 || style.display === "none" || style.visibility === "hidden") continue;
        const selector = `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}`;
        if (rect.right > expectedViewport + 1 && !seen.has(`overflow:${selector}`)) {
          seen.add(`overflow:${selector}`);
          findings.push({
            x: Math.max(0, rect.x), y: Math.max(0, rect.y), width: Math.max(1, Math.min(rect.width, expectedViewport - Math.max(0, rect.x))),
            height: Math.max(1, Math.min(rect.height, window.innerHeight - Math.max(0, rect.y))), label: `Horizontal overflow: ${selector}`
          });
          continue;
        }
        if (/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(element.tagName) || element.getAttribute("role") === "button") {
          if ((rect.width < 44 || rect.height < 44) && findings.length < 12) {
            findings.push({ x: Math.max(0, rect.x), y: Math.max(0, rect.y), width: Math.max(1, rect.width), height: Math.max(1, rect.height), label: `Small tap target: ${selector}` });
          }
        }
      }
      const broken = Array.from(document.images).find((image) => image.complete && image.naturalWidth === 0);
      if (broken && findings.length < 12) {
        const rect = broken.getBoundingClientRect();
        findings.push({ x: Math.max(0, rect.x), y: Math.max(0, rect.y), width: Math.max(1, rect.width), height: Math.max(1, rect.height), label: `Broken image: ${broken.currentSrc || broken.src}` });
      }
      if (expectedViewport !== 360) return { highlights: findings };
      const visible = (element: Element) => {
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        return rect.width > 0 && rect.height > 0 && rect.top < window.innerHeight && rect.bottom > 0 && style.display !== "none" && style.visibility !== "hidden";
      };
      const firstHeading = Array.from(document.querySelectorAll("h1")).find(visible);
      const purposeClear = Boolean(firstHeading && (firstHeading.textContent ?? "").trim().length >= 8);
      const actions = Array.from(document.querySelectorAll("button, input[type=submit], [role=button], a"))
        .filter(visible)
        .filter((element) => {
          const rect = element.getBoundingClientRect();
          const label = (element.getAttribute("aria-label") ?? element.textContent ?? element.getAttribute("value") ?? "").trim();
          const className = typeof (element as HTMLElement).className === "string" ? (element as HTMLElement).className : "";
          return rect.width >= 32 && rect.height >= 28 && label.length >= 3 && (element.tagName !== "A" || /button|cta/i.test(className) || element.getAttribute("role") === "button");
        });
      const singleClearCallToAction = actions.length === 1;
      const firstScreenText = Array.from(document.querySelectorAll("body *"))
        .filter(visible)
        .filter((element) => element.getBoundingClientRect().top < window.innerHeight)
        .map((element) => (element.textContent ?? "").trim()).filter(Boolean).join(" ").slice(0, 12_000);
      const trustSignalsVisible = /\b(contact|privacy|terms|secure|trusted|customer|client|testimonial|review|about us)\b/i.test(firstScreenText);
      const rgb = (value: string) => {
        const values = value.match(/[\d.]+/g)?.map(Number);
        return values && values.length >= 3 ? values.slice(0, 3).map((component) => component / 255) : null;
      };
      const luminance = (color: number[]) => color.map((component) => component <= 0.04045 ? component / 12.92 : ((component + 0.055) / 1.055) ** 2.4).reduce((sum, component, index) => sum + component * [0.2126, 0.7152, 0.0722][index]!, 0);
      const contrast = (foreground: number[], background: number[]) => {
        const first = luminance(foreground);
        const second = luminance(background);
        return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
      };
      const textElements = Array.from(document.querySelectorAll("h1,h2,h3,p,li,a,button,label"))
        .filter(visible).filter((element) => (element.textContent ?? "").trim().length > 0).slice(0, 30);
      const readableCount = textElements.filter((element) => {
        const style = window.getComputedStyle(element);
        const fontSize = Number.parseFloat(style.fontSize);
        const foreground = rgb(style.color);
        let ancestor: Element | null = element;
        let background: number[] | null = null;
        while (ancestor && !background) {
          const color = window.getComputedStyle(ancestor).backgroundColor;
          const channels = rgb(color);
          const colorParts = color.match(/rgba?\(([^)]+)\)/)?.[1]?.split(",");
          const opaque = colorParts?.length === 3 || Number(colorParts?.[3]) >= 0.98;
          if (channels && opaque) background = channels;
          ancestor = ancestor.parentElement;
        }
        const large = fontSize >= 24 || (fontSize >= 18.66 && Number.parseInt(style.fontWeight, 10) >= 700);
        return fontSize >= 14 && foreground && background && contrast(foreground, background) >= (large ? 3 : 4.5);
      }).length;
      const textReadable = textElements.length > 0 && readableCount / textElements.length >= 0.8;
      const checks = [purposeClear, singleClearCallToAction, trustSignalsVisible, textReadable];
      return { highlights: findings, firstImpression: { score: checks.filter(Boolean).length * 25, purposeClear, singleClearCallToAction, trustSignalsVisible, textReadable } };
    }, viewport);
  } catch {
    return { highlights: [] };
  }
}

function emitViewportFindings(onEvent: (event: ScanEvent) => void, pageUrl: string, viewport: 360 | 768 | 1440, highlights: Highlight[]) {
  const overflow = highlights.filter((item) => item.label.startsWith("Horizontal overflow"));
  const tapTargets = highlights.filter((item) => item.label.startsWith("Small tap target"));
  const brokenImage = highlights.find((item) => item.label.startsWith("Broken image"));
  if (overflow.length) emitFinding(onEvent, {
    module: "uiUx", severity: "medium", title: `Content overflows at ${viewport}px`,
    explanation: `At least one visible element extends beyond the ${viewport}px viewport, which can force horizontal scrolling or clip content.`,
    fix: "Constrain the overflowing element and use responsive widths so the page fits this viewport.",
    evidence: { url: stripQuery(pageUrl), viewport, selector: overflow[0]?.label.replace("Horizontal overflow: ", ""), highlights: overflow.slice(0, 3) }
  });
  if (tapTargets.length) emitFinding(onEvent, {
    module: "uiUx", severity: "low", title: `Small tap targets at ${viewport}px`,
    explanation: `${tapTargets.length} visible interactive element(s) are smaller than the 44px scan threshold. Small controls are harder to use on touch screens.`,
    fix: "Increase the clickable area to at least 44 by 44 CSS pixels while keeping the visual design intact.",
    evidence: { url: stripQuery(pageUrl), viewport, highlights: tapTargets.slice(0, 4) }
  });
  if (brokenImage) emitFinding(onEvent, {
    module: "uiUx", severity: "medium", title: `Broken image at ${viewport}px`,
    explanation: "A visible image element did not load successfully in the rendered page.",
    fix: "Restore the image resource or update its source and provide meaningful alternative text.",
    evidence: { url: stripQuery(pageUrl), viewport, highlight: brokenImage }
  });
}

function emitFinding(onEvent: (event: ScanEvent) => void, finding: ScanEventFinding) {
  onEvent({ type: "finding", stage: "rendering", finding });
}

function emitUnavailable(onEvent: (event: ScanEvent) => void, reason: string) {
  for (const viewport of VIEWPORTS) onEvent({ type: "screenshot", viewport, status: "unavailable", reason });
}

function toBrowserHeaders(headers: Record<string, string | string[] | undefined>): Record<string, string> {
  const output: Record<string, string> = {};
  const skipped = new Set(["connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailer", "transfer-encoding", "upgrade", "content-length"]);
  for (const [name, value] of Object.entries(headers)) {
    if (!value || skipped.has(name.toLowerCase())) continue;
    output[name] = Array.isArray(value) ? value.join(", ") : value;
  }
  return output;
}

function stripQuery(rawUrl: string): string {
  try {
    const url = new URL(rawUrl);
    url.search = "";
    url.hash = "";
    return url.toString().slice(0, 500);
  } catch {
    return rawUrl.slice(0, 500);
  }
}

function cleanText(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 280);
}
