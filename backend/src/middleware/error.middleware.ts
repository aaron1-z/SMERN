import { Request, Response, NextFunction } from 'express';
import { ApiError, ApiResponse } from '../utils/apiResponse';
import { logger } from '../utils/logger';

export function notFoundHandler(req: Request, res: Response) {
  return ApiResponse.error(res, `Route not found: ${req.originalUrl}`, 404);
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: Error, req: Request, res: Response, next: NextFunction) {
  if (err instanceof ApiError) {
    logger.warn(err.message, { statusCode: err.statusCode, path: req.originalUrl });
    return ApiResponse.error(res, err.message, err.statusCode, err.errors);
  }

  logger.error(err.message, { stack: err.stack, path: req.originalUrl });
  return ApiResponse.error(res, 'Internal server error', 500);
}
