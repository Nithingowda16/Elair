import crypto from 'node:crypto';
import { GoogleGenAI, Type } from '@google/genai';
import { AppError } from '../utils/appError.js';
import { logger } from '../utils/logger.js';
import { aiCache } from './cacheService.js';
import {
  geminiChatOutputSchema,
  geminiImpactOutputSchema,
  geminiPlanOutputSchema,
} from '../validators/aiSchemas.js';

const AI_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const DEFAULT_GEMINI_MODEL = 'gemini-3.1-flash-lite';
const FALLBACK_GEMINI_MODELS = ['gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-3-flash-preview', 'gemini-2.5-flash-lite'];

function isGeminiConfigured() {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 10 && !key.includes('your_gemini_api_key_here'));
}

function getClient() {
  if (!isGeminiConfigured()) {
    throw new AppError(
      'Google Gemini API key is not configured on the server. Add GEMINI_API_KEY to server/.env.',
      503,
      'AI_NOT_CONFIGURED',
      false
    );
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

function buildCompactEnvContext(envData) {
  const today = envData.forecastDays?.[0];
  const hourlySample = (today?.hours || [])
    .filter((h) => h.hour24 >= 5 && h.hour24 <= 22)
    .map((h) => ({
      time: h.label,
      aqi: h.aqi,
      category: h.category,
      pm25: h.pollutants.pm25,
      tempC: h.tempC,
      condition: h.condition,
    }));

  return {
    location: envData.location.displayName,
    lastUpdated: envData.meta.lastUpdated,
    source: envData.meta.source,
    currentAqi: envData.current.aqi,
    currentCategory: envData.current.category,
    dominantPollutant: envData.current.dominantPollutant,
    pollutantsUgM3: envData.current.pollutants,
    weather: envData.current.weather,
    bestOutdoorWindowToday: envData.todayWindows.bestWindow,
    peakPollutionWindowToday: envData.todayWindows.peakWindow,
    alerts: envData.alerts.map((a) => ({ event: a.event, severity: a.severity, headline: a.headline })),
    hourlyToday: hourlySample,
    threeDaySummary: (envData.forecastDays || []).map((d) => ({
      date: d.date,
      avgAqi: d.aqi,
      category: d.category,
      avgPm25: d.avgPm25,
      weather: d.weather.condition,
      bestWindow: d.bestWindow,
    })),
  };
}

const PLAN_RESPONSE_SCHEMA = {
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

const CHAT_RESPONSE_SCHEMA = {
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

const IMPACT_RESPONSE_SCHEMA = {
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

const SYSTEM_INSTRUCTION = `You are Elair, an urban air-quality decision assistant.
STRICT RULES:
1. Base EVERY number, pollutant value, AQI score, timestamp, and forecast window strictly on the Environmental Context JSON provided to you. NEVER invent, estimate, or alter AQI or pollutant measurements.
2. Explain clearly WHY each recommendation was made, referencing the supplied environmental metrics (e.g., PM2.5, O3, wind, humidity, forecast windows) and the user's lifestyle profile (age group, activities, commute mode, exposure level).
3. Recommend practical sustainable transport alternatives (e.g., Metro, Bus, Carpool, Walking during cleaner windows) and indoor air-quality actions (e.g., timed off-peak ventilation, HEPA filtration, keeping windows closed during peak pollution).
4. NEVER make medical diagnoses or guarantee safety/disease prevention. Never claim exact percentage health risk reductions. Always use cautious phrasing such as "may help reduce exposure", "consider limiting prolonged outdoor exertion", and "estimated relative exposure based on available data".
5. Return ONLY valid JSON matching the requested schema.`;

async function callGeminiStructured({ prompt, responseSchema, validator }) {
  const ai = getClient();
  const primaryModel = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  const candidateModels = [primaryModel, ...FALLBACK_GEMINI_MODELS.filter((m) => m !== primaryModel)];
  let lastError = null;

  for (const model of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema,
          temperature: 0.3,
        },
      });

      const text = response.text;
      if (!text) {
        throw new Error('Empty response from Gemini');
      }

      const rawJson = JSON.parse(text);
      const parsed = validator.safeParse(rawJson);
      if (!parsed.success) {
        throw new Error(`Schema validation failed: ${parsed.error.message}`);
      }
      return { data: parsed.data, model };
    } catch (err) {
      lastError = err;
      logger.warn(`Gemini model ${model} failed: ${err.message}`);
    }
  }

  if (lastError instanceof AppError) {
    throw lastError;
  }
  throw new AppError(
    'Unable to generate AI analysis right now. Please try again in a moment.',
    502,
    'AI_UPSTREAM_ERROR',
    true
  );
}

export async function generateDailyPlan({ envData, profile, forceRefresh = false }) {
  const compactContext = buildCompactEnvContext(envData);
  const hashInput = JSON.stringify({
    loc: envData.location.displayName,
    updated: envData.meta.lastUpdated,
    profile,
  });
  const cacheKey = `plan:${crypto.createHash('sha256').update(hashInput).digest('hex')}`;

  if (!forceRefresh) {
    const cached = aiCache.get(cacheKey);
    if (cached) {
      return { ...cached, aiMeta: { ...cached.aiMeta, cached: true } };
    }
  }

  const prompt = `Generate a personalized daily air-quality action plan as structured JSON.

USER PROFILE:
${JSON.stringify(profile, null, 2)}

ENVIRONMENTAL CONTEXT (WeatherAPI):
${JSON.stringify(compactContext, null, 2)}

Requirements:
- Provide 4 to 6 chronological daily_recommendations (e.g., 7:00 AM, 8:30 AM, 12:30 PM, 4:30 PM, 6:30 PM) tailored specifically to the user's ageGroup (${profile.ageGroup}), activities (${profile.activities.join(', ')}), transport (${profile.transport}), outdoorExposure (${profile.outdoorExposure}), and preferredTimes (${profile.preferredTimes.join(', ')}).
- Each daily_recommendation MUST fill "what", "why", and "environmental_context" using exact metrics from the Environmental Context above.
- Suggest realistic transport_alternatives for their current commute (${profile.transport}) and indoor_recommendations suitable for today's PM2.5/PM10/weather.
- Include a concise medical/scientific disclaimer noting estimates are based on available environmental data.`;

  const { data, model } = await callGeminiStructured({
    prompt,
    responseSchema: PLAN_RESPONSE_SCHEMA,
    validator: geminiPlanOutputSchema,
  });

  const result = {
    aiMeta: {
      mode: 'gemini',
      model,
      cached: false,
      generatedAt: new Date().toISOString(),
    },
    plan: data,
  };
  aiCache.set(cacheKey, result, AI_CACHE_TTL_MS);
  return result;
}

export async function generateChatAnswer({ envData, profile, message, history = [] }) {
  const compactContext = buildCompactEnvContext(envData);

  const recentHistory = history
    .slice(-6)
    .map((h) => `${h.role === 'user' ? 'User' : 'Elair'}: ${h.text}`)
    .join('\n');

  const prompt = `Answer the user's air-quality question as structured JSON.

USER PROFILE:
${JSON.stringify(profile, null, 2)}

ENVIRONMENTAL CONTEXT (WeatherAPI):
${JSON.stringify(compactContext, null, 2)}

RECENT CONVERSATION:
${recentHistory || 'None'}

USER QUESTION:
"${message}"

Instructions:
- Directly answer the question first in "headline" and concisely explain in "answer" using ONLY the exact environmental figures and hourly windows provided above.
- Populate "key_metrics" with 2 to 4 relevant metrics from the context (e.g., Current PM2.5, Forecast AQI, Wind).
- Populate "suggested_time" with a concrete time window or indoor suggestion grounded in today's hourly forecast.
- List exact data sources used in "data_used" (e.g., "WeatherAPI Current PM2.5", "Hourly AQI Forecast", "User Profile").`;

  const { data, model } = await callGeminiStructured({
    prompt,
    responseSchema: CHAT_RESPONSE_SCHEMA,
    validator: geminiChatOutputSchema,
  });

  return {
    aiMeta: {
      mode: 'gemini',
      model,
      generatedAt: new Date().toISOString(),
    },
    reply: data,
  };
}

export async function generateImpactExplanation({
  envData,
  profile,
  currentRoutine,
  recommendedRoutine,
  comparisonMetrics,
}) {
  const prompt = `Explain the routine comparison below as structured JSON.

USER PROFILE:
${JSON.stringify(profile)}

CURRENT CONDITIONS:
Location: ${envData.location.displayName}, AQI: ${envData.current.aqi} (${envData.current.category}), PM2.5: ${envData.current.pollutants.pm25} µg/m³, Best Window: ${JSON.stringify(envData.todayWindows.bestWindow)}, Peak Window: ${JSON.stringify(envData.todayWindows.peakWindow)}

CURRENT ROUTINE:
${JSON.stringify(currentRoutine)}

RECOMMENDED ROUTINE:
${JSON.stringify(recommendedRoutine)}

COMPUTED RELATIVE METRICS (Application Estimate):
${JSON.stringify(comparisonMetrics)}

Rules:
- Refer to these metrics ONLY as "estimated relative exposure" or "application estimate", never as medical certainty or exact health risk reduction.
- Be concise, practical, and grounded strictly in the provided data.`;

  const { data, model } = await callGeminiStructured({
    prompt,
    responseSchema: IMPACT_RESPONSE_SCHEMA,
    validator: geminiImpactOutputSchema,
  });

  return {
    aiMeta: {
      mode: 'gemini',
      model,
      generatedAt: new Date().toISOString(),
    },
    analysis: data,
  };
}
