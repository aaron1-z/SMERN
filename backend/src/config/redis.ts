import IORedis from 'ioredis';
import { env } from './env';

// Shared Redis connection used for caching + BullMQ needs its own connection
// options object (not a shared client instance) so we export a factory too.
export const redisConnectionOptions = {
  host: env.redisHost,
  port: env.redisPort,
  password: env.redisPassword,
  maxRetriesPerRequest: null as null, // required by BullMQ
};

export const redis = new IORedis({
  host: env.redisHost,
  port: env.redisPort,
  password: env.redisPassword,
});

redis.on('error', (err) => {
  console.error('[redis] connection error:', err.message);
});

redis.on('connect', () => {
  console.log('[redis] connected');
});
