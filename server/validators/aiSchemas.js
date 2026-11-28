import { z } from 'zod';

export const AGE_GROUPS = ['Child', 'Adult', 'Senior'];
export const DAILY_ACTIVITIES = [
  'College',
  'Office',
  'Walking',
  'Running',
  'Cycling',
  'Outdoor sports',
  'Shopping',
  'Other',
];
export const TRANSPORT_MODES = [
  'Walking',
  'Bicycle',
  'Motorcycle',
  'Car',
  'Bus',
  'Metro',
  'Cab',
  'Carpool',
];
export const EXPOSURE_LEVELS = ['Low', 'Medium', 'High'];
export const TIME_PERIODS = [
  'Early Morning (5–8 AM)',
  'Morning (8–11 AM)',
  'Midday (11 AM–3 PM)',
  'Late Afternoon (3–6 PM)',
  'Evening (6–9 PM)',
  'Night (9 PM+)',
];

export const userProfileSchema = z.object({
  ageGroup: z.enum(AGE_GROUPS).default('Adult'),
  activities: z.array(z.enum(DAILY_ACTIVITIES)).min(1).max(8).default(['Office', 'Walking']),
  transport: z.enum(TRANSPORT_MODES).default('Metro'),
  outdoorExposure: z.enum(EXPOSURE_LEVELS).default('Medium'),
  preferredTimes: z.array(z.enum(TIME_PERIODS)).min(1).max(6).default(['Morning (8–11 AM)', 'Evening (6–9 PM)']),
});

export const locationRefSchema = z
  .object({
    q: z.string().trim().max(120).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lon: z.number().min(-180).max(180).optional(),
  })
  .refine((d) => Boolean(d.q && d.q.length >= 2) || (d.lat !== undefined && d.lon !== undefined), {
    message: 'A valid location is required.',
  });

export const aiPlanRequestSchema = z.object({
  location: locationRefSchema,
  profile: userProfileSchema,
  forceRefresh: z.boolean().optional().default(false),
});

export const aiChatRequestSchema = z.object({
  location: locationRefSchema,
  profile: userProfileSchema,
  message: z.string().trim().min(2, 'Please enter a question.').max(500, 'Question is too long (max 500 characters).'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(1000),
      })
    )
    .max(8)
    .optional()
    .default([]),
});

export const aiImpactRequestSchema = z.object({
  location: locationRefSchema,
  profile: userProfileSchema,
  currentRoutine: z.object({
    transport: z.enum(TRANSPORT_MODES),
    exerciseLocation: z.enum(['Outdoors', 'Indoors']),
    outdoorMinutes: z.number().min(10).max(600),
    windowVentilation: z.enum(['Open during peak hours', 'Open all day', 'Timed off-peak ventilation']),
  }),
  recommendedRoutine: z.object({
    transport: z.enum(TRANSPORT_MODES),
    exerciseLocation: z.enum(['Outdoors', 'Indoors']),
    outdoorMinutes: z.number().min(10).max(600),
    windowVentilation: z.enum(['Open during peak hours', 'Open all day', 'Timed off-peak ventilation']),
  }),
});

export const geminiPlanOutputSchema = z.object({
  air_quality_summary: z.string().min(10),
  risk_level: z.enum(['Good', 'Moderate', 'Poor', 'Unhealthy', 'Very Unhealthy']),
  main_recommendation: z.object({
    title: z.string().min(3),
    action: z.string().min(5),
    why: z.string().min(5),
    environmental_context: z.string().min(5),
  }),
  best_outdoor_times: z.array(
    z.object({
      window: z.string(),
      aqi_range: z.string(),
      reason: z.string(),
    })
  ),
  avoid_times: z.array(
    z.object({
      window: z.string(),
      aqi_range: z.string(),
      reason: z.string(),
    })
  ),
  daily_recommendations: z
    .array(
      z.object({
        time: z.string(),
        title: z.string(),
        category: z.enum(['Activity', 'Commute', 'Indoor', 'Exposure']),
        what: z.string(),
        why: z.string(),
        environmental_context: z.string(),
      })
    )
    .min(3),
  transport_alternatives: z.array(
    z.object({
      current_mode: z.string(),
      recommended_mode: z.string(),
      rationale: z.string(),
      emission_note: z.string(),
    })
  ),
  indoor_recommendations: z.array(
    z.object({
      title: z.string(),
      action: z.string(),
      why: z.string(),
      environmental_context: z.string(),
    })
  ),
  impact_explanation: z.string().min(10),
  disclaimer: z.string().min(10),
});

export const geminiChatOutputSchema = z.object({
  headline: z.string().min(3),
  answer: z.string().min(10),
  key_metrics: z.array(
    z.object({
      label: z.string(),
      value: z.string(),
    })
  ),
  suggested_time: z.string(),
  data_used: z.array(z.string()).min(1),
  disclaimer: z.string().min(10),
});

export const geminiImpactOutputSchema = z.object({
  summary: z.string().min(10),
  key_differences: z.array(z.string()).min(2),
  practical_next_step: z.string().min(5),
  disclaimer: z.string().min(10),
});
