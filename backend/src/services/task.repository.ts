import { Prisma, TaskStatus } from '@prisma/client';
import { prisma } from '../config/prisma';

export interface TaskQueryOptions {
  userId: string;
  isAdmin: boolean;
  search?: string;
  status?: TaskStatus;
  sortBy?: 'createdAt' | 'updatedAt' | 'priority' | 'title';
  sortOrder?: 'asc' | 'desc';
  page: number;
  limit: number;
}

// Repository pattern: isolates Prisma queries from controllers/services so the
// ORM could be swapped without touching business logic.
export class TaskRepository {
  static async findMany(options: TaskQueryOptions) {
    const { userId, isAdmin, search, status, sortBy = 'createdAt', sortOrder = 'desc', page, limit } = options;

    const where: Prisma.TaskWhereInput = {
      ...(isAdmin ? {} : { userId }),
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.task.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
        include: { user: { select: { id: true, name: true, email: true } } },
      }),
      prisma.task.count({ where }),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  static async findById(id: string) {
    return prisma.task.findUnique({ where: { id } });
  }

  static async create(data: Prisma.TaskCreateInput) {
    return prisma.task.create({ data });
  }

  static async update(id: string, data: Prisma.TaskUpdateInput) {
    return prisma.task.update({ where: { id }, data });
  }

  static async delete(id: string) {
    return prisma.task.delete({ where: { id } });
  }

  static async dashboardStats(userId: string, isAdmin: boolean) {
    const where: Prisma.TaskWhereInput = isAdmin ? {} : { userId };

    const [total, completed, failed, pending, processing] = await Promise.all([
      prisma.task.count({ where }),
      prisma.task.count({ where: { ...where, status: 'COMPLETED' } }),
      prisma.task.count({ where: { ...where, status: 'FAILED' } }),
      prisma.task.count({ where: { ...where, status: 'PENDING' } }),
      prisma.task.count({ where: { ...where, status: 'PROCESSING' } }),
    ]);

    return { total, completed, failed, pending, processing };
  }
}
