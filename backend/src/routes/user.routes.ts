import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { ApiResponse } from '../utils/apiResponse';
import { prisma } from '../config/prisma';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

// Admin-only: list all users (role based access demonstration)
router.get('/', async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    return ApiResponse.success(res, users, 'Users fetched');
  } catch (err) {
    next(err);
  }
});

export default router;
