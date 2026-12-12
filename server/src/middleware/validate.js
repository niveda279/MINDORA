import mongoose from 'mongoose';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Parses req[part] with a zod schema and replaces it with the parsed value. */
export function validate(schema, part = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[part] ?? {});
    if (!result.success) {
      const issue = result.error.issues[0];
      const field = issue?.path?.join('.') || 'input';
      return res.status(400).json({ error: `Invalid ${field}: ${issue?.message || 'check your input'}` });
    }
    if (part === 'query') req.validQuery = result.data;
    else req[part] = result.data;
    next();
  };
}

export function assertId(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Not found.');
  return id;
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err?.code === 11000) return res.status(409).json({ error: 'That already exists.' });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed request.' });
  // Log the error type and message only, never request bodies.
  console.error(`[error] ${req.method} ${req.path}:`, err?.message);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
}
