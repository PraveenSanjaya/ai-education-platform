import type { RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';

const base = { standardHeaders: 'draft-7', legacyHeaders: false } as const;

/** Register and login: 10 requests per 15 minutes per IP. */
export const makeAuthLimiter = (): RequestHandler =>
  rateLimit({
    ...base,
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: { error: 'Too many attempts. Please wait a few minutes and try again.' },
  });

/** Translation lookup: 60 requests per minute per signed-in user. Mount after requireAuth. */
export const makeLookupLimiter = (): RequestHandler =>
  rateLimit({
    ...base,
    windowMs: 60 * 1000,
    limit: 60,
    keyGenerator: (req) => String(req.user?._id ?? 'anonymous'),
    validate: { ip: false, trustProxy: false },
    message: { error: 'You are looking up words too fast. Wait a moment and try again.' },
  });

/** Lookup limiter lives on app.locals so every app instance (and every test) has its own counters. */
export const lookupLimit: RequestHandler = (req, res, next) => {
  const limiter = req.app.locals.lookupLimiter as RequestHandler | undefined;
  return limiter ? limiter(req, res, next) : next();
};
