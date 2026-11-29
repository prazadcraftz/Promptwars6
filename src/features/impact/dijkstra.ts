import type { SectorId } from '../air-quality/types';
import type { ModeSpec } from './transport-factors';

export interface CorridorEdge {
  readonly from: SectorId;
  readonly to: SectorId;
  readonly distanceKm: number;
}

export interface RouteSummary {
  readonly path: readonly SectorId[];
  readonly distanceKm: number;
  readonly durationMin: number;
  readonly inhaledDoseUg: number;
}

const ALL_SECTORS: readonly SectorId[] = ['center', 'north', 'south', 'east', 'west'];
const BASE_GRAPH_EDGES: readonly CorridorEdge[] = [
  { from: 'west', to: 'center', distanceKm: 5.0 },
  { from: 'center', to: 'east', distanceKm: 5.0 },
  { from: 'north', to: 'center', distanceKm: 5.0 },
  { from: 'center', to: 'south', distanceKm: 5.0 },
  { from: 'west', to: 'north', distanceKm: 7.1 },
  { from: 'north', to: 'east', distanceKm: 7.1 },
  { from: 'east', to: 'south', distanceKm: 7.1 },
  { from: 'south', to: 'west', distanceKm: 7.1 },
];

interface NeighborStep {
  readonly to: SectorId;
  readonly distanceKm: number;
  readonly doseUg: number;
  readonly cost: number;
}

interface NodeState {
  readonly cost: number;
  readonly distanceKm: number;
  readonly doseUg: number;
  readonly path: readonly SectorId[];
}

function buildAdjacency(
  sectors: Readonly<Record<SectorId, number>>,
  spec: ModeSpec,
  byDistance: boolean,
  edges: readonly CorridorEdge[],
): Readonly<Record<SectorId, NeighborStep[]>> {
  const adj: Record<SectorId, NeighborStep[]> = { center: [], north: [], south: [], east: [], west: [] };
  for (const edge of edges) {
    const meanPm = (sectors[edge.from] + sectors[edge.to]) / 2;
    const doseUg = meanPm * spec.cabinPenetration * (edge.distanceKm / spec.speedKmh) * spec.inhalationM3h;
    const cost = byDistance ? edge.distanceKm : doseUg;
    adj[edge.from].push({ to: edge.to, distanceKm: edge.distanceKm, doseUg, cost });
    adj[edge.to].push({ to: edge.from, distanceKm: edge.distanceKm, doseUg, cost });
  }
  return adj;
}

function pickNextSector(unvisited: Set<SectorId>, states: Partial<Record<SectorId, NodeState>>): SectorId {
  let bestNode: SectorId = 'center';
  let bestCost = Infinity;
  for (const node of unvisited) {
    const candidate = states[node]?.cost ?? Infinity;
    if (candidate <= bestCost) {
      bestCost = candidate;
      bestNode = node;
    }
  }
  return bestNode;
}

function relaxNeighbors(currState: NodeState, steps: readonly NeighborStep[], states: Partial<Record<SectorId, NodeState>>): void {
  for (const step of steps) {
    const nextCost = currState.cost + step.cost;
    if (nextCost < (states[step.to]?.cost ?? Infinity)) {
      states[step.to] = {
        cost: nextCost,
        distanceKm: currState.distanceKm + step.distanceKm,
        doseUg: currState.doseUg + step.doseUg,
        path: [...currState.path, step.to],
      };
    }
  }
}

export function solveSectorRoute(
  origin: SectorId,
  destination: SectorId,
  sectors: Readonly<Record<SectorId, number>>,
  spec: ModeSpec,
  byDistance: boolean,
  edges: readonly CorridorEdge[] = BASE_GRAPH_EDGES,
): RouteSummary {
  const adj = buildAdjacency(sectors, spec, byDistance, edges);
  const states: Partial<Record<SectorId, NodeState>> = {
    [origin]: { cost: 0, distanceKm: 0, doseUg: 0, path: [origin] },
  };
  const unvisited = new Set<SectorId>(ALL_SECTORS);
  while (unvisited.size > 0) {
    const current = pickNextSector(unvisited, states);
    unvisited.delete(current);
    const currState = states[current];
    if (current === destination || currState === undefined) break;
    relaxNeighbors(currState, adj[current], states);
  }
  const finalState = states[destination] ?? { cost: 0, distanceKm: 0, doseUg: 0, path: [origin] };
  return {
    path: finalState.path,
    distanceKm: Number(finalState.distanceKm.toFixed(2)),
    durationMin: Math.round((finalState.distanceKm / spec.speedKmh) * 60),
    inhaledDoseUg: Number(finalState.doseUg.toFixed(1)),
  };
}
