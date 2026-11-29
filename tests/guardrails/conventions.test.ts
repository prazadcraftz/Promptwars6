import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { expect, test } from 'vitest';

const MAX_LINES = 120;

const UNSAFE_DOM_PATTERNS: readonly RegExp[] = [
  /\.innerHTML\b/,
  /\.outerHTML\b/,
  /\.insertAdjacentHTML\b/,
  /\bdocument\.write\b/,
  /\beval\s*\(/,
  /\bnew\s+Function\s*\(/,
];

const NODE_BUILTINS_RE = /from\s+['"](?:node:|fs|path|child_process|crypto|http|https)['"]|\bprocess\.env\b/;

function collectTsFiles(dir: string): string[] {
  const files: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = resolve(dir, name);
    if (statSync(full).isDirectory()) {
      files.push(...collectTsFiles(full));
    } else if (name.endsWith('.ts') && !name.endsWith('.d.ts')) {
      files.push(full);
    }
  }
  return files;
}

function repoRoot(): string {
  const here = dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  return resolve(here, '../..');
}

test('keeps every TypeScript file in src/ and tests/ at or under 120 lines', () => {
  const root = repoRoot();
  const files = [...collectTsFiles(resolve(root, 'src')), ...collectTsFiles(resolve(root, 'tests'))];
  for (const file of files) {
    const lineCount = readFileSync(file, 'utf8').split(/\r?\n/).length;
    expect(lineCount, `${file} has ${String(lineCount)} lines`).toBeLessThanOrEqual(MAX_LINES);
  }
});

test('bans unsafe DOM sinks and Node built-ins in src/', () => {
  const root = repoRoot();
  const srcFiles = collectTsFiles(resolve(root, 'src'));
  for (const file of srcFiles) {
    const content = readFileSync(file, 'utf8');
    for (const pattern of UNSAFE_DOM_PATTERNS) {
      expect(pattern.test(content), `${file} matched ${pattern.source}`).toBe(false);
    }
    expect(NODE_BUILTINS_RE.test(content), `${file} imported Node built-in`).toBe(false);
  }
});
