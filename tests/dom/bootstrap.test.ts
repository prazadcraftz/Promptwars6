import { expect, test, vi } from 'vitest';
import { bootClient } from '../../src/client/main';

test('bootClient returns null when #app is missing and mounts safely when present', async () => {
  expect(bootClient(document)).toBeNull();

  vi.stubGlobal('fetch', async () => Promise.reject(new Error('offline-dom')));
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: () => ({ matches: true }),
  });

  const root = document.createElement('main');
  root.id = 'app';
  document.body.append(root);

  const ctrl = bootClient(document);
  expect(ctrl).not.toBeNull();
  expect(document.documentElement.getAttribute('data-reduced-motion')).toBe('true');
  expect(root.querySelector('h1')?.textContent).toBe('VayuLens Urban Air Assistant');
  await new Promise((r) => setTimeout(r, 10));
  expect(root.textContent).toContain('Unable to load air quality data');
  vi.unstubAllGlobals();
});
