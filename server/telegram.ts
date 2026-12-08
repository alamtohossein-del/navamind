import { timingSafeEqual } from "node:crypto";
import { upsertTaskForUser } from "./db";
import { ENV } from "./_core/env";

type TelegramMessage = {
  text?: unknown;
  chat?: { id?: unknown };
};

export type TelegramUpdate = {
  update_id?: unknown;
  message?: TelegramMessage;
};

export function isValidTelegramSecret(received: string | undefined, expected: string): boolean {
  if (!received || !expected) return false;
  const receivedBuffer = Buffer.from(received);
  const expectedBuffer = Buffer.from(expected);
  return receivedBuffer.length === expectedBuffer.length && timingSafeEqual(receivedBuffer, expectedBuffer);
}

export function parseTelegramUpdate(payload: unknown) {
  if (!payload || typeof payload !== "object") return null;
  const update = payload as TelegramUpdate;
  const updateId = typeof update.update_id === "number" ? update.update_id : null;
  const message = update.message;
  const chatId = typeof message?.chat?.id === "number" || typeof message?.chat?.id === "string"
    ? String(message.chat.id)
    : null;
  const text = typeof message?.text === "string" ? message.text.trim() : "";
  if (updateId === null || !chatId || !text) return null;
  return { updateId, chatId, text };
}

export async function processTelegramUpdate(payload: unknown, secret: string | undefined) {
  if (!ENV.telegramWebhookSecret) {
    return { status: 503, body: { ok: false, error: "Telegram webhook is not configured" } } as const;
  }
  if (!isValidTelegramSecret(secret, ENV.telegramWebhookSecret)) {
    return { status: 401, body: { ok: false, error: "Invalid webhook secret" } } as const;
  }

  const parsed = parseTelegramUpdate(payload);
  if (!parsed) return { status: 200, body: { ok: true, ignored: true } } as const;

  const userId = Number(ENV.telegramUserId);
  if (!Number.isSafeInteger(userId) || userId < 1) {
    return { status: 503, body: { ok: false, error: "Telegram user mapping is not configured" } } as const;
  }

  await upsertTaskForUser(userId, {
    clientId: `telegram-${parsed.chatId}-${parsed.updateId}`.slice(0, 64),
    title: parsed.text.slice(0, 500),
    detail: "درخواست از ربات Telegram دریافت شد و برای اجرا آماده است",
    status: "queued",
    progress: 0,
    channel: "Telegram",
    taskTime: "اکنون",
  });

  return { status: 200, body: { ok: true, accepted: true } } as const;
}
