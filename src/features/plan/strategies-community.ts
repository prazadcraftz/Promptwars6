import type { StrategyRule } from './types';

export const COMMUNITY_STRATEGY_RULES: readonly StrategyRule[] = [
  {
    id: 'eliminate_indoor_combustion',
    mode: 'both',
    category: 'alternative',
    costTier: 'zero_cost',
    factorIds: ['akagi_2011_biomass_pm25', 'epa_efh_adult_daily'],
    evaluate: (ctx) => ({
      priorityScore: ctx.profile.cookingFuel === 'biomass' ? 99 : 76,
      avoidedDoseUgDay: ctx.profile.cookingFuel === 'biomass' ? 240 : 48,
      avoidedCo2eKgWeek: ctx.profile.cookingFuel === 'biomass' ? 14.2 : 0.6,
    }),
  },
  {
    id: 'community_school_carpool',
    mode: 'community',
    category: 'alternative',
    costTier: 'zero_cost',
    factorIds: ['defra_2024_carpool_3x', 'defra_2024_car'],
    evaluate: (ctx) => {
      const carpool = ctx.corridor.modes.find((m) => m.mode === 'carpool');
      const deltaKg = Math.max(0.5, carpool?.co2eDeltaVsSoloCarKg ?? 0.5);
      return {
        priorityScore: ctx.profile.mode === 'community' ? 93 : 66,
        avoidedDoseUgDay: Math.round((carpool?.doseDeltaVsSoloCarUg ?? 10) + 12),
        avoidedCo2eKgWeek: Number((deltaKg * 10 * 3).toFixed(1)),
      };
    },
  },
  {
    id: 'community_leaf_composting',
    mode: 'community',
    category: 'alternative',
    costTier: 'zero_cost',
    factorIds: ['akagi_2011_biomass_pm25', 'akagi_2011_biomass_co2'],
    evaluate: (ctx) => ({
      priorityScore: ctx.profile.mode === 'community' ? 95 : 70,
      avoidedDoseUgDay: 85,
      avoidedCo2eKgWeek: 15.8,
    }),
  },
  {
    id: 'rwa_stagger_maintenance',
    mode: 'community',
    category: 'routine',
    costTier: 'zero_cost',
    factorIds: ['epa_efh_adult_daily'],
    evaluate: (ctx) => ({
      priorityScore: ctx.profile.mode === 'community' && ctx.ventilation.isInversionTrap ? 97 : 75,
      avoidedDoseUgDay: 65,
      avoidedCo2eKgWeek: 1.5,
    }),
  },
  {
    id: 'shared_clean_air_room',
    mode: 'community',
    category: 'iaq',
    costTier: 'low_cost',
    factorIds: ['dal_porto_2022_cr_med', 'assumption_n95_realworld'],
    evaluate: (ctx) => ({
      priorityScore: ctx.profile.mode === 'community' ? 91 : 64,
      avoidedDoseUgDay: Math.max(80, ctx.cstr.avoidedDoseUgDay),
      avoidedCo2eKgWeek: 0,
    }),
  },
];
