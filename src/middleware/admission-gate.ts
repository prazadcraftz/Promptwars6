import type { MiddlewareHandler } from 'hono';
import type { ZodType } from 'zod';
import { MAX_BODY_BYTES, type AppEnv } from '../config/env';
import { jsonErrorResponse } from '../lib/http';
import { readJsonBodyLimited } from '../lib/stream-json';
import type { SlidingWindowRateLimiter } from './rate-limit';
import { clientKeyFromRequest } from './rate-limit';

export interface ValidatedEnv<T> {
  Bindings: AppEnv;
  Variables: {
    validatedBody: T;
  };
}

function isOriginAllowed(request: Request): boolean {
  const secFetchSite = request.headers.get('sec-fetch-site');
  if (secFetchSite === 'cross-site') return false;
  const origin = request.headers.get('origin');
  if (origin === null) return true;
  try {
    const originUrl = new URL(origin);
    const reqUrl = new URL(request.url);
    return originUrl.host === reqUrl.host;
  } catch {
    return false;
  }
}

function isJsonContentType(request: Request): boolean {
  const ct = request.headers.get('content-type') ?? '';
  return ct.toLowerCase().includes('application/json');
}

export function admissionGate<T>(
  schema: ZodType<T>,
  limiter: SlidingWindowRateLimiter,
  maxBytes = MAX_BODY_BYTES,
): MiddlewareHandler<ValidatedEnv<T>> {
  return async (c, next) => {
    if (!isJsonContentType(c.req.raw)) {
      return jsonErrorResponse(415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json');
    }
    if (!isOriginAllowed(c.req.raw)) {
      return jsonErrorResponse(403, 'FORBIDDEN_ORIGIN', 'Cross-origin request rejected');
    }
    const bodyResult = await readJsonBodyLimited(c.req.raw, maxBytes);
    if (!bodyResult.ok) {
      return jsonErrorResponse(bodyResult.status, bodyResult.code, bodyResult.message);
    }
    const rate = limiter.check(clientKeyFromRequest(c.req.raw));
    if (!rate.allowed) {
      const res = jsonErrorResponse(429, 'RATE_LIMITED', 'Rate limit exceeded');
      res.headers.set('retry-after', String(rate.retryAfterSec));
      return res;
    }
    const parsed = schema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return jsonErrorResponse(400, 'VALIDATION_ERROR', 'Request payload failed schema validation');
    }
    c.set('validatedBody', parsed.data);
    await next();
    return undefined;
  };
}
