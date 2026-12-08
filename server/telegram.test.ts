import { describe, expect, it } from "vitest";
import { isValidTelegramSecret, parseTelegramUpdate } from "./telegram";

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
});
