import { generateWithModelGateway } from "./model-gateway";
import { upsertTaskForUser } from "./db";

export async function executeTask(userId: number, input: { clientId: string; title: string; detail: string; channel: string }) {
  await upsertTaskForUser(userId, {
    clientId: input.clientId,
    title: input.title,
    detail: "وظیفه در حال اجراست",
    status: "running",
    progress: 20,
    channel: input.channel,
    taskTime: "اکنون",
  });

  const result = await generateWithModelGateway({
    messages: [{ role: "user", content: input.title }],
    maxTokens: 512,
  });
  const detail = result.status === "completed"
    ? result.text.slice(0, 500)
    : "وظیفه ثبت شد؛ برای اجرای هوشمند، Model Gateway را تنظیم کنید";
  await upsertTaskForUser(userId, {
    clientId: input.clientId,
    title: input.title,
    detail,
    status: result.status === "completed" ? "done" : "queued",
    progress: result.status === "completed" ? 100 : 20,
    channel: input.channel,
    taskTime: "همین حالا",
  });
  return { status: result.status === "completed" ? "done" as const : "queued" as const, detail };
}
