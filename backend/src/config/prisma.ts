import { PrismaClient } from '@prisma/client';

// Single PrismaClient instance reused across the app (repository pattern base)
export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});
