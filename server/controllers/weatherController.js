import { getEnvironmentalForecast, searchLocations } from '../services/weatherApiService.js';
import {
  getLatestEnvironmentalSnapshot,
  saveEnvironmentalSnapshot,
} from '../services/historyStoreService.js';
import { updateUserPreferences } from '../services/userStoreService.js';

export async function searchLocationsController(req, res, next) {
  try {
    const { q } = req.validatedQuery;
    const data = await searchLocations(q);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function getForecastController(req, res, next) {
  try {
    const { q, lat, lon } = req.validatedQuery;
    const data = await getEnvironmentalForecast({ q, lat, lon });
    const locationKey =
      lat !== undefined && lon !== undefined ? `${lat.toFixed(4)},${lon.toFixed(4)}` : q.trim().toLowerCase();

    if (req.user) {
      await saveEnvironmentalSnapshot(req.user.id, locationKey, data);
      await updateUserPreferences(req.user.id, {
        location: {
          label: data.location.displayName,
          q: q || `${data.location.lat},${data.location.lon}`,
          lat: data.location.lat,
          lon: data.location.lon,
        },
      });
    }

    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function getLatestSnapshotController(req, res, next) {
  try {
    const snapshot = await getLatestEnvironmentalSnapshot(req.user.id);
    res.json({ snapshot });
  } catch (err) {
    next(err);
  }
}
