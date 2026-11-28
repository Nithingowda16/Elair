import { Type } from '@google/genai';

/** Gemini structured output schema for personalized daily action plans. */
export const PLAN_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    air_quality_summary: { type: Type.STRING },
    risk_level: {
      type: Type.STRING,
      enum: ['Good', 'Moderate', 'Poor', 'Unhealthy', 'Very Unhealthy'],
    },
    main_recommendation: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        action: { type: Type.STRING },
        why: { type: Type.STRING },
        environmental_context: { type: Type.STRING },
      },
      required: ['title', 'action', 'why', 'environmental_context'],
    },
    best_outdoor_times: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          window: { type: Type.STRING },
          aqi_range: { type: Type.STRING },
          reason: { type: Type.STRING },
        },
        required: ['window', 'aqi_range', 'reason'],
      },
    },
    avoid_times: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          window: { type: Type.STRING },
          aqi_range: { type: Type.STRING },
          reason: { type: Type.STRING },
        },
        required: ['window', 'aqi_range', 'reason'],
      },
    },
    daily_recommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          time: { type: Type.STRING },
          title: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: ['Activity', 'Commute', 'Indoor', 'Exposure'],
          },
          what: { type: Type.STRING },
          why: { type: Type.STRING },
          environmental_context: { type: Type.STRING },
        },
        required: ['time', 'title', 'category', 'what', 'why', 'environmental_context'],
      },
    },
    transport_alternatives: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          current_mode: { type: Type.STRING },
          recommended_mode: { type: Type.STRING },
          rationale: { type: Type.STRING },
          emission_note: { type: Type.STRING },
        },
        required: ['current_mode', 'recommended_mode', 'rationale', 'emission_note'],
      },
    },
    indoor_recommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          action: { type: Type.STRING },
          why: { type: Type.STRING },
          environmental_context: { type: Type.STRING },
        },
        required: ['title', 'action', 'why', 'environmental_context'],
      },
    },
    impact_explanation: { type: Type.STRING },
    disclaimer: { type: Type.STRING },
  },
  required: [
    'air_quality_summary',
    'risk_level',
    'main_recommendation',
    'best_outdoor_times',
    'avoid_times',
    'daily_recommendations',
    'transport_alternatives',
    'indoor_recommendations',
    'impact_explanation',
    'disclaimer',
  ],
};

/** Gemini structured output schema for grounded chat answers. */
export const CHAT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    headline: { type: Type.STRING },
    answer: { type: Type.STRING },
    key_metrics: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          value: { type: Type.STRING },
        },
        required: ['label', 'value'],
      },
    },
    suggested_time: { type: Type.STRING },
    data_used: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    disclaimer: { type: Type.STRING },
  },
  required: ['headline', 'answer', 'key_metrics', 'suggested_time', 'data_used', 'disclaimer'],
};

/** Gemini structured output schema for routine exposure impact explanations. */
export const IMPACT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    key_differences: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    practical_next_step: { type: Type.STRING },
    disclaimer: { type: Type.STRING },
  },
  required: ['summary', 'key_differences', 'practical_next_step', 'disclaimer'],
};

/** Shared grounding rules injected into every Gemini call. */
export const GEMINI_SYSTEM_INSTRUCTION = `You are Elair, an urban air-quality decision assistant.
STRICT RULES:
1. Base EVERY number, pollutant value, AQI score, timestamp, and forecast window strictly on the Environmental Context JSON provided to you. NEVER invent, estimate, or alter AQI or pollutant measurements.
2. Explain clearly WHY each recommendation was made, referencing the supplied environmental metrics (e.g., PM2.5, O3, wind, humidity, forecast windows) and the user's lifestyle profile (age group, activities, commute mode, exposure level).
3. Recommend practical sustainable transport alternatives (e.g., Metro, Bus, Carpool, Walking during cleaner windows) and indoor air-quality actions (e.g., timed off-peak ventilation, HEPA filtration, keeping windows closed during peak pollution).
4. NEVER make medical diagnoses or guarantee safety/disease prevention. Never claim exact percentage health risk reductions. Always use cautious phrasing such as "may help reduce exposure", "consider limiting prolonged outdoor exertion", and "estimated relative exposure based on available data".
5. Return ONLY valid JSON matching the requested schema.`;
