import { expect, test } from 'vitest';
import { getUiDictionary, type UiDictionary } from '../../src/client/i18n';
import { SUPPORTED_LOCALES } from '../../src/config/env';
import { IAQ_STRATEGY_RULES } from '../../src/features/plan/strategies-catalog';
import { COMMUNITY_STRATEGY_RULES } from '../../src/features/plan/strategies-community';
import { ROUTINE_STRATEGY_RULES } from '../../src/features/plan/strategies-routines';

test('all 4 locales share exact dictionary keys, AQI categories, and 14 strategy translations', () => {
  const en = getUiDictionary('en');
  const expectedTopKeys = Object.keys(en).sort();
  const expectedCatKeys = Object.keys(en.catNames).sort();
  const allStrategyIds = [
    ...ROUTINE_STRATEGY_RULES,
    ...IAQ_STRATEGY_RULES,
    ...COMMUNITY_STRATEGY_RULES,
  ].map((s) => s.id).sort();

  expect(Object.keys(en.strategyTitles).sort()).toEqual(allStrategyIds);

  for (const locale of SUPPORTED_LOCALES) {
    const dict: UiDictionary = getUiDictionary(locale);
    expect(Object.keys(dict).sort()).toEqual(expectedTopKeys);
    expect(Object.keys(dict.catNames).sort()).toEqual(expectedCatKeys);
    expect(Object.keys(dict.strategyTitles).sort()).toEqual(allStrategyIds);

    for (const val of Object.values(dict.catNames)) expect(val.trim().length).toBeGreaterThan(0);
    for (const val of Object.values(dict.strategyTitles)) expect(val.trim().length).toBeGreaterThan(0);
    for (const group of [dict.optCooking, dict.optCommute, dict.optAge, dict.optBudget, dict.optSector]) {
      for (const val of Object.values(group)) expect(val.trim().length).toBeGreaterThan(0);
    }
  }
});
