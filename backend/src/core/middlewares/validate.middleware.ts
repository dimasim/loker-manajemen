import { Request, Response, NextFunction } from 'express';
import { ZodTypeAny, ZodError } from 'zod';

export type ValidationTarget = 'body' | 'query' | 'params';

export class ValidationMiddleware {
  public static validate(schema: ZodTypeAny, target: ValidationTarget = 'body') {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const parsed = await schema.parseAsync(req[target]);
        (req as unknown as Record<ValidationTarget, unknown>)[target] = parsed;
        next();
      } catch (error) {
        if (error instanceof ZodError) {
          const errors = error.errors.map((err) => ({
            field: err.path.join('.'),
            message: err.message,
          }));
          res.status(400).json({
            status: 'fail',
            message: 'Validasi input gagal',
            errors,
          });
          return;
        }
        next(error);
      }
    };
  }
}
