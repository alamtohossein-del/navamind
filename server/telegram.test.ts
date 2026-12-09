import { afterEach, describe, expect, it, vi } from "vitest";
import { isValidTelegramSecret, parseTelegramUpdate, processTelegramUpdate } from "./telegram";

const { upsertTaskForUser } = vi.hoisted(() => ({ upsertTaskForUser: vi.fn() }));
vi.mock("./db", () => ({ upsertTaskForUser }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("Telegram webhook adapter", () => {
  it("validates the exact secret and rejects missing or mismatched values", () => {
    expect(isValidTelegramSecret("secret", "secret")).toBe(true);
    expect(isValidTelegramSecret("wrong", "secret")).toBe(false);
    expect(isValidTelegramSecret(undefined, "secret")).toBe(false);
    expect(isValidTelegramSecret("secret", "")).toBe(false);
  });

  it("extracts a text message from a Telegram update", () => {
    expect(parseTelegramUpdate({
      update_id: 42,
      message: { chat: { id: -100123 }, text: "  یک گزارش بساز  " },
    })).toEqual({ updateId: 42, chatId: "-100123", text: "یک گزارش بساز" });
  });

  it("ignores updates without a text message", () => {
    expect(parseTelegramUpdate({ update_id: 42, message: { chat: { id: 123 } } })).toBeNull();
    expect(parseTelegramUpdate(null)).toBeNull();
  });

  it("rejects unconfigured and unauthorized webhook requests", async () => {
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "");
    await expect(processTelegramUpdate({}, "secret")).resolves.toEqual({ status: 503, body: { ok: false, error: "Telegram webhook is not configured" } });
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "expected");
    await expect(processTelegramUpdate({}, "wrong")).resolves.toEqual({ status: 401, body: { ok: false, error: "Invalid webhook secret" } });
  });

  it("ignores malformed updates and requires a valid mapped user", async () => {
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "expected");
    await expect(processTelegramUpdate({ update_id: 1 }, "expected")).resolves.toEqual({ status: 200, body: { ok: true, ignored: true } });
    vi.stubEnv("TELEGRAM_USER_ID", "0");
    await expect(processTelegramUpdate({ update_id: 1, message: { chat: { id: 2 }, text: "hello" } }, "expected")).resolves.toEqual({ status: 503, body: { ok: false, error: "Telegram user mapping is not configured" } });
  });

  it("queues an authorized text update for the configured user", async () => {
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "expected");
    vi.stubEnv("TELEGRAM_USER_ID", "42");
    await expect(processTelegramUpdate({ update_id: 7, message: { chat: { id: 9 }, text: "  build report  " } }, "expected")).resolves.toEqual({ status: 200, body: { ok: true, accepted: true } });
    expect(upsertTaskForUser).toHaveBeenCalledWith(42, expect.objectContaining({ clientId: "telegram-9-7", title: "build report", status: "queued", channel: "Telegram" }));
  });
});
