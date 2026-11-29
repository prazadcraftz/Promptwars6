export interface CityClimatology {
  readonly name: string;
  readonly country: string;
  readonly admin1: string;
  readonly lat: number;
  readonly lon: number;
  readonly timezone: string;
  readonly utcOffsetSec: number;
  readonly basePm25: number;
  readonly basePm10: number;
  readonly baseNo2: number;
  readonly baseO3: number;
  readonly windMs: number;
  readonly windDeg: number;
  readonly tempC: number;
  readonly rhPct: number;
}

export const REGIONAL_CLIMATOLOGY: readonly [CityClimatology, ...CityClimatology[]] = [
  { name: 'New Delhi', country: 'India', admin1: 'Delhi', lat: 28.6139, lon: 77.209, timezone: 'Asia/Kolkata', utcOffsetSec: 19800, basePm25: 235, basePm10: 320, baseNo2: 68, baseO3: 32, windMs: 1.4, windDeg: 295, tempC: 11, rhPct: 78 },
  { name: 'Gurugram', country: 'India', admin1: 'Haryana', lat: 28.4595, lon: 77.0266, timezone: 'Asia/Kolkata', utcOffsetSec: 19800, basePm25: 215, basePm10: 295, baseNo2: 60, baseO3: 34, windMs: 1.6, windDeg: 290, tempC: 11, rhPct: 75 },
  { name: 'Noida', country: 'India', admin1: 'Uttar Pradesh', lat: 28.5355, lon: 77.391, timezone: 'Asia/Kolkata', utcOffsetSec: 19800, basePm25: 225, basePm10: 305, baseNo2: 64, baseO3: 31, windMs: 1.5, windDeg: 295, tempC: 11, rhPct: 77 },
  { name: 'Ghaziabad', country: 'India', admin1: 'Uttar Pradesh', lat: 28.6692, lon: 77.4538, timezone: 'Asia/Kolkata', utcOffsetSec: 19800, basePm25: 240, basePm10: 330, baseNo2: 70, baseO3: 30, windMs: 1.3, windDeg: 300, tempC: 11, rhPct: 79 },
  { name: 'Lucknow', country: 'India', admin1: 'Uttar Pradesh', lat: 26.8467, lon: 80.9462, timezone: 'Asia/Kolkata', utcOffsetSec: 19800, basePm25: 175, basePm10: 245, baseNo2: 52, baseO3: 36, windMs: 1.7, windDeg: 285, tempC: 13, rhPct: 74 },
  { name: 'Kanpur', country: 'India', admin1: 'Uttar Pradesh', lat: 26.4499, lon: 80.3319, timezone: 'Asia/Kolkata', utcOffsetSec: 19800, basePm25: 185, basePm10: 260, baseNo2: 54, baseO3: 35, windMs: 1.6, windDeg: 285, tempC: 13, rhPct: 74 },
  { name: 'Patna', country: 'India', admin1: 'Bihar', lat: 25.5941, lon: 85.1376, timezone: 'Asia/Kolkata', utcOffsetSec: 19800, basePm25: 195, basePm10: 270, baseNo2: 50, baseO3: 33, windMs: 1.5, windDeg: 280, tempC: 14, rhPct: 76 },
  { name: 'Kolkata', country: 'India', admin1: 'West Bengal', lat: 22.5726, lon: 88.3639, timezone: 'Asia/Kolkata', utcOffsetSec: 19800, basePm25: 135, basePm10: 190, baseNo2: 48, baseO3: 38, windMs: 2.0, windDeg: 340, tempC: 18, rhPct: 72 },
  { name: 'Mumbai', country: 'India', admin1: 'Maharashtra', lat: 19.076, lon: 72.8777, timezone: 'Asia/Kolkata', utcOffsetSec: 19800, basePm25: 68, basePm10: 125, baseNo2: 42, baseO3: 44, windMs: 3.1, windDeg: 310, tempC: 24, rhPct: 68 },
  { name: 'Bengaluru', country: 'India', admin1: 'Karnataka', lat: 12.9716, lon: 77.5946, timezone: 'Asia/Kolkata', utcOffsetSec: 19800, basePm25: 42, basePm10: 78, baseNo2: 34, baseO3: 48, windMs: 2.8, windDeg: 90, tempC: 21, rhPct: 62 },
  { name: 'Lahore', country: 'Pakistan', admin1: 'Punjab', lat: 31.5204, lon: 74.3587, timezone: 'Asia/Karachi', utcOffsetSec: 18000, basePm25: 255, basePm10: 340, baseNo2: 72, baseO3: 29, windMs: 1.2, windDeg: 300, tempC: 10, rhPct: 81 },
  { name: 'Karachi', country: 'Pakistan', admin1: 'Sindh', lat: 24.8607, lon: 67.0011, timezone: 'Asia/Karachi', utcOffsetSec: 18000, basePm25: 88, basePm10: 170, baseNo2: 46, baseO3: 40, windMs: 3.4, windDeg: 260, tempC: 21, rhPct: 60 },
  { name: 'Dhaka', country: 'Bangladesh', admin1: 'Dhaka', lat: 23.8103, lon: 90.4125, timezone: 'Asia/Dhaka', utcOffsetSec: 21600, basePm25: 185, basePm10: 255, baseNo2: 58, baseO3: 34, windMs: 1.6, windDeg: 320, tempC: 17, rhPct: 75 },
  { name: 'Kathmandu', country: 'Nepal', admin1: 'Bagmati', lat: 27.7172, lon: 85.324, timezone: 'Asia/Kathmandu', utcOffsetSec: 20700, basePm25: 125, basePm10: 185, baseNo2: 44, baseO3: 39, windMs: 1.3, windDeg: 270, tempC: 9, rhPct: 74 },
  { name: 'Beijing', country: 'China', admin1: 'Beijing', lat: 39.9042, lon: 116.4074, timezone: 'Asia/Shanghai', utcOffsetSec: 28800, basePm25: 62, basePm10: 95, baseNo2: 48, baseO3: 35, windMs: 2.6, windDeg: 330, tempC: 1, rhPct: 48 },
  { name: 'Seoul', country: 'South Korea', admin1: 'Seoul', lat: 37.5665, lon: 126.978, timezone: 'Asia/Seoul', utcOffsetSec: 32400, basePm25: 38, basePm10: 62, baseNo2: 44, baseO3: 42, windMs: 2.9, windDeg: 290, tempC: 2, rhPct: 55 },
  { name: 'Mexico City', country: 'Mexico', admin1: 'CDMX', lat: 19.4326, lon: -99.1332, timezone: 'America/Mexico_City', utcOffsetSec: -21600, basePm25: 44, basePm10: 76, baseNo2: 52, baseO3: 78, windMs: 1.8, windDeg: 45, tempC: 13, rhPct: 52 },
  { name: 'Santiago', country: 'Chile', admin1: 'Santiago', lat: -33.4489, lon: -70.6693, timezone: 'America/Santiago', utcOffsetSec: -10800, basePm25: 56, basePm10: 92, baseNo2: 49, baseO3: 44, windMs: 1.7, windDeg: 210, tempC: 11, rhPct: 68 },
  { name: 'Los Angeles', country: 'United States', admin1: 'California', lat: 34.0522, lon: -118.2437, timezone: 'America/Los_Angeles', utcOffsetSec: -28800, basePm25: 24, basePm10: 45, baseNo2: 42, baseO3: 64, windMs: 2.5, windDeg: 250, tempC: 16, rhPct: 54 },
  { name: 'London', country: 'United Kingdom', admin1: 'England', lat: 51.5072, lon: -0.1276, timezone: 'Europe/London', utcOffsetSec: 0, basePm25: 19, basePm10: 28, baseNo2: 38, baseO3: 36, windMs: 3.8, windDeg: 230, tempC: 6, rhPct: 82 },
  { name: 'Paris', country: 'France', admin1: 'Ile-de-France', lat: 48.8566, lon: 2.3522, timezone: 'Europe/Paris', utcOffsetSec: 3600, basePm25: 23, basePm10: 34, baseNo2: 41, baseO3: 35, windMs: 3.2, windDeg: 240, tempC: 5, rhPct: 80 },
  { name: 'Milan', country: 'Italy', admin1: 'Lombardy', lat: 45.4642, lon: 9.19, timezone: 'Europe/Rome', utcOffsetSec: 3600, basePm25: 54, basePm10: 72, baseNo2: 52, baseO3: 28, windMs: 1.4, windDeg: 90, tempC: 4, rhPct: 84 },
  { name: 'Warsaw', country: 'Poland', admin1: 'Masovia', lat: 52.2297, lon: 21.0122, timezone: 'Europe/Warsaw', utcOffsetSec: 3600, basePm25: 46, basePm10: 60, baseNo2: 36, baseO3: 30, windMs: 2.4, windDeg: 260, tempC: 1, rhPct: 83 },
  { name: 'Cairo', country: 'Egypt', admin1: 'Cairo', lat: 30.0444, lon: 31.2357, timezone: 'Africa/Cairo', utcOffsetSec: 7200, basePm25: 78, basePm10: 155, baseNo2: 55, baseO3: 46, windMs: 2.6, windDeg: 20, tempC: 17, rhPct: 58 },
  { name: 'Riyadh', country: 'Saudi Arabia', admin1: 'Riyadh', lat: 24.7136, lon: 46.6753, timezone: 'Asia/Riyadh', utcOffsetSec: 10800, basePm25: 64, basePm10: 145, baseNo2: 48, baseO3: 52, windMs: 3.0, windDeg: 350, tempC: 18, rhPct: 38 },
];
