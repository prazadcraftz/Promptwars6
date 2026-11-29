import type { AirQualitySnapshot, GeoLocation } from '../types';

export type { AirQualitySnapshot, GeoLocation };

export interface GeocoderProvider {
  search(query: string): Promise<readonly GeoLocation[]>;
}

export interface AirQualityProvider {
  fetchByCoords(lat: number, lon: number, locationName?: string): Promise<AirQualitySnapshot>;
}
