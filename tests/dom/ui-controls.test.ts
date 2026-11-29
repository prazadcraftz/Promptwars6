import { expect, test, vi } from 'vitest';
import { fetchAssistant, fetchPlan, searchCities, sendChat } from '../../src/client/api';
import { VayuAppController } from '../../src/client/main';
import { createInitialState } from '../../src/client/state';
import { buildClimatologySnapshot } from '../../src/features/air-quality/providers/climatology';
import { computeDeterministicPlan } from '../../src/features/plan/brief';
import { buildRulesChatReply, buildRulesNarrative } from '../../src/features/plan/rules-fallback';

function makeOkFetch(): typeof fetch {
  const snap = buildClimatologySnapshot(28.6139, 77.209, 'New Delhi, India');
  const plan = computeDeterministicPlan(snap, createInitialState().profile);
  return async (input) => {
    const u = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (u.includes('/api/geocode')) return Promise.resolve(new Response(JSON.stringify({ ok: true, results: [{ name: 'Delhi', country: 'IN', admin1: 'Delhi', lat: 28.6, lon: 77.2, timezone: 'IST' }, { name: 'Singapore', country: 'SG', admin1: '', lat: 1.35, lon: 103.8, timezone: 'Asia/Singapore' }] }), { status: 200 }));
    if (u.includes('/api/plan')) return Promise.resolve(new Response(JSON.stringify({ ok: true, plan }), { status: 200 }));
    if (u.includes('/api/assistant')) return Promise.resolve(new Response(JSON.stringify({ ok: true, brief: plan.brief, source: 'rules', model: 'rules-v1', promptGuardFlags: [], narrative: buildRulesNarrative(plan.brief) }), { status: 200 }));
    return Promise.resolve(new Response(JSON.stringify({ ok: true, source: 'rules', model: 'rules-v1', promptGuardFlags: [], reply: buildRulesChatReply(plan.brief) }), { status: 200 }));
  };
}

function clickButton(root: Element, label: string): void {
  const btn = Array.from(root.querySelectorAll('button')).find((b) => b.textContent === label);
  btn?.click();
}

test('covers search, disambiguation, preset chips, mode, theme, contrast, motion, plainText, notes, and AQI toggle', async () => {
  document.body.replaceChildren();
  const root = document.createElement('main');
  document.body.append(root);
  const ctrl = new VayuAppController(root, createInitialState('en', false), makeOkFetch());
  await ctrl.loadPlanAndNarrative();

  root.querySelector('form')?.dispatchEvent(new Event('submit'));
  await new Promise((r) => setTimeout(r, 20));
  const disambigBtn = root.querySelector('[aria-label="City results"] button');
  expect(disambigBtn).not.toBeNull();
  if (disambigBtn instanceof HTMLButtonElement) disambigBtn.click();
  await new Promise((r) => setTimeout(r, 20));

  clickButton(root, 'Lahore');
  await new Promise((r) => setTimeout(r, 20));
  clickButton(root, 'Community / RWA Mode');
  await new Promise((r) => setTimeout(r, 20));
  clickButton(root, 'Family Mode');
  await new Promise((r) => setTimeout(r, 20));

  for (const label of ['Theme: light', 'Theme: dark', 'High Contrast', 'Reduced Motion', 'Plain Text', 'India CPCB NAQI', 'US EPA 2024']) {
    clickButton(root, label);
  }
  const notes = root.querySelector('input[aria-label="Household notes"]');
  if (notes instanceof HTMLInputElement) {
    notes.value = '2 kids';
    notes.dispatchEvent(new Event('input'));
  }
  clickButton(root, 'Update Plan');
  await new Promise((r) => setTimeout(r, 15));
  expect(document.documentElement.getAttribute('data-contrast')).toBe('high');
});

test('covers Read Aloud, CADR presets, invalid locale, and default fetch API helpers', async () => {
  document.body.replaceChildren();
  const root = document.createElement('main');
  document.body.append(root);
  const ctrl = new VayuAppController(root, createInitialState('en', false), makeOkFetch());
  ctrl.render();
  clickButton(root, 'Read Aloud');
  await ctrl.loadPlanAndNarrative();
  clickButton(root, 'Read Aloud');
  expect(root.textContent).toContain('Voice synthesis unavailable');

  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { cancel: vi.fn(), speak: vi.fn() } });
  class MockUtterance { public lang = ''; public rate = 1; public constructor(public text: string) {} }
  vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance);
  clickButton(root, 'Read Aloud');
  clickButton(root, 'Stop Reading');

  clickButton(root, '400 m3/h');
  const sealSel = root.querySelector('#lab-seal');
  if (sealSel instanceof HTMLSelectElement) { sealSel.replaceChildren(); sealSel.dispatchEvent(new Event('change')); }
  const langSel = root.querySelector('select[aria-label="Language"]');
  if (langSel instanceof HTMLSelectElement) { langSel.replaceChildren(); langSel.dispatchEvent(new Event('change')); }

  vi.stubGlobal('fetch', makeOkFetch());
  expect((await searchCities('Delhi')).length).toBe(2);
  expect((await searchCities('null', async () => Promise.resolve(new Response('null', { status: 200 })))).length).toBe(0);
  expect((await fetchPlan(28.6, 77.2, 'Delhi', createInitialState().profile)).brief.locationName).toContain('New Delhi');
  await expect(fetchPlan(0, 0, 'X', createInitialState().profile, async () => Promise.resolve(new Response('null', { status: 200 })))).rejects.toThrow();
  expect((await fetchAssistant(28.6, 77.2, 'Delhi', createInitialState().profile)).ok).toBe(true);
  await expect(fetchAssistant(0, 0, 'X', createInitialState().profile, async () => Promise.resolve(new Response('null', { status: 200 })))).rejects.toThrow();
  expect((await sendChat(28.6, 77.2, 'Delhi', createInitialState().profile, 'q', [])).ok).toBe(true);
  await expect(sendChat(0, 0, 'X', createInitialState().profile, 'q', [], async () => Promise.resolve(new Response('{"ok":true}', { status: 200 })))).rejects.toThrow();
  vi.unstubAllGlobals();
});
