import type { LocaleCode } from '../config/env';
import type { GeoLocation, SectorId } from '../features/air-quality/types';
import type { AgeGroup } from '../features/impact/factors';
import type { TransportMode } from '../features/impact/transport-factors';
import type { AudienceMode, BudgetTier, CookingFuel, HouseholdProfile } from '../features/plan/types';
import { el } from './dom';
import type { UiDictionary } from './i18n';
import type { ClientState } from './state';

export interface ControlHandlers {
  readonly onSearch: (query: string) => void;
  readonly onSelectCity: (city: GeoLocation) => void;
  readonly onModeChange: (mode: AudienceMode) => void;
  readonly onProfileChange: (patch: Partial<HouseholdProfile>) => void;
  readonly onSectorsChange: (originSector: SectorId, destinationSector: SectorId) => void;
  readonly onLocaleChange: (locale: LocaleCode) => void;
  readonly onToggleTheme: () => void;
  readonly onToggleContrast: () => void;
  readonly onToggleMotion: () => void;
  readonly onTogglePlainText: () => void;
  readonly onToggleSpeech: () => void;
  readonly onUpdateNotes: (notes: string) => void;
  readonly onAnalyze: () => void;
}

const AGE_GROUPS: readonly AgeGroup[] = ['infant', 'child', 'adult', 'senior'];
const BUDGET_TIERS: readonly BudgetTier[] = ['zero_cost', 'low_cost', 'equipment'];
const COOKING_FUELS: readonly CookingFuel[] = ['lpg', 'induction', 'biomass'];
const COMMUTE_MODES: readonly TransportMode[] = ['solo_car', 'carpool', 'bus', 'metro', 'walk_n95', 'cycle_n95'];
const SECTORS: readonly SectorId[] = ['center', 'north', 'south', 'east', 'west'];

export function buildSkipLink(doc: Document, dict: UiDictionary): HTMLElement {
  return el(doc, 'a', {
    className: 'sr-only focus:not-sr-only vl-btn-primary inline-block rounded px-3 py-1.5 text-xs font-semibold',
    attrs: { href: '#results' },
    text: dict.skipToResults,
  });
}

function buildSelectField<T extends string>(
  doc: Document,
  id: string,
  label: string,
  options: readonly T[],
  labels: Readonly<Record<T, string>>,
  current: T,
  onChange: (val: T) => void,
): HTMLElement {
  const sel = el(
    doc,
    'select',
    { className: 'vl-btn-ghost w-full rounded px-2 py-1 text-xs', attrs: { id } },
    ...options.map((opt) => el(doc, 'option', { attrs: { value: opt }, text: labels[opt] })),
  );
  sel.value = current;
  sel.addEventListener('change', () => {
    const picked = options.find((opt) => opt === sel.value);
    if (picked !== undefined) onChange(picked);
  });
  return el(doc, 'div', { className: 'min-w-0' }, el(doc, 'label', { className: 'block text-[11px] vl-muted mb-0.5', attrs: { for: id }, text: label }), sel);
}

export function renderLifestyleControls(doc: Document, state: ClientState, dict: UiDictionary, h: ControlHandlers): HTMLElement {
  const { profile } = state;
  const grid = el(doc, 'div', { className: 'grid gap-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 pt-1 border-t border-slate-300/30' });
  const sensInput = el(doc, 'input', { className: 'h-4 w-4 rounded', attrs: { id: 'ctrl-sensitive', type: 'checkbox' } });
  sensInput.checked = profile.hasSensitiveMember;
  sensInput.addEventListener('change', () => { h.onProfileChange({ hasSensitiveMember: sensInput.checked }); });
  const sensWrap = el(
    doc,
    'label',
    { className: 'flex items-center gap-1.5 text-xs cursor-pointer sm:col-span-2 lg:col-span-1 self-end pb-1', attrs: { for: 'ctrl-sensitive' } },
    sensInput,
    el(doc, 'span', { text: dict.sensitiveMemberLabel }),
  );
  grid.append(
    buildSelectField(doc, 'ctrl-age', dict.ageGroupLabel, AGE_GROUPS, dict.optAge, profile.ageGroup, (ageGroup) => { h.onProfileChange({ ageGroup }); }),
    buildSelectField(doc, 'ctrl-budget', dict.budgetTierLabel, BUDGET_TIERS, dict.optBudget, profile.budgetTier, (budgetTier) => { h.onProfileChange({ budgetTier }); }),
    buildSelectField(doc, 'ctrl-fuel', dict.cookingFuelLabel, COOKING_FUELS, dict.optCooking, profile.cookingFuel, (cookingFuel) => { h.onProfileChange({ cookingFuel }); }),
    buildSelectField(doc, 'ctrl-commute', dict.commuteModeLabel, COMMUTE_MODES, dict.optCommute, profile.commuteMode, (commuteMode) => { h.onProfileChange({ commuteMode }); }),
    buildSelectField(doc, 'ctrl-origin', dict.originSectorLabel, SECTORS, dict.optSector, state.originSector, (orig) => { h.onSectorsChange(orig, state.destinationSector); }),
    buildSelectField(doc, 'ctrl-dest', dict.destSectorLabel, SECTORS, dict.optSector, state.destinationSector, (dest) => { h.onSectorsChange(state.originSector, dest); }),
    sensWrap,
  );
  return grid;
}
