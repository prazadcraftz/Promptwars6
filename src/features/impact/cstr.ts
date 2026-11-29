import { DAILY_INHALATION_M3, SEALING_PARAMS, type AgeGroup, type SealingLevel } from './factors';

export interface CstrInput {
  readonly outdoorPm25: number;
  readonly initialIndoorPm25: number;
  readonly roomVolumeM3: number;
  readonly cadrM3h: number;
  readonly sealing: SealingLevel;
  readonly indoorSourceUgPerHour?: number;
  readonly durationHours: number;
  readonly ageGroup?: AgeGroup;
}

export interface CstrTimePoint {
  readonly hour: number;
  readonly indoorPm25: number;
  readonly baselinePm25: number;
}

export interface CstrResult {
  readonly steadyStatePm25: number;
  readonly finalIndoorPm25: number;
  readonly decayRatePerHour: number;
  readonly baselineSteadyStatePm25: number;
  readonly baselineFinalPm25: number;
  readonly avoidedPm25Avg: number;
  readonly avoidedDoseUgDay: number;
  readonly series: readonly CstrTimePoint[];
}

function clampPositive(value: number, fallback: number): number {
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

function solveCstrAtHour(
  outdoor: number,
  initial: number,
  volume: number,
  cadr: number,
  sealing: SealingLevel,
  sourceUgH: number,
  tHours: number,
): { steadyState: number; valueAtT: number; totalDecayRate: number } {
  const params = SEALING_PARAMS[sealing];
  const kNat = params.kAchPerHour + params.kDepPerHour;
  const kTotal = kNat + cadr / volume;
  const steadyState = (params.penetration * params.kAchPerHour * outdoor + sourceUgH / volume) / kTotal;
  const valueAtT = steadyState + (initial - steadyState) * Math.exp(-kTotal * tHours);
  return { steadyState, valueAtT, totalDecayRate: kTotal };
}

function integrateMeanCstr(
  steadyState: number,
  initial: number,
  kTotal: number,
  durationHours: number,
): number {
  if (durationHours <= 0) return initial;
  const expTerm = (1 - Math.exp(-kTotal * durationHours)) / (kTotal * durationHours);
  return steadyState + (initial - steadyState) * expTerm;
}

export function simulateCstrIaq(input: CstrInput): CstrResult {
  const outdoor = clampPositive(input.outdoorPm25, 0);
  const initial = clampPositive(input.initialIndoorPm25, outdoor);
  const volume = Math.max(10, clampPositive(input.roomVolumeM3, 45));
  const cadr = clampPositive(input.cadrM3h, 0);
  const sourceUgH = clampPositive(input.indoorSourceUgPerHour ?? 0, 0);
  const duration = Math.min(24, clampPositive(input.durationHours, 8));
  const dailyAirM3 = DAILY_INHALATION_M3[input.ageGroup ?? 'adult'];

  const mitigated = solveCstrAtHour(outdoor, initial, volume, cadr, input.sealing, sourceUgH, duration);
  const baseline = solveCstrAtHour(outdoor, initial, volume, 0, 'leaky', sourceUgH, duration);

  const mitMean = integrateMeanCstr(mitigated.steadyState, initial, mitigated.totalDecayRate, duration);
  const baseMean = integrateMeanCstr(baseline.steadyState, initial, baseline.totalDecayRate, duration);
  const avoidedAvg = Math.max(0, baseMean - mitMean);
  const avoidedDoseUgDay = Math.round(avoidedAvg * dailyAirM3);

  const stepCount = Math.max(1, Math.round(duration));
  const series: CstrTimePoint[] = [];
  for (let h = 0; h <= stepCount; h += 1) {
    const m = solveCstrAtHour(outdoor, initial, volume, cadr, input.sealing, sourceUgH, h);
    const b = solveCstrAtHour(outdoor, initial, volume, 0, 'leaky', sourceUgH, h);
    series.push({ hour: h, indoorPm25: Number(m.valueAtT.toFixed(1)), baselinePm25: Number(b.valueAtT.toFixed(1)) });
  }

  return {
    steadyStatePm25: Number(mitigated.steadyState.toFixed(1)),
    finalIndoorPm25: Number(mitigated.valueAtT.toFixed(1)),
    decayRatePerHour: Number(mitigated.totalDecayRate.toFixed(2)),
    baselineSteadyStatePm25: Number(baseline.steadyState.toFixed(1)),
    baselineFinalPm25: Number(baseline.valueAtT.toFixed(1)),
    avoidedPm25Avg: Number(avoidedAvg.toFixed(1)),
    avoidedDoseUgDay,
    series,
  };
}
