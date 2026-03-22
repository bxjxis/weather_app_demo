import rateLimit from 'express-rate-limit';
import { config } from '../config';
import { RateLimitError } from '../types/errors';
import { buildError } from '../utils/responseBuilder';

const handler = (req: any, res: any) => {
  const err = new RateLimitError();
  res.status(429).json(buildError(err.code, err.message, undefined, req.id));
};

/** Global limiter: 100 req / 15 min / IP (applied in app.ts) */
export const rateLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  handler,
});

/**
 * Stricter limiter for POST /weather — each request can trigger up to 30
 * downstream OWM calls + 1 AI call, so we cap at 10 requests / minute / IP.
 */
export const weatherCreateLimiter = rateLimit({
  windowMs: 60_000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler,
});
