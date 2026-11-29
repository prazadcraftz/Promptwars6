import type { z } from 'zod';
import { computeDualAqi } from '../aqi';
import type { HourlyMetPoint, SectorId, SectorReading } from '../types';
import { buildClimatologySnapshot, cardinalCoordinates } from './climatology';
import {
  OpenMeteoAqResponseSchema,
  OpenMeteoWeatherSchema,
  pickHourValue,
  type OpenMeteoAqSingleSchema,
} from './open-meteo-schema';
import type { AirQualityProvider, AirQualitySnapshot } from './ports';

const SECTOR_ORDER: readonly SectorId[] = ['center', 'north', 'south', 'east', 'west'];
type AqSingle = z.infer<typeof OpenMeteoAqSingleSchema>;
type WeatherData = z.infer<typeof OpenMeteoWeatherSchema>;

function pickCurrentHourIndex(times: readonly string[], utcOffsetSeconds: number): number {
  const prefix = new Date(Date.now() + utcOffsetSeconds * 1000).toISOString().slice(0, 13);
  const idx = times.findIndex((t) => t.startsWith(prefix));
  return idx >= 0 ? idx : 0;
}

function mapSectors(
  aqList: readonly AqSingle[],
  centerAq: AqSingle,
  coords: Record<SectorId, { lat: number; lon: number }>,
  currentIdx: number,
): SectorReading[] {
  return SECTOR_ORDER.map((sector, idx) => {
    const entry = aqList[idx] ?? centerAq;
    const snap = {
      pm25: Number(pickHourValue(entry.hourly.pm2_5, currentIdx, 0).toFixed(1)),
      pm10: Number(pickHourValue(entry.hourly.pm10, currentIdx, 0).toFixed(1)),
      no2: Number(pickHourValue(entry.hourly.nitrogen_dioxide, currentIdx, 0).toFixed(1)),
      o3: Number(pickHourValue(entry.hourly.ozone, currentIdx, 0).toFixed(1)),
    };
    const dual = computeDualAqi(snap);
    return { sector, lat: coords[sector].lat, lon: coords[sector].lon, ...snap, epaAqi: dual.epa.value, cpcbAqi: dual.cpcb.value };
  });
}

function mapHourly(centerAq: AqSingle, met: WeatherData): HourlyMetPoint[] {
  return centerAq.hourly.time.slice(0, 24).map((timestamp, i) => ({
    timestamp,
    pm25: Number(pickHourValue(centerAq.hourly.pm2_5, i, 0).toFixed(1)),
    pm10: Number(pickHourValue(centerAq.hourly.pm10, i, 0).toFixed(1)),
    no2: Number(pickHourValue(centerAq.hourly.nitrogen_dioxide, i, 0).toFixed(1)),
    o3: Number(pickHourValue(centerAq.hourly.ozone, i, 0).toFixed(1)),
    pblHeightM: Math.round(pickHourValue(met.hourly.boundary_layer_height, i, 400)),
    windSpeedMs: Number(pickHourValue(met.hourly.wind_speed_10m, i, 2).toFixed(2)),
    windDirectionDeg: Math.round(pickHourValue(met.hourly.wind_direction_10m, i, 0)),
    tempC: Number(pickHourValue(met.hourly.temperature_2m, i, 15).toFixed(1)),
    rhPct: Math.round(pickHourValue(met.hourly.relative_humidity_2m, i, 60)),
  }));
}

async function decodeResponses(
  aqRes: Response,
  metRes: Response,
): Promise<{ aqList: readonly AqSingle[]; centerAq: AqSingle; met: WeatherData } | null> {
  if (!aqRes.ok || !metRes.ok) return null;
  const aqParsed = OpenMeteoAqResponseSchema.safeParse(await aqRes.json());
  const metParsed = OpenMeteoWeatherSchema.safeParse(await metRes.json());
  if (!aqParsed.success || !metParsed.success) return null;
  const aqList = Array.isArray(aqParsed.data) ? aqParsed.data : [aqParsed.data];
  const centerAq = aqList[0];
  if (centerAq === undefined) return null;
  return { aqList, centerAq, met: metParsed.data };
}

export class OpenMeteoProvider implements AirQualityProvider {
  private readonly fetchFn: typeof fetch;

  public constructor(fetchFn: typeof fetch = fetch) {
    this.fetchFn = fetchFn;
  }

  public async fetchByCoords(lat: number, lon: number, locationName?: string): Promise<AirQualitySnapshot> {
    const coords = cardinalCoordinates(lat, lon);
    const lats = SECTOR_ORDER.map((s) => String(coords[s].lat)).join(',');
    const lons = SECTOR_ORDER.map((s) => String(coords[s].lon)).join(',');
    const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lats}&longitude=${lons}&hourly=pm2_5,pm10,nitrogen_dioxide,ozone&forecast_days=1&timezone=auto`;
    const metUrl = `https://api.open-meteo.com/v1/forecast?latitude=${String(lat)}&longitude=${String(lon)}&hourly=boundary_layer_height,wind_speed_10m,wind_direction_10m,temperature_2m,relative_humidity_2m&wind_speed_unit=ms&forecast_days=1&timezone=auto`;

    try {
      const doFetch = this.fetchFn;
      const [aqRes, metRes] = await Promise.all([
        doFetch(aqUrl, { signal: AbortSignal.timeout(4500) }),
        doFetch(metUrl, { signal: AbortSignal.timeout(4500) }),
      ]);
      const decoded = await decodeResponses(aqRes, metRes);
      if (decoded === null) return buildClimatologySnapshot(lat, lon, locationName);
      const utcOffsetSeconds = decoded.centerAq.utc_offset_seconds ?? 0;
      const timezone = decoded.centerAq.timezone ?? 'UTC';
      return {
        locationName: locationName ?? `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
        lat,
        lon,
        timezone,
        utcOffsetSeconds,
        fetchedAtIso: new Date().toISOString(),
        providerName: 'open-meteo',
        isOfflineFallback: false,
        sectors: mapSectors(decoded.aqList, decoded.centerAq, coords, pickCurrentHourIndex(decoded.centerAq.hourly.time, utcOffsetSeconds)),
        hourly: mapHourly(decoded.centerAq, decoded.met),
      };
    } catch {
      return buildClimatologySnapshot(lat, lon, locationName);
    }
  }
}
