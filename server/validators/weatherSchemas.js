import { z } from 'zod';

const safeQueryRegex = /^[a-zA-Z0-9\s,.'-]{1,120}$/;

export const locationSearchQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(2, 'Please enter at least 2 characters to search.')
    .max(120, 'Location query is too long.')
    .refine((v) => safeQueryRegex.test(v), 'Location query contains unsupported characters.'),
});

export const forecastQuerySchema = z
  .object({
    q: z.string().trim().max(120).optional(),
    lat: z.coerce.number().min(-90).max(90).optional(),
    lon: z.coerce.number().min(-180).max(180).optional(),
  })
  .refine(
    (data) => Boolean(data.q && data.q.length >= 2) || (data.lat !== undefined && data.lon !== undefined),
    {
      message: 'Provide either a valid location query (q) or latitude and longitude coordinates.',
    }
  )
  .refine(
    (data) => !data.q || safeQueryRegex.test(data.q),
    {
      message: 'Location query contains unsupported characters.',
    }
  );

// Upstream WeatherAPI payload validation (defensive, strips unexpected extras)
const rawAirQualitySchema = z
  .object({
    co: z.number().nullable().optional(),
    no2: z.number().nullable().optional(),
    o3: z.number().nullable().optional(),
    so2: z.number().nullable().optional(),
    pm2_5: z.number().nullable().optional(),
    pm10: z.number().nullable().optional(),
    'us-epa-index': z.number().nullable().optional(),
    'gb-defra-index': z.number().nullable().optional(),
  })
  .passthrough();

export const weatherApiForecastPayloadSchema = z.object({
  location: z.object({
    name: z.string(),
    region: z.string().optional().default(''),
    country: z.string(),
    lat: z.number(),
    lon: z.number(),
    localtime: z.string(),
  }),
  current: z.object({
    last_updated: z.string(),
    temp_c: z.number(),
    feelslike_c: z.number(),
    humidity: z.number(),
    wind_kph: z.number(),
    precip_mm: z.number(),
    uv: z.number(),
    condition: z.object({
      text: z.string(),
      icon: z.string().optional().default(''),
    }),
    air_quality: rawAirQualitySchema.optional(),
  }),
  forecast: z.object({
    forecastday: z
      .array(
        z.object({
          date: z.string(),
          day: z.object({
            maxtemp_c: z.number(),
            mintemp_c: z.number(),
            avgtemp_c: z.number(),
            maxwind_kph: z.number(),
            totalprecip_mm: z.number(),
            avghumidity: z.number(),
            uv: z.number(),
            condition: z.object({
              text: z.string(),
              icon: z.string().optional().default(''),
            }),
            air_quality: rawAirQualitySchema.optional(),
          }),
          hour: z
            .array(
              z.object({
                time: z.string(),
                temp_c: z.number(),
                feelslike_c: z.number(),
                humidity: z.number(),
                wind_kph: z.number(),
                precip_mm: z.number(),
                uv: z.number(),
                condition: z.object({
                  text: z.string(),
                }),
                air_quality: rawAirQualitySchema.optional(),
              })
            )
            .optional()
            .default([]),
        })
      )
      .min(1),
  }),
  alerts: z
    .object({
      alert: z
        .array(
          z.object({
            headline: z.string().optional().default('Environmental Alert'),
            severity: z.string().optional().default('Moderate'),
            urgency: z.string().optional().default(''),
            areas: z.string().optional().default(''),
            category: z.string().optional().default('Weather'),
            event: z.string().optional().default('Advisory'),
            note: z.string().optional().default(''),
            desc: z.string().optional().default(''),
            instruction: z.string().optional().default(''),
            effective: z.string().optional().default(''),
            expires: z.string().optional().default(''),
          })
        )
        .optional()
        .default([]),
    })
    .optional(),
});

export const weatherApiSearchItemSchema = z.object({
  id: z.number().optional(),
  name: z.string(),
  region: z.string().optional().default(''),
  country: z.string(),
  lat: z.number(),
  lon: z.number(),
});

export const weatherApiSearchArraySchema = z.array(weatherApiSearchItemSchema);
