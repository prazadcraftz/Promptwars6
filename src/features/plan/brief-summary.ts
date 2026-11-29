import type { DualAqiResult, HourlyWindow, VentilationStatus } from '../air-quality/types';
import type { CorridorAnalysis } from '../impact/corridor';
import type { CstrResult } from '../impact/cstr';
import type { HouseholdProfile, StrategyMatch } from './types';

export interface PlanBrief {
  readonly locationName: string;
  readonly timezone: string;
  readonly locale: HouseholdProfile['locale'];
  readonly mode: HouseholdProfile['mode'];
  readonly epaAqi: number;
  readonly epaCategory: string;
  readonly cpcbAqi: number;
  readonly cpcbCategory: string;
  readonly dominantPollutant: string;
  readonly pm25: number;
  readonly pm10: number;
  readonly no2: number;
  readonly o3: number;
  readonly pblHeightM: number;
  readonly windSpeedMs: number;
  readonly ventilationCoeffM2s: number;
  readonly isInversionTrap: boolean;
  readonly bestWindowStartHour: string;
  readonly bestWindowEndHour: string;
  readonly worstWindowStartHour: string;
  readonly worstWindowEndHour: string;
  readonly cstrSteadyStatePm25: number;
  readonly cstrAvoidedDoseUgDay: number;
  readonly cleanestRoutePath: string;
  readonly cleanestDoseUg: number;
  readonly shortestDoseUg: number;
  readonly topStrategyIds: readonly string[];
  readonly topAvoidedDoseUgDay: number;
  readonly topAvoidedCo2eKgWeek: number;
}

export interface BriefInputs {
  readonly locationName: string;
  readonly timezone: string;
  readonly profile: HouseholdProfile;
  readonly dual: DualAqiResult;
  readonly vent: VentilationStatus;
  readonly pm25: number;
  readonly pm10: number;
  readonly no2: number;
  readonly o3: number;
  readonly best: HourlyWindow | null;
  readonly worst: HourlyWindow | null;
  readonly cstr: CstrResult;
  readonly corridor: CorridorAnalysis;
  readonly strategies: readonly StrategyMatch[];
}

function windowHours(win: HourlyWindow | null, fallbackStart: string, fallbackEnd: string): { start: string; end: string } {
  if (win === null) return { start: fallbackStart, end: fallbackEnd };
  return { start: win.startTimestamp.slice(11, 16), end: win.endTimestamp.slice(11, 16) };
}

export function createPlanBrief(input: BriefInputs): PlanBrief {
  const top = input.strategies[0];
  const best = windowHours(input.best, '13:00', '15:00');
  const worst = windowHours(input.worst, '06:00', '08:00');
  return {
    locationName: input.locationName, timezone: input.timezone,
    locale: input.profile.locale, mode: input.profile.mode,
    epaAqi: input.dual.epa.value, epaCategory: input.dual.epa.category,
    cpcbAqi: input.dual.cpcb.value, cpcbCategory: input.dual.cpcb.category,
    dominantPollutant: input.dual.epa.dominantPollutant,
    pm25: input.pm25, pm10: input.pm10, no2: input.no2, o3: input.o3,
    pblHeightM: input.vent.pblHeightM, windSpeedMs: input.vent.windSpeedMs,
    ventilationCoeffM2s: input.vent.ventilationCoeffM2s, isInversionTrap: input.vent.isInversionTrap,
    bestWindowStartHour: best.start, bestWindowEndHour: best.end,
    worstWindowStartHour: worst.start, worstWindowEndHour: worst.end,
    cstrSteadyStatePm25: input.cstr.steadyStatePm25, cstrAvoidedDoseUgDay: input.cstr.avoidedDoseUgDay,
    cleanestRoutePath: input.corridor.cleanestExposureRoute.path.join('->'),
    cleanestDoseUg: input.corridor.cleanestExposureRoute.inhaledDoseUg,
    shortestDoseUg: input.corridor.shortestDistanceRoute.inhaledDoseUg,
    topStrategyIds: input.strategies.slice(0, 4).map((s) => s.id),
    topAvoidedDoseUgDay: top?.avoidedDoseUgDay ?? 0,
    topAvoidedCo2eKgWeek: top?.avoidedCo2eKgWeek ?? 0,
  };
}
