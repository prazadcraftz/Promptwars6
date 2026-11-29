import type { AqiStandard, SectorId, SectorReading } from '../features/air-quality/types';
import type { EnrichedHour } from '../features/air-quality/ventilation';
import { el, svgEl } from './dom';
import type { UiDictionary } from './i18n';

const SECTOR_POS: Readonly<Record<SectorId, { x: number; y: number }>> = {
  center: { x: 130, y: 110 },
  north: { x: 130, y: 34 },
  south: { x: 130, y: 186 },
  east: { x: 214, y: 110 },
  west: { x: 46, y: 110 },
};

function aqiFill(aqi: number): string {
  if (aqi <= 50) return '#15803d';
  if (aqi <= 100) return '#b45309';
  if (aqi <= 200) return '#c2410c';
  return '#991b1b';
}

function buildHourlySrTable(doc: Document, hours: readonly EnrichedHour[]): HTMLElement {
  const table = el(doc, 'table', { className: 'sr-only' });
  const thead = el(doc, 'thead', undefined, el(doc, 'tr', undefined,
    el(doc, 'th', { attrs: { scope: 'col' }, text: 'Hour' }),
    el(doc, 'th', { attrs: { scope: 'col' }, text: 'PM2.5' }),
    el(doc, 'th', { attrs: { scope: 'col' }, text: 'PBL' }),
  ));
  const tbody = el(doc, 'tbody');
  for (const h of hours) {
    tbody.append(el(doc, 'tr', undefined,
      el(doc, 'td', { text: h.timestamp.slice(11, 16) }),
      el(doc, 'td', { text: `${String(h.pm25)} ug/m3` }),
      el(doc, 'td', { text: `PBL ${String(h.pblHeightM)} m` }),
    ));
  }
  table.append(thead, tbody);
  return table;
}

export function renderHourlySvgCard(doc: Document, hours: readonly EnrichedHour[], dict: UiDictionary): HTMLElement {
  const card = el(doc, 'section', { className: 'vl-card p-4 min-w-0', attrs: { 'aria-labelledby': 'chart-hourly-title' } });
  card.append(el(doc, 'h2', { className: 'text-base font-semibold', attrs: { id: 'chart-hourly-title' }, text: dict.chartHourlyTitle }));
  const svg = svgEl(doc, 'svg', { viewBox: '0 0 480 160', class: 'mt-2 w-full h-auto', role: 'img', 'aria-labelledby': 'chart-hourly-title' });
  const maxPm = Math.max(50, ...hours.map((h) => h.pm25));
  const maxPbl = Math.max(400, ...hours.map((h) => h.pblHeightM));
  const pmPoints: string[] = [];
  const pblPoints: string[] = [];

  hours.forEach((h, i) => {
    const x = 16 + (i / Math.max(1, hours.length - 1)) * 448;
    pmPoints.push(`${x.toFixed(1)},${(140 - (h.pm25 / maxPm) * 116).toFixed(1)}`);
    pblPoints.push(`${x.toFixed(1)},${(140 - (h.pblHeightM / maxPbl) * 116).toFixed(1)}`);
    if (h.ventilation.isInversionTrap) {
      svg.append(svgEl(doc, 'rect', { x: String(x - 6), y: '18', width: '12', height: '124', fill: 'rgba(185,28,28,0.14)' }));
    }
  });
  svg.append(svgEl(doc, 'polyline', { fill: 'none', stroke: '#b91c1c', 'stroke-width': '3', points: pmPoints.join(' ') }));
  svg.append(svgEl(doc, 'polyline', { fill: 'none', stroke: '#1d4ed8', 'stroke-width': '2', 'stroke-dasharray': '5 3', points: pblPoints.join(' ') }));
  card.append(svg, el(doc, 'p', { className: 'mt-1.5 text-xs vl-muted', text: dict.chartLegend }), buildHourlySrTable(doc, hours));
  return card;
}

export function renderRadarSvgCard(
  doc: Document,
  sectors: readonly SectorReading[],
  standard: AqiStandard,
  windDeg: number,
  dict: UiDictionary,
): HTMLElement {
  const card = el(doc, 'section', { className: 'vl-card p-4 min-w-0', attrs: { 'aria-labelledby': 'chart-radar-title' } });
  card.append(el(doc, 'h2', { className: 'text-base font-semibold', attrs: { id: 'chart-radar-title' }, text: dict.radarTitle }));
  const svg = svgEl(doc, 'svg', { viewBox: '0 0 260 220', class: 'mt-2 w-full max-w-xs mx-auto h-auto', role: 'img', 'aria-labelledby': 'chart-radar-title' });
  svg.append(svgEl(doc, 'circle', { cx: '130', cy: '110', r: '78', fill: 'none', stroke: 'currentColor', 'stroke-opacity': '0.35' }));
  svg.append(svgEl(doc, 'line', { x1: '130', y1: '110', x2: String(130 + Math.sin((windDeg * Math.PI) / 180) * 32), y2: String(110 - Math.cos((windDeg * Math.PI) / 180) * 32), stroke: 'currentColor', 'stroke-width': '2' }));

  const srList = el(doc, 'ul', { className: 'sr-only' });
  for (const s of sectors) {
    const pos = SECTOR_POS[s.sector];
    const aqi = standard === 'epa_2024' ? s.epaAqi : s.cpcbAqi;
    svg.append(svgEl(doc, 'circle', { cx: String(pos.x), cy: String(pos.y), r: '22', fill: aqiFill(aqi) }));
    const label = svgEl(doc, 'text', { x: String(pos.x), y: String(pos.y + 4), 'text-anchor': 'middle', fill: '#ffffff', 'font-size': '11', 'font-weight': '700' });
    label.textContent = `${s.sector.slice(0, 1).toUpperCase()} ${String(aqi)}`;
    svg.append(label);
    srList.append(el(doc, 'li', { text: `${s.sector}: AQI ${String(aqi)}, PM2.5 ${String(s.pm25)} ug/m3` }));
  }
  card.append(svg, srList);
  return card;
}
