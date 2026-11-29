import { expect, test } from 'vitest';
import { CachedAirQualityProvider, CachedGeocoder } from '../../src/features/air-quality/providers/cached';
import { buildClimatologySnapshot } from '../../src/features/air-quality/providers/climatology';
import { GoogleMapsAqProvider } from '../../src/features/air-quality/providers/google-aq';
import { OpenMeteoProvider } from '../../src/features/air-quality/providers/open-meteo';
import { OpenMeteoGeocoder } from '../../src/features/air-quality/providers/open-meteo-geocoder';
import { MemoryCacheAdapter } from '../../src/lib/cache';

function urlOf(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input;
  return input instanceof URL ? input.toString() : input.url;
}

function makeOpenMeteoAq(count: number, prefix = new Date().toISOString().slice(0, 10), offsetSec?: number): unknown {
  const hourTimes = Array.from({ length: 24 }, (_, h) => `${prefix}T${String(h).padStart(2, '0')}:00`);
  const single = {
    latitude: 28.6,
    longitude: 77.2,
    ...(offsetSec === undefined ? {} : { timezone: 'Asia/Kolkata', utc_offset_seconds: offsetSec }),
    hourly: { time: hourTimes, pm2_5: hourTimes.map(() => 180), pm10: hourTimes.map(() => 240), nitrogen_dioxide: hourTimes.map(() => 45), ozone: hourTimes.map(() => 30) },
  };
  return count === 1 ? single : Array.from({ length: count }, () => single);
}

test('OpenMeteoGeocoder handles live results, missing fields, non-ok, and offline fallback', async () => {
  const geoOk = new OpenMeteoGeocoder(async () => Promise.resolve(new Response(JSON.stringify({ results: [{ name: 'Delhi', latitude: 28.6, longitude: 77.2 }] }), { status: 200 })));
  expect(await geoOk.search('')).toEqual([]);
  expect((await geoOk.search('Delhi'))[0]).toMatchObject({ name: 'Delhi', country: '', admin1: '', timezone: 'UTC' });

  const geoEmptyRes = new OpenMeteoGeocoder(async () => Promise.resolve(new Response('{}', { status: 200 })));
  expect((await geoEmptyRes.search('Delhi'))[0]?.name).toBe('New Delhi');

  const geoErr = new OpenMeteoGeocoder(async () => Promise.reject(new Error('net')));
  expect((await geoErr.search('Delhi')).length).toBeGreaterThan(0);
  const geo500 = new OpenMeteoGeocoder(async () => Promise.resolve(new Response('err', { status: 500 })));
  expect((await geo500.search('Lahore'))[0]?.name).toBe('Lahore');
});

test('OpenMeteoProvider handles batch, single object, timezone=auto, unbound fetch, and fallbacks', async () => {
  async function strictBatchFetch(this: unknown, url: RequestInfo | URL): Promise<Response> {
    expect(this).toBeUndefined();
    expect(urlOf(url)).toContain('timezone=auto');
    const istDay = new Date(Date.now() + 19800_000).toISOString().slice(0, 10);
    if (urlOf(url).includes('air-quality')) return Promise.resolve(new Response(JSON.stringify(makeOpenMeteoAq(5, istDay, 19800)), { status: 200 }));
    return Promise.resolve(new Response(JSON.stringify({ timezone: 'Asia/Kolkata', utc_offset_seconds: 19800, hourly: { time: ['t0'], boundary_layer_height: [220], wind_speed_10m: [2.1], wind_direction_10m: [290], temperature_2m: [11], relative_humidity_2m: [75] } }), { status: 200 }));
  }
  const aqBatch = new OpenMeteoProvider(strictBatchFetch);
  const batchSnap = await aqBatch.fetchByCoords(28.6, 77.2, 'Delhi');
  expect(batchSnap.sectors.length).toBe(5);
  expect(batchSnap.timezone).toBe('Asia/Kolkata');
  expect(batchSnap.utcOffsetSeconds).toBe(19800);
  expect(buildClimatologySnapshot(28.6, 77.2, undefined, 'invalid').timezone).toBe('Asia/Kolkata');

  const aqSingle = new OpenMeteoProvider(async (url) => {
    if (urlOf(url).includes('air-quality')) return Promise.resolve(new Response(JSON.stringify(makeOpenMeteoAq(1, '2020-01-01')), { status: 200 }));
    return Promise.resolve(new Response(JSON.stringify({ hourly: { time: ['t0'], boundary_layer_height: [null], wind_speed_10m: [2], wind_direction_10m: [0], temperature_2m: [10], relative_humidity_2m: [50] } }), { status: 200 }));
  });
  expect((await aqSingle.fetchByCoords(28.6, 77.2)).isOfflineFallback).toBe(false);

  const aqBadStatus = new OpenMeteoProvider(async () => Promise.resolve(new Response('fail', { status: 502 })));
  expect((await aqBadStatus.fetchByCoords(28.6, 77.2)).isOfflineFallback).toBe(true);

  const aqEmpty = new OpenMeteoProvider(async (url) => {
    if (urlOf(url).includes('air-quality')) return Promise.resolve(new Response('[]', { status: 200 }));
    return Promise.resolve(new Response(JSON.stringify({ hourly: { time: ['t0'], boundary_layer_height: [300], wind_speed_10m: [2], wind_direction_10m: [0], temperature_2m: [10], relative_humidity_2m: [50] } }), { status: 200 }));
  });
  expect((await aqEmpty.fetchByCoords(28.6, 77.2)).isOfflineFallback).toBe(true);
  const aqBadSchema = new OpenMeteoProvider(async () => Promise.resolve(new Response('{}', { status: 200 })));
  expect((await aqBadSchema.fetchByCoords(28.6, 77.2)).isOfflineFallback).toBe(true);
  expect((await new OpenMeteoProvider(async () => Promise.reject(new Error('timeout'))).fetchByCoords(28.6, 77.2)).isOfflineFallback).toBe(true);
});

test('GoogleMapsAqProvider and Cache decorators enrich and cache cleanly', async () => {
  const cache = new MemoryCacheAdapter();
  const baseSnap = buildClimatologySnapshot(28.6, 77.2);
  const offlineInner = { fetchByCoords: async () => Promise.resolve(baseSnap) };
  const gAq = new GoogleMapsAqProvider(offlineInner, 'key', async () =>
    Promise.resolve(new Response(JSON.stringify({ pollutants: [{ code: 'pm25', concentration: { value: 199.5 } }, { code: 'no2' }] }), { status: 200 })),
  );
  expect((await gAq.fetchByCoords(28.6, 77.2)).sectors[0]?.pm25).toBe(199.5);
  expect((await new GoogleMapsAqProvider(offlineInner, 'key', async () => Promise.resolve(new Response('{}', { status: 403 }))).fetchByCoords(28.6, 77.2)).isOfflineFallback).toBe(true);
  expect((await new GoogleMapsAqProvider(offlineInner, 'key', async () => Promise.resolve(new Response('{"pollutants":"bad"}', { status: 200 }))).fetchByCoords(28.6, 77.2)).providerName).toBe('regional-climatology-offline');
  expect((await new GoogleMapsAqProvider(offlineInner, 'key', async () => Promise.resolve(new Response('{"pollutants":[]}', { status: 200 }))).fetchByCoords(28.6, 77.2)).providerName).toBe('regional-climatology-offline');
  expect((await new GoogleMapsAqProvider(offlineInner, 'key', async () => Promise.reject(new Error('fail'))).fetchByCoords(28.6, 77.2)).providerName).toBe('regional-climatology-offline');

  const cachedEmptyGeo = new CachedGeocoder({ search: async () => Promise.resolve([]) }, cache);
  expect(await cachedEmptyGeo.search('Nowhere')).toEqual([]);
  const cachedGeo = new CachedGeocoder({ search: async () => Promise.resolve([{ name: 'Delhi', country: 'IN', admin1: 'DL', lat: 28.6, lon: 77.2, timezone: 'IST' }]) }, cache);
  expect(await cachedGeo.search('')).toEqual([]);
  expect((await cachedGeo.search('Delhi'))[0]?.name).toBe('Delhi');
  expect((await cachedGeo.search('Delhi'))[0]?.name).toBe('Delhi');

  expect((await new CachedAirQualityProvider(offlineInner, cache).fetchByCoords(10, 10)).isOfflineFallback).toBe(true);
  const liveInner = { fetchByCoords: async () => Promise.resolve({ ...baseSnap, isOfflineFallback: false }) };
  const cachedAq = new CachedAirQualityProvider(liveInner, cache);
  expect((await cachedAq.fetchByCoords(28.6, 77.2)).sectors.length).toBe(5);
  expect((await cachedAq.fetchByCoords(28.6, 77.2)).locationName).toBe('New Delhi, India');
  expect((await cachedAq.fetchByCoords(28.6, 77.2, 'Custom')).locationName).toBe('Custom');
});
