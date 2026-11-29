import { createExecutionContext, waitOnExecutionContext } from 'cloudflare:test';
import { exports } from 'cloudflare:workers';
import { expect, test } from 'vitest';
import { getApp } from '../../src/app';
import type { AppEnv } from '../../src/config/env';
import worker from '../../src/index';

test('GET /api/health returns 200 with strict CSP and Trusted Types headers', async () => {
  const res = await exports.default.fetch('https://example.com/api/health');
  expect(res.status).toBe(200);
  expect(res.headers.get('content-security-policy')).toContain("require-trusted-types-for 'script'");
  expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  expect(await res.json()).toEqual({
    ok: true,
    status: 'ok',
    app: 'VayuLens',
    env: 'development',
    locales: ['en', 'hi', 'es', 'ar'],
  });
});

test('unknown /api/* routes return structured 404 JSON', async () => {
  const res = await exports.default.fetch('https://example.com/api/does-not-exist');
  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({
    ok: false,
    error: { code: 'NOT_FOUND', message: 'Route not found' },
  });
});

test('getApp caches per env object via WeakMap and worker handles asset fallback', async () => {
  const mockEnv: AppEnv = {
    APP_NAME: 'VayuLens',
    APP_ENV: 'test',
    ASSETS: { fetch: async () => Promise.resolve(new Response('ok-asset', { status: 200 })) },
  };
  expect(getApp(mockEnv)).toBe(getApp(mockEnv));

  const ctxWithAssets = createExecutionContext();
  const assetRes = await worker.fetch(new Request('https://example.com/'), mockEnv, ctxWithAssets);
  await waitOnExecutionContext(ctxWithAssets);
  expect(await assetRes.text()).toBe('ok-asset');

  const noAssetsEnv: AppEnv = { APP_NAME: 'VayuLens', APP_ENV: 'test' };
  const ctxNoAssets = createExecutionContext();
  const missRes = await worker.fetch(new Request('https://example.com/'), noAssetsEnv, ctxNoAssets);
  await waitOnExecutionContext(ctxNoAssets);
  expect(missRes.status).toBe(404);
});
