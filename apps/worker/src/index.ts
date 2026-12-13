import http from "node:http";
import { isIP } from "node:net";
import { randomBytes } from "node:crypto";
import { analyzeSnapshot, normalizeUrl, type PassiveScanReport } from "@proofbase/scanner";
import { parseScanEvent, type ScanEvent, type StoredScanEvent } from "@proofbase/scanner";
import { estimateActiveUsers, estimateValuation } from "@proofbase/valuation";
import { KeywordTfIdfClassifier } from "@proofbase/ranking";
import { fetchPublicPage, MAX_RESPONSE_BYTES } from "./public-fetch.js";
import { runBrowserScan } from "./browser-scan.js";

const PORT = Number(process.env.WORKER_PORT ?? 4001);
const classifier = new KeywordTfIdfClassifier();
const JOB_TTL_MS = 15 * 60 * 1000;

interface ScanJob {
  id: string;
  accessToken: string;
  url: string;
  createdAt: number;
  events: StoredScanEvent[];
  listeners: Set<http.ServerResponse>;
  controller: AbortController;
  finished: boolean;
  status: "RUNNING" | "COMPLETED" | "FAILED" | "CANCELLED";
  result?: Awaited<ReturnType<typeof runLivePassiveScan>>;
  error?: string;
}

const jobs = new Map<string, ScanJob>();

function emit(job: ScanJob, rawEvent: ScanEvent) {
  const event = parseScanEvent(rawEvent);
  if (!event) return;
  const stored: StoredScanEvent = { id: job.events.length + 1, emittedAt: new Date().toISOString(), event };
  job.events.push(stored);
  for (const response of job.listeners) writeSse(response, stored);
  if (event.type === "scan_done") {
    job.finished = true;
    for (const response of job.listeners) response.end();
    job.listeners.clear();
  }
}

function writeSse(response: http.ServerResponse, event: StoredScanEvent) {
  response.write(`id: ${event.id}\ndata: ${JSON.stringify(event)}\n\n`);
}

function requestAuthorized(request: http.IncomingMessage): boolean {
  const address = request.socket.remoteAddress ?? "";
  return process.env.NODE_ENV !== "production" || isTrustedWorkerCallerAddress(address);
}

export function isTrustedWorkerCallerAddress(address: string): boolean {
  const normalized = address.toLowerCase().replace(/^::ffff:/, "");
  if (!isIP(normalized)) return false;
  if (normalized === "::1" || normalized.startsWith("fc") || normalized.startsWith("fd") || normalized.startsWith("fe80:")) return true;
  const octets = normalized.split(".").map(Number);
  if (octets.length !== 4 || octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)) return false;
  const [first, second] = octets;
  return first === 10 || first === 127 || (first === 172 && second! >= 16 && second! <= 31) || (first === 192 && second === 168);
}

function parseJsonBody(request: http.IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    request.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > 8_192) {
        reject(new Error("Request body is too large."));
        request.destroy();
      } else chunks.push(chunk);
    });
    request.on("end", () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
      catch { reject(new Error("Invalid JSON body.")); }
    });
    request.on("error", reject);
  });
}

function jobFor(id: string | undefined): ScanJob | undefined {
  if (!id) return undefined;
  const job = jobs.get(id);
  if (job && Date.now() - job.createdAt > JOB_TTL_MS && job.finished) {
    jobs.delete(id);
    return undefined;
  }
  return job;
}

export async function runLivePassiveScan(rawUrl: string, options: { signal?: AbortSignal; onEvent?: (event: ScanEvent) => void } = {}): Promise<{
  report: PassiveScanReport;
  categories: ReturnType<KeywordTfIdfClassifier["classify"]>;
  valuation: ReturnType<typeof estimateValuation>;
  estUsers: ReturnType<typeof estimateActiveUsers>;
  durationMs: number;
}> {
  const overallStarted = Date.now();
  const normalized = normalizeUrl(rawUrl);
  const parsed = new URL(normalized.normalizedUrl);
  const send = options.onEvent ?? (() => undefined);
  const stage = (name: Extract<ScanEvent, { type: "stage_started" }>['stage']) => send({ type: "stage_started", stage: name });
  const done = (name: Extract<ScanEvent, { type: "stage_done" }>['stage'], status: "completed" | "skipped", reason?: string, durationMs?: number) =>
    send({ type: "stage_done", stage: name, status, ...(reason ? { reason } : {}), ...(durationMs !== undefined ? { durationMs } : {}) });

  stage("fetching");
  send({ type: "log", stage: "fetching", message: `Resolving ${parsed.hostname} and checking each public address before request.`, level: "info" });
  const started = Date.now();
  const { response: res, finalUrl } = await fetchPublicPage(normalized.normalizedUrl, options.signal);
  const loadTimeMs = Date.now() - started;
  const html = res.body.toString("utf8");
  const { bytes, truncated } = res;
  const headers: Record<string, string> = {};
  for (const [key, value] of Object.entries(res.headers)) {
    if (typeof value === "string") headers[key.toLowerCase()] = value;
    else if (Array.isArray(value)) headers[key.toLowerCase()] = value.join(", ");
  }

  send({ type: "log", stage: "fetching", message: `Received HTTP ${res.statusCode} from ${new URL(finalUrl).hostname} in ${loadTimeMs} ms.`, level: res.statusCode >= 200 && res.statusCode < 400 ? "success" : "warning" });
  send({ type: "metric", name: "response_time_ms", value: loadTimeMs, unit: "milliseconds" });
  send({ type: "metric", name: "page_weight_bytes", value: bytes, unit: "bytes" });
  send({ type: "metric", name: "requests_found", value: 1, unit: "count" });
  if (truncated) send({ type: "log", stage: "fetching", message: `Response exceeded the ${MAX_RESPONSE_BYTES / 1024 / 1024} MB analysis limit; the captured HTML was truncated.`, level: "warning" });
  done("fetching", "completed", undefined, loadTimeMs);

  stage("rendering");
  const renderStarted = Date.now();
  const browserResult = await runBrowserScan(finalUrl, { signal: options.signal, onEvent: send });
  send({ type: "metric", name: "requests_found", value: browserResult.requestCount + 1, unit: "count" });
  send({ type: "metric", name: "scripts_found", value: browserResult.scriptCount, unit: "count" });
  send({ type: "metric", name: "page_weight_bytes", value: bytes + browserResult.pageWeightBytes, unit: "bytes" });
  if (browserResult.available) {
    send({ type: "log", stage: "rendering", message: `Rendered the page and captured ${browserResult.capturedViewports.length} viewport(s); ${browserResult.requestCount} browser request(s) were checked through the public-target guard.`, level: "success" });
    done("rendering", "completed", undefined, Date.now() - renderStarted);
  } else {
    send({ type: "log", stage: "rendering", message: browserResult.reason ?? "Browser rendering was unavailable.", level: "warning" });
    done("rendering", "skipped", browserResult.reason ?? "Browser rendering was unavailable.", Date.now() - renderStarted);
  }

  stage("crawling");
  send({ type: "log", stage: "crawling", message: "Only the submitted page is fetched in this scanner build; links are not crawled.", level: "warning" });
  send({ type: "metric", name: "pages_crawled", value: 1, unit: "count" });
  send({ type: "metric", name: "links_checked", value: 0, unit: "count" });
  send({ type: "metric", name: "scripts_found", value: (html.match(/<script\b/gi) ?? []).length, unit: "count" });
  done("crawling", "skipped", "Multi-page crawling is not configured.");

  const report = analyzeSnapshot(finalUrl, {
    url: finalUrl,
    statusCode: res.statusCode,
    headers,
    html,
    loadTimeMs,
    byteLength: bytes
  });

  const moduleStage = {
    performance: "performance", seo: "seo", accessibility: "accessibility", uiUx: "accessibility", security: "security", content: "content"
  } as const;
  for (const [module, stageName] of Object.entries(moduleStage)) {
    stage(stageName);
    const findings = report.findings.filter((finding) => finding.module === module || (module === "accessibility" && finding.module === "uiUx"));
    for (const finding of findings) {
      send({ type: "finding", stage: stageName, finding: {
        module: finding.module, severity: finding.severity, title: finding.title,
        explanation: finding.explanation, fix: finding.fix, evidence: finding.evidence
      } });
    }
    send({ type: "log", stage: stageName, message: `Passive HTML/header checks completed; ${findings.length} finding(s) recorded.`, level: "success" });
    done(stageName, "completed");
  }

  stage("classification");
  const categories = classifier.classify({
    title: report.title,
    bodyText: html.replace(/<[^>]+>/g, " ").slice(0, 4000),
    techStack: report.techStack
  });
  send({ type: "log", stage: "classification", message: `Assigned ${categories[0]?.categoryName ?? "Other"} as the leading category using local keyword rules.`, level: "success" });
  done("classification", "completed");

  stage("valuation");
  const primaryCategory = categories[0]?.categorySlug ?? "other";
  const monthlyVisitsEstimate = Math.max(1200, report.overallScore * 180);

  const valuation = estimateValuation({
    categorySlug: primaryCategory,
    qualityScore: report.overallScore,
    seoScore: report.moduleScores.seo,
    securityScore: report.moduleScores.security,
    domainAgeMonths: 14,
    monthlyVisitsEstimate,
    isOwnerVerified: false,
    hasSnippetData: false
  });

  const estUsers = estimateActiveUsers({
    monthlyVisitsEstimate,
    isOwnerVerified: false,
    hasSnippetData: false
  });
  send({ type: "log", stage: "valuation", message: "Generated an estimated range from local rules; no revenue or traffic metric was verified.", level: "success" });
  done("valuation", "completed");

  return { report, categories, valuation, estUsers, durationMs: Date.now() - overallStarted };
}

function startServer() {
  const server = http.createServer(async (req, res) => {
    const requestUrl = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
    if (req.url === "/healthz" || req.url === "/readyz") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          status: "ok",
          service: "proofbase-worker",
          timestamp: new Date().toISOString()
        })
      );
      return;
    }

    if (req.method === "POST" && requestUrl.pathname === "/scans") {
      if (!requestAuthorized(req)) {
        res.writeHead(404).end();
        return;
      }
      try {
        const body = await parseJsonBody(req);
        if (typeof body !== "object" || body === null || typeof (body as { url?: unknown }).url !== "string") throw new Error("A URL is required.");
        const normalized = normalizeUrl((body as { url: string }).url);
        const id = randomBytes(18).toString("base64url");
        const job: ScanJob = {
          id, accessToken: randomBytes(32).toString("base64url"), url: normalized.normalizedUrl,
          createdAt: Date.now(), events: [], listeners: new Set(), controller: new AbortController(), finished: false, status: "RUNNING"
        };
        jobs.set(id, job);
        void runLivePassiveScan(job.url, { signal: job.controller.signal, onEvent: (event) => emit(job, event) })
          .then((result) => { job.result = result; job.status = "COMPLETED"; emit(job, { type: "scan_done", status: "completed", reportSlug: result.report.site.slug, overallScore: result.report.overallScore }); })
          .catch((error: unknown) => {
            const cancelled = job.controller.signal.aborted || (error instanceof Error && error.name === "AbortError");
            job.error = error instanceof Error ? error.message : "Scan failed.";
            job.status = cancelled ? "CANCELLED" : "FAILED";
            emit(job, { type: "scan_done", status: cancelled ? "cancelled" : "failed", error: cancelled ? "Scan cancelled." : job.error });
          });
        res.writeHead(201, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ id, accessToken: job.accessToken }));
      } catch (error) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: error instanceof Error ? error.message : "Unable to start scan." }));
      }
      return;
    }

    const eventMatch = requestUrl.pathname.match(/^\/scans\/([A-Za-z0-9_-]+)\/events$/);
    if (req.method === "GET" && eventMatch) {
      const job = jobFor(eventMatch[1]);
      const token = (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
      if (!job || !token || token !== job.accessToken) { res.writeHead(404).end(); return; }
      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive", "X-Accel-Buffering": "no"
      });
      const lastId = Number(req.headers["last-event-id"] ?? 0);
      for (const event of job.events) if (event.id > lastId) writeSse(res, event);
      if (job.finished) { res.end(); return; }
      job.listeners.add(res);
      const heartbeat = setInterval(() => { if (!res.writableEnded) res.write(": ping\n\n"); }, 15_000);
      req.on("close", () => { clearInterval(heartbeat); job.listeners.delete(res); });
      return;
    }

    const cancelMatch = requestUrl.pathname.match(/^\/scans\/([A-Za-z0-9_-]+)\/cancel$/);
    if (req.method === "POST" && cancelMatch) {
      if (!requestAuthorized(req)) { res.writeHead(404).end(); return; }
      const job = jobFor(cancelMatch[1]);
      const token = (req.headers["x-scan-token"] ?? "").toString();
      if (!job || token !== job.accessToken) { res.writeHead(404).end(); return; }
      if (!job.finished) job.controller.abort();
      res.writeHead(202, { "Content-Type": "application/json" }).end(JSON.stringify({ cancelled: true }));
      return;
    }

    const resultMatch = requestUrl.pathname.match(/^\/scans\/([A-Za-z0-9_-]+)\/result$/);
    if (req.method === "GET" && resultMatch) {
      if (!requestAuthorized(req)) { res.writeHead(404).end(); return; }
      const job = jobFor(resultMatch[1]);
      const token = (req.headers["x-scan-token"] ?? "").toString();
      if (!job || token !== job.accessToken) { res.writeHead(404).end(); return; }
      res.writeHead(job.finished ? 200 : 202, { "Content-Type": "application/json" });
      res.end(JSON.stringify(job.finished && job.result
        ? { status: "completed", ...job.result }
        : { status: job.status.toLowerCase(), ...(job.error ? { error: job.error } : {}) }));
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not found" }));
  });

  server.listen(PORT, () => {
    console.log(`[proofbase-worker] listening on :${PORT} (User-Agent: ProofbaseBot/1.0)`);
  });
}

if (process.argv[1]?.endsWith("index.ts")) {
  startServer();
}
