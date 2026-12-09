import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./db", () => ({ upsertTaskForUser: vi.fn().mockResolvedValue(undefined), recordTaskEvent: vi.fn().mockResolvedValue(undefined) }));
vi.mock("./model-gateway", () => ({ generateWithModelGateway: vi.fn().mockResolvedValue({ status: "disabled", reason: "not configured" }) }));

import { upsertTaskForUser } from "./db";
import { recordTaskEvent } from "./db";
import { generateWithModelGateway } from "./model-gateway";
import { executeTask } from "./task-runner";

describe("task runner", () => {
  beforeEach(() => vi.clearAllMocks());

  it("persists a queued task when the model gateway is disabled", async () => {
    await expect(executeTask(7, { clientId: "task-1", title: "یک کار", detail: "جزئیات", channel: "پنل وب" })).resolves.toMatchObject({ status: "queued" });
    expect(upsertTaskForUser).toHaveBeenCalledTimes(2);
    expect(recordTaskEvent).toHaveBeenCalledTimes(2);
  });

  it("persists a completed task and records the done event", async () => {
    vi.mocked(generateWithModelGateway).mockResolvedValueOnce({ status: "completed", text: "نتیجه آماده شد" });
    await expect(executeTask(7, { clientId: "task-2", title: "کار کامل", detail: "جزئیات", channel: "پنل وب" })).resolves.toMatchObject({ status: "done", detail: "نتیجه آماده شد" });
    expect(recordTaskEvent).toHaveBeenLastCalledWith(7, expect.objectContaining({ clientId: "task-2", event: "done", progress: 100 }));
  });

  it("keeps a failed execution retryable and records an error event", async () => {
    vi.mocked(generateWithModelGateway).mockRejectedValueOnce(new Error("gateway timeout"));
    await expect(executeTask(7, { clientId: "task-3", title: "کار ناموفق", detail: "جزئیات", channel: "پنل وب" })).resolves.toMatchObject({ status: "queued" });
    expect(upsertTaskForUser).toHaveBeenCalledTimes(2);
    expect(recordTaskEvent).toHaveBeenLastCalledWith(7, expect.objectContaining({ clientId: "task-3", event: "error", detail: "gateway timeout", progress: 20 }));
  });
});
