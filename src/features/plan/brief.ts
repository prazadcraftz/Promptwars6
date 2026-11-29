import { computeDualAqi } from '../air-quality/aqi';
import type { AirQualitySnapshot, DualAqiResult, HourlyWindow, SectorId, SectorReading, VentilationStatus } from '../air-quality/types';
import { analyzeHourlyCurve, analyzeVentilation, type EnrichedHour } from '../air-quality/ventilation';
import { analyzeCorridors, type CorridorAnalysis } from '../impact/corridor';
import { simulateCstrIaq, type CstrResult } from '../impact/cstr';
import { CR_BOX_CADR_M3H, PUBLISHED_FACTORS, type CitedFactor } from '../impact/factors';
import { TRANSPORT_FACTORS } from '../impact/transport-factors';
import { createPlanBrief, type PlanBrief } from './brief-summary';
import { buildWindowReminder, type CalendarReminder } from './calendar';
import { rankStrategies } from './strategies';
import type { CookingFuel, HouseholdProfile, StrategyMatch } from './types';

export type { PlanBrief };

export interface DeterministicPlan {
  readonly snapshot: AirQualitySnapshot;
  readonly currentDualAqi: DualAqiResult;
  readonly currentVentilation: VentilationStatus;
  readonly hourly: readonly EnrichedHour[];
  readonly inversionHoursCount: number;
  readonly bestWindow: HourlyWindow | null;
  readonly worstWindow: HourlyWindow | null;
  readonly sectors: readonly SectorReading[];
  readonly cstr: CstrResult;
  readonly corridor: CorridorAnalysis;
  readonly strategies: readonly StrategyMatch[];
  readonly calendar: CalendarReminder;
  readonly factors: readonly CitedFactor[];
  readonly brief: PlanBrief;
}

const COOKING_SOURCE_UGH: Readonly<Record<CookingFuel, number>> = { biomass: 3500, lpg: 600, induction: 120 };
const FALLBACK_CENTER: SectorReading = { sector: 'center', lat: 0, lon: 0, pm25: 50, pm10: 80, no2: 30, o3: 30, epaAqi: 137, cpcbAqi: 83 };

function defaultCadrForProfile(profile: HouseholdProfile): number {
  if (profile.hasPurifier) return CR_BOX_CADR_M3H.medium;
  return profile.budgetTier === 'zero_cost' ? 0 : CR_BOX_CADR_M3H.low;
}

function buildCalendarForPlan(best: HourlyWindow | null, snapshot: AirQualitySnapshot, centerPm25: number): CalendarReminder {
  const pmLabel = String(best?.meanPm25 ?? centerPm25);
  return buildWindowReminder({
    windowStartIso: best?.startTimestamp ?? snapshot.fetchedAtIso,
    windowEndIso: best?.endTimestamp ?? snapshot.fetchedAtIso,
    nowIso: snapshot.fetchedAtIso,
    utcOffsetSeconds: snapshot.utcOffsetSeconds,
    locationName: snapshot.locationName,
    summary: `Clean ventilation window (${snapshot.locationName})`,
    description: `Best forecast dispersion window (mean PM2.5 ${pmLabel} ug/m3, ${snapshot.timezone}).`,
  });
}

function runCstrForProfile(outdoorPm25: number, profile: HouseholdProfile): CstrResult {
  return simulateCstrIaq({
    outdoorPm25,
    initialIndoorPm25: outdoorPm25,
    roomVolumeM3: profile.roomVolumeM3,
    cadrM3h: defaultCadrForProfile(profile),
    sealing: profile.sealing,
    indoorSourceUgPerHour: COOKING_SOURCE_UGH[profile.cookingFuel],
    durationHours: 8,
    ageGroup: profile.ageGroup,
  });
}

export function computeDeterministicPlan(
  snapshot: AirQualitySnapshot,
  profile: HouseholdProfile,
  originSector: SectorId = 'west',
  destinationSector: SectorId = 'east',
): DeterministicPlan {
  const center = snapshot.sectors[0] ?? FALLBACK_CENTER;
  const currentDualAqi = computeDualAqi(center);
  const curve = analyzeHourlyCurve(snapshot.hourly, 2);
  const currentVentilation = curve.hours[0]?.ventilation ?? analyzeVentilation(350, 2.0);
  const cstr = runCstrForProfile(center.pm25, profile);
  const corridor = analyzeCorridors(snapshot.sectors, originSector, destinationSector, 1);
  const strategies = rankStrategies({
    profile,
    dualAqi: currentDualAqi,
    ventilation: currentVentilation,
    bestWindow: curve.bestVentilationWindow,
    worstWindow: curve.worstSmogWindow,
    cstr,
    corridor,
  });
  const calendar = buildCalendarForPlan(curve.bestVentilationWindow, snapshot, center.pm25);
  const brief = createPlanBrief({
    locationName: snapshot.locationName, timezone: snapshot.timezone, profile, dual: currentDualAqi, vent: currentVentilation,
    pm25: center.pm25, pm10: center.pm10, no2: center.no2, o3: center.o3,
    best: curve.bestVentilationWindow, worst: curve.worstSmogWindow, cstr, corridor, strategies,
  });
  return {
    snapshot, currentDualAqi, currentVentilation, hourly: curve.hours,
    inversionHoursCount: curve.inversionHoursCount, bestWindow: curve.bestVentilationWindow,
    worstWindow: curve.worstSmogWindow, sectors: snapshot.sectors, cstr, corridor,
    strategies, calendar, factors: [...Object.values(PUBLISHED_FACTORS), ...Object.values(TRANSPORT_FACTORS)], brief,
  };
}
