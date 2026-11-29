import axe from 'axe-core';
import { expect, test } from 'vitest';
import { applyA11ySettings } from '../../src/client/a11y';
import { VayuAppController } from '../../src/client/main';
import { createInitialState } from '../../src/client/state';
import { buildClimatologySnapshot } from '../../src/features/air-quality/providers/climatology';
import { computeDeterministicPlan } from '../../src/features/plan/brief';
import { buildRulesNarrative } from '../../src/features/plan/rules-fallback';

test('axe-core passes across light, dark, high-contrast, plain-text, and detects negative control', async () => {
  document.body.replaceChildren();
  const root = document.createElement('main');
  root.id = 'app';
  document.body.append(root);

  const state = createInitialState('en', true);
  state.plan = computeDeterministicPlan(buildClimatologySnapshot(28.6139, 77.209, 'New Delhi'), state.profile);
  state.assistant = { ok: true, brief: state.plan.brief, source: 'rules', model: 'rules-v1', promptGuardFlags: [], narrative: buildRulesNarrative(state.plan.brief) };

  const ctrl = new VayuAppController(root, state);
  ctrl.render();
  const lightAudit = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } });
  expect(lightAudit.violations).toEqual([]);

  applyA11ySettings(document, { theme: 'dark', highContrast: true, reducedMotion: true, plainText: true });
  const darkAudit = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } });
  expect(darkAudit.violations).toEqual([]);

  const badDiv = document.createElement('div');
  badDiv.append(document.createElement('button'));
  document.body.append(badDiv);
  const negControl = await axe.run(badDiv);
  expect(negControl.violations.some((v) => v.id === 'button-name')).toBe(true);
});
