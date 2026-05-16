// backend/src/middleware/errorHandler.ts
import { Request, Response, NextFunction } from "express";

/**
 * Custom error class with HTTP status code.
 */
export class AppError extends Error {
  public statusCode: number;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

/**
 * Global error handler middleware.
 * Must be registered AFTER all routes.
 * Express identifies error handlers by the 4-argument signature.
 */
export function errorHandler(
  err: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const message = err.message || "Internal Server Error";

  console.error(
    `[ERROR] ${statusCode} — ${message}`,
    process.env.NODE_ENV === "development" ? err.stack : ""
  );

  res.status(statusCode).json({
    error: {
      message,
      ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
    },
  });
}
