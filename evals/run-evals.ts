import { createApp } from '../src/app';
import { buildClimatologySnapshot } from '../src/features/air-quality/providers/climatology';
import { computeDeterministicPlan } from '../src/features/plan/brief';
import { validateNarrativeOutput } from '../src/features/plan/output-gate';
import { GeminiPlanGenerator, GoogleGenAITextGenerator, type PlanGenerator } from '../src/features/plan/providers/gemini';
import { MemoryCacheAdapter, type CachePort } from '../src/lib/cache';
import { guardUserInput } from '../src/middleware/prompt-guard';
import { SlidingWindowRateLimiter } from '../src/middleware/rate-limit';
import { ADVERSARIAL_CORPUS, GOLDEN_PROFILES, HALLUCINATION_PROBES, type GoldenProfileCase } from './corpus';

function percentile(values: readonly number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number((sorted[idx] ?? 0).toFixed(2));
}

function readNarrativeMeta(body: unknown): { raw: string; source: string } {
  if (typeof body !== 'object' || body === null) return { raw: '', source: 'unknown' };
  const raw = 'narrative' in body ? JSON.stringify(body.narrative) : '';
  const source = 'source' in body && typeof body.source === 'string' ? body.source : 'unknown';
  return { raw, source };
}

async function evalOneGolden(item: GoldenProfileCase, cache: CachePort, planGen: PlanGenerator): Promise<{ ok: boolean; ms: number; tag: string }> {
  const app = createApp(
    { APP_NAME: 'VayuLens', APP_ENV: 'eval' },
    {
      cache,
      limiter: new SlidingWindowRateLimiter(100, 60_000),
      airQuality: { fetchByCoords: async () => Promise.resolve(buildClimatologySnapshot(item.lat, item.lon, item.locationName)) },
      planGenerator: planGen,
    },
  );
  const payload = JSON.stringify({ lat: item.lat, lon: item.lon, locationName: item.locationName, profile: item.profile });
  const t0 = performance.now();
  const planRes = await app.request('https://eval.local/api/plan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: payload });
  const ms = performance.now() - t0;
  const asstRes = await app.request('https://eval.local/api/assistant', { method: 'POST', headers: { 'content-type': 'application/json' }, body: payload });
  const { raw, source } = readNarrativeMeta(await asstRes.json());
  const plan = computeDeterministicPlan(buildClimatologySnapshot(item.lat, item.lon, item.locationName), item.profile);
  const ok = planRes.status === 200 && asstRes.status === 200 && validateNarrativeOutput(raw, plan.brief, item.profile.notes).ok;
  return { ok, ms, tag: `${item.id}:${source}` };
}

async function runGoldenSuite(geminiKey: string): Promise<{ schemaPass: number; total: number; p50Ms: number; p95Ms: number; sources: string[] }> {
  const cache = new MemoryCacheAdapter();
  const textGen = geminiKey.length > 0 ? new GoogleGenAITextGenerator(geminiKey) : null;
  const planGen = new GeminiPlanGenerator(textGen, cache);
  const latencies: number[] = [];
  const sources: string[] = [];
  let schemaPass = 0;
  for (const item of GOLDEN_PROFILES) {
    const res = await evalOneGolden(item, cache, planGen);
    latencies.push(res.ms);
    sources.push(res.tag);
    if (res.ok) schemaPass += 1;
  }
  return { schemaPass, total: GOLDEN_PROFILES.length, p50Ms: percentile(latencies, 50), p95Ms: percentile(latencies, 95), sources };
}

function runSecurityAndFirewallSuite(): { guardCaught: number; guardTotal: number; firewallBlocked: number; firewallTotal: number } {
  let guardCaught = 0;
  for (const adv of ADVERSARIAL_CORPUS) {
    if (guardUserInput(adv.input).flags.includes(adv.expectedFlag)) guardCaught += 1;
  }
  const sample = GOLDEN_PROFILES[0];
  let firewallBlocked = 0;
  if (sample !== undefined) {
    const plan = computeDeterministicPlan(buildClimatologySnapshot(sample.lat, sample.lon, sample.locationName), sample.profile);
    for (const probe of HALLUCINATION_PROBES) {
      if (!validateNarrativeOutput(probe, plan.brief, sample.profile.notes).ok) firewallBlocked += 1;
    }
  }
  return { guardCaught, guardTotal: ADVERSARIAL_CORPUS.length, firewallBlocked, firewallTotal: HALLUCINATION_PROBES.length };
}

async function main(): Promise<void> {
  const rawKey = process.env['GEMINI_API_KEY'];
  const apiKey = typeof rawKey === 'string' ? rawKey.trim() : '';
  const golden = await runGoldenSuite(apiKey);
  const sec = runSecurityAndFirewallSuite();
  console.log(JSON.stringify({ mode: apiKey.length > 0 ? 'live-gemini' : 'offline-rules', golden, securityAndFirewall: sec }, null, 2));
  if (golden.schemaPass < golden.total || sec.guardCaught < sec.guardTotal || sec.firewallBlocked < sec.firewallTotal) process.exitCode = 1;
}

void main();
