import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { runBrowserUse } from "./browser-use";
import { deleteTaskForUser, listTasksForUser, upsertTaskForUser } from "./db";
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

  tasks: router({
    list: protectedProcedure.query(({ ctx }) => listTasksForUser(ctx.user.id)),
    upsert: protectedProcedure
      .input(taskInput)
      .mutation(({ ctx, input }) => upsertTaskForUser(ctx.user.id, input)),
    remove: protectedProcedure
      .input(z.object({ clientId: z.string().min(1).max(64) }))
      .mutation(({ ctx, input }) =>
        deleteTaskForUser(ctx.user.id, input.clientId)
      ),
  }),
  browserUse: router({
    run: protectedProcedure
      .input(z.object({
        targetUrl: z.string().url().max(2048),
        goal: z.string().min(1).max(2000),
      }))
      .mutation(({ input }) => runBrowserUse(input)),
  }),
});

export type AppRouter = typeof appRouter;
