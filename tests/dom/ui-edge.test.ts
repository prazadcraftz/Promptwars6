import { expect, test } from 'vitest';
import { stopSpeech } from '../../src/client/a11y';
import { renderHourlySvgCard, renderRadarSvgCard } from '../../src/client/charts';
import { installFocusTrap, svgEl } from '../../src/client/dom';
import { getUiDictionary } from '../../src/client/i18n';
import { VayuAppController } from '../../src/client/main';
import { openChatDrawer, openFactorsModal } from '../../src/client/modals';
import { createInitialState } from '../../src/client/state';
import { buildClimatologySnapshot } from '../../src/features/air-quality/providers/climatology';
import type { SectorReading } from '../../src/features/air-quality/types';
import { computeDeterministicPlan } from '../../src/features/plan/brief';

test('covers charts color bands, empty hours, svg children, and modal close/empty-submit paths', () => {
  const dict = getUiDictionary('en');
  const emptyHourly = renderHourlySvgCard(document, [], dict);
  expect(emptyHourly.querySelectorAll('tbody tr').length).toBe(0);
  expect(emptyHourly.querySelectorAll('thead th').length).toBe(3);
  expect(svgEl(document, 'g', undefined, svgEl(document, 'circle')).childNodes.length).toBe(1);

  const sectors: readonly SectorReading[] = [
    { sector: 'center', lat: 0, lon: 0, pm25: 5, pm10: 10, no2: 5, o3: 5, epaAqi: 25, cpcbAqi: 10 },
    { sector: 'north', lat: 0, lon: 0, pm25: 20, pm10: 30, no2: 10, o3: 10, epaAqi: 75, cpcbAqi: 60 },
    { sector: 'south', lat: 0, lon: 0, pm25: 60, pm10: 80, no2: 20, o3: 20, epaAqi: 155, cpcbAqi: 130 },
    { sector: 'east', lat: 0, lon: 0, pm25: 200, pm10: 250, no2: 40, o3: 20, epaAqi: 260, cpcbAqi: 360 },
  ];
  expect(renderRadarSvgCard(document, sectors, 'cpcb_naqi', 180, dict).querySelectorAll('li').length).toBe(4);

  document.body.replaceChildren();
  openFactorsModal(document, { id: 'unknown_strat', mode: 'family', category: 'iaq', costTier: 'zero_cost', priorityScore: 1, avoidedDoseUgDay: 1, avoidedCo2eKgWeek: 0, factorIds: [] }, [], dict);
  document.querySelector('[role="dialog"] button')?.dispatchEvent(new MouseEvent('click'));
  expect(document.querySelector('[role="dialog"]')).toBeNull();

  openChatDrawer(document, dict, [], async () => Promise.resolve({ answer: 'ok.', citedMetricLabel: 'm' }));
  document.querySelector('[role="dialog"] form')?.dispatchEvent(new Event('submit'));
  document.querySelector('[role="dialog"] button')?.dispatchEvent(new MouseEvent('click'));
  expect(document.querySelector('[role="dialog"]')).toBeNull();
});

test('covers focus trap wrap and mid-element tab branches', () => {
  const emptyTrapBox = document.createElement('div');
  emptyTrapBox.append(svgEl(document, 'svg'));
  const cleanupEmpty = installFocusTrap(emptyTrapBox, document, () => undefined);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
  cleanupEmpty();

  const trapBox = document.createElement('div');
  const b1 = document.createElement('button');
  const b2 = document.createElement('button');
  trapBox.append(b1, b2, svgEl(document, 'a', { href: '#x' }));
  document.body.append(trapBox);
  const cleanup = installFocusTrap(trapBox, document, () => undefined);
  b1.focus();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
  b2.focus();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true }));
  b2.focus();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
  expect(document.activeElement).toBe(b1);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true }));
  expect(document.activeElement).toBe(b2);
  cleanup();
});

test('covers live/non-rollover/purifier views, default controller ctor, and detached speech', () => {
  const root = document.createElement('main');
  const defaultCtrl = new VayuAppController(root);
  defaultCtrl.render();
  expect(root.textContent).toContain('Synthesizing grounded narrative');

  const state = createInitialState();
  state.profile = { ...state.profile, hasPurifier: true };
  const basePlan = computeDeterministicPlan({ ...buildClimatologySnapshot(28.6, 77.2), isOfflineFallback: false }, state.profile);
  state.plan = {
    ...basePlan,
    hourly: [],
    currentVentilation: { ...basePlan.currentVentilation, isInversionTrap: false },
    calendar: { ...basePlan.calendar, isNextDayRollover: false },
    strategies: [{ ...basePlan.strategies[0], id: 'custom_id', category: 'iaq', costTier: 'zero_cost', mode: 'family', priorityScore: 1, avoidedDoseUgDay: 1, avoidedCo2eKgWeek: 0, factorIds: [] }],
  };
  new VayuAppController(root, state).render();
  expect(root.textContent).toContain('Dispersion Active');

  const detached = document.implementation.createHTMLDocument('d');
  const dRoot = detached.createElement('div');
  const dCtrl = new VayuAppController(dRoot, createInitialState());
  dCtrl.render();
  Array.from(dRoot.querySelectorAll('button')).find((b) => b.textContent === 'Read Aloud')?.click();
  stopSpeech(window);
  detached.body.remove();
  installFocusTrap(dRoot, detached, () => undefined)();
});
