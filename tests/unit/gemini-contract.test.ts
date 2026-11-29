import { expect, test, vi } from 'vitest';
import { buildClimatologySnapshot } from '../../src/features/air-quality/providers/climatology';
import { computeDeterministicPlan } from '../../src/features/plan/brief';
import { createPlanBrief } from '../../src/features/plan/brief-summary';
import { GeminiPlanGenerator, GoogleGenAITextGenerator, type TextGenerator } from '../../src/features/plan/providers/gemini';
import { ASSISTANT_RESPONSE_SCHEMA } from '../../src/features/plan/providers/gemini-schemas';
import { buildRulesChatReply, buildRulesNarrative } from '../../src/features/plan/rules-fallback';
import type { HouseholdProfile } from '../../src/features/plan/types';
import { MemoryCacheAdapter } from '../../src/lib/cache';

const PROFILE: HouseholdProfile = {
  mode: 'family',
  locale: 'en',
  ageGroup: 'adult',
  hasSensitiveMember: true,
  budgetTier: 'zero_cost',
  commuteMode: 'solo_car',
  roomVolumeM3: 45,
  hasPurifier: true,
  sealing: 'standard',
  cookingFuel: 'induction',
  notes: 'Flat is 800 sq ft.',
};

test('computeDeterministicPlan handles empty snapshot arrays and profile defaults', () => {
  const base = buildClimatologySnapshot(28.6, 77.2);
  const emptySnap = { ...base, sectors: [], hourly: [] };
  const plan = computeDeterministicPlan(emptySnap, PROFILE);
  expect(plan.brief.bestWindowStartHour).toBe('13:00');
  expect(plan.cstr.steadyStatePm25).toBeLessThan(50);

  const noPurifierZero = computeDeterministicPlan(base, { ...PROFILE, hasPurifier: false, budgetTier: 'zero_cost' });
  expect(noPurifierZero.strategies.length).toBe(14);
  const emptyStratBrief = createPlanBrief({
    locationName: 'Delhi', timezone: 'Asia/Kolkata', profile: PROFILE, dual: plan.currentDualAqi, vent: plan.currentVentilation,
    pm25: 50, pm10: 80, no2: 20, o3: 20, best: null, worst: null, cstr: plan.cstr, corridor: plan.corridor, strategies: [],
  });
  expect(emptyStratBrief.topAvoidedDoseUgDay).toBe(0);
});

test('GeminiPlanGenerator covers primary, repair success, double-failure rules fallback, and cache', async () => {
  const plan = computeDeterministicPlan(buildClimatologySnapshot(28.6, 77.2), PROFILE);
  const cache = new MemoryCacheAdapter();

  const noKey = new GeminiPlanGenerator(null, cache);
  expect((await noKey.generateNarrative(plan.brief, PROFILE.notes)).source).toBe('rules');
  expect((await noKey.generateChat(plan.brief, PROFILE.notes, 'When to go out?', [])).source).toBe('rules');

  let calls = 0;
  const repairGen: TextGenerator = {
    generateJson: async () => {
      calls += 1;
      if (calls === 1) return Promise.resolve('{"summary":"Fake AQI 999."}');
      return Promise.resolve(JSON.stringify(buildRulesNarrative(plan.brief)));
    },
  };
  const withRepair = new GeminiPlanGenerator(repairGen, cache);
  expect((await withRepair.generateNarrative(plan.brief, PROFILE.notes)).source).toBe('gemini_repair');
  expect((await withRepair.generateNarrative(plan.brief, PROFILE.notes)).source).toBe('cache');

  const alwaysBad: TextGenerator = { generateJson: async () => Promise.resolve('{"bad":"json"}') };
  const doubleFail = new GeminiPlanGenerator(alwaysBad, new MemoryCacheAdapter());
  expect((await doubleFail.generateNarrative(plan.brief, PROFILE.notes)).source).toBe('rules');
  expect((await doubleFail.generateChat(plan.brief, PROFILE.notes, 'Best window?', [])).source).toBe('rules');

  const okChat: TextGenerator = { generateJson: async () => Promise.resolve(JSON.stringify(buildRulesChatReply(plan.brief))) };
  expect((await new GeminiPlanGenerator(okChat, new MemoryCacheAdapter()).generateChat(plan.brief, PROFILE.notes, 'Window?', [{ role: 'user', text: 'hi' }])).source).toBe('gemini');

  const throwGen: TextGenerator = { generateJson: async () => Promise.reject(new Error('quota')) };
  expect((await new GeminiPlanGenerator(throwGen, new MemoryCacheAdapter()).generateNarrative(plan.brief, PROFILE.notes)).source).toBe('rules');
});

test('GoogleGenAITextGenerator sends request through @google/genai/web and handles empty text', async () => {
  vi.stubGlobal('fetch', async () => Promise.resolve(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }), { status: 200 })));
  const client = new GoogleGenAITextGenerator('dummy-key');
  expect(await client.generateJson('gemini-3.5-flash-lite', 'sys', 'hi', ASSISTANT_RESPONSE_SCHEMA)).toBe('{"ok":true}');

  vi.stubGlobal('fetch', async () => Promise.resolve(new Response(JSON.stringify({}), { status: 200 })));
  expect(await client.generateJson('gemini-3.5-flash-lite', 'sys', 'hi', ASSISTANT_RESPONSE_SCHEMA)).toBe('');

  let aborted = false;
  vi.stubGlobal('fetch', (_url: unknown, init?: RequestInit) => new Promise<Response>(() => {
    init?.signal?.addEventListener('abort', () => { aborted = true; });
  }));
  const fastTimeout = new GoogleGenAITextGenerator('dummy-key', 15);
  await expect(fastTimeout.generateJson('gemini-3.5-flash-lite', 'sys', 'hi', ASSISTANT_RESPONSE_SCHEMA)).rejects.toThrow('timed out');
  expect(aborted).toBe(true);
  const plan = computeDeterministicPlan(buildClimatologySnapshot(28.6, 77.2), PROFILE);
  expect((await new GeminiPlanGenerator(fastTimeout, new MemoryCacheAdapter()).generateNarrative(plan.brief, PROFILE.notes)).source).toBe('rules');
  vi.unstubAllGlobals();
});
