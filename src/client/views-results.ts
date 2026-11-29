import type { AqiStandard } from '../features/air-quality/types';
import { CR_BOX_CADR_M3H } from '../features/impact/factors';
import type { DeterministicPlan } from '../features/plan/brief';
import type { StrategyMatch } from '../features/plan/types';
import { renderHourlySvgCard, renderRadarSvgCard } from './charts';
import { el } from './dom';
import type { UiDictionary } from './i18n';
import { renderCorridorCard, renderCstrLabCard } from './labs';
import type { ClientState, UiTab } from './state';
import { renderSectorCards, renderTabBar, renderTabPanel } from './views-tabs';

export interface ResultHandlers {
  readonly onToggleStandard: (std: AqiStandard) => void;
  readonly onTabChange: (tab: UiTab) => void;
  readonly onOpenFactors: (strategy: StrategyMatch, factors: DeterministicPlan['factors']) => void;
  readonly onOpenChat: () => void;
  readonly onDownloadIcs: (icsContent: string) => void;
}

function buildCalendarRow(doc: Document, plan: DeterministicPlan, dict: UiDictionary, h: ResultHandlers): HTMLElement {
  const icsBtn = el(doc, 'button', { className: 'vl-btn-ghost rounded px-2 py-1', attrs: { type: 'button' }, text: dict.calendarDownload });
  icsBtn.addEventListener('click', () => { h.onDownloadIcs(plan.calendar.icsContent); });
  return el(doc, 'div', { className: 'flex flex-wrap items-center gap-2 text-xs' },
    el(doc, 'span', { text: `${dict.bestWindowLabel}: ${plan.brief.bestWindowStartHour}–${plan.brief.bestWindowEndHour} (${plan.brief.timezone})` }),
    el(doc, 'span', { text: `${dict.worstWindowLabel}: ${plan.brief.worstWindowStartHour}–${plan.brief.worstWindowEndHour}` }),
    el(doc, 'a', { className: 'vl-btn-primary rounded px-2 py-1 font-medium', attrs: { href: plan.calendar.googleCalendarUrl, target: '_blank', rel: 'noopener noreferrer' }, text: dict.calendarAdd }),
    icsBtn,
  );
}

function buildStandardButtons(doc: Document, std: AqiStandard, dict: UiDictionary, h: ResultHandlers): HTMLElement {
  const epaBtn = el(doc, 'button', { className: std === 'epa_2024' ? 'vl-btn-primary rounded px-2.5 py-1 text-xs' : 'vl-btn-ghost rounded px-2.5 py-1 text-xs', attrs: { type: 'button' }, text: dict.epaLabel });
  const cpcbBtn = el(doc, 'button', { className: std === 'cpcb_naqi' ? 'vl-btn-primary rounded px-2.5 py-1 text-xs' : 'vl-btn-ghost rounded px-2.5 py-1 text-xs', attrs: { type: 'button' }, text: dict.cpcbLabel });
  epaBtn.addEventListener('click', () => { h.onToggleStandard('epa_2024'); }); cpcbBtn.addEventListener('click', () => { h.onToggleStandard('cpcb_naqi'); });
  return el(doc, 'div', { className: 'flex gap-1.5' }, epaBtn, cpcbBtn);
}

function renderBannerCard(doc: Document, plan: DeterministicPlan, state: ClientState, dict: UiDictionary, h: ResultHandlers): HTMLElement {
  const active = state.standard === 'epa_2024' ? plan.currentDualAqi.epa : plan.currentDualAqi.cpcb;
  const vent = plan.currentVentilation;
  const ventCls = `${vent.isInversionTrap ? 'vl-badge-trap' : 'vl-badge-ok'} inline-block rounded px-2 py-0.5 text-xs font-semibold`;
  const aqiTile = el(doc, 'div', { className: 'vl-tile p-3 space-y-1' },
    el(doc, 'p', { className: 'text-xs vl-muted', text: `${dict.standardToggleLabel} (${state.standard === 'epa_2024' ? dict.epaLabel : dict.cpcbLabel})` }),
    el(doc, 'p', { className: 'text-3xl font-bold vl-kpi', text: `${String(active.value)} · ${dict.catNames[active.category]}` }),
    el(doc, 'p', { className: 'vl-muted text-xs', text: `PM2.5 ${String(plan.brief.pm25)} ug/m3 · PM10 ${String(plan.brief.pm10)} · NO2 ${String(plan.brief.no2)}` }),
  );
  const ventTile = el(doc, 'div', { className: 'vl-tile p-3 space-y-1.5' },
    el(doc, 'span', { className: ventCls, text: vent.isInversionTrap ? dict.pblTrapLabel : dict.pblClearLabel }),
    el(doc, 'p', { className: 'text-xs font-medium vl-kpi', text: `PBL ${String(vent.pblHeightM)} m · Wind ${String(vent.windSpeedMs)} m/s · Vc ${String(vent.ventilationCoeffM2s)} m2/s` }),
  );
  const card = el(doc, 'section', { className: 'vl-card p-4 space-y-3 min-w-0 vl-pulse' },
    el(doc, 'div', { className: 'flex flex-wrap items-center justify-between gap-2' }, el(doc, 'h2', { className: 'text-lg font-bold', text: plan.snapshot.locationName }), buildStandardButtons(doc, state.standard, dict, h)),
    el(doc, 'div', { className: 'grid gap-3 md:grid-cols-3' }, aqiTile, ventTile, el(doc, 'div', { className: 'vl-tile p-3' }, buildCalendarRow(doc, plan, dict, h))),
  );
  if (plan.calendar.isNextDayRollover) card.append(el(doc, 'p', { className: 'vl-muted text-xs', text: dict.calendarCaveat }));
  if (plan.snapshot.isOfflineFallback) card.append(el(doc, 'p', { className: 'vl-muted text-xs', text: dict.offlineNotice }));
  return card;
}

function renderNarrativeCard(doc: Document, state: ClientState, dict: UiDictionary, h: ResultHandlers): HTMLElement {
  const card = el(doc, 'section', { className: 'vl-card p-4 space-y-3 min-w-0' });
  const chatBtn = el(doc, 'button', { className: 'vl-btn-primary rounded px-3 py-1.5 text-xs font-semibold', attrs: { type: 'button' }, text: dict.openChatBtn });
  chatBtn.addEventListener('click', h.onOpenChat);
  card.append(el(doc, 'div', { className: 'flex flex-wrap items-center justify-between gap-2' }, el(doc, 'h2', { className: 'text-base font-semibold', text: dict.narrativeTitle }), chatBtn));
  if (state.assistant === null) {
    card.append(el(doc, 'p', { className: 'vl-muted text-sm', text: dict.narrativeLoading }));
    return card;
  }
  const n = state.assistant.narrative;
  if (state.assistant.promptGuardFlags.length > 0) {
    card.append(el(doc, 'p', { className: 'vl-badge-trap rounded px-2 py-1 text-xs', text: `${dict.guardNotice} ${state.assistant.promptGuardFlags.join(', ')}` }));
  }
  const tiles = el(doc, 'div', { className: 'grid gap-2.5 md:grid-cols-3 text-sm' }, el(doc, 'p', { className: 'vl-tile p-3', text: `${n.summary} ${n.routineBrief}` }), el(doc, 'p', { className: 'vl-tile p-3', text: n.iaqBrief }), el(doc, 'p', { className: 'vl-tile p-3', text: `${n.alternativeBrief} ${n.impactExplanation}` }));
  card.append(tiles, el(doc, 'p', { className: 'text-xs vl-muted', text: `${n.disclaimer} (${state.assistant.source}: ${state.assistant.model})` }));
  return card;
}

function renderStrategiesGrid(doc: Document, plan: DeterministicPlan, dict: UiDictionary, h: ResultHandlers): HTMLElement {
  const section = el(doc, 'section', { className: 'space-y-2' }, el(doc, 'h2', { className: 'text-base font-semibold', text: dict.actionsTitle }));
  const grid = el(doc, 'div', { className: 'grid gap-3 md:grid-cols-2' });
  for (const s of plan.strategies.slice(0, 6)) {
    const calcBtn = el(doc, 'button', { className: 'vl-btn-ghost rounded px-2.5 py-1 text-xs font-medium', attrs: { type: 'button' }, text: dict.howCalculated });
    calcBtn.addEventListener('click', () => { h.onOpenFactors(s, plan.factors); });
    grid.append(el(doc, 'article', { className: 'vl-card p-3 space-y-1.5 min-w-0' },
      el(doc, 'p', { className: 'text-xs vl-muted uppercase', text: `${s.category} · ${s.costTier}` }),
      el(doc, 'h3', { className: 'text-sm font-semibold', text: dict.strategyTitles[s.id] ?? s.id }),
      el(doc, 'p', { className: 'text-xs font-medium', text: `${String(s.avoidedDoseUgDay)} ${dict.unitUgDay} · ${String(s.avoidedCo2eKgWeek)} ${dict.unitCo2Week}` }),
      calcBtn,
    ));
  }
  section.append(grid);
  return section;
}

export function renderResultsSection(doc: Document, state: ClientState, dict: UiDictionary, h: ResultHandlers): HTMLElement {
  const wrap = el(doc, 'div', { className: 'space-y-4 mt-4', attrs: { id: 'results', tabindex: '-1' } });
  if (state.errorMessage.length > 0) wrap.append(el(doc, 'p', { className: 'vl-badge-trap rounded p-3 text-sm', text: state.errorMessage }));
  if (state.plan === null) {
    wrap.append(el(doc, 'p', { className: 'vl-muted text-sm', text: state.loadingPlan ? '...' : dict.narrativeLoading }));
    return wrap;
  }
  const p = state.plan;
  const plainText = el(doc, 'section', { className: state.a11y.plainText ? 'vl-card p-4 text-sm space-y-1' : 'sr-only', attrs: { 'aria-label': 'Plain-text summary' } },
    el(doc, 'p', { text: `${p.snapshot.locationName}: EPA AQI ${String(p.brief.epaAqi)}, CPCB ${String(p.brief.cpcbAqi)}, Vc ${String(p.brief.ventilationCoeffM2s)} m2/s. Best window ${p.brief.bestWindowStartHour}-${p.brief.bestWindowEndHour}.` }),
  );
  const cadr = state.profile.hasPurifier ? CR_BOX_CADR_M3H.medium : CR_BOX_CADR_M3H.low;
  const chartsGrid = el(doc, 'div', { className: 'grid gap-4 md:grid-cols-2' }, renderHourlySvgCard(doc, p.hourly, dict), renderRadarSvgCard(doc, p.sectors, state.standard, p.hourly[0]?.windDirectionDeg ?? 290, dict));
  const panels = [
    renderTabPanel(doc, 'overview', state.activeTab, renderNarrativeCard(doc, state, dict, h), renderStrategiesGrid(doc, p, dict, h)),
    renderTabPanel(doc, 'telemetry', state.activeTab, chartsGrid, renderSectorCards(doc, p.sectors, state.standard, dict)),
    renderTabPanel(doc, 'indoor', state.activeTab, renderCstrLabCard(doc, p.brief.pm25, state.profile.ageGroup, state.profile.roomVolumeM3, cadr, state.profile.sealing, dict)),
    renderTabPanel(doc, 'commutes', state.activeTab, renderCorridorCard(doc, p.corridor, dict)),
  ];
  wrap.append(renderBannerCard(doc, p, state, dict, h), plainText, renderTabBar(doc, state.activeTab, dict, h.onTabChange), ...panels);
  return wrap;
}
