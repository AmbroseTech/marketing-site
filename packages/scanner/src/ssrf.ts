import net from "node:net";

export interface SsrfCheckResult {
  allowed: boolean;
  reason?: string;
}

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata.goog",
  "169.254.169.254",
  "0.0.0.0"
]);

function ipv4ToInt(ip: string): number {
  return ip
    .split(".")
    .map((octet) => Number(octet))
    .reduce((acc, octet) => ((acc << 8) + octet) >>> 0, 0);
}

function inCidr(ipInt: number, baseIp: string, prefixLen: number): boolean {
  const baseInt = ipv4ToInt(baseIp);
  const mask = prefixLen === 0 ? 0 : (~0 << (32 - prefixLen)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.toLowerCase().trim();

  if (normalized.startsWith("::ffff:")) {
    return isPrivateOrReservedIp(normalized.slice(7));
  }

  const version = net.isIP(normalized);
  if (version === 4) {
    const ipInt = ipv4ToInt(normalized);
    const blockedRanges: Array<[string, number]> = [
      ["0.0.0.0", 8],
      ["10.0.0.0", 8],
      ["100.64.0.0", 10],
      ["127.0.0.0", 8],
      ["169.254.0.0", 16],
      ["172.16.0.0", 12],
      ["192.0.0.0", 24],
      ["192.168.0.0", 16],
      ["198.18.0.0", 15],
      ["224.0.0.0", 4],
      ["240.0.0.0", 4]
    ];
    return blockedRanges.some(([base, prefix]) => inCidr(ipInt, base, prefix));
  }

  if (version === 6) {
    if (normalized === "::" || normalized === "::1") return true;
    if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true;
    if (
      normalized.startsWith("fe8") ||
      normalized.startsWith("fe9") ||
      normalized.startsWith("fea") ||
      normalized.startsWith("feb")
    ) {
      return true;
    }
    if (normalized.startsWith("ff")) return true;
    return false;
  }

  return true;
}

export function checkUrlSsrf(
  url: URL,
  options: { verifiedOwner?: boolean; resolvedIps?: string[] } = {}
): SsrfCheckResult {
  const { verifiedOwner = false, resolvedIps } = options;

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { allowed: false, reason: "Only http and https protocols are allowed." };
  }

  const port = url.port ? Number(url.port) : url.protocol === "https:" ? 443 : 80;
  if (!verifiedOwner && port !== 80 && port !== 443) {
    return { allowed: false, reason: "Only ports 80 and 443 are allowed for unverified sites." };
  }

  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".localhost")
  ) {
    return { allowed: false, reason: `Blocked hostname: ${hostname}` };
  }

  if (net.isIP(hostname) !== 0 && isPrivateOrReservedIp(hostname)) {
    return { allowed: false, reason: `Blocked private/reserved IP: ${hostname}` };
  }

  if (resolvedIps && resolvedIps.length > 0) {
    for (const ip of resolvedIps) {
      if (isPrivateOrReservedIp(ip)) {
        return { allowed: false, reason: `DNS resolved to private/reserved IP: ${ip}` };
      }
    }
  }

  return { allowed: true };
}
