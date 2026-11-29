import type { CorridorAnalysis } from '../features/impact/corridor';
import { simulateCstrIaq } from '../features/impact/cstr';
import { CR_BOX_CADR_M3H, type AgeGroup, type SealingLevel } from '../features/impact/factors';
import { el } from './dom';
import type { UiDictionary } from './i18n';

function isSealing(val: string): val is SealingLevel {
  return val === 'leaky' || val === 'standard' || val === 'weatherstripped';
}

function buildSealingSelect(doc: Document, initial: SealingLevel, onSelect: (s: SealingLevel) => void): HTMLSelectElement {
  const sealSelect = el(doc, 'select', { className: 'vl-btn-ghost w-full rounded px-2 py-1 text-sm', attrs: { id: 'lab-seal' } },
    el(doc, 'option', { attrs: { value: 'leaky' }, text: 'Leaky' }),
    el(doc, 'option', { attrs: { value: 'standard' }, text: 'Standard' }),
    el(doc, 'option', { attrs: { value: 'weatherstripped' }, text: 'Weatherstripped' }),
  );
  sealSelect.value = initial;
  sealSelect.addEventListener('change', () => { if (isSealing(sealSelect.value)) onSelect(sealSelect.value); });
  return sealSelect;
}

function buildPresetRow(doc: Document, onPick: (cadr: number) => void): HTMLElement {
  const presets = el(doc, 'div', { className: 'flex flex-wrap gap-2' });
  for (const val of [0, CR_BOX_CADR_M3H.low, CR_BOX_CADR_M3H.medium, CR_BOX_CADR_M3H.high]) {
    const btn = el(doc, 'button', { className: 'vl-btn-ghost rounded px-2 py-1 text-xs', attrs: { type: 'button' }, text: `${String(val)} m3/h` });
    btn.addEventListener('click', () => { onPick(val); });
    presets.append(btn);
  }
  return presets;
}

function buildRangeControl(
  doc: Document,
  id: string,
  min: number,
  max: number,
  step: number,
  val: number,
  onInput: (next: number) => void,
): { label: HTMLLabelElement; input: HTMLInputElement } {
  const label = el(doc, 'label', { className: 'block text-xs font-medium', attrs: { for: id } });
  const input = el(doc, 'input', { className: 'w-full', attrs: { id, type: 'range', min: String(min), max: String(max), step: String(step), value: String(val) } });
  input.addEventListener('input', () => { onInput(Number(input.value)); });
  return { label, input };
}

export function renderCstrLabCard(
  doc: Document,
  outdoorPm25: number,
  ageGroup: AgeGroup,
  initialVol: number,
  initialCadr: number,
  initialSealing: SealingLevel,
  dict: UiDictionary,
): HTMLElement {
  let vol = initialVol;
  let cadr = initialCadr;
  let sealing = initialSealing;

  const card = el(doc, 'section', { className: 'vl-card p-4 space-y-3 min-w-0' });
  card.append(el(doc, 'h2', { className: 'text-base font-semibold', text: dict.labCstrTitle }));
  const readout = el(doc, 'p', { className: 'text-sm font-semibold', attrs: { 'data-testid': 'cstr-readout' } });
  const volCtl = buildRangeControl(doc, 'lab-vol', 20, 120, 1, vol, (n) => { vol = n; update(); });
  const cadrCtl = buildRangeControl(doc, 'lab-cadr', 0, 900, 20, cadr, (n) => { cadr = n; update(); });

  const update = (): void => {
    volCtl.label.textContent = `${dict.labRoomLabel}: ${String(vol)} m3`;
    cadrCtl.label.textContent = `${dict.labCadrLabel}: ${String(cadr)} m3/h`;
    const res = simulateCstrIaq({ outdoorPm25, initialIndoorPm25: outdoorPm25, roomVolumeM3: vol, cadrM3h: cadr, sealing, durationHours: 8, ageGroup });
    readout.textContent = `${dict.labSteadyLabel}: ${String(res.steadyStatePm25)} ug/m3 · ${dict.labAvoidedLabel}: ${String(res.avoidedDoseUgDay)} ug/day`;
  };
  const presets = buildPresetRow(doc, (v) => { cadr = v; cadrCtl.input.value = String(v); update(); });
  const sealSelect = buildSealingSelect(doc, sealing, (s) => { sealing = s; update(); });
  update();

  card.append(volCtl.label, volCtl.input, cadrCtl.label, cadrCtl.input, presets, el(doc, 'label', { className: 'block text-xs', attrs: { for: 'lab-seal' }, text: dict.labSealingLabel }), sealSelect, readout);
  return card;
}

export function renderCorridorCard(doc: Document, corridor: CorridorAnalysis, dict: UiDictionary): HTMLElement {
  const card = el(doc, 'section', { className: 'vl-card p-4 space-y-2 min-w-0' });
  card.append(el(doc, 'h2', { className: 'text-base font-semibold', text: dict.corridorTitle }));
  card.append(el(doc, 'p', {
    className: 'text-sm',
    text: `${dict.corridorShortest}: ${corridor.shortestDistanceRoute.path.join(' → ')} (${String(corridor.shortestDistanceRoute.inhaledDoseUg)} ug) | ${dict.corridorCleanest}: ${corridor.cleanestExposureRoute.path.join(' → ')} (${String(corridor.cleanestExposureRoute.inhaledDoseUg)} ug)`,
  }));
  const list = el(doc, 'ul', { className: 'space-y-1 text-xs' });
  for (const m of corridor.modes) {
    list.append(el(doc, 'li', {
      className: 'flex flex-wrap justify-between gap-2 border-b border-slate-300/40 py-1',
      text: `${m.mode}: ${String(m.cleanestRoute.inhaledDoseUg)} ug (${String(m.doseDeltaVsSoloCarUg)} ug saved) · ${String(m.co2eKg)} kg CO2e`,
    }));
  }
  card.append(list);
  return card;
}
