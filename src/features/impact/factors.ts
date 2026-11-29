export type FactorProvenance = 'published' | 'assumption';

export interface CitedFactor {
  readonly id: string;
  readonly value: number;
  readonly unit: string;
  readonly provenance: FactorProvenance;
  readonly source: string;
  readonly note: string;
}

export type SealingLevel = 'leaky' | 'standard' | 'weatherstripped';
export type MaskType = 'none' | 'surgical' | 'n95_fit';
export type AgeGroup = 'infant' | 'child' | 'adult' | 'senior';

export interface SealingParams {
  readonly penetration: number;
  readonly kAchPerHour: number;
  readonly kDepPerHour: number;
}

export const SEALING_PARAMS: Readonly<Record<SealingLevel, SealingParams>> = {
  leaky: { penetration: 0.85, kAchPerHour: 1.2, kDepPerHour: 0.3 },
  standard: { penetration: 0.72, kAchPerHour: 0.65, kDepPerHour: 0.3 },
  weatherstripped: { penetration: 0.55, kAchPerHour: 0.3, kDepPerHour: 0.3 },
};

export const MASK_PENETRATION: Readonly<Record<MaskType, number>> = {
  none: 1.0,
  surgical: 0.65,
  n95_fit: 0.1,
};

export const DAILY_INHALATION_M3: Readonly<Record<AgeGroup, number>> = {
  infant: 5.0,
  child: 11.0,
  adult: 15.2,
  senior: 14.0,
};

export const CR_BOX_CADR_M3H = {
  low: 400,
  medium: 620,
  high: 850,
} as const;

export const PUBLISHED_FACTORS: Readonly<Record<string, CitedFactor>> = {
  epa_efh_adult_daily: {
    id: 'epa_efh_adult_daily',
    value: 15.2,
    unit: 'm3/day',
    provenance: 'published',
    source: 'US EPA Exposure Factors Handbook (EFH, 2011/2017)',
    note: 'Mean long-term adult inhalation rate (~15.2 m3/day)',
  },
  dal_porto_2022_cr_med: {
    id: 'dal_porto_2022_cr_med',
    value: 620,
    unit: 'm3/h',
    provenance: 'published',
    source: 'Dal Porto et al. (2022), Aerosol Sci. Technol.',
    note: 'Corsi-Rosenthal MERV-13 DIY box CADR at medium fan speed',
  },
  akagi_2011_biomass_pm25: {
    id: 'akagi_2011_biomass_pm25',
    value: 10.0,
    unit: 'g/kg',
    provenance: 'published',
    source: 'Akagi et al. (2011), Atmos. Chem. Phys.',
    note: 'Open crop/urban leaf residue burning PM2.5 emission factor',
  },
  akagi_2011_biomass_co2: {
    id: 'akagi_2011_biomass_co2',
    value: 1580,
    unit: 'g/kg',
    provenance: 'published',
    source: 'Akagi et al. (2011), Atmos. Chem. Phys.',
    note: 'Open biomass burning CO2 emission factor per kg dry fuel',
  },
  assumption_sealing_standard: {
    id: 'assumption_sealing_standard',
    value: 0.72,
    unit: 'penetration',
    provenance: 'assumption',
    source: 'Engineering envelope assumption (ASHRAE residential range)',
    note: 'Standard urban apartment penetration p=0.72, k_ach=0.65/h, k_dep=0.30/h',
  },
  assumption_n95_realworld: {
    id: 'assumption_n95_realworld',
    value: 0.1,
    unit: 'penetration',
    provenance: 'assumption',
    source: 'Conservative real-world fit assumption (90% reduction)',
    note: 'Accounts for minor facial seal leakage vs 95% lab filter efficiency',
  },
};
