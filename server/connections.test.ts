import { afterEach, describe, expect, it, vi } from "vitest";
import { getConnectionStatus } from "./connections";

afterEach(() => vi.unstubAllEnvs());

describe("connection status", () => {
  it("reports disabled integrations without exposing secrets", () => {
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "");
    vi.stubEnv("TELEGRAM_USER_ID", "");
    vi.stubEnv("BROWSER_USE_ENDPOINT", "");
    vi.stubEnv("BROWSER_USE_TOKEN", "");
    vi.stubEnv("BROWSER_USE_ALLOWED_DOMAINS", "");
    vi.stubEnv("MODEL_GATEWAY_PROVIDER", "");
    vi.stubEnv("MODEL_GATEWAY_ENDPOINT", "");
    vi.stubEnv("MODEL_GATEWAY_MODEL", "");
    vi.stubEnv("GITHUB_TOKEN", "");
    vi.stubEnv("GITHUB_ALLOWED_REPOSITORIES", "");
    const status = getConnectionStatus();
    expect(status).toEqual({ database: false, telegram: false, browserUse: false, modelGateway: false, github: false });
    expect(Object.values(status).every(value => typeof value === "boolean")).toBe(true);
  });
});
