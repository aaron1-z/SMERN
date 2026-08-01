import { Response, NextFunction } from 'express';
import { TaskStatus } from '@prisma/client';
import { AuthRequest } from '../middleware/auth.middleware';
import { TaskService } from '../services/task.service';
import { ApiResponse } from '../utils/apiResponse';

export class TaskController {
  static async create(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const attachmentUrl = req.file ? `/uploads/${req.file.filename}` : undefined;
      const task = await TaskService.createTask(req.user!.userId, { ...req.body, attachmentUrl });
      return ApiResponse.success(res, task, 'Task created and queued', 201);
    } catch (err) {
      next(err);
    }
  }

  static async list(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { search, status, sortBy, sortOrder, page = '1', limit = '10' } = req.query;
      const result = await TaskService.listTasks({
        userId: req.user!.userId,
        isAdmin: req.user!.role === 'ADMIN',
        search: search as string | undefined,
        status: status as TaskStatus | undefined,
        sortBy: sortBy as any,
        sortOrder: sortOrder as any,
        page: parseInt(page as string, 10),
        limit: parseInt(limit as string, 10),
      });
      return ApiResponse.success(res, result, 'Tasks fetched');
    } catch (err) {
      next(err);
    }
  }

  static async getOne(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const task = await TaskService.getTask(req.params.id, req.user!.userId, req.user!.role === 'ADMIN');
      return ApiResponse.success(res, task, 'Task fetched');
    } catch (err) {
      next(err);
    }
  }

  static async update(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const task = await TaskService.updateTask(req.params.id, req.user!.userId, req.user!.role === 'ADMIN', req.body);
      return ApiResponse.success(res, task, 'Task updated');
    } catch (err) {
      next(err);
    }
  }

  static async remove(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      await TaskService.deleteTask(req.params.id, req.user!.userId, req.user!.role === 'ADMIN');
      return ApiResponse.success(res, null, 'Task deleted');
    } catch (err) {
      next(err);
    }
  }

  static async retry(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const task = await TaskService.retryTask(req.params.id, req.user!.userId, req.user!.role === 'ADMIN');
      return ApiResponse.success(res, task, 'Task re-queued for processing');
    } catch (err) {
      next(err);
    }
  }

  static async dashboard(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const stats = await TaskService.dashboardStats(req.user!.userId, req.user!.role === 'ADMIN');
      return ApiResponse.success(res, stats, 'Dashboard stats fetched');
    } catch (err) {
      next(err);
    }
  }
}
