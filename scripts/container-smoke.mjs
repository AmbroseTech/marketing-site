const baseUrl = process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:3000";
const scanUrl = "https://example.com/";
const scanTimeoutMs = 180_000;

await waitForWeb();

const createResponse = await fetch(new URL("/api/scans", baseUrl), {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ url: scanUrl }),
  signal: AbortSignal.timeout(10_000)
});
if (createResponse.status !== 201) {
  throw new Error(`Scan creation returned HTTP ${createResponse.status}: ${await createResponse.text()}`);
}

const { scanId } = await createResponse.json();
const cookie = createResponse.headers.get("set-cookie")?.split(";", 1)[0];
if (typeof scanId !== "string" || !cookie?.startsWith(`proofbase_scan_${scanId}=`)) {
  throw new Error("Scan creation did not return an access cookie.");
}

const eventsResponse = await fetch(new URL(`/api/scans/${scanId}/events`, baseUrl), {
  headers: { Cookie: cookie },
  signal: AbortSignal.timeout(scanTimeoutMs)
});
if (!eventsResponse.ok) {
  throw new Error(`Scan event stream returned HTTP ${eventsResponse.status}: ${await eventsResponse.text()}`);
}

const events = parseEvents(await eventsResponse.text());
const done = events.findLast((event) => event.type === "scan_done");
if (done?.status !== "completed") {
  throw new Error(`Scan did not complete successfully: ${done?.error ?? done?.status ?? "scan_done event missing"}`);
}

const screenshots = events.filter((event) => event.type === "screenshot" && event.status === "captured");
const missingViewports = [360, 768, 1440].filter((viewport) => !screenshots.some((event) => event.viewport === viewport));
if (missingViewports.length) {
  throw new Error(`Chromium did not capture viewports: ${missingViewports.join(", ")}`);
}

for (const screenshot of screenshots) {
  if (typeof screenshot.imageUrl !== "string" || Object.hasOwn(screenshot, "imageData")) {
    throw new Error(`Viewport ${screenshot.viewport} was not sanitized to a stored image URL.`);
  }
  const imageResponse = await fetch(new URL(screenshot.imageUrl, baseUrl), {
    signal: AbortSignal.timeout(10_000)
  });
  if (!imageResponse.ok || imageResponse.headers.get("content-type") !== "image/jpeg") {
    throw new Error(`Viewport ${screenshot.viewport} image returned HTTP ${imageResponse.status}.`);
  }
  const bytes = new Uint8Array(await imageResponse.arrayBuffer());
  if (bytes.length < 3 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
    throw new Error(`Viewport ${screenshot.viewport} did not return JPEG bytes.`);
  }
}

console.log(`Browser scan completed; ${screenshots.length} screenshots were stored and read back from object storage.`);

async function waitForWeb() {
  const deadline = Date.now() + 60_000;
  let lastError = "web health endpoint has not returned success";
  while (Date.now() < deadline) {
    try {
      const response = await fetch(new URL("/api/healthz", baseUrl), {
        signal: AbortSignal.timeout(2_000)
      });
      if (response.ok) return;
      lastError = `health endpoint returned HTTP ${response.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
  throw new Error(`Web did not become healthy within 60 seconds: ${lastError}`);
}

function parseEvents(stream) {
  const parsed = [];
  for (const frame of stream.split(/\r?\n\r?\n/)) {
    const data = frame.split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trimStart())
      .join("\n");
    if (!data) continue;
    try {
      const stored = JSON.parse(data);
      if (stored?.event && typeof stored.event.type === "string") parsed.push(stored.event);
    } catch {
      throw new Error("Scan stream contained malformed event data.");
    }
  }
  return parsed;
}
