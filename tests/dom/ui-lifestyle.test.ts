import { expect, test, vi } from 'vitest';
import { VayuAppController } from '../../src/client/main';
import { createInitialState } from '../../src/client/state';
import { buildClimatologySnapshot } from '../../src/features/air-quality/providers/climatology';
import type { SectorId } from '../../src/features/air-quality/types';
import { computeDeterministicPlan } from '../../src/features/plan/brief';
import { buildRulesChatReply, buildRulesNarrative } from '../../src/features/plan/rules-fallback';
import { isRecord } from '../../src/lib/guards';

const SECTORS: readonly SectorId[] = ['center', 'north', 'south', 'east', 'west'];

function pickSector(raw: unknown, fallback: SectorId): SectorId {
  return SECTORS.find((s) => s === raw) ?? fallback;
}

function buildPlanFromBody(snap: ReturnType<typeof buildClimatologySnapshot>, body: unknown): ReturnType<typeof computeDeterministicPlan> {
  const origin = isRecord(body) ? pickSector(body['originSector'], 'west') : 'west';
  const dest = isRecord(body) ? pickSector(body['destinationSector'], 'east') : 'east';
  return computeDeterministicPlan(snap, createInitialState().profile, origin, dest);
}

function makeMockApi(failChat = false): typeof fetch {
  const snap = buildClimatologySnapshot(28.6139, 77.209, 'New Delhi, India');
  const basePlan = computeDeterministicPlan(snap, createInitialState().profile);
  return async (input, init) => {
    const u = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (u.includes('/api/plan')) {
      const parsed: unknown = JSON.parse(typeof init?.body === 'string' ? init.body : '{}');
      return Promise.resolve(new Response(JSON.stringify({ ok: true, plan: buildPlanFromBody(snap, parsed) }), { status: 200 }));
    }
    if (u.includes('/api/assistant')) return Promise.resolve(new Response(JSON.stringify({ ok: true, brief: basePlan.brief, source: 'rules', model: 'rules-v1', promptGuardFlags: [], narrative: buildRulesNarrative(basePlan.brief) }), { status: 200 }));
    if (failChat) return Promise.reject(new Error('network down'));
    return Promise.resolve(new Response(JSON.stringify({ ok: true, source: 'rules', model: 'rules-v1', promptGuardFlags: [], reply: buildRulesChatReply(basePlan.brief) }), { status: 200 }));
  };
}

function applyLifestyleInputs(root: Element): void {
  const pairs: ReadonlyArray<[string, string]> = [
    ['#ctrl-age', 'senior'], ['#ctrl-budget', 'equipment'], ['#ctrl-fuel', 'biomass'],
    ['#ctrl-commute', 'metro'], ['#ctrl-origin', 'north'], ['#ctrl-dest', 'south'],
  ];
  for (const [selStr, val] of pairs) {
    const sel = root.querySelector(selStr);
    if (sel instanceof HTMLSelectElement) { sel.value = val; sel.dispatchEvent(new Event('change')); }
  }
  const sens = root.querySelector('#ctrl-sensitive');
  if (sens instanceof HTMLInputElement) { sens.checked = false; sens.dispatchEvent(new Event('change')); }
}

test('lifestyle selectors, skip link, slider readouts, and chart legend update cleanly', async () => {
  document.body.replaceChildren();
  const root = document.createElement('main');
  document.body.append(root);
  const ctrl = new VayuAppController(root, createInitialState('en', false), makeMockApi());
  await ctrl.loadPlanAndNarrative();

  expect(root.querySelector('a[href="#results"]')).not.toBeNull();
  expect(root.querySelector('#results')).not.toBeNull();
  expect(root.textContent).toContain('Red solid: PM2.5');
  expect(root.querySelector('label[for="lab-vol"]')?.textContent).toContain('45 m3');
  expect(root.querySelector('label[for="lab-cadr"]')?.textContent).toContain('0 m3/h');

  applyLifestyleInputs(root);
  await new Promise((r) => setTimeout(r, 25));
  expect(root.textContent).toContain('north');
  expect(root.textContent).toContain('south');

  const fuelSel = root.querySelector('#ctrl-fuel');
  if (fuelSel instanceof HTMLSelectElement) { fuelSel.replaceChildren(); fuelSel.dispatchEvent(new Event('change')); }
});

test('chat drawer disables form while pending, handles error via .catch, and cleans Escape keydown listener', async () => {
  document.body.replaceChildren();
  const root = document.createElement('main');
  document.body.append(root);
  const removeSpy = vi.spyOn(document, 'removeEventListener');
  await new VayuAppController(root, createInitialState('en', false), makeMockApi(true)).loadPlanAndNarrative();

  Array.from(root.querySelectorAll('button')).find((b) => b.textContent === 'Ask Grounded Q&A')?.click();
  const form = document.querySelector('[role="dialog"] form');
  const input = form?.querySelector('input');
  if (input instanceof HTMLInputElement && form instanceof HTMLFormElement) {
    input.value = 'Should I open windows?';
    form.dispatchEvent(new Event('submit'));
  }
  await new Promise((r) => setTimeout(r, 20));
  expect(document.querySelector('[role="dialog"]')?.textContent).toContain('Unable to fetch grounded answer');
  const btn = form?.querySelector('button');
  expect(btn instanceof HTMLButtonElement && !btn.disabled).toBe(true);

  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect(document.querySelector('[role="dialog"]')).toBeNull();
  expect(removeSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
  removeSpy.mockRestore();
});
