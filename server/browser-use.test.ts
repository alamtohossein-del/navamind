import { afterEach, describe, expect, it, vi } from "vitest";
import { isAllowedBrowserUrl, runBrowserUse } from "./browser-use";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("Browser Use adapter", () => {
  it("allows only configured public domains", () => {
    expect(isAllowedBrowserUrl("https://example.com/docs", ["example.com"])).toBe(true);
    expect(isAllowedBrowserUrl("https://sub.example.com/docs", ["example.com"])).toBe(true);
    expect(isAllowedBrowserUrl("https://other.com", ["example.com"])).toBe(false);
    expect(isAllowedBrowserUrl("http://127.0.0.1:3000", ["127.0.0.1"])).toBe(false);
    expect(isAllowedBrowserUrl("http://192.168.1.4", ["192.168.1.4"])).toBe(false);
    expect(isAllowedBrowserUrl("https://169.254.169.254/latest", ["169.254.169.254"])).toBe(false);
    expect(isAllowedBrowserUrl("https://user:pass@example.com", ["example.com"])).toBe(false);
    expect(isAllowedBrowserUrl("not-a-url", ["example.com"])).toBe(false);
  });

  it("stays disabled until a provider endpoint and token are configured", async () => {
    vi.stubEnv("BROWSER_USE_ENDPOINT", "");
    vi.stubEnv("BROWSER_USE_TOKEN", "");
    await expect(runBrowserUse({ targetUrl: "https://example.com", goal: "read" })).resolves.toEqual({
      status: "disabled",
      reason: "Browser Use endpoint is not configured",
    });
  });

  it("rejects disallowed targets before making a provider request", async () => {
    vi.stubEnv("BROWSER_USE_ENDPOINT", "https://browser.example/api");
    vi.stubEnv("BROWSER_USE_TOKEN", "secret-token");
    vi.stubEnv("BROWSER_USE_ALLOWED_DOMAINS", "example.com");
    const fetchMock = vi.spyOn(globalThis, "fetch");
    await expect(runBrowserUse({ targetUrl: "https://internal.example.net", goal: "read" })).rejects.toThrow("not allowed");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends a sandboxed request and normalizes the provider response", async () => {
    vi.stubEnv("BROWSER_USE_ENDPOINT", "https://browser.example/api");
    vi.stubEnv("BROWSER_USE_TOKEN", "secret-token");
    vi.stubEnv("BROWSER_USE_ALLOWED_DOMAINS", "example.com");
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ jobId: "job-1", provider: "remote" }), { status: 202 }));
    await expect(runBrowserUse({ targetUrl: "https://docs.example.com", goal: "summarize" })).resolves.toEqual({
      status: "accepted",
      jobId: "job-1",
      provider: "remote",
    });
    expect(fetchMock).toHaveBeenCalledWith("https://browser.example/api", expect.objectContaining({
      method: "POST",
      headers: expect.objectContaining({ Authorization: "Bearer secret-token" }),
      body: JSON.stringify({ url: "https://docs.example.com", goal: "summarize", sandboxed: true }),
    }));
  });

  it("fails safely when the provider returns an HTTP error", async () => {
    vi.stubEnv("BROWSER_USE_ENDPOINT", "https://browser.example/api");
    vi.stubEnv("BROWSER_USE_TOKEN", "secret-token");
    vi.stubEnv("BROWSER_USE_ALLOWED_DOMAINS", "example.com");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("bad", { status: 502 }));
    await expect(runBrowserUse({ targetUrl: "https://example.com", goal: "read" })).rejects.toThrow("HTTP 502");
  });
});
