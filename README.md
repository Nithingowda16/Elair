# Elair

**Understand your air. Change your routine. Breathe smarter.**

## Overview

Elair is a production-quality, GenAI-powered urban air-quality assistant built for **PromptWars — Challenge 6: Urban Air Quality Assistant**. It combines real-time/latest environmental conditions and 3-day forecasts from WeatherAPI with structured reasoning from Google Gemini to help individuals and families turn air-quality metrics into practical daily routines.

---

## Problem

Most weather and air-quality apps display raw numbers (AQI, PM2.5, PM10, NO₂, O₃) without translating them into everyday decisions. Users are left asking:
- *Is 7 PM safe for a run today?*
- *Should I take my motorcycle or switch to the metro?*
- *When should I open my windows for fresh air?*
- *Which day in the next three days is best for outdoor family plans?*

---

## Solution

Elair follows a clear **Data → AI Analysis → Decision → Action → Impact** pipeline:
1. Retrieves latest environmental conditions, hourly pollutants, weather, and active alerts via a secure WeatherAPI backend proxy.
2. Captures minimal, purpose-built lifestyle inputs (age group, activities, commute mode, outdoor exposure, preferred windows).
3. Feeds validated environmental context and user profile into Google Gemini with strict structured JSON schemas (`responseSchema` + Zod verification) to produce explainable recommendations.
4. Clearly separates WeatherAPI measurements from AI-generated estimates and never claims medical certainty.

---

## Features

- **Landing Page (`/`)**: Clean white-background product overview with decision pipeline preview, *How It Works*, and core capabilities.
- **Authentication (`/register`, `/login`)**: Secure account registration and login backed by `scrypt` password hashing, `HttpOnly` session cookies, and Neon PostgreSQL (`users`, `sessions`).
- **Location & Profile Setup (`/setup`)**: Browser geolocation detection (`lat,lon`) and debounced city search via WeatherAPI, plus a minimal lifestyle routine form persisted to Neon DB.
- **Air Quality Dashboard (`/dashboard`)**: Information hierarchy displaying active alerts, numerical US EPA AQI + non-color-only category indicators, main AI recommendation, PM2.5/PM10/NO₂/O₃/SO₂/CO breakdown, interactive hourly forecast chart (with accessible table view), weather conditions, and quick previews — stored and loaded from Neon DB with live WeatherAPI updates.
- **Personalized Daily Plan (`/daily-plan`)**: *Your AI-Powered Day* chronological schedule with **What**, **Why**, and **Environmental context** for every action, sustainable transport alternatives, and indoor air-quality guidance.
- **Impact Simulator (`/impact`)**: Interactive *Compare Your Routine* tool comparing Current vs. AI Recommended routines across estimated relative exposure, transport emissions, and outdoor time, paired with Gemini explanations saved in Neon DB.
- **AI Assistant (`/assistant`)**: *Ask Elair* structured assistant interface answering custom and quick-select questions strictly from active WeatherAPI context and user profile, displaying **Data used** and **Last updated**, with history persisted in Neon DB.
- **3-Day Forecast (`/forecast`)**: Side-by-side 3-day air quality & weather comparison highlighting the best outdoor day and interactive hourly inspection per day.
- **Settings & Privacy (`/settings`)**: Temperature unit toggle (°C / °F) stored in Neon DB, data transparency summary, Neon DB data-clear controls (no browser `localStorage`), and environmental guidance disclaimer.

---

## Architecture

Elair uses a decoupled two-tier architecture so frontend and backend deploy independently:

```text
client/ (React 19 + TypeScript + Vite + Tailwind CSS)
  ├── src/components/   Reusable UI cards, accessible charts, navigation
  ├── src/pages/        8 application screens
  ├── src/context/      Centralized location, profile, weather & AI state
  ├── src/services/     HTTP client targeting VITE_API_BASE_URL
  └── src/utils/        Display formatting & local relative exposure model

server/ (Node.js + Express + @google/genai + Zod)
  ├── controllers/      Request orchestration (weather & AI)
  ├── routes/           REST routes (/api/health, /api/weather, /api/ai)
  ├── services/         WeatherAPI client, Gemini structured client, TTL cache
  ├── middleware/       CORS, Helmet, rate limiting, Zod validation, error sanitizer
  ├── validators/       Strict input & upstream/AI output Zod schemas
  └── utils/            EPA AQI calculator, hourly window analyzer, impact model
```

---

## Technology Stack

- **Frontend**: React 19, TypeScript, React Router, Tailwind CSS v4, Lucide Icons, Google Fonts (`Inter`)
- **Backend**: Node.js (ESM), Express, Helmet, CORS, `express-rate-limit`, Zod
- **GenAI**: Official Google GenAI SDK (`@google/genai`) with structured JSON outputs (`responseMimeType: "application/json"`, `responseSchema`)
- **Environmental Data**: WeatherAPI (`/v1/forecast.json` with `aqi=yes&alerts=yes` and `/v1/search.json`)
- **Testing**: Node built-in test runner (`node --test`) for backend + Vitest for frontend

---

## GenAI Integration

Google Gemini (`@google/genai`) acts as the reasoning layer in `server/services/geminiService.js`:
- **Grounded Context**: Receives location, latest AQI, pollutant concentrations, weather, alerts, daytime hourly forecast points, 3-day summary, and the user's profile.
- **Strict Structured Output**: Uses `Type` schemas + runtime Zod validation (`geminiPlanOutputSchema`, `geminiChatOutputSchema`, `geminiImpactOutputSchema`).
- **Anti-Hallucination & Safety**: System instructions enforce citing only supplied WeatherAPI numbers and forbid medical claims or fabricated percentage risk reductions.
- **Caching & Resilience**: Caches identical location + timestamp + profile plans in memory (15-min TTL), retries once on transient failures, and provides a clearly labeled grounded fallback if Gemini is temporarily unavailable.

---

## WeatherAPI Integration

Handled exclusively in `server/services/weatherApiService.js`:
- Calls `/v1/forecast.json?key=...&q=...&days=3&aqi=yes&alerts=yes` and `/v1/search.json?key=...&q=...` with a 10s request timeout.
- Computes 0–500 US EPA numerical AQI from WeatherAPI `pm2_5`, `pm10`, `o3`, `no2`, `so2`, and `co` readings (with safe band fallback when raw pollutant values are omitted).
- Identifies daily `bestWindow` and `peakWindow` periods from hourly projections.
- Caches forecast responses (10-min TTL) and search queries (30-min TTL) to avoid redundant upstream API calls.
- Supports an explicit **Preview Demo Mode** (`demo=true`) clearly badged in the UI whenever live keys are not configured.

---

## Environment Variables

Copy `.env.example` files and fill in your credentials (never commit `.env`):

- **Backend (`server/.env`)**
```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://user:password@ep-example.neon.tech/neondb?sslmode=require
WEATHER_API_KEY=your_weatherapi_key_here
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
AUTH_SECRET=replace_with_a_long_random_secret_string
```

### Frontend (`client/.env`)
```env
VITE_API_BASE_URL=
```
Leave `VITE_API_BASE_URL` blank during local development to use Vite's `/api` proxy, or set it to your deployed backend URL (e.g. `https://airaware-api.onrender.com`) in production.

---

## Local Setup

1. **Install dependencies**:
   ```bash
   npm run install:all
   ```
2. **Configure environment files**:
   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```
   Add your `WEATHER_API_KEY` and `GEMINI_API_KEY` inside `server/.env`.

---

## Running the Application

Start the backend and frontend in separate terminals:

```bash
# Terminal 1 — Backend API (port 5000)
npm run dev:server

# Terminal 2 — Frontend Vite app (port 5173)
npm run dev:client
```

Run automated tests and production build verification:

```bash
npm test
npm run build
```

---

## Deployment

Frontend and backend are independently deployable:
- **Frontend (`client/`)**: Deploy to Vercel (`client/vercel.json` handles SPA routing) or any static host. Set `VITE_API_BASE_URL` to your backend HTTPS origin.
- **Backend (`server/`)**: Deploy to Render, Railway, Fly.io, or Cloud Run (see `render.yaml` for a preconfigured blueprint). Set `WEATHER_API_KEY`, `GEMINI_API_KEY`, and `CORS_ORIGIN` (your deployed frontend URL) in environment variables.

---

## Security

- `WEATHER_API_KEY` and `GEMINI_API_KEY` are strictly stored on the server and never bundled into the browser.
- Logs automatically redact upstream query keys and API tokens.
- `helmet` sets secure HTTP headers; `cors` restricts origins via `CORS_ORIGIN`.
- `express-rate-limit` protects both `/api` and `/api/ai` endpoints.
- All user inputs and upstream/AI payloads are validated with `zod`.
- Errors are sanitized so raw stack traces are never returned to clients.

---

## API Architecture

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Service health & integration configuration check |
| `/api/weather/search?q=` | `GET` | Debounced location search via WeatherAPI |
| `/api/weather/forecast?q=\|lat=&lon=` | `GET` | Current AQI, pollutants, weather, hourly & 3-day forecast, alerts |
| `/api/ai/plan` | `POST` | Structured Gemini personalized daily routine plan |
| `/api/ai/chat` | `POST` | Grounded conversational assistant response |
| `/api/ai/impact` | `POST` | Routine comparison metrics & Gemini explanation |

---

## Screenshots

*Add screenshots of Landing, Dashboard, Daily Plan, Impact Simulator, and Ask AI here prior to final submission (keep total repository size under 10 MB).*

---

## Demo Video

*Add a link to your walkthrough demo video here.*

---

## Future Improvements

- Multi-member family profiles (e.g., child + senior household schedules).
- Optional push/calendar reminders for clean ventilation or exercise windows.
- Historical personal trend charts across multi-week periods.

---

## Disclaimer

Elair provides general environmental guidance based on available WeatherAPI data and AI-generated estimates from Google Gemini. It does **not** provide medical advice, diagnosis, or guaranteed protection from air pollutants. Estimated relative exposure scores in the Impact Simulator are application estimates, not clinical measurements. Consult a qualified healthcare professional for medical guidance.
