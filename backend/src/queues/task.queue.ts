import { Queue } from 'bullmq';
import { redisConnectionOptions } from '../config/redis';

export const TASK_QUEUE_NAME = 'task-processing';

export interface TaskJobData {
  taskId: string;
}

export const taskQueue = new Queue<TaskJobData>(TASK_QUEUE_NAME, {
  connection: redisConnectionOptions,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: { age: 3600 },
    removeOnFail: { age: 86400 },
  },
});

export async function enqueueTask(taskId: string, delayMs = 0) {
  return taskQueue.add(
    'process-task',
    { taskId },
    delayMs > 0 ? { delay: delayMs } : undefined
  );
}
