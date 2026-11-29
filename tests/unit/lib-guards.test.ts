import { expect, test } from 'vitest';
import { buildHealthStatus } from '../../src/features/health/health';
import { hasOwn, isRecord, readString } from '../../src/lib/guards';
import { jsonErrorResponse, jsonResponse } from '../../src/lib/http';

test('isRecord distinguishes plain objects from primitives and arrays', () => {
  expect(isRecord({ a: 1 })).toBe(true);
  expect(isRecord(null)).toBe(false);
  expect(isRecord(['a'])).toBe(false);
  expect(isRecord('text')).toBe(false);
  expect(isRecord(42)).toBe(false);
});

test('hasOwn and readString handle present, missing, and non-string keys', () => {
  const rec: Record<string, unknown> = { city: 'Delhi', count: 5 };
  expect(hasOwn(rec, 'city')).toBe(true);
  expect(hasOwn(rec, 'missing')).toBe(false);
  expect(readString(rec, 'city')).toBe('Delhi');
  expect(readString(rec, 'count')).toBeUndefined();
  expect(readString(rec, 'missing')).toBeUndefined();
});

test('jsonResponse and jsonErrorResponse return JSON payloads and statuses', async () => {
  const ok = jsonResponse({ hello: 'world' }, 201);
  expect(ok.status).toBe(201);
  expect(ok.headers.get('content-type')).toContain('application/json');
  expect(await ok.json()).toEqual({ hello: 'world' });

  const err = jsonErrorResponse(400, 'BAD_INPUT', 'Invalid');
  expect(err.status).toBe(400);
  expect(await err.json()).toEqual({
    ok: false,
    error: { code: 'BAD_INPUT', message: 'Invalid' },
  });
});

test('buildHealthStatus returns supported locales and env metadata', () => {
  const status = buildHealthStatus({ APP_NAME: 'VayuLens', APP_ENV: 'test' });
  expect(status).toEqual({
    ok: true,
    status: 'ok',
    app: 'VayuLens',
    env: 'test',
    locales: ['en', 'hi', 'es', 'ar'],
  });
});
