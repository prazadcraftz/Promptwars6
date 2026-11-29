import { z } from 'zod';

const NumberArraySchema = z.array(z.number().nullable()).min(1);

export const GeocodeApiSchema = z.object({
  results: z
    .array(
      z.object({
        name: z.string(),
        country: z.string().optional(),
        admin1: z.string().optional(),
        latitude: z.number(),
        longitude: z.number(),
        timezone: z.string().optional(),
      }),
    )
    .optional(),
});

export const OpenMeteoAqSingleSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  timezone: z.string().optional(),
  utc_offset_seconds: z.number().optional(),
  hourly: z.object({
    time: z.array(z.string()).min(1),
    pm2_5: NumberArraySchema,
    pm10: NumberArraySchema,
    nitrogen_dioxide: NumberArraySchema,
    ozone: NumberArraySchema,
  }),
});

export const OpenMeteoAqResponseSchema = z.union([
  z.array(OpenMeteoAqSingleSchema),
  OpenMeteoAqSingleSchema,
]);

export const OpenMeteoWeatherSchema = z.object({
  timezone: z.string().optional(),
  utc_offset_seconds: z.number().optional(),
  hourly: z.object({
    time: z.array(z.string()).min(1),
    boundary_layer_height: NumberArraySchema,
    wind_speed_10m: NumberArraySchema,
    wind_direction_10m: NumberArraySchema,
    temperature_2m: NumberArraySchema,
    relative_humidity_2m: NumberArraySchema,
  }),
});

export function pickHourValue(arr: readonly (number | null)[], index: number, fallback: number): number {
  const raw = arr[index];
  return raw !== null && raw !== undefined && Number.isFinite(raw) ? raw : fallback;
}
