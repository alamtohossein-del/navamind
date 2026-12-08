import { ENV } from "./_core/env";

const REQUEST_TIMEOUT_MS = 30_000;

export type BrowserUseInput = {
  targetUrl: string;
  goal: string;
};

export type BrowserUseResult =
  | { status: "disabled"; reason: string }
  | { status: "accepted"; jobId?: string; provider?: string };

function allowedDomains(): string[] {
  return ENV.browserUseAllowedDomains
    .split(",")
    .map(domain => domain.trim().toLowerCase())
    .filter(Boolean);
}

export function isAllowedBrowserUrl(targetUrl: string, domains = allowedDomains()): boolean {
  try {
    const url = new URL(targetUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    if (url.username || url.password) return false;
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "::1") return false;
    if (/^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(url.hostname)) return false;
    if (domains.length === 0) return false;
    return domains.some(domain => url.hostname === domain || url.hostname.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

export async function runBrowserUse(input: BrowserUseInput): Promise<BrowserUseResult> {
  if (!ENV.browserUseEndpoint || !ENV.browserUseToken) {
    return { status: "disabled", reason: "Browser Use endpoint is not configured" };
  }
  if (!isAllowedBrowserUrl(input.targetUrl)) {
    throw new Error("Target URL is not allowed by the Browser Use domain policy");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(ENV.browserUseEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${ENV.browserUseToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url: input.targetUrl, goal: input.goal, sandboxed: true }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Browser Use provider returned HTTP ${response.status}`);
    const payload = await response.json() as { jobId?: unknown; provider?: unknown };
    return {
      status: "accepted",
      jobId: typeof payload.jobId === "string" ? payload.jobId : undefined,
      provider: typeof payload.provider === "string" ? payload.provider : "browser-use",
    };
  } finally {
    clearTimeout(timeout);
  }
}
