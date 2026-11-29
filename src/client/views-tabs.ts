import type { AqiStandard, SectorReading } from '../features/air-quality/types';
import { el } from './dom';
import type { UiDictionary } from './i18n';
import type { UiTab } from './state';

const TABS: readonly UiTab[] = ['overview', 'telemetry', 'indoor', 'commutes'];

function tabLabel(tab: UiTab, dict: UiDictionary): string {
  const map: Readonly<Record<UiTab, string>> = {
    overview: dict.tabOverview,
    telemetry: dict.tabTelemetry,
    indoor: dict.tabIndoor,
    commutes: dict.tabCommutes,
  };
  return map[tab];
}

export function renderTabBar(doc: Document, activeTab: UiTab, dict: UiDictionary, onSelect: (tab: UiTab) => void): HTMLElement {
  const bar = el(doc, 'div', { className: 'vl-card p-1.5 flex flex-wrap gap-1.5', attrs: { role: 'tablist', 'aria-label': dict.actionsTitle } });
  for (const tab of TABS) {
    const active = tab === activeTab;
    const btn = el(doc, 'button', {
      className: active ? 'vl-btn-primary rounded-lg px-3 py-1.5 text-xs font-semibold' : 'vl-btn-ghost rounded-lg px-3 py-1.5 text-xs font-medium',
      attrs: { type: 'button', role: 'tab', id: `tab-${tab}`, 'aria-selected': active ? 'true' : 'false', 'aria-controls': `panel-${tab}` },
      text: tabLabel(tab, dict),
    });
    btn.addEventListener('click', () => { onSelect(tab); });
    bar.append(btn);
  }
  return bar;
}

export function renderTabPanel(doc: Document, tab: UiTab, activeTab: UiTab, ...children: readonly HTMLElement[]): HTMLElement {
  const panel = el(doc, 'section', {
    className: 'space-y-4',
    attrs: { role: 'tabpanel', id: `panel-${tab}`, 'aria-labelledby': `tab-${tab}` },
  }, ...children);
  panel.hidden = tab !== activeTab;
  return panel;
}

export function renderSectorCards(doc: Document, sectors: readonly SectorReading[], standard: AqiStandard, dict: UiDictionary): HTMLElement {
  const wrap = el(doc, 'section', { className: 'vl-card p-4 space-y-2.5 min-w-0' }, el(doc, 'h2', { className: 'text-base font-semibold', text: dict.sectorsGridTitle }));
  const grid = el(doc, 'div', { className: 'grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5' });
  for (const s of sectors) {
    const aqi = standard === 'epa_2024' ? s.epaAqi : s.cpcbAqi;
    const badgeCls = aqi > 100 ? 'vl-badge-trap rounded px-2 py-0.5 text-xs font-bold vl-kpi' : 'vl-badge-ok rounded px-2 py-0.5 text-xs font-bold vl-kpi';
    grid.append(el(doc, 'div', { className: 'vl-tile p-3 space-y-1.5 min-w-0' },
      el(doc, 'div', { className: 'flex items-center justify-between gap-2' }, el(doc, 'span', { className: 'text-sm font-semibold', text: dict.optSector[s.sector] }), el(doc, 'span', { className: badgeCls, text: `AQI ${String(aqi)}` })),
      el(doc, 'p', { className: 'text-xs vl-muted vl-kpi', text: `PM2.5 ${String(s.pm25)} · PM10 ${String(s.pm10)}` }),
      el(doc, 'p', { className: 'text-xs vl-muted vl-kpi', text: `NO2 ${String(s.no2)} · O3 ${String(s.o3)}` }),
    ));
  }
  wrap.append(grid);
  return wrap;
}
