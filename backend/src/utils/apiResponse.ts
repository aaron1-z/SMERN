import { Response } from 'express';

// Centralized response structure so every endpoint returns a consistent shape.
export class ApiResponse {
  static success(res: Response, data: unknown, message = 'Success', statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
    });
  }

  static error(res: Response, message = 'Something went wrong', statusCode = 500, errors?: unknown) {
    return res.status(statusCode).json({
      success: false,
      message,
      errors: errors ?? null,
    });
  }
}

export class ApiError extends Error {
  statusCode: number;
  errors?: unknown;

  constructor(statusCode: number, message: string, errors?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}
