import { describe, expect, it } from "vitest";
import { isTrustedWorkerCallerAddress } from "./index.js";
import { assertPublicTarget } from "./public-fetch.js";

describe("worker public target guard", () => {
  it("accepts public hosts on HTTP and HTTPS ports", () => {
    expect(() => assertPublicTarget(new URL("https://example.com"), ["93.184.216.34"])).not.toThrow();
  });

  it("rejects private, loopback, and metadata addresses after DNS resolution", () => {
    for (const address of ["127.0.0.1", "10.0.0.8", "169.254.169.254", "::1", "fc00::1"]) {
      expect(() => assertPublicTarget(new URL("https://example.com"), [address])).toThrow(/SSRF guard rejected/);
    }
  });

  it("rejects non-web protocols and non-standard ports", () => {
    expect(() => assertPublicTarget(new URL("ftp://example.com"), ["93.184.216.34"])).toThrow();
    expect(() => assertPublicTarget(new URL("https://example.com:444"), ["93.184.216.34"])).toThrow();
  });
});

describe("worker internal caller guard", () => {
  it("accepts private service-network addresses and rejects public addresses in production", () => {
    expect(isTrustedWorkerCallerAddress("172.20.0.4")).toBe(true);
    expect(isTrustedWorkerCallerAddress("::ffff:192.168.1.10")).toBe(true);
    expect(isTrustedWorkerCallerAddress("fd00::4")).toBe(true);
    expect(isTrustedWorkerCallerAddress("93.184.216.34")).toBe(false);
    expect(isTrustedWorkerCallerAddress("not-an-ip")).toBe(false);
  });
});
