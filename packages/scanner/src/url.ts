export interface NormalizedSiteUrl {
  normalizedUrl: string;
  origin: string;
  hostname: string;
  registeredDomain: string;
  slug: string;
  port: number;
  protocol: "http:" | "https:";
}

const MULTI_PART_TLDS = new Set([
  "co.uk",
  "org.uk",
  "co.ug",
  "ac.ug",
  "co.ke",
  "co.za",
  "com.ng",
  "com.au",
  "com.br"
]);

export function extractRegisteredDomain(hostname: string): string {
  const clean = hostname.toLowerCase().replace(/\.$/, "");
  const parts = clean.split(".").filter(Boolean);
  if (parts.length <= 2) return clean;
  const lastTwo = parts.slice(-2).join(".");
  if (MULTI_PART_TLDS.has(lastTwo) && parts.length >= 3) {
    return parts.slice(-3).join(".");
  }
  return lastTwo;
}

export function normalizeUrl(rawInput: string): NormalizedSiteUrl {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error("URL is required.");
  }

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new Error("Invalid URL format.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http and https URLs are supported.");
  }

  if (parsed.username || parsed.password) {
    throw new Error("Credentials in URLs are not allowed.");
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || (!hostname.includes(".") && hostname !== "localhost")) {
    throw new Error("Hostname must be a valid domain.");
  }

  const port = parsed.port ? Number(parsed.port) : parsed.protocol === "https:" ? 443 : 80;
  const registeredDomain = extractRegisteredDomain(hostname);
  const slug = registeredDomain.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  parsed.hash = "";
  const pathname = parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/+$/, "");
  const normalizedUrl = `${parsed.protocol}//${hostname}${parsed.port ? `:${parsed.port}` : ""}${pathname}${parsed.search}`;

  return {
    normalizedUrl,
    origin: `${parsed.protocol}//${hostname}${parsed.port ? `:${parsed.port}` : ""}`,
    hostname,
    registeredDomain,
    slug,
    port,
    protocol: parsed.protocol
  };
}
