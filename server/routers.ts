import { z } from "zod";
import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as db from "./db";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ─── Members ──────────────────────────────────────────────────────────────
  members: router({
    list: protectedProcedure.query(() => db.getAllMembers()),

    listActive: protectedProcedure.query(() => db.getActiveMembersForAssignment()),

    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1).max(255),
          email: z.string().email().optional().or(z.literal("")),
          department: z.string().max(255).optional(),
        })
      )
      .mutation(({ ctx, input }) => {
        if (ctx.user.role !== "admin") throw new Error("管理者権限が必要です");
        return db.createMember({
          name: input.name,
          email: input.email || null,
          department: input.department || null,
        });
      }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().min(1).max(255).optional(),
          email: z.string().email().optional().or(z.literal("")),
          department: z.string().max(255).optional(),
          isActive: z.boolean().optional(),
        })
      )
      .mutation(({ ctx, input }) => {
        if (ctx.user.role !== "admin") throw new Error("管理者権限が必要です");
        const { id, ...data } = input;
        return db.updateMember(id, {
          ...data,
          email: data.email || null,
          department: data.department || null,
        });
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ ctx, input }) => {
        if (ctx.user.role !== "admin") throw new Error("管理者権限が必要です");
        return db.deleteMember(input.id);
      }),
  }),

  // ─── Tasks ────────────────────────────────────────────────────────────────
  tasks: router({
    list: protectedProcedure.query(() => db.getAllTasks()),

    listActive: protectedProcedure.query(() => db.getActiveTasksForAssignment()),

    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1).max(255),
          description: z.string().optional(),
          category: z.string().max(100).optional(),
        })
      )
      .mutation(({ ctx, input }) => {
        if (ctx.user.role !== "admin") throw new Error("管理者権限が必要です");
        return db.createTask({
          name: input.name,
          description: input.description || null,
          category: input.category || null,
        });
      }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().min(1).max(255).optional(),
          description: z.string().optional(),
          category: z.string().max(100).optional(),
          isActive: z.boolean().optional(),
        })
      )
      .mutation(({ ctx, input }) => {
        if (ctx.user.role !== "admin") throw new Error("管理者権限が必要です");
        const { id, ...data } = input;
        return db.updateTask(id, {
          ...data,
          description: data.description || null,
          category: data.category || null,
        });
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ ctx, input }) => {
        if (ctx.user.role !== "admin") throw new Error("管理者権限が必要です");
        return db.deleteTask(input.id);
      }),
  }),

  // ─── Assignments ──────────────────────────────────────────────────────────
  assignments: router({
    byDate: protectedProcedure
      .input(z.object({ date: z.string() }))
      .query(({ input }) => db.getAssignmentsByDate(input.date)),

    byDateRange: protectedProcedure
      .input(z.object({ startDate: z.string(), endDate: z.string() }))
      .query(({ input }) => db.getAssignmentsByDateRange(input.startDate, input.endDate)),

    save: protectedProcedure
      .input(
        z.object({
          date: z.string(),
          assignments: z.array(
            z.object({
              memberId: z.number(),
              taskId: z.number(),
              note: z.string().optional(),
            })
          ),
        })
      )
      .mutation(async ({ ctx, input }) => {
        if (ctx.user.role !== "admin") throw new Error("管理者権限が必要です");
        await db.deleteAssignmentsByDate(input.date);
        if (input.assignments.length > 0) {
          await db.createAssignments(
            input.assignments.map((a) => ({
              date: input.date,
              memberId: a.memberId,
              taskId: a.taskId,
              note: a.note || null,
            }))
          );
        }
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ date: z.string() }))
      .mutation(({ ctx, input }) => {
        if (ctx.user.role !== "admin") throw new Error("管理者権限が必要です");
        return db.deleteAssignmentsByDate(input.date);
      }),
  }),

  // ─── Users (admin management) ─────────────────────────────────────────────
  users: router({
    list: protectedProcedure.query(({ ctx }) => {
      if (ctx.user.role !== "admin") throw new Error("管理者権限が必要です");
      return db.getAllUsers();
    }),

    updateRole: protectedProcedure
      .input(z.object({ id: z.number(), role: z.enum(["user", "admin"]) }))
      .mutation(({ ctx, input }) => {
        if (ctx.user.role !== "admin") throw new Error("管理者権限が必要です");
        return db.updateUserRole(input.id, input.role);
      }),
  }),
});

export type AppRouter = typeof appRouter;
