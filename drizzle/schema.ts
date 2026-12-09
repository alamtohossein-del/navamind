import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  index,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const tasks = mysqlTable(
  "tasks",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId")
      .notNull()
      .references(() => users.id),
    clientId: varchar("clientId", { length: 64 }).notNull(),
    title: varchar("title", { length: 500 }).notNull(),
    detail: text("detail").notNull(),
    status: mysqlEnum("status", ["running", "queued", "done"])
      .notNull()
      .default("queued"),
    progress: int("progress").notNull().default(0),
    channel: varchar("channel", { length: 64 }).notNull().default("پنل وب"),
    taskTime: varchar("taskTime", { length: 64 }).notNull().default("اکنون"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    userClientId: uniqueIndex("tasks_user_client_id_unique").on(
      table.userId,
      table.clientId
    ),
  })
);

export type Task = typeof tasks.$inferSelect;
export type InsertTask = typeof tasks.$inferInsert;

export const taskEvents = mysqlTable(
  "taskEvents",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id),
    clientId: varchar("clientId", { length: 64 }).notNull(),
    event: varchar("event", { length: 32 }).notNull(),
    detail: text("detail").notNull(),
    progress: int("progress").notNull().default(0),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    userClientCreatedAt: index("task_events_user_client_created_at_idx").on(
      table.userId,
      table.clientId,
      table.createdAt,
    ),
  }),
);

export type TaskEvent = typeof taskEvents.$inferSelect;
export type InsertTaskEvent = typeof taskEvents.$inferInsert;
