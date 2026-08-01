import { Worker, Job } from 'bullmq';
import { redisConnectionOptions } from '../config/redis';
import { prisma } from '../config/prisma';
import { TASK_QUEUE_NAME, TaskJobData } from './task.queue';
import { logger } from '../utils/logger';

/**
 * Standalone worker process. Run separately from the API server:
 *   npm run worker
 * This is what actually performs "asynchronous task processing" —
 * it picks jobs off the Redis-backed queue and executes them.
 */

async function processTask(job: Job<TaskJobData>) {
  const { taskId } = job.data;

  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) {
    throw new Error(`Task ${taskId} not found`);
  }

  await prisma.task.update({
    where: { id: taskId },
    data: { status: 'PROCESSING', attempts: { increment: 1 } },
  });

  logger.info(`Processing task ${taskId} (attempt ${task.attempts + 1})`);

  // Simulated work. Replace this block with real business logic
  // (report generation, email dispatch, image processing, etc.)
  await new Promise((resolve) => setTimeout(resolve, 3000));

  // Simulate occasional failure for demonstration of retry/failed status
  const shouldFail = task.title.toLowerCase().includes('fail-demo');
  if (shouldFail) {
    throw new Error('Simulated task failure for demo purposes');
  }

  await prisma.task.update({
    where: { id: taskId },
    data: {
      status: 'COMPLETED',
      result: `Task "${task.title}" completed successfully at ${new Date().toISOString()}`,
      errorMessage: null,
    },
  });

  logger.info(`Task ${taskId} completed`);
}

const worker = new Worker<TaskJobData>(
  TASK_QUEUE_NAME,
  async (job) => processTask(job),
  {
    connection: redisConnectionOptions,
    concurrency: 5,
  }
);

worker.on('completed', (job) => {
  logger.info(`Job ${job.id} completed`);
});

worker.on('failed', async (job, err) => {
  logger.error(`Job ${job?.id} failed: ${err.message}`);
  if (job) {
    const { taskId } = job.data;
    const attemptsMade = job.attemptsMade;
    const willRetry = attemptsMade < (job.opts.attempts ?? 1);

    if (!willRetry) {
      await prisma.task.update({
        where: { id: taskId },
        data: { status: 'FAILED', errorMessage: err.message },
      });
    }
  }
});

logger.info('Task worker started, waiting for jobs...');

process.on('SIGTERM', async () => {
  await worker.close();
  process.exit(0);
});
