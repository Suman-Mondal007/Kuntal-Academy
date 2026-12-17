import { AppError } from '../utils/AppError.js';

/**
 * Validates request body, query, and/or params using Zod schemas.
 */
export function validate({ body, query, params }) {
  return (req, _res, next) => {
    try {
      if (params) {
        req.params = params.parse(req.params);
      }
      if (query) {
        req.query = query.parse(req.query);
      }
      if (body) {
        req.body = body.parse(req.body);
      }
      next();
    } catch (err) {
      if (err?.issues) {
        const formatted = err.issues.map((issue) => ({
          field: issue.path.join('.') || 'body',
          message: issue.message,
        }));
        return next(new AppError(formatted[0]?.message || 'Validation failed', 400, formatted));
      }
      next(err);
    }
  };
}
