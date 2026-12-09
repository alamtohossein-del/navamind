import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { runBrowserUse } from "./browser-use";
import { generateWithModelGateway } from "./model-gateway";
import { createGitHubIssue, getLatestCommit, getRepositoryStatus } from "./github-adapter";
import { getConnectionStatus } from "./connections";
import { executeTask } from "./task-runner";
import { deleteTaskForUser, listTaskEventsForUser, listTasksForUser, upsertTaskForUser } from "./db";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { z } from "zod";

const taskInput = z.object({
  clientId: z.string().min(1).max(64),
  title: z.string().min(1).max(500),
  detail: z.string().max(5000),
  status: z.enum(["running", "queued", "done"]),
  progress: z.number().int().min(0).max(100),
  channel: z.string().min(1).max(64),
  taskTime: z.string().min(1).max(64),
});

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),
  connections: router({
    status: publicProcedure.query(() => getConnectionStatus()),
  }),

  tasks: router({
    list: protectedProcedure.query(({ ctx }) => listTasksForUser(ctx.user.id)),
    history: protectedProcedure.input(z.object({ clientId: z.string().min(1).max(64), limit: z.number().int().min(1).max(100).optional() })).query(({ ctx, input }) => listTaskEventsForUser(ctx.user.id, input.clientId, input.limit)),
    upsert: protectedProcedure
      .input(taskInput)
      .mutation(({ ctx, input }) => upsertTaskForUser(ctx.user.id, input)),
    remove: protectedProcedure
      .input(z.object({ clientId: z.string().min(1).max(64) }))
      .mutation(({ ctx, input }) =>
        deleteTaskForUser(ctx.user.id, input.clientId)
      ),
    execute: protectedProcedure.input(z.object({
      clientId: z.string().min(1).max(64),
      title: z.string().min(1).max(500),
      detail: z.string().max(5000),
      channel: z.string().min(1).max(64),
    })).mutation(({ ctx, input }) => executeTask(ctx.user.id, input)),
  }),
  browserUse: router({
    run: protectedProcedure
      .input(z.object({
        targetUrl: z.string().url().max(2048),
        goal: z.string().min(1).max(2000),
      }))
      .mutation(({ input }) => runBrowserUse(input)),
  }),
  modelGateway: router({
    generate: protectedProcedure
      .input(z.object({
        messages: z.array(z.object({
          role: z.enum(["system", "user", "assistant"]),
          content: z.string().min(1).max(12000),
        })).min(1).max(20),
        maxTokens: z.number().int().min(1).max(2048).optional(),
      }))
      .mutation(({ input }) => generateWithModelGateway(input)),
  }),
  github: router({
    status: protectedProcedure.input(z.object({ owner: z.string().min(1).max(100), repo: z.string().min(1).max(100) })).query(({ input }) => getRepositoryStatus(input)),
    latestCommit: protectedProcedure.input(z.object({ owner: z.string().min(1).max(100), repo: z.string().min(1).max(100) })).query(({ input }) => getLatestCommit(input)),
    createIssue: protectedProcedure.input(z.object({ owner: z.string().min(1).max(100), repo: z.string().min(1).max(100), title: z.string().min(1).max(200), body: z.string().max(10000).optional() })).mutation(({ input }) => createGitHubIssue(input, input)),
  }),
});

export type AppRouter = typeof appRouter;
