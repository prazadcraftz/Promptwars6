import { expect, test } from 'vitest';
import { simulateCstrIaq } from '../../src/features/impact/cstr';

test('simulateCstrIaq enforces steady-state and transient physical monotonicity', () => {
  const lowCadr = simulateCstrIaq({
    outdoorPm25: 250,
    initialIndoorPm25: 250,
    roomVolumeM3: 45,
    cadrM3h: 150,
    sealing: 'standard',
    durationHours: 8,
  });
  const highCadr = simulateCstrIaq({
    outdoorPm25: 250,
    initialIndoorPm25: 250,
    roomVolumeM3: 45,
    cadrM3h: 620,
    sealing: 'weatherstripped',
    durationHours: 8,
  });
  const childSame = simulateCstrIaq({
    outdoorPm25: 250,
    initialIndoorPm25: 250,
    roomVolumeM3: 45,
    cadrM3h: 620,
    sealing: 'weatherstripped',
    durationHours: 8,
    ageGroup: 'child',
  });

  expect(highCadr.steadyStatePm25).toBeLessThan(lowCadr.steadyStatePm25);
  expect(highCadr.finalIndoorPm25).toBeLessThan(lowCadr.finalIndoorPm25);
  expect(highCadr.avoidedDoseUgDay).toBeGreaterThan(lowCadr.avoidedDoseUgDay);
  expect(childSame.avoidedPm25Avg).toBe(highCadr.avoidedPm25Avg);
  expect(childSame.avoidedDoseUgDay).toBeLessThan(highCadr.avoidedDoseUgDay);
  expect(highCadr.series.length).toBe(9);
  expect(highCadr.series[0]?.indoorPm25).toBe(250);
});

test('simulateCstrIaq handles cooking spikes, zero duration, and invalid bounds', () => {
  const zeroDuration = simulateCstrIaq({
    outdoorPm25: 180,
    initialIndoorPm25: 120,
    roomVolumeM3: 40,
    cadrM3h: 400,
    sealing: 'leaky',
    indoorSourceUgPerHour: 2400,
    durationHours: 0,
  });
  expect(zeroDuration.finalIndoorPm25).toBe(120);
  expect(zeroDuration.avoidedDoseUgDay).toBeGreaterThanOrEqual(0);

  const clamped = simulateCstrIaq({
    outdoorPm25: -20,
    initialIndoorPm25: Number.NaN,
    roomVolumeM3: 2,
    cadrM3h: -10,
    sealing: 'standard',
    durationHours: 2,
  });
  expect(clamped.steadyStatePm25).toBe(0);
  expect(clamped.finalIndoorPm25).toBe(0);
});
