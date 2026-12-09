import { and, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { InsertTask, InsertTaskEvent, InsertUser, taskEvents, tasks, Task, TaskEvent, users } from "../drizzle/schema";
import { ENV } from "./_core/env";

// The managed database closes a connection after about 340 seconds without
// traffic, and TCP keep-alive does not prevent it. Keep this pool when changing
// the file: it closes idle connections first, so a request after a quiet period
// does not pick up a connection the server already dropped.
const IDLE_TIMEOUT_MS = 240_000;
const CONNECTION_LOST_CODES = new Set([
  "PROTOCOL_CONNECTION_LOST",
  "ECONNRESET",
  "EPIPE",
]);

function isConnectionLost(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && CONNECTION_LOST_CODES.has(code);
}

function isReadStatement(query: unknown): boolean {
  const sql =
    typeof query === "string"
      ? query
      : (query as { sql?: unknown } | null)?.sql;
  return typeof sql === "string" && /^\s*(select|show)\b/i.test(sql);
}

function createDb(uri: string) {
  const pool = mysql.createPool({
    uri,
    connectionLimit: 10,
    // mysql2 closes idle connections only when maxIdle is below connectionLimit.
    maxIdle: 5,
    idleTimeout: IDLE_TIMEOUT_MS,
  });

  // Retry a read once on another connection when its connection was lost.
  // Writes are not retried: a lost connection cannot tell whether they applied.
  for (const method of ["query", "execute"] as const) {
    const run = pool[method].bind(pool) as (
      ...args: unknown[]
    ) => Promise<unknown>;
    const runWithRetry = async (...args: unknown[]) => {
      try {
        return await run(...args);
      } catch (error) {
        if (!isReadStatement(args[0]) || !isConnectionLost(error)) throw error;
        return run(...args);
      }
    };
    Object.assign(pool, { [method]: runWithRetry });
  }

  return drizzle(pool);
}

let _db: ReturnType<typeof createDb> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = createDb(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    throw new Error("Database is not available");
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function listTasksForUser(userId: number): Promise<Task[]> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db
    .select()
    .from(tasks)
    .where(eq(tasks.userId, userId))
    .orderBy(desc(tasks.createdAt));
}

export async function upsertTaskForUser(
  userId: number,
  task: Omit<InsertTask, "userId">
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");

  await db
    .insert(tasks)
    .values({ ...task, userId })
    .onDuplicateKeyUpdate({
      set: {
        title: task.title,
        detail: task.detail,
        status: task.status,
        progress: task.progress,
        channel: task.channel,
        taskTime: task.taskTime,
        updatedAt: new Date(),
      },
    });
}

export async function deleteTaskForUser(userId: number, clientId: string): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.delete(tasks).where(and(eq(tasks.userId, userId), eq(tasks.clientId, clientId)));
}

export async function recordTaskEvent(userId: number, event: Omit<InsertTaskEvent, "userId">): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.insert(taskEvents).values({ ...event, userId });
}

export async function listTaskEventsForUser(userId: number, clientId: string, limit = 100): Promise<TaskEvent[]> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db.select().from(taskEvents)
    .where(and(eq(taskEvents.userId, userId), eq(taskEvents.clientId, clientId)))
    .orderBy(desc(taskEvents.createdAt))
    .limit(Math.min(Math.max(limit, 1), 100));
}
