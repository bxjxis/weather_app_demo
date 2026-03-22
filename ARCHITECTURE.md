# Weather App — Backend Architecture & Database Schema

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js + Express.js + TypeScript |
| ORM | Prisma |
| Database | PostgreSQL |
| Frontend | Next.js 14 (App Router) + React |
| Validation | Zod |
| External APIs | OpenWeatherMap, YouTube Data API v3, Google Maps Embed API, OpenAI / Gemini |

---

## Monorepo Layout

```
weather-app/
├── backend/          ← Express API server
├── frontend/         ← Next.js client
├── ARCHITECTURE.md   ← this file
└── README.md
```

---

## Backend Folder Structure

```
backend/
├── package.json
├── tsconfig.json
├── .env                               # local secrets — never commit
├── .env.example                       # template for all required env vars
├── nodemon.json                       # dev watch config
├── jest.config.ts
│
├── prisma/
│   ├── schema.prisma                  # all models, enums, relations
│   └── migrations/                    # auto-generated SQL migration history
│
└── src/
    ├── app.ts                         # Express app factory — registers middleware + routers
    ├── server.ts                      # HTTP server entry point — binds port
    │
    ├── config/
    │   ├── index.ts                   # centralised config object from process.env
    │   ├── database.ts                # Prisma client singleton
    │   └── logger.ts                  # Winston logger
    │
    ├── routes/
    │   ├── index.ts                   # root router → mounts all sub-routers at /api/v1
    │   ├── weather.routes.ts          # /weather/* CRUD + export
    │   ├── location.routes.ts         # /location/* geocoding + fuzzy search
    │   ├── maps.routes.ts             # /maps/* Google Maps embed
    │   ├── youtube.routes.ts          # /youtube/* video search
    │   └── info.routes.ts             # /info PM Accelerator content
    │
    ├── controllers/
    │   ├── weather.controller.ts      # extracts request data, calls service, builds response
    │   ├── location.controller.ts
    │   ├── maps.controller.ts
    │   ├── youtube.controller.ts
    │   └── info.controller.ts
    │
    ├── services/
    │   ├── weather.service.ts         # CORE: per-day loop over date range → correct OWM endpoint each day
    │   ├── location.service.ts        # geocoding + fuzzy matching orchestration
    │   ├── maps.service.ts            # constructs signed Google Maps Embed URL server-side
    │   ├── youtube.service.ts         # YouTube Data API v3 search.list
    │   ├── aiSummary.service.ts       # calls LLM API to generate travel/climate summary for a query session
    │   └── export.service.ts          # converts DB records to CSV / JSON / Markdown buffers
    │
    ├── external/                      # isolated wrappers for every 3rd-party API
    │   ├── owm/
    │   │   ├── owm.client.ts          # Axios instance — OWM base URL + API key header
    │   │   ├── owm.current.ts         # GET /data/2.5/weather
    │   │   ├── owm.forecast.ts        # GET /data/2.5/forecast  (5-day / 3-hour)
    │   │   ├── owm.historical.ts      # GET /data/3.0/onecall/timemachine
    │   │   ├── owm.geocoding.ts       # GET /geo/1.0/direct + /geo/1.0/zip
    │   │   └── owm.types.ts           # TypeScript interfaces for all OWM responses
    │   ├── youtube/
    │   │   ├── youtube.client.ts      # Axios instance — YouTube Data API v3
    │   │   ├── youtube.search.ts      # GET /youtube/v3/search
    │   │   └── youtube.types.ts
    │   ├── google-maps/
    │   │   ├── maps.client.ts         # URL builder for Maps Embed API
    │   │   └── maps.types.ts
    │   └── ai/
    │       ├── ai.client.ts           # Axios instance for OpenAI or Gemini (provider set by env var)
    │       └── ai.types.ts            # TypeScript interfaces for LLM request / response
    │
    ├── middleware/
    │   ├── errorHandler.ts            # global 4-arg error handler — MUST be last
    │   ├── notFound.ts                # 404 fallback for unmatched routes
    │   ├── requestLogger.ts           # logs method, path, status, response time (ms)
    │   ├── rateLimiter.ts             # express-rate-limit: 100 req / 15 min / IP
    │   ├── cors.ts                    # CORS policy from CORS_ALLOWED_ORIGINS env var
    │   └── validate.ts                # Zod validation factory (body / query / params)
    │
    ├── validators/
    │   ├── weather.validator.ts       # Zod schemas for weather CRUD endpoints
    │   ├── location.validator.ts      # Zod schemas for geocoding queries
    │   ├── youtube.validator.ts       # Zod schemas for YouTube search
    │   └── export.validator.ts        # Zod schemas for export format
    │
    ├── repositories/
    │   ├── weatherQuery.repository.ts # all Prisma queries for WeatherQuerySession model
    │   ├── weather.repository.ts      # all Prisma queries for WeatherRecord model
    │   └── location.repository.ts     # all Prisma queries for SavedLocation model
    │
    ├── types/
    │   ├── express.d.ts               # module augmentation — adds req.validated
    │   ├── weather.types.ts           # internal DTOs for weather data flow
    │   ├── location.types.ts          # internal DTOs for location data
    │   └── api.types.ts               # ApiResponse<T> envelope type
    │
    └── utils/
        ├── dateUtils.ts               # isPast() / isFuture() / isToday() + expandDateRange() helpers
        ├── fuzzyMatch.ts              # Levenshtein distance city name correction
        ├── responseBuilder.ts         # builds standardised ApiResponse<T>
        ├── csvTransformer.ts          # converts record array to CSV string
        └── markdownTransformer.ts     # converts record array + AI summary to Markdown report
```

**Layered architecture:** `Routes → Controllers → Services → Repositories → Prisma/DB`

Each layer has one responsibility. External API integrations are fully isolated inside `external/` so any provider can be swapped by replacing just that folder.

---

## Database Schema (PostgreSQL via Prisma)

### Enums

```prisma
enum WeatherDataSource {
  CURRENT     // fetched via OWM GET /data/2.5/weather
  HISTORICAL  // fetched via OWM GET /data/3.0/onecall/timemachine
  FORECAST    // fetched via OWM GET /data/2.5/forecast
}

enum TemperatureUnit {
  CELSIUS
  FAHRENHEIT
  KELVIN
}
```

### Table: `saved_locations`

Caches geocoding results to avoid redundant OWM API calls on repeated queries.

| Column | PostgreSQL Type | Constraint | Notes |
|---|---|---|---|
| id | UUID | PK, NOT NULL | `gen_random_uuid()` |
| query_input | VARCHAR | NOT NULL | Raw user input e.g. "New Yrok", "10001" |
| resolved_name | VARCHAR | NOT NULL, INDEXED | Canonical name from OWM Geocoding API |
| country | CHAR(2) | NOT NULL | ISO 3166-1 alpha-2 |
| state | VARCHAR | NULLABLE | Present for US / CA / AU |
| latitude | DOUBLE PRECISION | NOT NULL, INDEXED | WGS-84 |
| longitude | DOUBLE PRECISION | NOT NULL, INDEXED | WGS-84 |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT now() | |
| updated_at | TIMESTAMPTZ | NOT NULL | auto-updated on every write |

### Table: `weather_query_sessions`

Groups a date-range query together. One session = one user request with `startDate` + `endDate`. Its child `weather_records` rows hold the per-day data. The AI summary is stored here, not on each individual record.

| Column | PostgreSQL Type | Constraint | Notes |
|---|---|---|---|
| id | UUID | PK, NOT NULL | `gen_random_uuid()` |
| location_id | UUID | FK → saved_locations.id, INDEXED | |
| start_date | DATE | NOT NULL | Inclusive |
| end_date | DATE | NOT NULL | Inclusive |
| temperature_unit | ENUM(TemperatureUnit) | NOT NULL DEFAULT CELSIUS | Unit used for every child record in this session |
| ai_summary | TEXT | NULLABLE | LLM-generated travel/climate summary; populated async after all records are saved |
| ai_model | VARCHAR(60) | NULLABLE | e.g. "gpt-4o-mini", "gemini-1.5-flash" — records which model produced the summary |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT now() | |
| deleted_at | TIMESTAMPTZ | NULLABLE, INDEXED | Soft-delete — deletes cascade to child weather_records |

### Table: `weather_records`

One row per day within a query session. Every OWM API call result is persisted here.

| Column | PostgreSQL Type | Constraint | Notes |
|---|---|---|---|
| id | UUID | PK, NOT NULL | |
| session_id | UUID | FK → weather_query_sessions.id, INDEXED | Groups records from the same date-range request |
| location_id | UUID | FK → saved_locations.id, INDEXED | Denormalised for fast single-record lookups |
| data_source | ENUM(WeatherDataSource) | NOT NULL, INDEXED | Set per-day by the date classifier |
| target_date | TIMESTAMPTZ | NOT NULL, INDEXED | The specific day this row represents |
| fetched_at | TIMESTAMPTZ | NOT NULL DEFAULT now() | When the OWM call was made |
| temperature_value | DOUBLE PRECISION | NOT NULL | |
| temperature_unit | ENUM(TemperatureUnit) | NOT NULL DEFAULT CELSIUS | Stored at record level, no conversion needed |
| feels_like | DOUBLE PRECISION | NULLABLE | |
| humidity | INTEGER | NOT NULL, CHECK (0–100) | Percentage |
| pressure | INTEGER | NOT NULL | hPa |
| wind_speed | DOUBLE PRECISION | NOT NULL | m/s |
| wind_degree | INTEGER | NULLABLE | Meteorological degrees 0–360 |
| wind_gust | DOUBLE PRECISION | NULLABLE | m/s |
| visibility | INTEGER | NULLABLE | Metres |
| cloud_cover | INTEGER | NULLABLE | Percentage |
| uv_index | DOUBLE PRECISION | NULLABLE | Only available from OneCall API |
| precipitation | DOUBLE PRECISION | NULLABLE | mm |
| weather_main | VARCHAR(50) | NOT NULL | e.g. "Rain", "Clear", "Clouds" |
| weather_description | VARCHAR(100) | NOT NULL | e.g. "light rain", "clear sky" |
| weather_icon_code | VARCHAR(10) | NOT NULL | OWM icon code e.g. "10d" |
| sunrise_at | TIMESTAMPTZ | NULLABLE | |
| sunset_at | TIMESTAMPTZ | NULLABLE | |
| notes | TEXT | NULLABLE | **Only user-editable field** |
| deleted_at | TIMESTAMPTZ | NULLABLE, INDEXED | `NULL` = active record (soft delete pattern) |

### Table: `pm_accelerator_info`

Static content for the required PM Accelerator info section. Stored in DB to allow updates without redeployment.

| Column | PostgreSQL Type | Notes |
|---|---|---|
| id | SERIAL | PK |
| title | VARCHAR | Section heading |
| body | TEXT | Body content (Markdown supported) |
| link_url | VARCHAR | NULLABLE — external link |
| is_published | BOOLEAN | DEFAULT TRUE |
| sort_order | INTEGER | Controls display order |
| created_at | TIMESTAMPTZ | |
| updated_at | TIMESTAMPTZ | |

---

## REST API Endpoints

**Base URL:** `/api/v1`

All responses use a standard envelope:

```json
{
  "success": true,
  "data": { "..." : "..." },
  "error": null,
  "meta": {
    "timestamp": "2026-03-20T09:00:00.000Z",
    "requestId": "uuid-v4"
  }
}
```

### Location — `/api/v1/location`

| Method | Path | Query Params | Description |
|---|---|---|---|
| GET | `/location/search` | `q` (required), `type` (city/zip/landmark), `limit` (default 5) | Geocode + fuzzy-match user input, returns ranked results with "Did you mean?" suggestions |
| GET | `/location/:id` | — | Fetch a previously resolved SavedLocation by UUID |

**Fuzzy matching:** Levenshtein distance ≤ 2 edits auto-corrects the query before the OWM geocoding call. Suggestions are included in the response.

---

### Weather — `/api/v1/weather`

| Method | Path | Body / Query | Description |
|---|---|---|---|
| POST | `/weather` | `{ locationId, startDate, endDate, temperatureUnit }` | Expand date range into individual days, fetch each day from OWM concurrently (max 7 in parallel), persist one session + N records, trigger AI summary async, return 201 |
| GET | `/weather` | `locationId, dataSource, dateFrom, dateTo, page, limit, sortBy, sortOrder` | Paginated list of all non-deleted records |
| GET | `/weather/sessions` | `locationId, page, limit` | List query sessions with their AI summaries and record counts |
| GET | `/weather/sessions/:sessionId` | — | Single session with all child records embedded |
| GET | `/weather/:id` | — | Single record with embedded location and session |
| PATCH | `/weather/:id/notes` | `{ notes: string }` | Update the `notes` annotation only — weather data is immutable |
| DELETE | `/weather/sessions/:sessionId` | — | Soft-delete entire session and its child records |
| DELETE | `/weather/:id` | — | Soft-delete a single day record |

**POST /weather request body details:**
```json
{
  "locationId": "uuid",
  "startDate": "2026-03-01",
  "endDate":   "2026-03-07",
  "temperatureUnit": "CELSIUS"
}
```
- `startDate === endDate` → single-day query (equivalent to the old single-date flow)
- For "current" weather: pass today's date for both fields
- Max range: 30 days per request (validated by Zod — prevents runaway OWM API usage)
- Mixed ranges are valid, e.g. 3 past days + today + 3 future days; the service classifies each day independently

**POST /weather response (201):**
```json
{
  "success": true,
  "data": {
    "session": {
      "id": "uuid",
      "locationId": "uuid",
      "startDate": "2026-03-01",
      "endDate": "2026-03-07",
      "aiSummary": null,
      "aiSummaryStatus": "pending"
    },
    "records": [ /* WeatherRecord[] — one per day */ ],
    "recordCount": 7
  }
}
```
`aiSummary` is `null` immediately; it is populated by a background job and can be fetched via `GET /weather/sessions/:sessionId`.

---

### Export — `/api/v1/weather/export`

| Method | Path | Query Params | Response |
|---|---|---|---|
| GET | `/weather/export` | `format` (required), `sessionId` OR (`locationId` + `dateFrom` + `dateTo`), `dataSource` | File download — `Content-Disposition: attachment; filename="weather-export-YYYY-MM-DD.{ext}"` |

**Supported formats:**

| `format` value | MIME type | Notes |
|---|---|---|
| `csv` | `text/csv` | Flat table, one row per day |
| `json` | `application/json` | `{ exportedAt, count, sessions: [...] }` |
| `markdown` | `text/markdown` | Human-readable report with tables + AI summary block (if available) |

**CSV columns:** `id, session_id, location_name, country, target_date, data_source, temperature_c, feels_like_c, humidity_pct, pressure_hpa, wind_speed_ms, wind_degree, cloud_cover_pct, uv_index, precipitation_mm, condition_main, condition_description, sunrise, sunset, notes, fetched_at`

**Markdown export structure** (generated by `src/utils/markdownTransformer.ts`):
```markdown
# Weather Report — Paris, FR
**Period:** 2026-03-01 → 2026-03-07 | **Exported:** 2026-03-20

## AI Travel Summary
> Mild temperatures throughout the week with some rain mid-week.
> Best days for outdoor activities: Mon, Fri, Sat.

## Daily Breakdown
| Date | Source | Temp (°C) | Feels Like | Condition | Humidity | Wind |
|------|--------|-----------|------------|-----------|----------|------|
| 2026-03-01 | HISTORICAL | 11.2 | 9.4 | Cloudy | 74% | 3.1 m/s |
...

## Notes
- 2026-03-03: Unusually warm for the season.
```

---

### Maps — `/api/v1/maps`

| Method | Path | Query Params | Description |
|---|---|---|---|
| GET | `/maps/embed` | `locationId` OR (`lat` + `lng`), `zoom` (default 12), `mapType` (roadmap/satellite/terrain) | Returns server-constructed Maps Embed URL — API key never exposed raw to client |

---

### YouTube — `/api/v1/youtube`

| Method | Path | Query Params | Description |
|---|---|---|---|
| GET | `/youtube/search` | `locationId` OR `q`, `maxResults` (default 5, max 10) | Searches YouTube for `"{locationName} weather"` videos |

---

### PM Accelerator Info — `/api/v1/info`

| Method | Path | Description |
|---|---|---|
| GET | `/info` | Returns all published PM Accelerator info sections ordered by `sort_order` |

---

### Error Reference

| HTTP Status | Error Code | When It Fires |
|---|---|---|
| 400 | `INVALID_DATE_RANGE` | Any date in range > 16 days future, or before 1979-01-01, or range > 30 days |
| 400 | `VALIDATION_ERROR` | Zod schema validation failure (details array included) |
| 400 | `MISSING_LOCATION` | Neither `locationId` nor `lat`/`lng` provided to Maps endpoint |
| 404 | `LOCATION_NOT_FOUND` | Geocoding returned no results even after fuzzy correction |
| 404 | `WEATHER_RECORD_NOT_FOUND` | UUID does not exist or has been soft-deleted |
| 429 | `RATE_LIMIT_EXCEEDED` | > 100 requests per 15-minute window per IP |
| 502 | `EXTERNAL_API_ERROR` | OWM, YouTube, or Maps API returned a non-200 response |

---

## OWM Endpoint Routing Logic & Date Range Loop

### Validation (Zod, before service is called)
```
startDate > endDate                 → 400 INVALID_DATE_RANGE
endDate - startDate > 30 days       → 400 INVALID_DATE_RANGE (max range)
any date before 1979-01-01          → 400 INVALID_DATE_RANGE (OWM historical limit)
any date > today + 16 days          → 400 INVALID_DATE_RANGE (OWM forecast limit)
```

### Per-day loop in `weather.service.ts`

```
expandDateRange(startDate, endDate)
  → [day1, day2, ..., dayN]         ← src/utils/dateUtils.ts: expandDateRange()

Promise.all(days.map(day => fetchOneDay(day, location, unit)))
  → runs up to 7 concurrent OWM calls (configurable concurrency limit)
  → results saved as WeatherRecord[] under one WeatherQuerySession

fetchOneDay(date, location, unit):
  │
  ├── isToday(date)
  │       └── GET /data/2.5/weather             ← Current Weather API (free tier)
  │
  ├── isPast(date)
  │       └── GET /data/3.0/onecall/timemachine  ← Historical (One Call 3.0, paid)
  │           dt = Unix UTC epoch (midnight of date)
  │           Extract hour=12 entry as representative "daily" data
  │
  ├── isFuture && within 5 days
  │       └── GET /data/2.5/forecast             ← 5-day/3-hour (free tier)
  │           Filter response for the entry closest to noon
  │
  ├── isFuture && 6–16 days
  │       └── GET /data/2.5/forecast/daily       ← 16-day daily forecast (paid OWM plan)
  │
  └── (already blocked above by Zod validation)
```

### AI Summary (async, post-save)

After all records are committed to the DB, `weather.service.ts` fires `aiSummary.service.ts` without awaiting it:

```
aiSummary.service.ts
  │
  ├── Build prompt:
  │     "You are a travel assistant. Summarise this weather data for {location}
  │      from {startDate} to {endDate} and give concise travel advice.
  │      Data: [{ date, condition, tempC, humidity, wind }...]"
  │
  ├── Call LLM via src/external/ai/ai.client.ts
  │     Provider selected by AI_PROVIDER env var: "openai" | "gemini"
  │     Model selected by AI_MODEL env var: e.g. "gpt-4o-mini" / "gemini-1.5-flash"
  │     Max tokens: 300
  │
  └── On success: UPDATE weather_query_sessions SET ai_summary = '...', ai_model = '...'
      On failure: log error, leave ai_summary NULL (non-blocking)
```

---

## Middleware Stack (`src/app.ts` registration order)

```
1.  helmet()                  Security headers (XSS, HSTS, etc.)
2.  cors(corsOptions)         CORS — reads CORS_ALLOWED_ORIGINS from env
3.  requestIdMiddleware        Injects UUID into req.id and X-Request-Id header
4.  requestLogger              Logs: [requestId] METHOD /path → STATUS in Xms
5.  express.json({ limit })    Parse JSON body, max 10kb
6.  express.urlencoded(...)    Parse form body
7.  rateLimiter                100 req / 15 min / IP via express-rate-limit
8.  /api/v1 router             All application routes
9.  notFound                   Returns 404 for any unmatched path
10. errorHandler               Global 4-arg handler — converts AppError → JSON response
```

---

## Environment Variables

```bash
# Application
NODE_ENV=development
PORT=3001

# Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/weatherapp_db

# OpenWeatherMap — one key covers Current, Forecast, Historical, and Geocoding
# One Call API 3.0 (historical) requires separate activation at openweathermap.org
OWM_API_KEY=
OWM_BASE_URL=https://api.openweathermap.org
OWM_DEFAULT_UNITS=metric

# YouTube Data API v3 — Google Cloud Console → enable YouTube Data API v3
YOUTUBE_API_KEY=
YOUTUBE_BASE_URL=https://www.googleapis.com/youtube/v3

# Google Maps Embed API — restrict this key to HTTP referrers (your frontend domain)
# Use a SEPARATE key from YouTube
GOOGLE_MAPS_API_KEY=
GOOGLE_MAPS_EMBED_BASE_URL=https://www.google.com/maps/embed/v1

# CORS — comma-separated list of allowed frontend origins
CORS_ALLOWED_ORIGINS=http://localhost:3000

# Rate limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# AI Summary — choose one provider
# Provider: "openai" or "gemini"
AI_PROVIDER=openai
AI_MODEL=gpt-4o-mini

# Required if AI_PROVIDER=openai
OPENAI_API_KEY=

# Required if AI_PROVIDER=gemini
GEMINI_API_KEY=

# Max concurrent OWM calls per date-range request (prevents rate-limit spikes)
OWM_CONCURRENCY_LIMIT=7

# Max days allowed in a single date-range request
MAX_DATE_RANGE_DAYS=30

# Logging
LOG_LEVEL=debug
```

---

## Implementation Priority Order

Build in this sequence to avoid blockers:

1. `prisma/schema.prisma` — all repositories and migrations depend on this
2. `src/middleware/errorHandler.ts` — consistent error shape before any route is built
3. `src/middleware/validate.ts` — shared validation factory used by all route files
4. `src/utils/dateUtils.ts` + `src/utils/fuzzyMatch.ts` — core logic utilities including `expandDateRange()`
5. `src/external/owm/owm.historical.ts` — highest-risk integration (Unix epoch conversion + hour filtering)
6. `src/services/weather.service.ts` — date range loop, concurrent OWM fetches, session + record persistence
7. `src/services/aiSummary.service.ts` + `src/external/ai/ai.client.ts` — async LLM summary (add after core weather flow works)
8. `src/services/export.service.ts` — CSV / JSON / Markdown transformers
9. `src/utils/markdownTransformer.ts` — Markdown report builder (reuses data already in session + records)

---

## Key Design Decisions

### Soft Delete
`weather_records.deleted_at` is `NULLABLE TIMESTAMPTZ`. Records are never physically removed. All list and export queries filter `WHERE deleted_at IS NULL`. This preserves audit history and makes a "recycle bin" feature trivial to add later.

### SavedLocation as a Geocoding Cache
Resolved geocoding results are persisted. On repeated searches for the same `query_input`, the service checks the DB first before calling OWM's Geocoding API. Reduces external API usage and latency.

### Temperature Unit Stored Per Record
The unit is stored alongside the value at write time. The display layer receives both and does not need to guess which unit was used. Converting between units is a frontend concern.

### Notes as the Only Mutable Weather Field
Weather data from OWM is immutable after creation (scientific integrity). Only `notes` can be updated via `PATCH /weather/:id/notes`. Re-fetching the same location and date creates a new record rather than overwriting.

### API Key Isolation
The Google Maps API key is embedded server-side in the embed URL and never returned as a raw string in API responses. The key is restricted to HTTP referrers (your frontend domain) in the Google Cloud Console.

### Date Range → Session Model
A single `POST /weather` request creates one `WeatherQuerySession` and N child `WeatherRecord` rows (one per day). This grouping makes it natural to:
- Return all days in one response
- Export an entire trip in one download
- Attach one AI summary to the group rather than repeating it per-row
- Delete the entire query in one operation

### Concurrent OWM Fetches
The service uses `Promise.all` with a concurrency cap (`OWM_CONCURRENCY_LIMIT`, default 7) rather than sequential `await` in a loop. This keeps a 7-day request under ~1 second instead of 7× the single-day latency. The cap prevents hitting OWM's per-minute rate limit on large ranges.

### AI Summary is Non-Blocking
The LLM call is fire-and-forget from the request handler's perspective. The 201 response is returned immediately with `aiSummary: null`. The client polls `GET /weather/sessions/:id` or uses a WebSocket notification to pick up the summary when ready. This prevents LLM latency from degrading the core weather fetch UX.

### LLM Provider Abstraction
`src/external/ai/ai.client.ts` reads `AI_PROVIDER` from env and exports a single `generateSummary(prompt: string): Promise<string>` function. Switching between OpenAI and Gemini requires only an env var change, not a code change.
