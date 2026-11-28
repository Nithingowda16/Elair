// Transparent application-estimate model for comparing relative exposure and transport emissions.
// Clearly labeled everywhere as an application estimate, NOT a clinical or medical model.

const TRANSPORT_EXPOSURE_FACTORS = {
  Motorcycle: 1.45,
  Bicycle: 1.3,
  Walking: 1.1,
  Car: 0.72,
  Cab: 0.72,
  Carpool: 0.68,
  Bus: 0.62,
  Metro: 0.45,
};

const TRANSPORT_EMISSION_SCORE = {
  Walking: 0,
  Bicycle: 0,
  Metro: 22,
  Bus: 35,
  Carpool: 48,
  Motorcycle: 65,
  Car: 92,
  Cab: 95,
};

const VENTILATION_FACTORS = {
  'Open during peak hours': 1.25,
  'Open all day': 1.12,
  'Timed off-peak ventilation': 0.72,
};

export function computeRoutineMetrics(envData, routine) {
  const baseAqi = typeof envData.current.aqi === 'number' ? envData.current.aqi : 75;
  const transportFactor = TRANSPORT_EXPOSURE_FACTORS[routine.transport] ?? 1.0;
  const exerciseFactor = routine.exerciseLocation === 'Outdoors' ? 1.4 : 0.68;
  const ventFactor = VENTILATION_FACTORS[routine.windowVentilation] ?? 1.0;
  const timeFactor = Math.min(2.2, Math.max(0.35, routine.outdoorMinutes / 90));

  const rawExposure = baseAqi * 0.45 * transportFactor * exerciseFactor * ventFactor * timeFactor;
  const exposureIndex = Math.round(rawExposure);
  const emissionScore = TRANSPORT_EMISSION_SCORE[routine.transport] ?? 50;

  let exposureLevel = 'Low';
  if (exposureIndex > 120) exposureLevel = 'High';
  else if (exposureIndex > 65) exposureLevel = 'Moderate';

  let emissionLevel = 'Minimal';
  if (emissionScore >= 75) emissionLevel = 'High';
  else if (emissionScore >= 40) emissionLevel = 'Moderate';
  else if (emissionScore > 0) emissionLevel = 'Low';

  return {
    exposureIndex,
    exposureLevel,
    emissionScore,
    emissionLevel,
    outdoorMinutes: routine.outdoorMinutes,
  };
}

export function compareRoutines(envData, currentRoutine, recommendedRoutine) {
  const current = computeRoutineMetrics(envData, currentRoutine);
  const recommended = computeRoutineMetrics(envData, recommendedRoutine);

  const relativeDifferencePct =
    current.exposureIndex > 0
      ? Math.round(((current.exposureIndex - recommended.exposureIndex) / current.exposureIndex) * 100)
      : 0;

  return {
    current,
    recommended,
    relativeDifferencePct,
    outdoorMinutesReduced: Math.max(0, current.outdoorMinutes - recommended.outdoorMinutes),
  };
}
