import { relations } from "drizzle-orm";
import { taskEvents, tasks, users } from "./schema";

export const usersRelations = relations(users, ({ many }) => ({
  tasks: many(tasks),
  taskEvents: many(taskEvents),
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
  user: one(users, {
    fields: [tasks.userId],
    references: [users.id],
  }),
}));

export const taskEventsRelations = relations(taskEvents, ({ one }) => ({
  user: one(users, { fields: [taskEvents.userId], references: [users.id] }),
}));
