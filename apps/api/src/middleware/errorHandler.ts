import { Request, Response, NextFunction } from 'express';

export interface AppError extends Error {
  statusCode?: number;
  errors?: Record<string, string>;
}

export const errorHandler = (
  err: AppError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
): void => {

  if (['P2025', 'P2034', 'P2002'].includes((err as any).code)) {
    res.status(409).json({ success: false, message: 'Data changed. Refresh before trying again.' });
    return;
  }
  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) console.error(req.method, req.path, err.name);
  const message = err.message || 'An unexpected internal server error occurred.';

  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? 'Unable to complete this request.' : message,
    ...(err.errors ? { errors: err.errors } : {}),
    ...(process.env.NODE_ENV === 'development' ? { stack: err.stack } : {}),
  });
};
