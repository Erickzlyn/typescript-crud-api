import Joi from 'joi';
import { Request, Response, NextFunction } from 'express';

export function validateRequest(schema: Joi.ObjectSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error } = schema.validate(req.body, { abortEarly: false });
    if (error) {
      const msg = error.details.map(d => d.message).join(', ');
      return next(new Error(msg));
    }
    next();
  };
}