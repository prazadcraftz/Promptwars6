import type { SectorId, SectorReading } from '../air-quality/types';
import { solveSectorRoute, type RouteSummary } from './dijkstra';
import { TRANSPORT_MODES, type TransportMode } from './transport-factors';

export type { RouteSummary };

export interface ModeCorridorComparison {
  readonly mode: TransportMode;
  readonly cleanestRoute: RouteSummary;
  readonly co2eKg: number;
  readonly tailpipePm25G: number;
  readonly doseDeltaVsSoloCarUg: number;
  readonly co2eDeltaVsSoloCarKg: number;
}

export interface CorridorAnalysis {
  readonly origin: SectorId;
  readonly destination: SectorId;
  readonly shortestDistanceRoute: RouteSummary;
  readonly cleanestExposureRoute: RouteSummary;
  readonly modes: readonly ModeCorridorComparison[];
}

const MODE_LIST: readonly TransportMode[] = ['solo_car', 'carpool', 'bus', 'metro', 'walk_n95', 'cycle_n95'];

function scaleRoute(route: RouteSummary, scale: number): RouteSummary {
  return {
    path: route.path,
    distanceKm: Number((route.distanceKm * scale).toFixed(2)),
    durationMin: Math.round(route.durationMin * scale),
    inhaledDoseUg: Number((route.inhaledDoseUg * scale).toFixed(1)),
  };
}

export function analyzeCorridors(
  readings: readonly SectorReading[],
  origin: SectorId = 'west',
  destination: SectorId = 'east',
  tripScale = 1,
): CorridorAnalysis {
  const pmBySector: Record<SectorId, number> = { center: 100, north: 100, south: 100, east: 100, west: 100 };
  for (const reading of readings) {
    pmBySector[reading.sector] = reading.pm25;
  }
  const scale = Math.max(0.2, Math.min(5, tripScale));
  const shortestDistanceRoute = scaleRoute(solveSectorRoute(origin, destination, pmBySector, TRANSPORT_MODES.walk_n95, true), scale);
  const cleanestExposureRoute = scaleRoute(solveSectorRoute(origin, destination, pmBySector, TRANSPORT_MODES.walk_n95, false), scale);

  const carBaseline = scaleRoute(solveSectorRoute(origin, destination, pmBySector, TRANSPORT_MODES.solo_car, false), scale);
  const carCo2 = Number((carBaseline.distanceKm * TRANSPORT_MODES.solo_car.co2eKgPerKm).toFixed(2));

  const modes: ModeCorridorComparison[] = MODE_LIST.map((modeKey) => {
    const spec = TRANSPORT_MODES[modeKey];
    const cleanestRoute = scaleRoute(solveSectorRoute(origin, destination, pmBySector, spec, false), scale);
    const co2eKg = Number((cleanestRoute.distanceKm * spec.co2eKgPerKm).toFixed(2));
    return {
      mode: modeKey,
      cleanestRoute,
      co2eKg,
      tailpipePm25G: Number((cleanestRoute.distanceKm * spec.tailpipePm25GPerKm).toFixed(3)),
      doseDeltaVsSoloCarUg: Number((carBaseline.inhaledDoseUg - cleanestRoute.inhaledDoseUg).toFixed(1)),
      co2eDeltaVsSoloCarKg: Number((carCo2 - co2eKg).toFixed(2)),
    };
  });

  return { origin, destination, shortestDistanceRoute, cleanestExposureRoute, modes };
}
