import type { AqiCategoryKey, PollutantKey } from './types';

export interface Breakpoint {
  readonly cLo: number;
  readonly cHi: number;
  readonly iLo: number;
  readonly iHi: number;
  readonly category: AqiCategoryKey;
}

export type BreakpointTable = readonly [Breakpoint, ...Breakpoint[]];

export function truncateDecimals(value: number, decimals: number): number {
  const safe = Number.isFinite(value) && value > 0 ? value : 0;
  const scale = 10 ** decimals;
  return Math.floor(Number((safe * scale).toFixed(6))) / scale;
}

export const EPA_2024_PM25: BreakpointTable = [
  { cLo: 0.0, cHi: 9.0, iLo: 0, iHi: 50, category: 'good' },
  { cLo: 9.1, cHi: 35.4, iLo: 51, iHi: 100, category: 'moderate' },
  { cLo: 35.5, cHi: 55.4, iLo: 101, iHi: 150, category: 'usg' },
  { cLo: 55.5, cHi: 125.4, iLo: 151, iHi: 200, category: 'unhealthy' },
  { cLo: 125.5, cHi: 225.4, iLo: 201, iHi: 300, category: 'very_unhealthy' },
  { cLo: 225.5, cHi: 325.4, iLo: 301, iHi: 500, category: 'hazardous' },
];

export const EPA_2024_PM10: BreakpointTable = [
  { cLo: 0, cHi: 54, iLo: 0, iHi: 50, category: 'good' },
  { cLo: 55, cHi: 154, iLo: 51, iHi: 100, category: 'moderate' },
  { cLo: 155, cHi: 254, iLo: 101, iHi: 150, category: 'usg' },
  { cLo: 255, cHi: 354, iLo: 151, iHi: 200, category: 'unhealthy' },
  { cLo: 355, cHi: 424, iLo: 201, iHi: 300, category: 'very_unhealthy' },
  { cLo: 425, cHi: 604, iLo: 301, iHi: 500, category: 'hazardous' },
];

export const EPA_2024_NO2_PPB: BreakpointTable = [
  { cLo: 0, cHi: 53, iLo: 0, iHi: 50, category: 'good' },
  { cLo: 54, cHi: 100, iLo: 51, iHi: 100, category: 'moderate' },
  { cLo: 101, cHi: 360, iLo: 101, iHi: 150, category: 'usg' },
  { cLo: 361, cHi: 649, iLo: 151, iHi: 200, category: 'unhealthy' },
  { cLo: 650, cHi: 1249, iLo: 201, iHi: 300, category: 'very_unhealthy' },
  { cLo: 1250, cHi: 2049, iLo: 301, iHi: 500, category: 'hazardous' },
];

export const EPA_2024_O3_PPB: BreakpointTable = [
  { cLo: 0, cHi: 54, iLo: 0, iHi: 50, category: 'good' },
  { cLo: 55, cHi: 70, iLo: 51, iHi: 100, category: 'moderate' },
  { cLo: 71, cHi: 85, iLo: 101, iHi: 150, category: 'usg' },
  { cLo: 86, cHi: 105, iLo: 151, iHi: 200, category: 'unhealthy' },
  { cLo: 106, cHi: 200, iLo: 201, iHi: 300, category: 'very_unhealthy' },
];

export const CPCB_PM25: BreakpointTable = [
  { cLo: 0, cHi: 30, iLo: 0, iHi: 50, category: 'good' },
  { cLo: 30, cHi: 60, iLo: 51, iHi: 100, category: 'satisfactory' },
  { cLo: 60, cHi: 90, iLo: 101, iHi: 200, category: 'moderately_polluted' },
  { cLo: 90, cHi: 120, iLo: 201, iHi: 300, category: 'poor' },
  { cLo: 120, cHi: 250, iLo: 301, iHi: 400, category: 'very_poor' },
  { cLo: 250, cHi: 380, iLo: 401, iHi: 500, category: 'severe' },
];

export const CPCB_PM10: BreakpointTable = [
  { cLo: 0, cHi: 50, iLo: 0, iHi: 50, category: 'good' },
  { cLo: 50, cHi: 100, iLo: 51, iHi: 100, category: 'satisfactory' },
  { cLo: 100, cHi: 250, iLo: 101, iHi: 200, category: 'moderately_polluted' },
  { cLo: 250, cHi: 350, iLo: 201, iHi: 300, category: 'poor' },
  { cLo: 350, cHi: 430, iLo: 301, iHi: 400, category: 'very_poor' },
  { cLo: 430, cHi: 510, iLo: 401, iHi: 500, category: 'severe' },
];

export const CPCB_NO2_UGM3: BreakpointTable = [
  { cLo: 0, cHi: 40, iLo: 0, iHi: 50, category: 'good' },
  { cLo: 40, cHi: 80, iLo: 51, iHi: 100, category: 'satisfactory' },
  { cLo: 80, cHi: 180, iLo: 101, iHi: 200, category: 'moderately_polluted' },
  { cLo: 180, cHi: 280, iLo: 201, iHi: 300, category: 'poor' },
  { cLo: 280, cHi: 400, iLo: 301, iHi: 400, category: 'very_poor' },
  { cLo: 400, cHi: 520, iLo: 401, iHi: 500, category: 'severe' },
];

export const CPCB_O3_UGM3: BreakpointTable = [
  { cLo: 0, cHi: 50, iLo: 0, iHi: 50, category: 'good' },
  { cLo: 50, cHi: 100, iLo: 51, iHi: 100, category: 'satisfactory' },
  { cLo: 100, cHi: 168, iLo: 101, iHi: 200, category: 'moderately_polluted' },
  { cLo: 168, cHi: 208, iLo: 201, iHi: 300, category: 'poor' },
  { cLo: 208, cHi: 748, iLo: 301, iHi: 400, category: 'very_poor' },
  { cLo: 748, cHi: 1000, iLo: 401, iHi: 500, category: 'severe' },
];

export interface PollutantSpec {
  readonly key: PollutantKey;
  readonly table: BreakpointTable;
  readonly convert: (ugm3: number) => number;
}
