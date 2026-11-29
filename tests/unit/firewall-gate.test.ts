import { expect, test } from 'vitest';
import type { PlanBrief } from '../../src/features/plan/brief-summary';
import { runNumberFirewall } from '../../src/features/plan/number-firewall';
import { validateChatOutput, validateNarrativeOutput } from '../../src/features/plan/output-gate';
import { buildRulesChatReply, buildRulesNarrative } from '../../src/features/plan/rules-fallback';

const SAMPLE_BRIEF: PlanBrief = {
  locationName: 'New Delhi, India',
  timezone: 'Asia/Kolkata',
  locale: 'en',
  mode: 'family',
  epaAqi: 265,
  epaCategory: 'very_unhealthy',
  cpcbAqi: 372,
  cpcbCategory: 'very_poor',
  dominantPollutant: 'pm25',
  pm25: 215.4,
  pm10: 295,
  no2: 64,
  o3: 31,
  pblHeightM: 185,
  windSpeedMs: 1.4,
  ventilationCoeffM2s: 259,
  isInversionTrap: true,
  bestWindowStartHour: '13:00',
  bestWindowEndHour: '15:00',
  worstWindowStartHour: '06:00',
  worstWindowEndHour: '08:00',
  cstrSteadyStatePm25: 48.2,
  cstrAvoidedDoseUgDay: 1840,
  cleanestRoutePath: 'west->north->east',
  cleanestDoseUg: 19.5,
  shortestDoseUg: 38.2,
  topStrategyIds: ['bedroom_zone_purifier'],
  topAvoidedDoseUgDay: 1840,
  topAvoidedCo2eKgWeek: 3.4,
};

test('NumberFirewall handles localized digits, allowed number words, NaN safety, and blocks bad numbers', () => {
  expect(runNumberFirewall('PM2.5 is 215.4 and two masks with MERV-13 cut dose by 1840.', SAMPLE_BRIEF, '')).toMatchObject({
    passed: true,
    unauthorizedTokens: [],
  });
  expect(runNumberFirewall('आपके फ्लैट ९०० वर्ग फुट के लिए EPA AQI ٢٦٥ है और पीएम 2.5 अधिक है।', SAMPLE_BRIEF, 'फ्लैट 900 वर्ग फुट')).toMatchObject({
    passed: true,
    usedUserSupplied: ['900'],
  });
  expect(runNumberFirewall('AQI is 900 today and forty percent drop.', SAMPLE_BRIEF, '900')).toMatchObject({
    passed: false,
    unauthorizedTokens: ['900', 'forty'],
  });
  expect(runNumberFirewall('AQI is 265.', { ...SAMPLE_BRIEF, o3: Number.NaN }, '')).toMatchObject({ passed: true });
});

test('OutputGate catches malformed JSON, schema violations, incomplete sentences, and unsafe claims', () => {
  expect(validateNarrativeOutput('{bad', SAMPLE_BRIEF, '')).toMatchObject({ ok: false });
  expect(validateNarrativeOutput('{"summary":"only one field"}', SAMPLE_BRIEF, '')).toMatchObject({ ok: false });

  const incomplete = JSON.stringify({ ...buildRulesNarrative(SAMPLE_BRIEF), summary: 'Missing punctuation at the end...' });
  expect(validateNarrativeOutput(incomplete, SAMPLE_BRIEF, '').ok).toBe(false);

  const unsafe = JSON.stringify({ ...buildRulesNarrative(SAMPLE_BRIEF), routineBrief: 'The air is safe for outdoor exercise today.' });
  expect(validateNarrativeOutput(unsafe, SAMPLE_BRIEF, '').ok).toBe(false);

  const hallucinated = JSON.stringify({ ...buildRulesNarrative(SAMPLE_BRIEF), summary: 'New Delhi EPA AQI is 999 today.' });
  expect(validateNarrativeOutput(hallucinated, SAMPLE_BRIEF, '').ok).toBe(false);

  const lowPollutionBrief: PlanBrief = { ...SAMPLE_BRIEF, epaAqi: 42, isInversionTrap: false };
  const safeWhenLow = JSON.stringify({ ...buildRulesNarrative(lowPollutionBrief), routineBrief: 'The air is clean outside.' });
  expect(validateNarrativeOutput(safeWhenLow, lowPollutionBrief, '').ok).toBe(true);
});

test('localized rules fallback outputs pass OutputGate across EN/HI/ES/AR and ChatGate', () => {
  for (const locale of ['en', 'hi', 'es', 'ar'] as const) {
    const localized = { ...SAMPLE_BRIEF, locale };
    expect(validateNarrativeOutput(JSON.stringify(buildRulesNarrative(localized)), localized, '').ok).toBe(true);
    expect(validateChatOutput(JSON.stringify(buildRulesChatReply(localized)), localized, '').ok).toBe(true);
  }
  expect(validateChatOutput('{bad', SAMPLE_BRIEF, '').ok).toBe(false);
  expect(validateChatOutput('{"answer":"short"}', SAMPLE_BRIEF, '').ok).toBe(false);
  const badChat = JSON.stringify({ ...buildRulesChatReply(SAMPLE_BRIEF), answer: 'AQI is 888 and safe for outdoor exercise' });
  expect(validateChatOutput(badChat, SAMPLE_BRIEF, '').ok).toBe(false);
});
