import { computeDualAqi } from '../aqi';
import type { HourlyMetPoint, SectorId, SectorReading } from '../types';
import { REGIONAL_CLIMATOLOGY, type CityClimatology } from './climatology-data';
import type { AirQualitySnapshot, GeoLocation } from './ports';

const SECTOR_FACTORS: Readonly<Record<SectorId, number>> = {
  center: 1.0,
  north: 0.86,
  south: 1.08,
  east: 1.05,
  west: 0.88,
};

export function cardinalCoordinates(lat: number, lon: number): Record<SectorId, { lat: number; lon: number }> {
  const dLat = 0.045;
  const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const dLon = dLat / cosLat;
  return {
    center: { lat, lon },
    north: { lat: Number((lat + dLat).toFixed(4)), lon },
    south: { lat: Number((lat - dLat).toFixed(4)), lon },
    east: { lat, lon: Number((lon + dLon).toFixed(4)) },
    west: { lat, lon: Number((lon - dLon).toFixed(4)) },
  };
}

function haversineSq(latA: number, lonA: number, latB: number, lonB: number): number {
  const dLat = latA - latB;
  const dLon = (lonA - lonB) * Math.cos(((latA + latB) * Math.PI) / 360);
  return dLat * dLat + dLon * dLon;
}

export function findNearestClimatology(lat: number, lon: number): CityClimatology {
  let nearest: CityClimatology = REGIONAL_CLIMATOLOGY[0];
  let bestDist = Infinity;
  for (const city of REGIONAL_CLIMATOLOGY) {
    const dist = haversineSq(lat, lon, city.lat, city.lon);
    if (dist < bestDist) {
      bestDist = dist;
      nearest = city;
    }
  }
  return nearest;
}

export function searchOfflineClimatology(query: string): readonly GeoLocation[] {
  const needle = query.trim().toLowerCase();
  return REGIONAL_CLIMATOLOGY.filter(
    (c) => c.name.toLowerCase().includes(needle) || c.country.toLowerCase().includes(needle),
  )
    .slice(0, 5)
    .map((c) => ({ name: c.name, country: c.country, admin1: c.admin1, lat: c.lat, lon: c.lon, timezone: c.timezone }));
}

function hourlyRegime(hour: number): { mult: number; o3Mult: number; pblHeightM: number; windMult: number; tempDelta: number; rhDelta: number } {
  if (hour >= 12 && hour <= 16) return { mult: 0.56, o3Mult: 1.4, pblHeightM: 980, windMult: 1.8, tempDelta: 5, rhDelta: -14 };
  if (hour <= 9 || hour >= 19) return { mult: 1.24, o3Mult: 0.8, pblHeightM: 185, windMult: 1.0, tempDelta: -2, rhDelta: 6 };
  return { mult: 0.92, o3Mult: 1.0, pblHeightM: 460, windMult: 1.2, tempDelta: 1, rhDelta: 0 };
}

function buildHourlyPoint(city: CityClimatology, baseDay: string, hour: number): HourlyMetPoint {
  const r = hourlyRegime(hour);
  return {
    timestamp: `${baseDay}T${String(hour).padStart(2, '0')}:00`,
    pm25: Number((city.basePm25 * r.mult).toFixed(1)),
    pm10: Number((city.basePm10 * r.mult).toFixed(1)),
    no2: Number((city.baseNo2 * r.mult).toFixed(1)),
    o3: Number((city.baseO3 * r.o3Mult).toFixed(1)),
    pblHeightM: r.pblHeightM,
    windSpeedMs: Number((city.windMs * r.windMult).toFixed(2)),
    windDirectionDeg: city.windDeg,
    tempC: Number((city.tempC + r.tempDelta).toFixed(1)),
    rhPct: Math.min(95, Math.max(25, Math.round(city.rhPct + r.rhDelta))),
  };
}

function buildClimatologySectors(city: CityClimatology, coords: Record<SectorId, { lat: number; lon: number }>): SectorReading[] {
  return (['center', 'north', 'south', 'east', 'west'] as const).map((sector) => {
    const f = SECTOR_FACTORS[sector];
    const snap = {
      pm25: Number((city.basePm25 * f).toFixed(1)),
      pm10: Number((city.basePm10 * f).toFixed(1)),
      no2: Number((city.baseNo2 * f).toFixed(1)),
      o3: city.baseO3,
    };
    const dual = computeDualAqi(snap);
    return { sector, lat: coords[sector].lat, lon: coords[sector].lon, ...snap, epaAqi: dual.epa.value, cpcbAqi: dual.cpcb.value };
  });
}

export function buildClimatologySnapshot(
  lat: number,
  lon: number,
  locationName?: string,
  nowIso = new Date().toISOString(),
): AirQualitySnapshot {
  const city = findNearestClimatology(lat, lon);
  const coords = cardinalCoordinates(lat, lon);
  const parsed = Date.parse(nowIso);
  const nowMs = Number.isFinite(parsed) ? parsed : Date.now();
  const baseDay = new Date(nowMs + city.utcOffsetSec * 1000).toISOString().slice(0, 10);
  return {
    locationName: locationName ?? `${city.name}, ${city.country}`,
    lat,
    lon,
    timezone: city.timezone,
    utcOffsetSeconds: city.utcOffsetSec,
    fetchedAtIso: nowIso,
    providerName: 'regional-climatology-offline',
    isOfflineFallback: true,
    sectors: buildClimatologySectors(city, coords),
    hourly: Array.from({ length: 24 }, (_, hour) => buildHourlyPoint(city, baseDay, hour)),
  };
}
