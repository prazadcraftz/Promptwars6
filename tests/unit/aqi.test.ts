import { expect, test } from 'vitest';
import { computeCpcbNaqi, computeDualAqi, computeEpa2024Aqi } from '../../src/features/air-quality/aqi';
import { truncateDecimals } from '../../src/features/air-quality/aqi-breakpoints';

test('truncateDecimals truncates cleanly without IEEE-754 rounding drift', () => {
  expect(truncateDecimals(9.09, 1)).toBe(9.0);
  expect(truncateDecimals(9.1, 1)).toBe(9.1);
  expect(truncateDecimals(35.49, 1)).toBe(35.4);
  expect(truncateDecimals(-5, 1)).toBe(0);
  expect(truncateDecimals(Number.NaN, 1)).toBe(0);
});

test('US EPA 2024 breakpoints enforce 0-9.0 Good cap and all pollutant bands', () => {
  expect(computeEpa2024Aqi({ pm25: 9.04, pm10: 20, no2: 10, o3: 10 })).toMatchObject({
    standard: 'epa_2024',
    value: 50,
    category: 'good',
    dominantPollutant: 'pm25',
  });
  expect(computeEpa2024Aqi({ pm25: 9.1, pm10: 20, no2: 10, o3: 10 })).toMatchObject({
    value: 51,
    category: 'moderate',
  });
  expect(computeEpa2024Aqi({ pm25: 45, pm10: 20, no2: 10, o3: 10 }).category).toBe('usg');
  expect(computeEpa2024Aqi({ pm25: 100, pm10: 20, no2: 10, o3: 10 }).category).toBe('unhealthy');
  expect(computeEpa2024Aqi({ pm25: 200, pm10: 20, no2: 10, o3: 10 }).category).toBe('very_unhealthy');
  expect(computeEpa2024Aqi({ pm25: 400, pm10: 20, no2: 10, o3: 10 }).value).toBeGreaterThan(500);
});

test('dominant pollutant detection picks pm10, no2, or o3 when highest', () => {
  expect(computeEpa2024Aqi({ pm25: 5, pm10: 300, no2: 10, o3: 10 }).dominantPollutant).toBe('pm10');
  expect(computeEpa2024Aqi({ pm25: 5, pm10: 10, no2: 400, o3: 10 }).dominantPollutant).toBe('no2');
  expect(computeEpa2024Aqi({ pm25: 5, pm10: 10, no2: 10, o3: 200 }).dominantPollutant).toBe('o3');
});

test('India CPCB NAQI covers all 6 categories and dual toggle computes both', () => {
  expect(computeCpcbNaqi({ pm25: 30, pm10: 20, no2: 10, o3: 10 }).category).toBe('good');
  expect(computeCpcbNaqi({ pm25: 55, pm10: 20, no2: 10, o3: 10 }).category).toBe('satisfactory');
  expect(computeCpcbNaqi({ pm25: 80, pm10: 20, no2: 10, o3: 10 }).category).toBe('moderately_polluted');
  expect(computeCpcbNaqi({ pm25: 110, pm10: 20, no2: 10, o3: 10 }).category).toBe('poor');
  expect(computeCpcbNaqi({ pm25: 200, pm10: 20, no2: 10, o3: 10 }).category).toBe('very_poor');
  expect(computeCpcbNaqi({ pm25: 350, pm10: 20, no2: 10, o3: 10 }).category).toBe('severe');

  const dual = computeDualAqi({ pm25: 110, pm10: 150, no2: 60, o3: 40 });
  expect(dual.epa.standard).toBe('epa_2024');
  expect(dual.cpcb.standard).toBe('cpcb_naqi');
  expect(dual.cpcb.value).toBeGreaterThan(dual.epa.value);
});
