import crypto from 'node:crypto';
import { dbQuery } from '../db/neonDb.js';

export async function saveEnvironmentalSnapshot(userId, locationKey, envData) {
  const id = crypto.randomUUID();
  await dbQuery(
    `INSERT INTO environmental_snapshots (id, user_id, location_key, location_name, aqi, category, payload)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
    [
      id,
      userId,
      locationKey,
      envData.location.displayName,
      envData.current.aqi,
      envData.current.category,
      JSON.stringify(envData),
    ]
  );
}

export async function getLatestEnvironmentalSnapshot(userId) {
  const res = await dbQuery(
    `SELECT payload, fetched_at
     FROM environmental_snapshots
     WHERE user_id = $1
     ORDER BY fetched_at DESC
     LIMIT 1`,
    [userId]
  );
  if (res.rowCount === 0) return null;
  return res.rows[0].payload;
}

export async function saveDailyPlan(userId, locationKey, planResponse) {
  const id = crypto.randomUUID();
  await dbQuery(
    `INSERT INTO daily_plans (id, user_id, location_key, model, plan)
     VALUES ($1, $2, $3, $4, $5::jsonb)`,
    [id, userId, locationKey, planResponse.aiMeta.model, JSON.stringify(planResponse)]
  );
}

export async function getLatestDailyPlan(userId, locationKey) {
  const res = await dbQuery(
    `SELECT plan, created_at
     FROM daily_plans
     WHERE user_id = $1 AND location_key = $2
     ORDER BY created_at DESC
     LIMIT 1`,
    [userId, locationKey]
  );
  if (res.rowCount === 0) return null;
  return res.rows[0].plan;
}

export async function saveAssistantExchange(userId, { locationName, question, reply, aiMeta, lastUpdated }) {
  const id = crypto.randomUUID();
  await dbQuery(
    `INSERT INTO assistant_messages (id, user_id, location_name, question, reply, model, last_updated)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)`,
    [id, userId, locationName, question, JSON.stringify(reply), aiMeta.model, lastUpdated]
  );
  return id;
}

export async function getAssistantHistory(userId, limit = 30) {
  const res = await dbQuery(
    `SELECT id, location_name, question, reply, model, last_updated, created_at
     FROM assistant_messages
     WHERE user_id = $1
     ORDER BY created_at ASC
     LIMIT $2`,
    [userId, limit]
  );
  return res.rows.map((r) => ({
    id: r.id,
    locationName: r.location_name,
    question: r.question,
    reply: r.reply,
    model: r.model,
    lastUpdated: r.last_updated,
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : r.created_at,
  }));
}

export async function saveImpactAnalysis(
  userId,
  { locationName, currentRoutine, recommendedRoutine, comparisonMetrics, analysis }
) {
  const id = crypto.randomUUID();
  await dbQuery(
    `INSERT INTO impact_analyses (id, user_id, location_name, current_routine, recommended_routine, comparison_metrics, analysis)
     VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6::jsonb, $7::jsonb)`,
    [
      id,
      userId,
      locationName,
      JSON.stringify(currentRoutine),
      JSON.stringify(recommendedRoutine),
      JSON.stringify(comparisonMetrics),
      JSON.stringify(analysis),
    ]
  );
}

export async function getLatestImpactAnalysis(userId) {
  const res = await dbQuery(
    `SELECT location_name, current_routine, recommended_routine, comparison_metrics, analysis, created_at
     FROM impact_analyses
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 1`,
    [userId]
  );
  if (res.rowCount === 0) return null;
  const r = res.rows[0];
  return {
    locationName: r.location_name,
    currentRoutine: r.current_routine,
    recommendedRoutine: r.recommended_routine,
    comparisonMetrics: r.comparison_metrics,
    analysis: r.analysis,
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : r.created_at,
  };
}
