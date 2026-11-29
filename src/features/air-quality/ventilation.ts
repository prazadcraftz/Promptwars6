import { computeDualAqi } from './aqi';
import type { DispersionRegime, DualAqiResult, HourlyMetPoint, HourlyWindow, VentilationStatus } from './types';

export const INVERSION_VC_THRESHOLD_M2S = 1500;
export const INVERSION_PBL_THRESHOLD_M = 300;
export const DISPERSIVE_VC_THRESHOLD_M2S = 6000;

export interface EnrichedHour extends HourlyMetPoint {
  readonly dualAqi: DualAqiResult;
  readonly ventilation: VentilationStatus;
}

export interface HourlyAnalysis {
  readonly hours: readonly EnrichedHour[];
  readonly inversionHoursCount: number;
  readonly bestVentilationWindow: HourlyWindow | null;
  readonly worstSmogWindow: HourlyWindow | null;
}

function classifyRegime(vc: number, pblHeightM: number): DispersionRegime {
  if (vc < INVERSION_VC_THRESHOLD_M2S && pblHeightM < INVERSION_PBL_THRESHOLD_M) return 'trapped';
  if (vc < INVERSION_VC_THRESHOLD_M2S || pblHeightM < INVERSION_PBL_THRESHOLD_M) return 'stagnant';
  if (vc < DISPERSIVE_VC_THRESHOLD_M2S) return 'moderate';
  return 'dispersive';
}

export function analyzeVentilation(pblHeightM: number, windSpeedMs: number): VentilationStatus {
  const safePbl = Number.isFinite(pblHeightM) && pblHeightM > 0 ? pblHeightM : 0;
  const safeWind = Number.isFinite(windSpeedMs) && windSpeedMs > 0 ? windSpeedMs : 0;
  const vc = Math.round(safePbl * safeWind);
  const regime = classifyRegime(vc, safePbl);
  return {
    ventilationCoeffM2s: vc,
    pblHeightM: Math.round(safePbl),
    windSpeedMs: Number(safeWind.toFixed(2)),
    isInversionTrap: regime === 'trapped',
    regime,
  };
}

function buildWindow(hours: readonly EnrichedHour[], start: number, size: number): HourlyWindow {
  const slice = hours.slice(start, start + size);
  const startTimestamp = slice.reduce((acc, h, idx) => (idx === 0 ? h.timestamp : acc), '');
  const endTimestamp = slice.reduce((_, h) => h.timestamp, '');
  const meanPm25 = slice.reduce((acc, h) => acc + h.pm25, 0) / slice.length;
  const meanVc = slice.reduce((acc, h) => acc + h.ventilation.ventilationCoeffM2s, 0) / slice.length;
  return {
    startIndex: start,
    endIndex: start + slice.length - 1,
    startTimestamp,
    endTimestamp,
    meanPm25: Number(meanPm25.toFixed(1)),
    meanVcM2s: Math.round(meanVc),
  };
}

function isBetterWindow(cand: HourlyWindow, best: HourlyWindow): boolean {
  if (cand.meanPm25 !== best.meanPm25) return cand.meanPm25 < best.meanPm25;
  return cand.meanVcM2s > best.meanVcM2s;
}

function isWorseWindow(cand: HourlyWindow, worst: HourlyWindow): boolean {
  if (cand.meanPm25 !== worst.meanPm25) return cand.meanPm25 > worst.meanPm25;
  return cand.meanVcM2s < worst.meanVcM2s;
}

function pickExtremeWindows(
  hours: readonly EnrichedHour[],
  windowHours: number,
): { best: HourlyWindow | null; worst: HourlyWindow | null } {
  if (hours.length === 0) return { best: null, worst: null };
  const span = Math.max(1, Math.min(windowHours, hours.length));
  let best = buildWindow(hours, 0, span);
  let worst = best;
  for (let i = 1; i <= hours.length - span; i += 1) {
    const candidate = buildWindow(hours, i, span);
    if (isBetterWindow(candidate, best)) best = candidate;
    if (isWorseWindow(candidate, worst)) worst = candidate;
  }
  return { best, worst };
}

export function analyzeHourlyCurve(points: readonly HourlyMetPoint[], windowHours = 2): HourlyAnalysis {
  const hours: EnrichedHour[] = points.map((pt) => ({
    ...pt,
    dualAqi: computeDualAqi(pt),
    ventilation: analyzeVentilation(pt.pblHeightM, pt.windSpeedMs),
  }));
  const inversionHoursCount = hours.filter((h) => h.ventilation.isInversionTrap).length;
  const { best, worst } = pickExtremeWindows(hours, windowHours);
  return { hours, inversionHoursCount, bestVentilationWindow: best, worstSmogWindow: worst };
}
