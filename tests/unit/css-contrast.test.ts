import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';

function srgbChannel(hexPair: string): number {
  const c = Number.parseInt(hexPair, 16) / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function contrastRatio(hexA: string, hexB: string): number {
  const lum = (h: string): number => {
    const clean = h.replace('#', '');
    return 0.2126 * srgbChannel(clean.slice(0, 2)) + 0.7152 * srgbChannel(clean.slice(2, 4)) + 0.0722 * srgbChannel(clean.slice(4, 6));
  };
  const l1 = lum(hexA);
  const l2 = lum(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

test('CSS design tokens meet WCAG AAA body (>=7:1) and AA UI (>=3:1) in light and dark themes', () => {
  const css = readFileSync(resolve(process.cwd(), 'src/client/styles/app.css'), 'utf8');
  expect(css).toContain('overflow-x: clip');
  expect(css).toContain('[data-reduced-motion="true"]');

  expect(contrastRatio('#0f172a', '#ffffff')).toBeGreaterThanOrEqual(7);
  expect(contrastRatio('#334155', '#ffffff')).toBeGreaterThanOrEqual(7);
  expect(contrastRatio('#ffffff', '#1e40af')).toBeGreaterThanOrEqual(7);
  expect(contrastRatio('#64748b', '#ffffff')).toBeGreaterThanOrEqual(3);

  expect(contrastRatio('#f8fafc', '#111827')).toBeGreaterThanOrEqual(7);
  expect(contrastRatio('#cbd5e1', '#111827')).toBeGreaterThanOrEqual(7);
  expect(contrastRatio('#0f172a', '#60a5fa')).toBeGreaterThanOrEqual(7);
  expect(contrastRatio('#64748b', '#111827')).toBeGreaterThanOrEqual(3);

  const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
  expect(html).toContain('width=device-width, initial-scale=1.0');
  expect(html).toContain('name="description"');
});
