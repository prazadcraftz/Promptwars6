import type { LocaleCode } from '../../config/env';
import type { DualAqiResult, HourlyWindow, VentilationStatus } from '../air-quality/types';
import type { CorridorAnalysis } from '../impact/corridor';
import type { CstrResult } from '../impact/cstr';
import type { AgeGroup, SealingLevel } from '../impact/factors';
import type { TransportMode } from '../impact/transport-factors';

export type AudienceMode = 'family' | 'community';
export type BudgetTier = 'zero_cost' | 'low_cost' | 'equipment';
export type CookingFuel = 'lpg' | 'induction' | 'biomass';
export type StrategyCategory = 'routine' | 'iaq' | 'alternative';

export interface HouseholdProfile {
  readonly mode: AudienceMode;
  readonly locale: LocaleCode;
  readonly ageGroup: AgeGroup;
  readonly hasSensitiveMember: boolean;
  readonly budgetTier: BudgetTier;
  readonly commuteMode: TransportMode;
  readonly roomVolumeM3: number;
  readonly hasPurifier: boolean;
  readonly sealing: SealingLevel;
  readonly cookingFuel: CookingFuel;
  readonly notes: string;
}

export interface StrategyContext {
  readonly profile: HouseholdProfile;
  readonly dualAqi: DualAqiResult;
  readonly ventilation: VentilationStatus;
  readonly bestWindow: HourlyWindow | null;
  readonly worstWindow: HourlyWindow | null;
  readonly cstr: CstrResult;
  readonly corridor: CorridorAnalysis;
}

export interface StrategyMatch {
  readonly id: string;
  readonly mode: AudienceMode | 'both';
  readonly category: StrategyCategory;
  readonly costTier: BudgetTier;
  readonly priorityScore: number;
  readonly avoidedDoseUgDay: number;
  readonly avoidedCo2eKgWeek: number;
  readonly factorIds: readonly string[];
}

export interface StrategyRule {
  readonly id: string;
  readonly mode: AudienceMode | 'both';
  readonly category: StrategyCategory;
  readonly costTier: BudgetTier;
  readonly factorIds: readonly string[];
  readonly evaluate: (ctx: StrategyContext) => Omit<StrategyMatch, 'id' | 'mode' | 'category' | 'costTier' | 'factorIds'>;
}
