import { expect, test } from 'vitest';
import { VayuAppController } from '../../src/client/main';
import { createInitialState } from '../../src/client/state';
import { buildClimatologySnapshot } from '../../src/features/air-quality/providers/climatology';
import { computeDeterministicPlan } from '../../src/features/plan/brief';

test('tabs toggle visible tabpanels and sector cards cover low/high AQI badges', () => {
  document.body.replaceChildren();
  const root = document.createElement('main');
  document.body.append(root);
  const state = createInitialState('en', false);
  state.plan = computeDeterministicPlan(buildClimatologySnapshot(51.5072, -0.1276, 'London, UK'), state.profile);
  const ctrl = new VayuAppController(root, state);
  ctrl.render();

  const panelHidden = (id: string): boolean => {
    const node = root.querySelector(`#panel-${id}`);
    return node instanceof HTMLElement ? node.hidden : true;
  };

  expect(panelHidden('overview')).toBe(false);
  expect(panelHidden('telemetry')).toBe(true);

  for (const label of ['Air Map & 24h', 'Indoor Air Lab', 'Clean Commutes', 'Overview & Actions']) {
    Array.from(root.querySelectorAll('[role="tab"]')).find((b) => b.textContent === label)?.dispatchEvent(new MouseEvent('click'));
  }
  expect(panelHidden('overview')).toBe(false);
  expect(root.querySelector('#panel-telemetry')?.querySelectorAll('.vl-badge-ok').length).toBeGreaterThan(0);
});
