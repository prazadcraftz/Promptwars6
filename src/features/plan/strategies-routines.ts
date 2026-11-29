import { MASK_PENETRATION } from '../impact/factors';
import type { StrategyContext, StrategyRule } from './types';

function windowShiftDose(ctx: StrategyContext): number {
  const best = ctx.bestWindow?.meanPm25 ?? ctx.cstr.steadyStatePm25;
  const worst = ctx.worstWindow?.meanPm25 ?? best;
  return Math.round(Math.max(0, worst - best) * 0.9);
}

function maskTransitDose(ctx: StrategyContext): number {
  const outdoor = ctx.worstWindow?.meanPm25 ?? ctx.cstr.baselineFinalPm25;
  return Math.round(outdoor * (1 - MASK_PENETRATION.n95_fit) * 0.9);
}

function sensitiveBoost(ctx: StrategyContext): number {
  return ctx.profile.hasSensitiveMember ? 15 : 0;
}

export const ROUTINE_STRATEGY_RULES: readonly StrategyRule[] = [
  {
    id: 'shift_to_ventilation_window',
    mode: 'both',
    category: 'routine',
    costTier: 'zero_cost',
    factorIds: ['epa_efh_adult_daily'],
    evaluate: (ctx) => ({
      priorityScore: 90 + (ctx.ventilation.isInversionTrap ? 10 : 0) + sensitiveBoost(ctx),
      avoidedDoseUgDay: windowShiftDose(ctx),
      avoidedCo2eKgWeek: 0,
    }),
  },
  {
    id: 'batch_cold_start_errands',
    mode: 'family',
    category: 'routine',
    costTier: 'zero_cost',
    factorIds: ['defra_2024_car'],
    evaluate: (ctx) => ({
      priorityScore: ctx.profile.commuteMode === 'solo_car' ? 86 : 60,
      avoidedDoseUgDay: 12,
      avoidedCo2eKgWeek: ctx.profile.commuteMode === 'solo_car' ? 3.4 : 0.8,
    }),
  },
  {
    id: 'upwind_corridor_swap',
    mode: 'family',
    category: 'routine',
    costTier: 'zero_cost',
    factorIds: ['defra_regional_metro', 'defra_2024_car'],
    evaluate: (ctx) => {
      const metro = ctx.corridor.modes.find((m) => m.mode === 'metro');
      return {
        priorityScore: 84 + (ctx.dualAqi.epa.value > 150 ? 10 : 0),
        avoidedDoseUgDay: Math.max(0, Math.round(metro?.doseDeltaVsSoloCarUg ?? 0)),
        avoidedCo2eKgWeek: Math.max(0, Number(((metro?.co2eDeltaVsSoloCarKg ?? 0) * 10).toFixed(1))),
      };
    },
  },
  {
    id: 'school_pickup_n95_fit',
    mode: 'family',
    category: 'routine',
    costTier: 'low_cost',
    factorIds: ['assumption_n95_realworld', 'epa_efh_adult_daily'],
    evaluate: (ctx) => ({
      priorityScore: 80 + sensitiveBoost(ctx),
      avoidedDoseUgDay: maskTransitDose(ctx),
      avoidedCo2eKgWeek: 0,
    }),
  },
];
