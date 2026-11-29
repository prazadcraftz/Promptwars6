import { expect, test } from 'vitest';
import { computeDualAqi } from '../../src/features/air-quality/aqi';
import { analyzeVentilation } from '../../src/features/air-quality/ventilation';
import { simulateCstrIaq } from '../../src/features/impact/cstr';
import { buildWindowReminder } from '../../src/features/plan/calendar';
import { rankStrategies } from '../../src/features/plan/strategies';
import type { HouseholdProfile, StrategyContext } from '../../src/features/plan/types';

function makeCorridor(hasModes: boolean): StrategyContext['corridor'] {
  const path: readonly ('west' | 'center' | 'east')[] = ['west', 'center', 'east'];
  const route = { path, distanceKm: 10, durationMin: 30, inhaledDoseUg: 15 };
  return {
    origin: 'west', destination: 'east', shortestDistanceRoute: route, cleanestExposureRoute: { ...route, inhaledDoseUg: 9 },
    modes: hasModes ? [
      { mode: 'metro', cleanestRoute: route, co2eKg: 0.35, tailpipePm25G: 0, doseDeltaVsSoloCarUg: 8, co2eDeltaVsSoloCarKg: 1.35 },
      { mode: 'carpool', cleanestRoute: route, co2eKg: 0.57, tailpipePm25G: 0.08, doseDeltaVsSoloCarUg: 5, co2eDeltaVsSoloCarKg: 1.13 },
    ] : [],
  };
}

const SNAPSHOT_MAP = {
  pm25: { pm25: 210, pm10: 240, no2: 40, o3: 20 },
  pm10: { pm25: 10, pm10: 350, no2: 40, o3: 20 },
  low: { pm25: 8, pm10: 15, no2: 10, o3: 10 },
} as const;

function makeContext(overrides: Partial<HouseholdProfile>, hasWindows: boolean, pmProfile: 'pm25' | 'pm10' | 'low' = 'pm25'): StrategyContext {
  const profile: HouseholdProfile = {
    mode: 'family', locale: 'en', ageGroup: 'adult', hasSensitiveMember: true, budgetTier: 'low_cost',
    commuteMode: 'solo_car', roomVolumeM3: 45, hasPurifier: false, sealing: 'leaky', cookingFuel: 'biomass', notes: '', ...overrides,
  };
  const dualAqi = computeDualAqi(SNAPSHOT_MAP[pmProfile]);
  const cstr = simulateCstrIaq({ outdoorPm25: 210, initialIndoorPm25: 210, roomVolumeM3: 45, cadrM3h: 620, sealing: 'standard', durationHours: 8 });
  const bestWindow = hasWindows ? { startIndex: 13, endIndex: 15, startTimestamp: '2026-12-10T13:00:00Z', endTimestamp: '2026-12-10T15:00:00Z', meanPm25: 90, meanVcM2s: 3500 } : null;
  const worstWindow = hasWindows ? { startIndex: 6, endIndex: 8, startTimestamp: '2026-12-10T06:00:00Z', endTimestamp: '2026-12-10T08:00:00Z', meanPm25: 290, meanVcM2s: 600 } : null;
  return {
    profile,
    dualAqi,
    ventilation: analyzeVentilation(hasWindows ? 200 : 800, hasWindows ? 2 : 5),
    bestWindow,
    worstWindow,
    cstr,
    corridor: makeCorridor(hasWindows),
  };
}

test('rankStrategies scores 14 strategies across family/community modes and budget tiers', () => {
  const fam = rankStrategies(makeContext({ mode: 'family', budgetTier: 'zero_cost' }, true, 'pm10'));
  expect(fam.length).toBe(14);
  expect((fam[0]?.priorityScore ?? 0) >= (fam[13]?.priorityScore ?? 0)).toBe(true);

  const commTrap = rankStrategies(makeContext({ mode: 'community', budgetTier: 'low_cost', hasPurifier: false }, true, 'low'));
  expect(commTrap.length).toBe(14);

  const comm = rankStrategies(makeContext({
    mode: 'community',
    budgetTier: 'equipment',
    hasPurifier: true,
    hasSensitiveMember: false,
    commuteMode: 'metro',
    sealing: 'standard',
    cookingFuel: 'lpg',
  }, false, 'pm25'));
  expect(comm.some((s) => s.mode === 'community')).toBe(true);
});

test('buildWindowReminder builds RFC5545 .ics, Google URL, and next-day rollover caveat', () => {
  const sameDay = buildWindowReminder({
    windowStartIso: '2026-12-10T13:00:00Z',
    windowEndIso: '2026-12-10T15:00:00Z',
    nowIso: '2026-12-10T08:00:00Z',
    locationName: 'Delhi, IN',
    summary: 'Ventilate & Errands',
    description: 'Cross-ventilate home; clean window.',
  });
  expect(sameDay.isNextDayRollover).toBe(false);
  expect(sameDay.googleCalendarUrl).toContain('calendar.google.com/calendar/render');
  expect(sameDay.icsContent).toContain('BEGIN:VEVENT');

  const rollover = buildWindowReminder({
    windowStartIso: '2026-12-10T13:00:00Z',
    windowEndIso: '2026-12-10T15:00:00Z',
    nowIso: '2026-12-10T17:00:00Z',
    locationName: 'Delhi, IN',
    summary: 'Ventilate',
    description: 'Tomorrow check',
  });
  expect(rollover.isNextDayRollover).toBe(true);
  expect(rollover.startIso).toBe('2026-12-11T13:00:00.000Z');

  const fallback = buildWindowReminder({
    windowStartIso: 'invalid', windowEndIso: 'invalid', nowIso: 'invalid',
    locationName: 'City', summary: 'Check', description: 'Check',
  });
  expect(fallback.isNextDayRollover).toBe(false);
});

test('buildWindowReminder converts local wall-clock timestamps using utcOffsetSeconds', () => {
  const localIst = buildWindowReminder({
    windowStartIso: '2026-12-10T14:30', windowEndIso: '2026-12-10T16:30',
    nowIso: '2026-12-10T06:00:00Z', utcOffsetSeconds: 19800,
    locationName: 'New Delhi, India', summary: 'IST window', description: '14:30 IST = 09:00 UTC',
  });
  expect(localIst.isNextDayRollover).toBe(false);
  expect(localIst.startIso).toBe('2026-12-10T09:00:00.000Z');
  expect(localIst.icsContent).toContain('DTSTART:20261210T090000Z');
});
