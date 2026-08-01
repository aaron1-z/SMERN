import { TaskStatus } from '@prisma/client';
import { TaskRepository, TaskQueryOptions } from './task.repository';
import { ApiError } from '../utils/apiResponse';
import { enqueueTask } from '../queues/task.queue';
import { CacheService } from './cache.service';

const QUEUE_STATUS_CACHE_KEY = 'dashboard:stats';

export class TaskService {
  static async createTask(userId: string, payload: {
    title: string;
    description?: string;
    priority?: number;
    scheduledFor?: string;
    attachmentUrl?: string;
  }) {
    const task = await TaskRepository.create({
      title: payload.title,
      description: payload.description,
      priority: payload.priority ?? 0,
      scheduledFor: payload.scheduledFor ? new Date(payload.scheduledFor) : undefined,
      attachmentUrl: payload.attachmentUrl,
      user: { connect: { id: userId } },
    });

    const delay = payload.scheduledFor
      ? Math.max(0, new Date(payload.scheduledFor).getTime() - Date.now())
      : 0;

    await enqueueTask(task.id, delay);
    await CacheService.del(QUEUE_STATUS_CACHE_KEY);

    return task;
  }

  static async listTasks(options: TaskQueryOptions) {
    return TaskRepository.findMany(options);
  }

  static async getTask(id: string, userId: string, isAdmin: boolean) {
    const task = await TaskRepository.findById(id);
    if (!task) throw new ApiError(404, 'Task not found');
    if (!isAdmin && task.userId !== userId) throw new ApiError(403, 'Access denied');
    return task;
  }

  static async updateTask(id: string, userId: string, isAdmin: boolean, data: Partial<{ title: string; description: string; priority: number }>) {
    const task = await this.getTask(id, userId, isAdmin);
    const updated = await TaskRepository.update(task.id, data);
    return updated;
  }

  static async deleteTask(id: string, userId: string, isAdmin: boolean) {
    const task = await this.getTask(id, userId, isAdmin);
    await TaskRepository.delete(task.id);
    await CacheService.del(QUEUE_STATUS_CACHE_KEY);
  }

  static async retryTask(id: string, userId: string, isAdmin: boolean) {
    const task = await this.getTask(id, userId, isAdmin);
    if (task.status !== 'FAILED') {
      throw new ApiError(400, 'Only failed tasks can be retried');
    }
    const updated = await TaskRepository.update(task.id, {
      status: TaskStatus.PENDING,
      errorMessage: null,
    });
    await enqueueTask(task.id);
    return updated;
  }

  static async dashboardStats(userId: string, isAdmin: boolean) {
    const cached = await CacheService.get(QUEUE_STATUS_CACHE_KEY + `:${isAdmin ? 'admin' : userId}`);
    if (cached) return cached;

    const stats = await TaskRepository.dashboardStats(userId, isAdmin);
    await CacheService.set(QUEUE_STATUS_CACHE_KEY + `:${isAdmin ? 'admin' : userId}`, stats, 15);
    return stats;
  }
}
