import { afterEach, describe, expect, it, vi } from "vitest";
import { isAllowedBrowserUrl, runBrowserUse } from "./browser-use";

afterEach(() => vi.unstubAllEnvs());

describe("Browser Use adapter", () => {
  it("allows only configured public domains", () => {
    expect(isAllowedBrowserUrl("https://example.com/docs", ["example.com"])).toBe(true);
    expect(isAllowedBrowserUrl("https://sub.example.com/docs", ["example.com"])).toBe(true);
    expect(isAllowedBrowserUrl("https://other.com", ["example.com"])).toBe(false);
    expect(isAllowedBrowserUrl("http://127.0.0.1:3000", ["127.0.0.1"])).toBe(false);
    expect(isAllowedBrowserUrl("https://user:pass@example.com", ["example.com"])).toBe(false);
  });

  it("stays disabled until a provider endpoint and token are configured", async () => {
    vi.stubEnv("BROWSER_USE_ENDPOINT", "");
    vi.stubEnv("BROWSER_USE_TOKEN", "");
    await expect(runBrowserUse({ targetUrl: "https://example.com", goal: "read" })).resolves.toEqual({
      status: "disabled",
      reason: "Browser Use endpoint is not configured",
    });
  });
});
