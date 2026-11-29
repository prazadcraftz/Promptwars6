import { SUPPORTED_LOCALES } from '../config/env';
import { el } from './dom';
import type { UiDictionary } from './i18n';
import { PRESET_CITIES, type ClientState } from './state';
import { buildSkipLink, renderLifestyleControls, type ControlHandlers } from './views-lifestyle';

export type { ControlHandlers };

function buildAccessibilityToolbar(doc: Document, state: ClientState, dict: UiDictionary, h: ControlHandlers): HTMLElement {
  const localeSel = el(doc, 'select', { className: 'vl-btn-ghost rounded px-2.5 py-1.5 text-xs font-medium', attrs: { 'aria-label': 'Language' } },
    ...SUPPORTED_LOCALES.map((loc) => el(doc, 'option', { attrs: { value: loc }, text: loc.toUpperCase() })),
  );
  localeSel.value = state.profile.locale;
  localeSel.addEventListener('change', () => { h.onLocaleChange(SUPPORTED_LOCALES.find((l) => l === localeSel.value) ?? 'en'); });

  const makeToggle = (label: string, pressed: boolean, fn: () => void): HTMLButtonElement => {
    const btn = el(doc, 'button', {
      className: 'vl-btn-ghost rounded px-2.5 py-1 text-xs font-medium',
      attrs: { type: 'button', 'aria-pressed': pressed ? 'true' : 'false' },
      text: label,
    });
    btn.addEventListener('click', fn);
    return btn;
  };

  const menu = el(doc, 'details', { className: 'relative' },
    el(doc, 'summary', { className: 'vl-btn-ghost rounded px-2.5 py-1.5 text-xs font-medium cursor-pointer list-none', text: dict.displayOptions }),
    el(doc, 'div', { className: 'vl-card p-2 flex flex-wrap gap-1.5 mt-1.5' },
      makeToggle(`${dict.themeToggle}: ${state.a11y.theme}`, state.a11y.theme === 'dark', h.onToggleTheme),
      makeToggle(dict.contrastToggle, state.a11y.highContrast, h.onToggleContrast),
      makeToggle(dict.motionToggle, state.a11y.reducedMotion, h.onToggleMotion),
      makeToggle(dict.plainTextToggle, state.a11y.plainText, h.onTogglePlainText),
      makeToggle(state.isSpeaking ? dict.stopReading : dict.readAloud, state.isSpeaking, h.onToggleSpeech),
    ),
  );
  return el(doc, 'div', { className: 'flex flex-wrap items-start gap-2' }, localeSel, menu);
}

function buildSearchRow(doc: Document, state: ClientState, dict: UiDictionary, h: ControlHandlers): HTMLElement {
  const wrap = el(doc, 'div', { className: 'space-y-2' });
  const input = el(doc, 'input', {
    className: 'vl-btn-ghost min-w-0 flex-1 rounded px-3 py-2 text-sm',
    attrs: { id: 'city-search-input', type: 'text', value: state.searchQuery, placeholder: dict.searchPlaceholder },
  });
  const searchBtn = el(doc, 'button', { className: 'vl-btn-primary rounded px-3 py-2 text-sm font-medium', attrs: { type: 'submit' }, text: dict.searchBtn });
  const form = el(doc, 'form', { className: 'flex flex-wrap gap-2' },
    el(doc, 'label', { className: 'sr-only', attrs: { for: 'city-search-input' }, text: dict.searchLabel }),
    input,
    searchBtn,
  );
  form.addEventListener('submit', (e) => { e.preventDefault(); h.onSearch(input.value); });

  const presets = el(doc, 'div', { className: 'flex flex-wrap gap-1.5' });
  for (const city of PRESET_CITIES) {
    const chip = el(doc, 'button', { className: 'vl-btn-ghost rounded px-2 py-1 text-xs', attrs: { type: 'button' }, text: city.name });
    chip.addEventListener('click', () => { h.onSelectCity(city); });
    presets.append(chip);
  }
  wrap.append(form, presets);

  if (state.suggestions.length > 0) {
    const disambig = el(doc, 'div', { className: 'flex flex-wrap gap-1.5', attrs: { role: 'group', 'aria-label': 'City results' } });
    for (const item of state.suggestions) {
      const text = `${item.name}${item.admin1.length > 0 ? `, ${item.admin1}` : ''} (${item.country})`;
      const btn = el(doc, 'button', { className: 'vl-btn-primary rounded px-2.5 py-1 text-xs', attrs: { type: 'button' }, text });
      btn.addEventListener('click', () => { h.onSelectCity(item); });
      disambig.append(btn);
    }
    wrap.append(disambig);
  }
  return wrap;
}

export function renderHeaderControls(doc: Document, state: ClientState, dict: UiDictionary, h: ControlHandlers): HTMLElement {
  const header = el(doc, 'header', { className: 'vl-card p-4 space-y-3 min-w-0' });
  const top = el(doc, 'div', { className: 'flex flex-wrap items-start justify-between gap-3' },
    el(doc, 'div', { className: 'min-w-0' },
      el(doc, 'h1', { className: 'text-xl font-bold', text: dict.appTitle }),
      el(doc, 'p', { className: 'vl-muted text-xs mt-0.5', text: dict.appSubtitle }),
    ),
    buildAccessibilityToolbar(doc, state, dict, h),
  );

  const famBtn = el(doc, 'button', { className: state.profile.mode === 'family' ? 'vl-btn-primary rounded px-3 py-1.5 text-xs font-semibold' : 'vl-btn-ghost rounded px-3 py-1.5 text-xs', attrs: { type: 'button' }, text: dict.modeFamily });
  const comBtn = el(doc, 'button', { className: state.profile.mode === 'community' ? 'vl-btn-primary rounded px-3 py-1.5 text-xs font-semibold' : 'vl-btn-ghost rounded px-3 py-1.5 text-xs', attrs: { type: 'button' }, text: dict.modeCommunity });
  famBtn.addEventListener('click', () => { h.onModeChange('family'); });
  comBtn.addEventListener('click', () => { h.onModeChange('community'); });

  const notesInput = el(doc, 'input', {
    className: 'vl-btn-ghost min-w-0 flex-1 rounded px-2.5 py-1.5 text-xs',
    attrs: { type: 'text', value: state.profile.notes, placeholder: 'Optional flat/school notes (Prompt-Guard checked)', 'aria-label': 'Household notes' },
  });
  notesInput.addEventListener('input', () => { h.onUpdateNotes(notesInput.value); });
  const goBtn = el(doc, 'button', { className: 'vl-btn-primary rounded px-3 py-1.5 text-xs font-semibold', attrs: { type: 'button' }, text: dict.analyzeBtn });
  goBtn.addEventListener('click', h.onAnalyze);

  const summaryText = `${dict.customizeProfile} (${dict.optCooking[state.profile.cookingFuel]} · ${dict.optCommute[state.profile.commuteMode]} · ${dict.optSector[state.originSector]} → ${dict.optSector[state.destinationSector]})`;
  const customDrawer = el(doc, 'details', { className: 'vl-tile px-3 py-2 space-y-2' },
    el(doc, 'summary', { className: 'cursor-pointer text-xs font-semibold', text: summaryText }),
    el(doc, 'div', { className: 'space-y-2 pt-2' }, el(doc, 'div', { className: 'flex flex-wrap gap-2' }, notesInput, goBtn), renderLifestyleControls(doc, state, dict, h)),
  );
  header.append(buildSkipLink(doc, dict), top, el(doc, 'div', { className: 'flex flex-wrap items-center gap-2' }, famBtn, comBtn), buildSearchRow(doc, state, dict, h), customDrawer);
  if (state.speechMessage.length > 0) header.append(el(doc, 'p', { className: 'text-xs vl-muted', text: state.speechMessage }));
  return header;
}
