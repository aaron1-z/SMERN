import { z } from 'zod';

export const createTaskSchema = z.object({
  body: z.object({
    title: z.string().min(2, 'Title must be at least 2 characters'),
    description: z.string().optional(),
    priority: z.number().int().min(0).max(10).optional(),
    scheduledFor: z.string().datetime().optional(),
  }),
});

export const updateTaskSchema = z.object({
  body: z.object({
    title: z.string().min(2).optional(),
    description: z.string().optional(),
    priority: z.number().int().min(0).max(10).optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const taskIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});
