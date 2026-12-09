import { describe, expect, it, vi } from "vitest";

vi.mock("./db", () => ({ upsertTaskForUser: vi.fn().mockResolvedValue(undefined), recordTaskEvent: vi.fn().mockResolvedValue(undefined) }));
vi.mock("./model-gateway", () => ({ generateWithModelGateway: vi.fn().mockResolvedValue({ status: "disabled", reason: "not configured" }) }));

import { upsertTaskForUser } from "./db";
import { recordTaskEvent } from "./db";
import { executeTask } from "./task-runner";

describe("task runner", () => {
  it("persists a queued task when the model gateway is disabled", async () => {
    await expect(executeTask(7, { clientId: "task-1", title: "یک کار", detail: "جزئیات", channel: "پنل وب" })).resolves.toMatchObject({ status: "queued" });
    expect(upsertTaskForUser).toHaveBeenCalledTimes(2);
    expect(recordTaskEvent).toHaveBeenCalledTimes(2);
  });
});
