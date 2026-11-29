import type { GeoLocation, SectorId } from '../features/air-quality/types';
import type { DeterministicPlan, PlanBrief } from '../features/plan/brief';
import type { AssistantNarrative, ChatReply } from '../features/plan/schemas';
import type { HouseholdProfile } from '../features/plan/types';
import { isRecord } from '../lib/guards';

export interface SectorPair {
  readonly originSector: SectorId;
  readonly destinationSector: SectorId;
}

const DEFAULT_SECTORS: SectorPair = { originSector: 'west', destinationSector: 'east' };

export interface AssistantOverlayResponse {
  readonly ok: true;
  readonly brief: PlanBrief;
  readonly source: 'gemini' | 'gemini_repair' | 'rules' | 'cache';
  readonly model: string;
  readonly promptGuardFlags: readonly string[];
  readonly narrative: AssistantNarrative;
}

export interface ChatResponse {
  readonly ok: true;
  readonly source: 'gemini' | 'gemini_repair' | 'rules' | 'cache';
  readonly model: string;
  readonly promptGuardFlags: readonly string[];
  readonly reply: ChatReply;
}

function isGeoLocation(v: unknown): v is GeoLocation {
  return isRecord(v) && typeof v['name'] === 'string' && typeof v['lat'] === 'number' && typeof v['lon'] === 'number';
}

function isDeterministicPlan(v: unknown): v is DeterministicPlan {
  return (
    isRecord(v) &&
    isRecord(v['brief']) &&
    Array.isArray(v['sectors']) &&
    Array.isArray(v['hourly']) &&
    isRecord(v['cstr']) &&
    isRecord(v['corridor']) &&
    Array.isArray(v['strategies'])
  );
}

function isAssistantOverlay(v: unknown): v is AssistantOverlayResponse {
  return isRecord(v) && isRecord(v['narrative']) && typeof v['source'] === 'string' && Array.isArray(v['promptGuardFlags']);
}

function isChatResponse(v: unknown): v is ChatResponse {
  return isRecord(v) && isRecord(v['reply']) && typeof v['source'] === 'string' && Array.isArray(v['promptGuardFlags']);
}

async function postJsonApi(url: string, body: unknown, fetchFn: typeof fetch): Promise<unknown> {
  const res = await fetchFn(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`API ${String(res.status)}`);
  return res.json();
}

export async function searchCities(query: string, fetchFn: typeof fetch = fetch): Promise<readonly GeoLocation[]> {
  const res = await fetchFn(`/api/geocode?q=${encodeURIComponent(query)}`);
  if (!res.ok) return [];
  const data: unknown = await res.json();
  if (!isRecord(data) || !Array.isArray(data['results'])) return [];
  return data['results'].filter(isGeoLocation);
}

export async function fetchPlan(
  lat: number,
  lon: number,
  locationName: string,
  profile: HouseholdProfile,
  fetchFn: typeof fetch = fetch,
  sectors: SectorPair = DEFAULT_SECTORS,
): Promise<DeterministicPlan> {
  const data = await postJsonApi('/api/plan', { lat, lon, locationName, profile, ...sectors }, fetchFn);
  if (!isRecord(data) || !isDeterministicPlan(data['plan'])) throw new Error('Invalid plan response');
  return data['plan'];
}

export async function fetchAssistant(
  lat: number,
  lon: number,
  locationName: string,
  profile: HouseholdProfile,
  fetchFn: typeof fetch = fetch,
  sectors: SectorPair = DEFAULT_SECTORS,
): Promise<AssistantOverlayResponse> {
  const data = await postJsonApi('/api/assistant', { lat, lon, locationName, profile, ...sectors }, fetchFn);
  if (!isAssistantOverlay(data)) throw new Error('Invalid assistant response');
  return data;
}

export async function sendChat(
  lat: number,
  lon: number,
  locationName: string,
  profile: HouseholdProfile,
  question: string,
  history: ReadonlyArray<{ role: 'user' | 'assistant'; text: string }>,
  fetchFn: typeof fetch = fetch,
  sectors: SectorPair = DEFAULT_SECTORS,
): Promise<ChatResponse> {
  const data = await postJsonApi('/api/chat', { lat, lon, locationName, profile, ...sectors, question, history }, fetchFn);
  if (!isChatResponse(data)) throw new Error('Invalid chat response');
  return data;
}
