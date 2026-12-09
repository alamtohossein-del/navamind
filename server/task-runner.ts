import { generateWithModelGateway } from "./model-gateway";
import { recordTaskEvent, upsertTaskForUser } from "./db";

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

  await recordTaskEvent(userId, { clientId: input.clientId, event: "running", detail: "وظیفه شروع شد", progress: 20 });
  let result: Awaited<ReturnType<typeof generateWithModelGateway>>;
  try {
    result = await generateWithModelGateway({
      messages: [{ role: "user", content: input.title }],
      maxTokens: 512,
    });
  } catch (error) {
    const errorDetail = error instanceof Error ? error.message.slice(0, 500) : "خطای ناشناخته در Model Gateway";
    const retryDetail = "اجرای وظیفه با خطا متوقف شد؛ برای تلاش دوباره آماده است";
    await upsertTaskForUser(userId, {
      clientId: input.clientId,
      title: input.title,
      detail: retryDetail,
      status: "queued",
      progress: 20,
      channel: input.channel,
      taskTime: "در صف",
    });
    await recordTaskEvent(userId, { clientId: input.clientId, event: "error", detail: errorDetail, progress: 20 });
    return { status: "queued" as const, detail: retryDetail };
  }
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
  await recordTaskEvent(userId, { clientId: input.clientId, event: result.status === "completed" ? "done" : "queued", detail, progress: result.status === "completed" ? 100 : 20 });
  return { status: result.status === "completed" ? "done" as const : "queued" as const, detail };
}
