import { expect, test } from 'vitest';
import type { SectorReading } from '../../src/features/air-quality/types';
import { analyzeCorridors } from '../../src/features/impact/corridor';
import { solveSectorRoute } from '../../src/features/impact/dijkstra';
import { TRANSPORT_MODES } from '../../src/features/impact/transport-factors';

function buildHotspotReadings(): readonly SectorReading[] {
  return [
    { sector: 'west', lat: 28.6, lon: 77.1, pm25: 110, pm10: 150, no2: 30, o3: 20, epaAqi: 185, cpcbAqi: 267 },
    { sector: 'center', lat: 28.6, lon: 77.2, pm25: 380, pm10: 420, no2: 80, o3: 20, epaAqi: 500, cpcbAqi: 500 },
    { sector: 'east', lat: 28.6, lon: 77.3, pm25: 120, pm10: 160, no2: 35, o3: 20, epaAqi: 194, cpcbAqi: 300 },
    { sector: 'north', lat: 28.65, lon: 77.2, pm25: 75, pm10: 100, no2: 20, o3: 25, epaAqi: 164, cpcbAqi: 150 },
    { sector: 'south', lat: 28.55, lon: 77.2, pm25: 300, pm10: 360, no2: 70, o3: 20, epaAqi: 425, cpcbAqi: 438 },
  ];
}

test('Dijkstra detours around polluted center hotspot via cleaner north corridor', () => {
  const analysis = analyzeCorridors(buildHotspotReadings(), 'west', 'east', 1);
  expect(analysis.shortestDistanceRoute.path).toEqual(['west', 'center', 'east']);
  expect(analysis.shortestDistanceRoute.distanceKm).toBe(10);
  expect(analysis.cleanestExposureRoute.path).toEqual(['west', 'north', 'east']);
  expect(analysis.cleanestExposureRoute.inhaledDoseUg).toBeLessThan(
    analysis.shortestDistanceRoute.inhaledDoseUg,
  );

  const metro = analysis.modes.find((m) => m.mode === 'metro');
  expect(metro?.co2eDeltaVsSoloCarKg).toBeGreaterThan(0);

  const withDefaults = analyzeCorridors(buildHotspotReadings());
  expect(withDefaults.origin).toBe('west');
  expect(withDefaults.destination).toBe('east');
});

test('solveSectorRoute handles origin === destination and disconnected edges', () => {
  const sectors = { center: 100, north: 100, south: 100, east: 100, west: 100 };
  const same = solveSectorRoute('center', 'center', sectors, TRANSPORT_MODES.metro, false);
  expect(same.path).toEqual(['center']);
  expect(same.distanceKm).toBe(0);

  const disconnected = solveSectorRoute('west', 'east', sectors, TRANSPORT_MODES.metro, false, [
    { from: 'west', to: 'north', distanceKm: 5 },
  ]);
  expect(disconnected.path).toEqual(['west']);
  expect(disconnected.distanceKm).toBe(0);
});
