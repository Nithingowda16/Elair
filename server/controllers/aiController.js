import { getEnvironmentalForecast } from '../services/weatherApiService.js';
import {
  generateChatAnswer,
  generateDailyPlan,
  generateImpactExplanation,
} from '../services/geminiService.js';
import {
  getAssistantHistory,
  getLatestDailyPlan,
  getLatestImpactAnalysis,
  saveAssistantExchange,
  saveDailyPlan,
  saveEnvironmentalSnapshot,
  saveImpactAnalysis,
} from '../services/historyStoreService.js';
import { compareRoutines } from '../utils/impactModel.js';

function getLocationKey(location) {
  if (location.lat !== undefined && location.lon !== undefined) {
    return `${location.lat.toFixed(4)},${location.lon.toFixed(4)}`;
  }
  return (location.q || '').trim().toLowerCase();
}

export async function generatePlanController(req, res, next) {
  try {
    const { location, profile, forceRefresh } = req.validatedBody;
    const envData = await getEnvironmentalForecast(location);
    const locKey = getLocationKey(location);
    await saveEnvironmentalSnapshot(req.user.id, locKey, envData);

    const result = await generateDailyPlan({ envData, profile, forceRefresh });
    const responsePayload = {
      location: envData.location,
      weatherMeta: envData.meta,
      ...result,
    };
    await saveDailyPlan(req.user.id, locKey, responsePayload);

    res.json(responsePayload);
  } catch (err) {
    next(err);
  }
}

export async function getLatestPlanController(req, res, next) {
  try {
    const loc = req.user.savedLocation;
    if (!loc) {
      return res.json({ planData: null });
    }
    const planData = await getLatestDailyPlan(req.user.id, getLocationKey(loc));
    return res.json({ planData });
  } catch (err) {
    return next(err);
  }
}

export async function askAssistantController(req, res, next) {
  try {
    const { location, profile, message, history } = req.validatedBody;
    const envData = await getEnvironmentalForecast(location);
    const result = await generateChatAnswer({ envData, profile, message, history });

    const messageId = await saveAssistantExchange(req.user.id, {
      locationName: envData.location.displayName,
      question: message,
      reply: result.reply,
      aiMeta: result.aiMeta,
      lastUpdated: envData.meta.lastUpdated,
    });

    res.json({
      id: messageId,
      location: envData.location,
      weatherMeta: envData.meta,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

export async function getChatHistoryController(req, res, next) {
  try {
    const history = await getAssistantHistory(req.user.id);
    res.json({ history });
  } catch (err) {
    next(err);
  }
}

export async function analyzeImpactController(req, res, next) {
  try {
    const { location, profile, currentRoutine, recommendedRoutine } = req.validatedBody;
    const envData = await getEnvironmentalForecast(location);
    const comparisonMetrics = compareRoutines(envData, currentRoutine, recommendedRoutine);
    const result = await generateImpactExplanation({
      envData,
      profile,
      currentRoutine,
      recommendedRoutine,
      comparisonMetrics,
    });

    await saveImpactAnalysis(req.user.id, {
      locationName: envData.location.displayName,
      currentRoutine,
      recommendedRoutine,
      comparisonMetrics,
      analysis: result.analysis,
    });

    res.json({
      location: envData.location,
      weatherMeta: envData.meta,
      comparisonMetrics,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

export async function getLatestImpactController(req, res, next) {
  try {
    const impact = await getLatestImpactAnalysis(req.user.id);
    res.json({ impact });
  } catch (err) {
    next(err);
  }
}
