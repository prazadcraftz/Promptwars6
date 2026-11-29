import {
  CPCB_NO2_UGM3,
  CPCB_O3_UGM3,
  CPCB_PM10,
  CPCB_PM25,
  EPA_2024_NO2_PPB,
  EPA_2024_O3_PPB,
  EPA_2024_PM10,
  EPA_2024_PM25,
  truncateDecimals,
  type Breakpoint,
  type BreakpointTable,
  type PollutantSpec,
} from './aqi-breakpoints';
import type { AqiCategoryKey, AqiResult, AqiStandard, DualAqiResult, PollutantKey, PollutantSnapshot } from './types';

const NO2_UGM3_PER_PPB = 1.88;
const O3_UGM3_PER_PPB = 1.96;

const EPA_SPECS: readonly PollutantSpec[] = [
  { key: 'pm25', table: EPA_2024_PM25, convert: (v) => truncateDecimals(v, 1) },
  { key: 'pm10', table: EPA_2024_PM10, convert: (v) => truncateDecimals(v, 0) },
  { key: 'no2', table: EPA_2024_NO2_PPB, convert: (v) => truncateDecimals(v / NO2_UGM3_PER_PPB, 0) },
  { key: 'o3', table: EPA_2024_O3_PPB, convert: (v) => truncateDecimals(v / O3_UGM3_PER_PPB, 0) },
];

const CPCB_SPECS: readonly PollutantSpec[] = [
  { key: 'pm25', table: CPCB_PM25, convert: (v) => truncateDecimals(v, 1) },
  { key: 'pm10', table: CPCB_PM10, convert: (v) => truncateDecimals(v, 0) },
  { key: 'no2', table: CPCB_NO2_UGM3, convert: (v) => truncateDecimals(v, 0) },
  { key: 'o3', table: CPCB_O3_UGM3, convert: (v) => truncateDecimals(v, 0) },
];

function evaluateBand(conc: number, table: BreakpointTable): { index: number; category: AqiCategoryKey } {
  let selected: Breakpoint = table[0];
  for (const band of table) {
    selected = band;
    if (conc <= band.cHi) break;
  }
  const slope = (selected.iHi - selected.iLo) / (selected.cHi - selected.cLo);
  const index = Math.round(slope * (conc - selected.cLo) + selected.iLo);
  return { index, category: selected.category };
}

function computeComposite(
  standard: AqiStandard,
  specs: readonly PollutantSpec[],
  snapshot: PollutantSnapshot,
): AqiResult {
  const subIndices: Record<PollutantKey, number> = { pm25: 0, pm10: 0, no2: 0, o3: 0 };
  let topValue = -1;
  let topKey: PollutantKey = 'pm25';
  let topCat: AqiCategoryKey = 'good';

  for (const spec of specs) {
    const conc = spec.convert(snapshot[spec.key]);
    const evaluated = evaluateBand(conc, spec.table);
    subIndices[spec.key] = evaluated.index;
    if (evaluated.index > topValue) {
      topValue = evaluated.index;
      topKey = spec.key;
      topCat = evaluated.category;
    }
  }
  return { standard, value: topValue, category: topCat, dominantPollutant: topKey, subIndices };
}

export function computeEpa2024Aqi(snapshot: PollutantSnapshot): AqiResult {
  return computeComposite('epa_2024', EPA_SPECS, snapshot);
}

export function computeCpcbNaqi(snapshot: PollutantSnapshot): AqiResult {
  return computeComposite('cpcb_naqi', CPCB_SPECS, snapshot);
}

export function computeDualAqi(snapshot: PollutantSnapshot): DualAqiResult {
  return {
    epa: computeEpa2024Aqi(snapshot),
    cpcb: computeCpcbNaqi(snapshot),
  };
}
