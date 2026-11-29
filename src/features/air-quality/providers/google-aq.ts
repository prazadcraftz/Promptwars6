import { z } from 'zod';
import { computeDualAqi } from '../aqi';
import type { AirQualityProvider, AirQualitySnapshot } from './ports';

const GoogleAqSchema = z.object({
  pollutants: z
    .array(
      z.object({
        code: z.string(),
        concentration: z.object({ value: z.number() }).optional(),
      }),
    )
    .optional(),
});

function readPollutant(
  list: ReadonlyArray<{ code: string; concentration?: { value: number } | undefined }>,
  code: string,
  fallback: number,
): number {
  const found = list.find((p) => p.code.toLowerCase() === code);
  const val = found?.concentration?.value;
  return val !== undefined && Number.isFinite(val) ? Number(val.toFixed(1)) : fallback;
}

export class GoogleMapsAqProvider implements AirQualityProvider {
  private readonly inner: AirQualityProvider;
  private readonly apiKey: string;
  private readonly fetchFn: typeof fetch;

  public constructor(inner: AirQualityProvider, apiKey: string, fetchFn: typeof fetch = fetch) {
    this.inner = inner;
    this.apiKey = apiKey;
    this.fetchFn = fetchFn;
  }

  public async fetchByCoords(lat: number, lon: number, locationName?: string): Promise<AirQualitySnapshot> {
    const base = await this.inner.fetchByCoords(lat, lon, locationName);
    try {
      const doFetch = this.fetchFn;
      const url = `https://airquality.googleapis.com/v1/currentConditions:lookup?key=${encodeURIComponent(this.apiKey)}`;
      const res = await doFetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          location: { latitude: lat, longitude: lon },
          extraComputations: ['POLLUTANT_CONCENTRATION'],
        }),
        signal: AbortSignal.timeout(3500),
      });
      if (!res.ok) return base;
      const parsed = GoogleAqSchema.safeParse(await res.json());
      const list = parsed.success ? parsed.data.pollutants : undefined;
      if (list === undefined || list.length === 0) return base;

      const sectors = base.sectors.map((s) => {
        if (s.sector !== 'center') return s;
        const snap = {
          pm25: readPollutant(list, 'pm25', s.pm25),
          pm10: readPollutant(list, 'pm10', s.pm10),
          no2: readPollutant(list, 'no2', s.no2),
          o3: readPollutant(list, 'o3', s.o3),
        };
        const dual = computeDualAqi(snap);
        return { ...s, ...snap, epaAqi: dual.epa.value, cpcbAqi: dual.cpcb.value };
      });
      return { ...base, providerName: `${base.providerName}+google-aq`, sectors };
    } catch {
      return base;
    }
  }
}
