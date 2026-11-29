import { applyA11ySettings, applyDocumentLocale, downloadIcsFile, speakSummary, stopSpeech } from './a11y';
import { fetchAssistant, fetchPlan, searchCities, sendChat } from './api';
import { getUiDictionary } from './i18n';
import { openChatDrawer, openFactorsModal } from './modals';
import { createInitialState, type ClientState } from './state';
import './styles/app.css';
import { renderHeaderControls, type ControlHandlers } from './views-controls';
import { renderResultsSection, type ResultHandlers } from './views-results';

export class VayuAppController {
  private readonly root: Element;
  private readonly doc: Document;
  private readonly state: ClientState;
  private readonly fetchFn: typeof fetch;

  public constructor(root: Element, initialState?: ClientState, fetchFn: typeof fetch = fetch) {
    this.root = root;
    this.doc = root.ownerDocument;
    this.state = initialState ?? createInitialState();
    this.fetchFn = fetchFn;
  }

  public render(): void {
    const dict = getUiDictionary(this.state.profile.locale);
    applyDocumentLocale(this.doc, this.state.profile.locale);
    applyA11ySettings(this.doc, this.state.a11y);
    this.root.replaceChildren(renderHeaderControls(this.doc, this.state, dict, this.controlHandlers()), renderResultsSection(this.doc, this.state, dict, this.resultHandlers()));
  }

  public async loadPlanAndNarrative(): Promise<void> {
    this.state.loadingPlan = true;
    this.state.loadingNarrative = true;
    this.state.errorMessage = '';
    this.state.assistant = null;
    this.render();
    try {
      const { lat, lon, name } = this.state.location;
      const sectors = { originSector: this.state.originSector, destinationSector: this.state.destinationSector };
      this.state.plan = await fetchPlan(lat, lon, name, this.state.profile, this.fetchFn, sectors);
      this.state.loadingPlan = false;
      this.render();
      this.state.assistant = await fetchAssistant(lat, lon, name, this.state.profile, this.fetchFn, sectors);
    } catch {
      this.state.errorMessage = 'Unable to load air quality data right now.';
    } finally {
      this.state.loadingPlan = false;
      this.state.loadingNarrative = false;
      this.render();
    }
  }

  private controlHandlers(): ControlHandlers {
    return {
      onSearch: (q) => {
        this.state.searchQuery = q;
        void searchCities(q, this.fetchFn).then((hits) => { this.state.suggestions = hits; this.render(); });
      },
      onSelectCity: (city) => { this.state.location = city; this.state.searchQuery = city.name; this.state.suggestions = []; void this.loadPlanAndNarrative(); },
      onModeChange: (mode) => { this.state.profile = { ...this.state.profile, mode }; void this.loadPlanAndNarrative(); },
      onProfileChange: (patch) => { this.state.profile = { ...this.state.profile, ...patch }; void this.loadPlanAndNarrative(); },
      onSectorsChange: (originSector, destinationSector) => { this.state.originSector = originSector; this.state.destinationSector = destinationSector; void this.loadPlanAndNarrative(); },
      onLocaleChange: (locale) => { this.state.profile = { ...this.state.profile, locale }; void this.loadPlanAndNarrative(); },
      onToggleTheme: () => { this.state.a11y = { ...this.state.a11y, theme: this.state.a11y.theme === 'light' ? 'dark' : 'light' }; this.render(); },
      onToggleContrast: () => { this.state.a11y = { ...this.state.a11y, highContrast: !this.state.a11y.highContrast }; this.render(); },
      onToggleMotion: () => { this.state.a11y = { ...this.state.a11y, reducedMotion: !this.state.a11y.reducedMotion }; this.render(); },
      onTogglePlainText: () => { this.state.a11y = { ...this.state.a11y, plainText: !this.state.a11y.plainText }; this.render(); },
      onToggleSpeech: () => { this.handleSpeech(); },
      onUpdateNotes: (notes) => { this.state.profile = { ...this.state.profile, notes }; },
      onAnalyze: () => { void this.loadPlanAndNarrative(); },
    };
  }

  private handleSpeech(): void {
    const win = this.doc.defaultView;
    if (win === null) return;
    if (this.state.isSpeaking) {
      stopSpeech(win);
      this.state.isSpeaking = false;
      this.state.speechMessage = '';
      this.render();
      return;
    }
    const text = this.state.assistant?.narrative.summary ?? `${this.state.location.name} AQI ${String(this.state.plan?.brief.epaAqi ?? 0)}`;
    const started = speakSummary(win, text, this.state.profile.locale);
    this.state.isSpeaking = started;
    this.state.speechMessage = started ? '' : getUiDictionary(this.state.profile.locale).speechUnavailable;
    this.render();
  }

  private resultHandlers(): ResultHandlers {
    const dict = getUiDictionary(this.state.profile.locale);
    return {
      onToggleStandard: (std) => { this.state.standard = std; this.render(); },
      onTabChange: (tab) => { this.state.activeTab = tab; this.render(); },
      onOpenFactors: (s, factors) => { openFactorsModal(this.doc, s, factors, dict); },
      onDownloadIcs: (ics) => { downloadIcsFile(this.doc, ics); },
      onOpenChat: () => {
        openChatDrawer(this.doc, dict, this.state.chatHistory, async (q) => (await sendChat(this.state.location.lat, this.state.location.lon, this.state.location.name, this.state.profile, q, this.state.chatHistory, this.fetchFn, { originSector: this.state.originSector, destinationSector: this.state.destinationSector })).reply);
      },
    };
  }
}

export function bootClient(doc: Document): VayuAppController | null {
  const root = doc.getElementById('app');
  if (root === null) return null;
  const win = doc.defaultView;
  const reduced = win !== null && 'matchMedia' in win && typeof win.matchMedia === 'function' && win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctrl = new VayuAppController(root, createInitialState('en', reduced));
  ctrl.render();
  void ctrl.loadPlanAndNarrative();
  return ctrl;
}

bootClient(document);
