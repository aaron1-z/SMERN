import { Router } from 'express';
import { TaskController } from '../controllers/task.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createTaskSchema, updateTaskSchema, taskIdParamSchema } from '../utils/schemas/task.schema';
import { upload } from '../middleware/upload.middleware';

const router = Router();

router.use(authenticate);

router.get('/dashboard/stats', TaskController.dashboard);
router.get('/', TaskController.list);
router.post('/', upload.single('attachment'), validate(createTaskSchema), TaskController.create);
router.get('/:id', validate(taskIdParamSchema), TaskController.getOne);
router.patch('/:id', validate(updateTaskSchema), TaskController.update);
router.delete('/:id', validate(taskIdParamSchema), TaskController.remove);
router.post('/:id/retry', validate(taskIdParamSchema), TaskController.retry);

export default router;
