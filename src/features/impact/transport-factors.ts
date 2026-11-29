import type { CitedFactor } from './factors';

export type TransportMode = 'solo_car' | 'carpool' | 'bus' | 'metro' | 'walk_n95' | 'cycle_n95';

export interface ModeSpec {
  readonly mode: TransportMode;
  readonly speedKmh: number;
  readonly inhalationM3h: number;
  readonly cabinPenetration: number;
  readonly co2eKgPerKm: number;
  readonly tailpipePm25GPerKm: number;
  readonly factorId: string;
}

export const TRANSPORT_MODES: Readonly<Record<TransportMode, ModeSpec>> = {
  solo_car: {
    mode: 'solo_car',
    speedKmh: 22,
    inhalationM3h: 0.55,
    cabinPenetration: 0.55,
    co2eKgPerKm: 0.17,
    tailpipePm25GPerKm: 0.025,
    factorId: 'defra_2024_car',
  },
  carpool: {
    mode: 'carpool',
    speedKmh: 22,
    inhalationM3h: 0.55,
    cabinPenetration: 0.55,
    co2eKgPerKm: 0.057,
    tailpipePm25GPerKm: 0.008,
    factorId: 'defra_2024_carpool_3x',
  },
  bus: {
    mode: 'bus',
    speedKmh: 16,
    inhalationM3h: 0.6,
    cabinPenetration: 0.7,
    co2eKgPerKm: 0.097,
    tailpipePm25GPerKm: 0.006,
    factorId: 'defra_2024_bus',
  },
  metro: {
    mode: 'metro',
    speedKmh: 34,
    inhalationM3h: 0.55,
    cabinPenetration: 0.35,
    co2eKgPerKm: 0.035,
    tailpipePm25GPerKm: 0,
    factorId: 'defra_regional_metro',
  },
  walk_n95: {
    mode: 'walk_n95',
    speedKmh: 4.8,
    inhalationM3h: 0.9,
    cabinPenetration: 0.1,
    co2eKgPerKm: 0,
    tailpipePm25GPerKm: 0,
    factorId: 'epa_efh_walk_n95',
  },
  cycle_n95: {
    mode: 'cycle_n95',
    speedKmh: 15,
    inhalationM3h: 1.8,
    cabinPenetration: 0.1,
    co2eKgPerKm: 0,
    tailpipePm25GPerKm: 0,
    factorId: 'epa_efh_cycle_n95',
  },
};

export const TRANSPORT_FACTORS: Readonly<Record<string, CitedFactor>> = {
  defra_2024_car: {
    id: 'defra_2024_car',
    value: 0.17,
    unit: 'kg CO2e/km',
    provenance: 'published',
    source: 'UK DESNZ / DEFRA 2024 GHG Conversion Factors',
    note: 'Average passenger car (~0.170 kg CO2e/km); cold-start <5km adds PM penalty',
  },
  defra_2024_bus: {
    id: 'defra_2024_bus',
    value: 0.097,
    unit: 'kg CO2e/km',
    provenance: 'published',
    source: 'UK DESNZ / DEFRA 2024 GHG Conversion Factors',
    note: 'Average local urban bus per passenger-km',
  },
  defra_regional_metro: {
    id: 'defra_regional_metro',
    value: 0.035,
    unit: 'kg CO2e/km',
    provenance: 'published',
    source: 'DEFRA Light Rail & Tram / Regional Grid Blend',
    note: 'Electric urban rail per passenger-km with zero street-level tailpipe PM',
  },
  defra_2024_carpool_3x: {
    id: 'defra_2024_carpool_3x',
    value: 0.057,
    unit: 'kg CO2e/km',
    provenance: 'assumption',
    source: 'Derived from DEFRA 2024 average car ÷ 3 riders',
    note: 'Assumes 3-family school/commute carpool sharing one vehicle',
  },
};
