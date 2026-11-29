import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, posix, resolve } from 'node:path';
import { expect, test } from 'vitest';

type Layer = 'config' | 'lib' | 'middleware' | 'features' | 'app' | 'index' | 'client';

const SERVER_RANK: Readonly<Record<Exclude<Layer, 'client'>, number>> = {
  config: 0,
  lib: 1,
  middleware: 2,
  features: 3,
  app: 4,
  index: 5,
};

const DIR_TO_LAYER: Readonly<Record<string, Layer>> = {
  config: 'config',
  lib: 'lib',
  middleware: 'middleware',
  features: 'features',
  client: 'client',
};

const IMPORT_RE = /(?:import|export)\s+[^'"]*?\s+from\s+['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
const CLIENT_BANNED_PKGS = ['hono', '@google/genai'];

function listTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = resolve(dir, entry);
    if (statSync(full).isDirectory()) out.push(...listTsFiles(full));
    else if (entry.endsWith('.ts') && !entry.endsWith('.d.ts')) out.push(full);
  }
  return out;
}

function getLayer(relPath: string): Layer {
  const norm = relPath.replaceAll('\\', '/');
  if (norm === 'src/app.ts' || norm.startsWith('src/app/')) return 'app';
  if (norm === 'src/index.ts') return 'index';
  const seg = norm.split('/')[1] ?? '';
  const mapped = Object.hasOwn(DIR_TO_LAYER, seg) ? DIR_TO_LAYER[seg] : undefined;
  if (mapped !== undefined) return mapped;
  throw new Error(`Unknown src layer for ${norm}`);
}

function resolveRelImport(srcRoot: string, fromFile: string, spec: string): string | null {
  if (!spec.startsWith('.')) return null;
  const fromDir = posix.dirname(fromFile.replaceAll('\\', '/'));
  const joined = posix.normalize(posix.join(fromDir, spec));
  for (const cand of [`${joined}.ts`, `${joined}/index.ts`, joined]) {
    try {
      if (statSync(resolve(srcRoot, '..', cand)).isFile()) return cand;
    } catch {
      continue;
    }
  }
  return null;
}

function extractImports(content: string): string[] {
  const specs: string[] = [];
  for (const match of content.matchAll(IMPORT_RE)) {
    const spec = match[1] ?? match[2];
    if (spec !== undefined) specs.push(spec);
  }
  return specs;
}

function assertAllowedEdge(sourceRel: string, targetSpec: string, resolvedTarget: string | null): void {
  const srcLayer = getLayer(sourceRel);
  if (srcLayer === 'client') {
    expect(CLIENT_BANNED_PKGS).not.toContain(targetSpec);
    if (resolvedTarget === null) return;
    expect(['client', 'config', 'lib', 'features']).toContain(getLayer(resolvedTarget));
    expect(resolvedTarget).not.toMatch(/\/providers\//);
    return;
  }
  if (resolvedTarget === null) return;
  const tgtLayer = getLayer(resolvedTarget);
  if (tgtLayer === 'client') throw new Error(`Server file ${sourceRel} must not import ${resolvedTarget}`);
  expect(SERVER_RANK[tgtLayer]).toBeLessThanOrEqual(SERVER_RANK[srcLayer]);
}

function visitNode(node: string, graph: Map<string, string[]>, state: Map<string, number>): string[] | null {
  state.set(node, 1);
  for (const next of graph.get(node) ?? []) {
    if (state.get(next) === 1) return [node, next];
    if (state.get(next) === undefined) {
      const hit = visitNode(next, graph, state);
      if (hit !== null) return hit;
    }
  }
  state.set(node, 2);
  return null;
}

test('enforces strict layer DAG and zero circular imports across src/', () => {
  const rootDir = resolve(dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '../..');
  const srcDir = resolve(rootDir, 'src');
  const graph = new Map<string, string[]>();
  for (const file of listTsFiles(srcDir)) {
    const rel = file.slice(rootDir.length + 1).replaceAll('\\', '/');
    const deps: string[] = [];
    for (const spec of extractImports(readFileSync(file, 'utf8'))) {
      const target = resolveRelImport(srcDir, rel, spec);
      assertAllowedEdge(rel, spec, target);
      if (target !== null) deps.push(target);
    }
    graph.set(rel, deps);
  }
  const state = new Map<string, number>();
  for (const node of graph.keys()) {
    if (state.get(node) === undefined) expect(visitNode(node, graph, state)).toBeNull();
  }
});
