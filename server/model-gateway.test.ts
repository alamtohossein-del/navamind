import { afterEach, describe, expect, it, vi } from "vitest";
import { generateWithModelGateway } from "./model-gateway";

afterEach(() => vi.unstubAllEnvs());

describe("Model Gateway", () => {
  it("falls back cleanly when no provider is configured", async () => {
    vi.stubEnv("MODEL_GATEWAY_PROVIDER", "");
    vi.stubEnv("MODEL_GATEWAY_ENDPOINT", "");
    vi.stubEnv("MODEL_GATEWAY_MODEL", "");
    await expect(generateWithModelGateway({ messages: [{ role: "user", content: "سلام" }] })).resolves.toEqual({
      status: "disabled",
      reason: "Model Gateway is not configured",
    });
  });

  it("calls an OpenAI-compatible provider without exposing response internals", async () => {
    vi.stubEnv("MODEL_GATEWAY_PROVIDER", "openai-compatible");
    vi.stubEnv("MODEL_GATEWAY_ENDPOINT", "https://models.example");
    vi.stubEnv("MODEL_GATEWAY_API_KEY", "server-secret");
    vi.stubEnv("MODEL_GATEWAY_MODEL", "small-model");
    const request = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      model: "small-model",
      choices: [{ message: { content: "پاسخ آماده است" } }],
    }), { status: 200 }));
    vi.stubGlobal("fetch", request);

    await expect(generateWithModelGateway({ messages: [{ role: "user", content: "سلام" }] })).resolves.toEqual({
      status: "completed",
      text: "پاسخ آماده است",
      model: "small-model",
    });
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][1].headers.authorization).toBe("Bearer server-secret");
    expect(JSON.parse(request.mock.calls[0][1].body).max_tokens).toBe(512);
  });

  it("rejects unsupported providers before making a network request", async () => {
    vi.stubEnv("MODEL_GATEWAY_PROVIDER", "unknown");
    vi.stubEnv("MODEL_GATEWAY_ENDPOINT", "https://models.example");
    vi.stubEnv("MODEL_GATEWAY_MODEL", "small-model");
    const request = vi.fn();
    vi.stubGlobal("fetch", request);
    await expect(generateWithModelGateway({ messages: [{ role: "user", content: "سلام" }] })).rejects.toThrow("Unsupported Model Gateway provider");
    expect(request).not.toHaveBeenCalled();
  });

  it("surfaces upstream HTTP failures for the task runner", async () => {
    vi.stubEnv("MODEL_GATEWAY_PROVIDER", "openai-compatible");
    vi.stubEnv("MODEL_GATEWAY_ENDPOINT", "https://models.example");
    vi.stubEnv("MODEL_GATEWAY_MODEL", "small-model");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("upstream error", { status: 503 })));
    await expect(generateWithModelGateway({ messages: [{ role: "user", content: "سلام" }] })).rejects.toThrow("HTTP 503");
  });
});
