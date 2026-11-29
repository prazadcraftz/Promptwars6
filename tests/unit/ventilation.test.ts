import { expect, test } from 'vitest';
import type { HourlyMetPoint } from '../../src/features/air-quality/types';
import { analyzeHourlyCurve, analyzeVentilation } from '../../src/features/air-quality/ventilation';

function makeHour(hour: number, pm25: number, pblHeightM: number, windSpeedMs: number): HourlyMetPoint {
  return {
    timestamp: `2026-12-10T${String(hour).padStart(2, '0')}:00:00Z`,
    pm25,
    pm10: pm25 * 1.4,
    no2: 45,
    o3: 30,
    pblHeightM,
    windSpeedMs,
    windDirectionDeg: 290,
    tempC: 11,
    rhPct: 72,
  };
}

test('analyzeVentilation detects inversion trap boundaries accurately', () => {
  expect(analyzeVentilation(250, 4)).toMatchObject({
    ventilationCoeffM2s: 1000,
    isInversionTrap: true,
    regime: 'trapped',
  });
  expect(analyzeVentilation(299, 5.1).regime).toBe('stagnant');
  expect(analyzeVentilation(350, 4.0).regime).toBe('stagnant');
  expect(analyzeVentilation(600, 4.0).regime).toBe('moderate');
  expect(analyzeVentilation(1200, 6.0).regime).toBe('dispersive');
  expect(analyzeVentilation(-10, Number.NaN)).toMatchObject({
    ventilationCoeffM2s: 0,
    pblHeightM: 0,
    windSpeedMs: 0,
    isInversionTrap: true,
  });
});

test('analyzeHourlyCurve handles empty input and selects best/worst windows with tie-break', () => {
  const empty = analyzeHourlyCurve([]);
  expect(empty.bestVentilationWindow).toBeNull();
  expect(empty.worstSmogWindow).toBeNull();
  expect(empty.inversionHoursCount).toBe(0);

  const curve: HourlyMetPoint[] = [
    makeHour(6, 260, 180, 1.5),
    makeHour(7, 260, 190, 2.0),
    makeHour(13, 95, 900, 3.0),
    makeHour(14, 95, 1100, 4.0),
    makeHour(15, 95, 1200, 4.5),
    makeHour(22, 260, 150, 1.0),
    makeHour(23, 260, 140, 1.0),
  ];

  const analysis = analyzeHourlyCurve(curve, 2);
  expect(analysis.inversionHoursCount).toBe(4);
  expect(analysis.bestVentilationWindow?.startIndex).toBe(3);
  expect(analysis.worstSmogWindow?.startIndex).toBe(5);
});
