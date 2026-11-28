import serverless from 'serverless-http';
import { createApp } from './app.js';

const app = createApp();

/** Normalizes Netlify Function rewrite paths so Express routes always receive `/api/...`. */
function normalizeApiPath(urlPath = '/') {
  const raw = String(urlPath || '/');
  if (raw.startsWith('/.netlify/functions/api')) {
    const rest = raw.slice('/.netlify/functions/api'.length);
    return `/api${rest.startsWith('/') || rest === '' ? rest : `/${rest}`}`;
  }
  if (raw.startsWith('/api/') || raw === '/api') {
    return raw;
  }
  return `/api${raw.startsWith('/') ? raw : `/${raw}`}`;
}

export const handler = serverless(app, {
  request(req) {
    req.url = normalizeApiPath(req.url);
  },
});
