import { IAQ_STRATEGY_RULES } from './strategies-catalog';
import { COMMUNITY_STRATEGY_RULES } from './strategies-community';
import { ROUTINE_STRATEGY_RULES } from './strategies-routines';
import type { StrategyContext, StrategyMatch, StrategyRule } from './types';

const ALL_STRATEGIES: readonly StrategyRule[] = [
  ...ROUTINE_STRATEGY_RULES,
  ...IAQ_STRATEGY_RULES,
  ...COMMUNITY_STRATEGY_RULES,
];

function matchesBudget(ruleTier: StrategyRule['costTier'], budget: StrategyContext['profile']['budgetTier']): boolean {
  if (budget === 'equipment') return true;
  if (budget === 'low_cost') return ruleTier !== 'equipment';
  return ruleTier === 'zero_cost';
}

function matchesMode(ruleMode: StrategyRule['mode'], userMode: StrategyContext['profile']['mode']): boolean {
  return ruleMode === 'both' || ruleMode === userMode;
}

export function rankStrategies(ctx: StrategyContext): readonly StrategyMatch[] {
  const scored: StrategyMatch[] = ALL_STRATEGIES.map((rule) => {
    const metrics = rule.evaluate(ctx);
    const modeBonus = matchesMode(rule.mode, ctx.profile.mode) ? 10 : -20;
    const budgetBonus = matchesBudget(rule.costTier, ctx.profile.budgetTier) ? 8 : -25;
    return {
      id: rule.id,
      mode: rule.mode,
      category: rule.category,
      costTier: rule.costTier,
      priorityScore: metrics.priorityScore + modeBonus + budgetBonus,
      avoidedDoseUgDay: metrics.avoidedDoseUgDay,
      avoidedCo2eKgWeek: metrics.avoidedCo2eKgWeek,
      factorIds: rule.factorIds,
    };
  });
  return scored.sort((a, b) => b.priorityScore - a.priorityScore);
}
