import { describe, expect, it } from "vitest";
import { isAllowedBrowserRequest } from "./browser-scan.js";

describe("browser scan request policy", () => {
  it("permits only public-web URL shapes on standard ports and GET requests", () => {
    expect(isAllowedBrowserRequest("https://example.com/assets/app.js")).toBe(true);
    expect(isAllowedBrowserRequest("http://example.com:80/" )).toBe(true);
    expect(isAllowedBrowserRequest("https://example.com:443/" )).toBe(true);
    expect(isAllowedBrowserRequest("https://example.com/submit", "POST")).toBe(false);
    expect(isAllowedBrowserRequest("https://example.com/submit", "HEAD")).toBe(false);
  });

  it("rejects non-web schemes, credentials, malformed URLs, and non-standard ports", () => {
    expect(isAllowedBrowserRequest("file:///etc/passwd")).toBe(false);
    expect(isAllowedBrowserRequest("data:text/html,hello")).toBe(false);
    expect(isAllowedBrowserRequest("ftp://example.com/file")).toBe(false);
    expect(isAllowedBrowserRequest("https://user:pass@example.com/" )).toBe(false);
    expect(isAllowedBrowserRequest("https://example.com:444/" )).toBe(false);
    expect(isAllowedBrowserRequest("not a url")).toBe(false);
  });
});
