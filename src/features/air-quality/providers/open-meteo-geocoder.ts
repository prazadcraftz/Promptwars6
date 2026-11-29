import { searchOfflineClimatology } from './climatology';
import { GeocodeApiSchema } from './open-meteo-schema';
import type { GeocoderProvider, GeoLocation } from './ports';

export class OpenMeteoGeocoder implements GeocoderProvider {
  private readonly fetchFn: typeof fetch;

  public constructor(fetchFn: typeof fetch = fetch) {
    this.fetchFn = fetchFn;
  }

  public async search(query: string): Promise<readonly GeoLocation[]> {
    const trimmed = query.trim();
    if (trimmed.length === 0) return [];
    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.searchParams.set('name', trimmed);
    url.searchParams.set('count', '5');
    url.searchParams.set('language', 'en');
    url.searchParams.set('format', 'json');
    try {
      const doFetch = this.fetchFn;
      const res = await doFetch(url.toString(), { signal: AbortSignal.timeout(4000) });
      if (!res.ok) return searchOfflineClimatology(trimmed);
      const parsed = GeocodeApiSchema.safeParse(await res.json());
      if (!parsed.success || parsed.data.results === undefined) return searchOfflineClimatology(trimmed);
      return parsed.data.results.slice(0, 5).map((r) => ({
        name: r.name,
        country: r.country ?? '',
        admin1: r.admin1 ?? '',
        lat: r.latitude,
        lon: r.longitude,
        timezone: r.timezone ?? 'UTC',
      }));
    } catch {
      return searchOfflineClimatology(trimmed);
    }
  }
}
