export type AqiStandard = 'epa_2024' | 'cpcb_naqi';

export type PollutantKey = 'pm25' | 'pm10' | 'no2' | 'o3';

export type SectorId = 'center' | 'north' | 'south' | 'east' | 'west';

export type AqiCategoryKey =
  | 'good'
  | 'moderate'
  | 'usg'
  | 'unhealthy'
  | 'very_unhealthy'
  | 'hazardous'
  | 'satisfactory'
  | 'moderately_polluted'
  | 'poor'
  | 'very_poor'
  | 'severe';

export interface PollutantSnapshot {
  readonly pm25: number;
  readonly pm10: number;
  readonly no2: number;
  readonly o3: number;
}

export interface AqiResult {
  readonly standard: AqiStandard;
  readonly value: number;
  readonly category: AqiCategoryKey;
  readonly dominantPollutant: PollutantKey;
  readonly subIndices: Readonly<Record<PollutantKey, number>>;
}

export interface DualAqiResult {
  readonly epa: AqiResult;
  readonly cpcb: AqiResult;
}

export type DispersionRegime = 'trapped' | 'stagnant' | 'moderate' | 'dispersive';

export interface VentilationStatus {
  readonly ventilationCoeffM2s: number;
  readonly pblHeightM: number;
  readonly windSpeedMs: number;
  readonly isInversionTrap: boolean;
  readonly regime: DispersionRegime;
}

export interface HourlyMetPoint extends PollutantSnapshot {
  readonly timestamp: string;
  readonly pblHeightM: number;
  readonly windSpeedMs: number;
  readonly windDirectionDeg: number;
  readonly tempC: number;
  readonly rhPct: number;
}

export interface HourlyWindow {
  readonly startIndex: number;
  readonly endIndex: number;
  readonly startTimestamp: string;
  readonly endTimestamp: string;
  readonly meanPm25: number;
  readonly meanVcM2s: number;
}

export interface SectorReading extends PollutantSnapshot {
  readonly sector: SectorId;
  readonly lat: number;
  readonly lon: number;
  readonly epaAqi: number;
  readonly cpcbAqi: number;
}

export interface GeoLocation {
  readonly name: string;
  readonly country: string;
  readonly admin1: string;
  readonly lat: number;
  readonly lon: number;
  readonly timezone: string;
}

export interface AirQualitySnapshot {
  readonly locationName: string;
  readonly lat: number;
  readonly lon: number;
  readonly timezone: string;
  readonly utcOffsetSeconds: number;
  readonly fetchedAtIso: string;
  readonly providerName: string;
  readonly isOfflineFallback: boolean;
  readonly sectors: readonly SectorReading[];
  readonly hourly: readonly HourlyMetPoint[];
}
