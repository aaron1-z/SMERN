import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { env } from './config/env';
import { notFoundHandler, errorHandler } from './middleware/error.middleware';
import { apiLimiter, authLimiter } from './middleware/rateLimiter.middleware';
import authRoutes from './routes/auth.routes';
import taskRoutes from './routes/task.routes';
import userRoutes from './routes/user.routes';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.corsOrigin, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan(env.nodeEnv === 'development' ? 'dev' : 'combined'));

// Static file serving for uploaded attachments
app.use('/uploads', express.static(path.join(process.cwd(), env.uploadDir)));

app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/tasks', apiLimiter, taskRoutes);
app.use('/api/users', apiLimiter, userRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
