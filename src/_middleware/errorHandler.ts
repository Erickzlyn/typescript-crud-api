import { Request, Response, NextFunction } from 'express';

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const status = err.message === 'Unauthorized' ? 401
               : err.message === 'Not Found'    ? 404
               : 400;
  res.status(status).json({ message: err.message });
}