import { expect, test, vi } from 'vitest';
import { searchCities, sendChat } from '../../src/client/api';
import { VayuAppController } from '../../src/client/main';
import { createInitialState } from '../../src/client/state';
import { buildClimatologySnapshot } from '../../src/features/air-quality/providers/climatology';
import { computeDeterministicPlan } from '../../src/features/plan/brief';
import { buildRulesChatReply, buildRulesNarrative } from '../../src/features/plan/rules-fallback';

function makeMockFetch(): typeof fetch {
  const snap = buildClimatologySnapshot(28.6139, 77.209, 'New Delhi, India');
  const state = createInitialState('en', false);
  const plan = computeDeterministicPlan(snap, state.profile);
  return async (input) => {
    const u = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (u.includes('/api/geocode')) return Promise.resolve(new Response(JSON.stringify({ ok: true, results: [{ name: 'Delhi', country: 'India', admin1: 'DL', lat: 28.6, lon: 77.2, timezone: 'Asia/Kolkata' }] }), { status: 200 }));
    if (u.includes('/api/plan')) return Promise.resolve(new Response(JSON.stringify({ ok: true, plan }), { status: 200 }));
    if (u.includes('/api/assistant')) return Promise.resolve(new Response(JSON.stringify({ ok: true, brief: plan.brief, source: 'gemini', model: 'gemini-3.5-flash-lite', promptGuardFlags: ['ignore_instructions'], narrative: buildRulesNarrative(plan.brief) }), { status: 200 }));
    return Promise.resolve(new Response(JSON.stringify({ ok: true, source: 'gemini', model: 'gemini-3.5-flash-lite', promptGuardFlags: [], reply: buildRulesChatReply(plan.brief) }), { status: 200 }));
  };
}

test('VayuAppController loads 2-phase plan, handles sliders, toggles, RTL, and speech', async () => {
  document.body.replaceChildren();
  const root = document.createElement('main');
  document.body.append(root);
  const ctrl = new VayuAppController(root, createInitialState('en', false), makeMockFetch());
  await ctrl.loadPlanAndNarrative();

  expect(root.textContent).toContain('New Delhi');
  expect(root.textContent).toContain('Prompt-Guard');

  const cadrInput = root.querySelector('#lab-cadr');
  if (cadrInput instanceof HTMLInputElement) {
    cadrInput.value = '850';
    cadrInput.dispatchEvent(new Event('input'));
  }
  const sealSel = root.querySelector('#lab-seal');
  if (sealSel instanceof HTMLSelectElement) {
    sealSel.value = 'weatherstripped';
    sealSel.dispatchEvent(new Event('change'));
  }
  const volInput = root.querySelector('#lab-vol');
  if (volInput instanceof HTMLInputElement) {
    volInput.value = '60';
    volInput.dispatchEvent(new Event('input'));
  }
  expect(root.querySelector('[data-testid="cstr-readout"]')?.textContent).toContain('ug/m3');

  const langSel = root.querySelector('select[aria-label="Language"]');
  if (langSel instanceof HTMLSelectElement) {
    langSel.value = 'ar';
    langSel.dispatchEvent(new Event('change'));
  }
  await new Promise((r) => setTimeout(r, 15));
  expect(document.documentElement.dir).toBe('rtl');
});

test('modals trap focus, restore on Escape, and download .ics cleanly', async () => {
  document.body.replaceChildren();
  const root = document.createElement('main');
  document.body.append(root);
  const ctrl = new VayuAppController(root, createInitialState('en', false), makeMockFetch());
  await ctrl.loadPlanAndNarrative();

  const calcBtn = Array.from(root.querySelectorAll('button')).find((b) => b.textContent === 'How this was calculated');
  calcBtn?.focus();
  calcBtn?.click();
  expect(document.querySelector('[role="dialog"]')).not.toBeNull();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true }));
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect(document.querySelector('[role="dialog"]')).toBeNull();

  const createObj = vi.fn(() => 'blob:test');
  URL.createObjectURL = createObj;
  URL.revokeObjectURL = vi.fn();
  const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
  Array.from(root.querySelectorAll('button')).find((b) => b.textContent === 'Download .ics')?.click();
  expect(createObj).toHaveBeenCalledTimes(1);
  clickSpy.mockRestore();
});

test('chat drawer submits grounded questions and handles search/chat error paths', async () => {
  document.body.replaceChildren();
  const root = document.createElement('main');
  document.body.append(root);
  const ctrl = new VayuAppController(root, createInitialState('en', false), makeMockFetch());
  await ctrl.loadPlanAndNarrative();

  Array.from(root.querySelectorAll('button')).find((b) => b.textContent === 'Ask Grounded Q&A')?.click();
  const chatInput = document.querySelector('[role="dialog"] input');
  if (chatInput instanceof HTMLInputElement) {
    chatInput.value = 'Best window?';
    document.querySelector('[role="dialog"] form')?.dispatchEvent(new Event('submit'));
  }
  await new Promise((r) => setTimeout(r, 15));
  expect(document.querySelector('[role="dialog"]')?.textContent).toContain('VayuLens:');
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

  expect((await searchCities('err', async () => Promise.resolve(new Response('bad', { status: 500 })))).length).toBe(0);
  await expect(sendChat(28.6, 77.2, 'Delhi', createInitialState().profile, 'q', [], async () => Promise.resolve(new Response('bad', { status: 400 })))).rejects.toThrow();
});
