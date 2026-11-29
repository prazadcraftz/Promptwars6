import { Hono } from 'hono';
import type { AppEnv } from './config/env';
import { CachedAirQualityProvider, CachedGeocoder } from './features/air-quality/providers/cached';
import { GoogleMapsAqProvider } from './features/air-quality/providers/google-aq';
import { OpenMeteoProvider } from './features/air-quality/providers/open-meteo';
import { OpenMeteoGeocoder } from './features/air-quality/providers/open-meteo-geocoder';
import type { AirQualityProvider, GeocoderProvider } from './features/air-quality/providers/ports';
import { buildHealthStatus } from './features/health/health';
import { computeDeterministicPlan } from './features/plan/brief';
import { GeminiPlanGenerator, GoogleGenAITextGenerator, type PlanGenerator } from './features/plan/providers/gemini';
import { ChatRequestSchema, PlanRequestSchema } from './features/plan/schemas';
import { createEdgeCache, type CachePort } from './lib/cache';
import { jsonErrorResponse } from './lib/http';
import { admissionGate } from './middleware/admission-gate';
import { createRateLimitMiddleware, SlidingWindowRateLimiter } from './middleware/rate-limit';
import { securityHeaders } from './middleware/security-headers';

export type VayuApp = Hono<{ Bindings: AppEnv }>;

export interface AppDeps {
  readonly cache?: CachePort;
  readonly limiter?: SlidingWindowRateLimiter;
  readonly geocoder?: GeocoderProvider;
  readonly airQuality?: AirQualityProvider;
  readonly planGenerator?: PlanGenerator;
}

const appCache = new WeakMap<AppEnv, VayuApp>();

function resolveAirQuality(env: AppEnv, cache: CachePort, custom?: AirQualityProvider): AirQualityProvider {
  if (custom !== undefined) return custom;
  const baseAq = new OpenMeteoProvider();
  const key = (env.GOOGLE_AQ_API_KEY ?? '').trim();
  const wrapped = key.length > 0 ? new GoogleMapsAqProvider(baseAq, key) : baseAq;
  return new CachedAirQualityProvider(wrapped, cache);
}

function resolvePlanGen(env: AppEnv, cache: CachePort, custom?: PlanGenerator): PlanGenerator {
  if (custom !== undefined) return custom;
  const key = (env.GEMINI_API_KEY ?? '').trim();
  const textGen = key.length > 0 ? new GoogleGenAITextGenerator(key) : null;
  return new GeminiPlanGenerator(textGen, cache);
}

function registerApiRoutes(app: VayuApp, deps: Required<AppDeps>): void {
  app.get('/api/health', (c) => c.json(buildHealthStatus(c.env), 200));

  app.get('/api/geocode', createRateLimitMiddleware(deps.limiter), async (c) => {
    const query = (c.req.query('q') ?? '').trim();
    if (query.length === 0 || query.length > 100) {
      return jsonErrorResponse(400, 'INVALID_QUERY', 'Query parameter q (1-100 chars) is required');
    }
    return c.json({ ok: true, results: await deps.geocoder.search(query) }, 200);
  });

  app.post('/api/plan', admissionGate(PlanRequestSchema, deps.limiter), async (c) => {
    const body = c.get('validatedBody');
    const snapshot = await deps.airQuality.fetchByCoords(body.lat, body.lon, body.locationName);
    return c.json({ ok: true, plan: computeDeterministicPlan(snapshot, body.profile, body.originSector, body.destinationSector) }, 200);
  });

  app.post('/api/assistant', admissionGate(PlanRequestSchema, deps.limiter), async (c) => {
    const body = c.get('validatedBody');
    const snapshot = await deps.airQuality.fetchByCoords(body.lat, body.lon, body.locationName);
    const plan = computeDeterministicPlan(snapshot, body.profile, body.originSector, body.destinationSector);
    const generated = await deps.planGenerator.generateNarrative(plan.brief, body.profile.notes);
    return c.json({ ok: true, brief: plan.brief, ...generated }, 200);
  });

  app.post('/api/chat', admissionGate(ChatRequestSchema, deps.limiter), async (c) => {
    const body = c.get('validatedBody');
    const snapshot = await deps.airQuality.fetchByCoords(body.lat, body.lon, body.locationName);
    const plan = computeDeterministicPlan(snapshot, body.profile, body.originSector, body.destinationSector);
    const chat = await deps.planGenerator.generateChat(plan.brief, body.profile.notes, body.question, body.history);
    return c.json({ ok: true, ...chat }, 200);
  });
}

function resolveGeocoder(cache: CachePort, custom?: GeocoderProvider): GeocoderProvider {
  return custom ?? new CachedGeocoder(new OpenMeteoGeocoder(), cache);
}

function resolveDeps(env: AppEnv, overrides?: AppDeps): Required<AppDeps> {
  const cache = overrides?.cache ?? createEdgeCache();
  return {
    cache,
    limiter: overrides?.limiter ?? new SlidingWindowRateLimiter(30, 60_000),
    geocoder: resolveGeocoder(cache, overrides?.geocoder),
    airQuality: resolveAirQuality(env, cache, overrides?.airQuality),
    planGenerator: resolvePlanGen(env, cache, overrides?.planGenerator),
  };
}

export function createApp(env: AppEnv, overrides?: AppDeps): VayuApp {
  const deps = resolveDeps(env, overrides);
  const app = new Hono<{ Bindings: AppEnv }>();
  app.use('*', securityHeaders);
  registerApiRoutes(app, deps);
  app.notFound(() => jsonErrorResponse(404, 'NOT_FOUND', 'Route not found'));
  return app;
}

export function getApp(env: AppEnv): VayuApp {
  const cached = appCache.get(env);
  if (cached !== undefined) return cached;
  const app = createApp(env);
  appCache.set(env, app);
  return app;
}
