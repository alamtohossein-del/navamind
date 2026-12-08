import { ENV } from "./_core/env";

const REQUEST_TIMEOUT_MS = 30_000;
const MAX_PROMPT_LENGTH = 12_000;

export type GatewayMessage = { role: "system" | "user" | "assistant"; content: string };
export type GatewayInput = { messages: GatewayMessage[]; maxTokens?: number };
export type GatewayResult =
  | { status: "disabled"; reason: string }
  | { status: "completed"; text: string; model?: string };

function resolveEndpoint(): string {
  const endpoint = ENV.modelGatewayEndpoint.trim();
  if (!endpoint) throw new Error("MODEL_GATEWAY_ENDPOINT is not configured");
  const url = new URL(endpoint);
  if (url.protocol !== "https:" && url.hostname !== "localhost") {
    throw new Error("Model Gateway endpoint must use HTTPS");
  }
  return endpoint.replace(/\/$/, "");
}

export async function generateWithModelGateway(input: GatewayInput): Promise<GatewayResult> {
  const provider = ENV.modelGatewayProvider.trim().toLowerCase();
  if (!provider || !ENV.modelGatewayEndpoint || !ENV.modelGatewayModel) {
    return { status: "disabled", reason: "Model Gateway is not configured" };
  }
  if (provider !== "openai-compatible" && provider !== "local") {
    throw new Error("Unsupported Model Gateway provider");
  }
  if (input.messages.length === 0 || input.messages.some(message => message.content.length > MAX_PROMPT_LENGTH)) {
    throw new Error("Model Gateway message is empty or too long");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (ENV.modelGatewayApiKey) headers.authorization = `Bearer ${ENV.modelGatewayApiKey}`;
    const response = await fetch(`${resolveEndpoint()}/v1/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: ENV.modelGatewayModel,
        messages: input.messages,
        max_tokens: Math.min(Math.max(input.maxTokens ?? 512, 1), 2048),
      }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Model Gateway returned HTTP ${response.status}`);
    const payload = await response.json() as {
      model?: unknown;
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    const text = payload.choices?.[0]?.message?.content;
    if (typeof text !== "string") throw new Error("Model Gateway returned no text content");
    return {
      status: "completed",
      text,
      model: typeof payload.model === "string" ? payload.model : ENV.modelGatewayModel,
    };
  } finally {
    clearTimeout(timeout);
  }
}
