import type { CachePort } from '../../../lib/cache';
import { isRecord } from '../../../lib/guards';
import type { AirQualityProvider, AirQualitySnapshot, GeocoderProvider, GeoLocation } from './ports';

const PLACE_TTL_SEC = 24 * 60 * 60;
const AIR_TTL_SEC = 10 * 60;

function isGeoLocationArray(value: unknown): value is readonly GeoLocation[] {
  return Array.isArray(value) && value.every((item) => isRecord(item) && typeof item['name'] === 'string');
}

function isAirSnapshot(value: unknown): value is AirQualitySnapshot {
  return (
    isRecord(value)
    && typeof value['timezone'] === 'string'
    && typeof value['utcOffsetSeconds'] === 'number'
    && Array.isArray(value['sectors'])
    && Array.isArray(value['hourly'])
  );
}

export class CachedGeocoder implements GeocoderProvider {
  private readonly inner: GeocoderProvider;
  private readonly cache: CachePort;

  public constructor(inner: GeocoderProvider, cache: CachePort) {
    this.inner = inner;
    this.cache = cache;
  }

  public async search(query: string): Promise<readonly GeoLocation[]> {
    const normalized = query.trim().toLowerCase();
    if (normalized.length === 0) return [];
    const key = `place:v1:${normalized}`;
    const hit = await this.cache.getJson(key, isGeoLocationArray);
    if (hit !== null) return hit;
    const fresh = await this.inner.search(query);
    if (fresh.length > 0) await this.cache.putJson(key, fresh, PLACE_TTL_SEC);
    return fresh;
  }
}

export class CachedAirQualityProvider implements AirQualityProvider {
  private readonly inner: AirQualityProvider;
  private readonly cache: CachePort;

  public constructor(inner: AirQualityProvider, cache: CachePort) {
    this.inner = inner;
    this.cache = cache;
  }

  public async fetchByCoords(lat: number, lon: number, locationName?: string): Promise<AirQualitySnapshot> {
    const key = `air:v2:${lat.toFixed(2)}:${lon.toFixed(2)}`;
    const hit = await this.cache.getJson(key, isAirSnapshot);
    if (hit !== null) return locationName !== undefined ? { ...hit, locationName } : hit;
    const fresh = await this.inner.fetchByCoords(lat, lon, locationName);
    if (!fresh.isOfflineFallback) await this.cache.putJson(key, fresh, AIR_TTL_SEC);
    return fresh;
  }
}
