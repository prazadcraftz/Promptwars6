import type { LocaleCode } from '../config/env';
import type { AqiStandard, GeoLocation, SectorId } from '../features/air-quality/types';
import type { DeterministicPlan } from '../features/plan/brief';
import type { HouseholdProfile } from '../features/plan/types';
import type { A11ySettings } from './a11y';
import type { AssistantOverlayResponse } from './api';
import type { ChatTurn } from './modals';

export type UiTab = 'overview' | 'telemetry' | 'indoor' | 'commutes';

export interface ClientState {
  location: GeoLocation;
  searchQuery: string;
  suggestions: readonly GeoLocation[];
  profile: HouseholdProfile;
  originSector: SectorId;
  destinationSector: SectorId;
  standard: AqiStandard;
  activeTab: UiTab;
  a11y: A11ySettings;
  isSpeaking: boolean;
  speechMessage: string;
  loadingPlan: boolean;
  loadingNarrative: boolean;
  errorMessage: string;
  plan: DeterministicPlan | null;
  assistant: AssistantOverlayResponse | null;
  chatHistory: ChatTurn[];
}

export const PRESET_CITIES: readonly [GeoLocation, ...GeoLocation[]] = [
  { name: 'New Delhi', country: 'India', admin1: 'Delhi', lat: 28.6139, lon: 77.209, timezone: 'Asia/Kolkata' },
  { name: 'Lahore', country: 'Pakistan', admin1: 'Punjab', lat: 31.5204, lon: 74.3587, timezone: 'Asia/Karachi' },
  { name: 'Mexico City', country: 'Mexico', admin1: 'CDMX', lat: 19.4326, lon: -99.1332, timezone: 'America/Mexico_City' },
  { name: 'London', country: 'United Kingdom', admin1: 'England', lat: 51.5072, lon: -0.1276, timezone: 'Europe/London' },
];

function defaultProfile(locale: LocaleCode): HouseholdProfile {
  return {
    mode: 'family',
    locale,
    ageGroup: 'adult',
    hasSensitiveMember: true,
    budgetTier: 'low_cost',
    commuteMode: 'solo_car',
    roomVolumeM3: 45,
    hasPurifier: false,
    sealing: 'standard',
    cookingFuel: 'lpg',
    notes: '',
  };
}

export function createInitialState(locale: LocaleCode = 'en', reducedMotion = false): ClientState {
  return {
    location: PRESET_CITIES[0],
    searchQuery: 'New Delhi',
    suggestions: [],
    profile: defaultProfile(locale),
    originSector: 'west',
    destinationSector: 'east',
    standard: 'epa_2024',
    activeTab: 'overview',
    a11y: { theme: 'light', highContrast: false, reducedMotion, plainText: false },
    isSpeaking: false,
    speechMessage: '',
    loadingPlan: false,
    loadingNarrative: false,
    errorMessage: '',
    plan: null,
    assistant: null,
    chatHistory: [],
  };
}
