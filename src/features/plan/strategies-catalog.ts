import { DAILY_INHALATION_M3 } from '../impact/factors';
import type { StrategyRule } from './types';

export const IAQ_STRATEGY_RULES: readonly StrategyRule[] = [
  {
    id: 'negative_pressure_cooking',
    mode: 'family',
    category: 'iaq',
    costTier: 'zero_cost',
    factorIds: ['assumption_sealing_standard'],
    evaluate: (ctx) => ({
      priorityScore: ctx.profile.cookingFuel === 'biomass' ? 98 : 82,
      avoidedDoseUgDay: Math.round(DAILY_INHALATION_M3[ctx.profile.ageGroup] * 8),
      avoidedCo2eKgWeek: 0,
    }),
  },
  {
    id: 'wet_mop_dust_control',
    mode: 'family',
    category: 'iaq',
    costTier: 'zero_cost',
    factorIds: ['epa_efh_adult_daily'],
    evaluate: (ctx) => ({
      priorityScore: 74 + (ctx.dualAqi.epa.dominantPollutant === 'pm10' ? 14 : 0),
      avoidedDoseUgDay: Math.round(DAILY_INHALATION_M3[ctx.profile.ageGroup] * 3.5),
      avoidedCo2eKgWeek: 0,
    }),
  },
  {
    id: 'zero_cost_draft_seal',
    mode: 'family',
    category: 'iaq',
    costTier: 'zero_cost',
    factorIds: ['assumption_sealing_standard'],
    evaluate: (ctx) => ({
      priorityScore: ctx.profile.sealing === 'leaky' ? 92 : 68,
      avoidedDoseUgDay: Math.round(ctx.cstr.avoidedDoseUgDay * 0.35),
      avoidedCo2eKgWeek: 0,
    }),
  },
  {
    id: 'diy_corsi_rosenthal_box',
    mode: 'family',
    category: 'iaq',
    costTier: 'low_cost',
    factorIds: ['dal_porto_2022_cr_med', 'epa_efh_adult_daily'],
    evaluate: (ctx) => ({
      priorityScore: !ctx.profile.hasPurifier && ctx.profile.budgetTier !== 'zero_cost' ? 94 : 72,
      avoidedDoseUgDay: ctx.cstr.avoidedDoseUgDay,
      avoidedCo2eKgWeek: 0,
    }),
  },
  {
    id: 'bedroom_zone_purifier',
    mode: 'family',
    category: 'iaq',
    costTier: 'equipment',
    factorIds: ['dal_porto_2022_cr_med', 'epa_efh_adult_daily'],
    evaluate: (ctx) => ({
      priorityScore: ctx.profile.hasPurifier ? 96 : 58,
      avoidedDoseUgDay: ctx.cstr.avoidedDoseUgDay,
      avoidedCo2eKgWeek: 0,
    }),
  },
];
