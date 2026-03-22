# Weather App

A full-stack weather application built as a technical assessment for PM Accelerator.

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js · Express · TypeScript |
| Database | PostgreSQL · Prisma ORM |
| Frontend | Next.js 14 (App Router) · React 18 · Tailwind CSS |
| Weather API | OpenWeatherMap (current / historical / forecast) |
| AI Summary | OpenAI GPT-4o / Google Gemini (configurable) |
| Maps | Google Maps Embed API |
| Videos | YouTube Data API v3 |

## Features

- **Smart location search** — city name, ZIP code, or lat/lon coordinates; autocomplete with fuzzy matching
- **Browser geolocation** — one-click "use my location" button
- **Date-range queries** — pick any range from 1979 to 16 days ahead; each day fetched concurrently
- **OWM endpoint routing** — today → current, past → timemachine, 1–5 d → 3-hourly forecast, 6–16 d → daily forecast
- **5-day forecast strip** — horizontal scrollable overview with weather icons and humidity
- **AI travel summary** — non-blocking LLM analysis stored in DB; frontend polls until ready
- **Data export** — CSV, JSON, Markdown download
- **Google Maps embed** — roadmap / satellite / terrain with zoom control
- **YouTube videos** — 6 related travel/weather videos per location
- **Notes CRUD** — per-record notes with inline editor
- **Session history** — paginated list of past queries; select or delete sessions
- **PM Accelerator info** — expandable header section

## Project Structure

```
weather-app/
├── backend/                  # Express API server
│   ├── prisma/
│   │   ├── schema.prisma     # 4 models: SavedLocation, WeatherQuerySession, WeatherRecord, PmAcceleratorInfo
│   │   └── seed.ts
│   └── src/
│       ├── config/           # env, database, logger
│       ├── controllers/      # weather, location, maps, youtube, info
│       ├── external/         # OWM, YouTube, Google Maps, AI clients
│       ├── middleware/        # errorHandler, rateLimiter, cors, validate
│       ├── repositories/     # Prisma query layer
│       ├── routes/           # Express routers
│       ├── services/         # business logic
│       ├── types/            # shared types + errors
│       ├── utils/            # dateUtils, fuzzyMatch, csvTransformer, markdownTransformer
│       └── validators/       # Zod schemas
└── frontend/                 # Next.js 14 App Router
    ├── app/
    │   ├── layout.tsx
    │   ├── page.tsx
    │   └── globals.css
    ├── components/
    │   ├── WeatherSearch.tsx      # search form + geolocation + coordinate mode
    │   ├── WeatherResultsPanel.tsx # session header + AI summary + export buttons
    │   ├── ForecastStrip.tsx      # 5-day horizontal overview
    │   ├── WeatherCard.tsx        # single-day record with notes CRUD
    │   ├── MapView.tsx            # Google Maps iframe
    │   ├── YouTubePanel.tsx       # video grid
    │   ├── SessionHistory.tsx     # paginated past sessions
    │   ├── Toast.tsx              # error notification
    │   └── PmAcceleratorBanner.tsx
    └── lib/
        ├── api.ts             # Axios wrappers for all backend endpoints
        ├── types.ts           # shared TypeScript interfaces
        └── weatherIcons.ts    # OWM icon code → emoji + gradient mapping
```

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 15+
- API keys: [OpenWeatherMap](https://openweathermap.org/api), [YouTube Data API v3](https://console.cloud.google.com/), Google Maps Embed API

### 1. Clone and install

```bash
git clone https://github.com/bxjxis/weather_app_demo.git
cd weather_app_demo

cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure environment variables

**Backend:**
```bash
cd backend
cp .env.example .env
```

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/weatherapp"
OWM_API_KEY="your_openweathermap_key"
YOUTUBE_API_KEY="your_youtube_key"
GOOGLE_MAPS_API_KEY="your_maps_key"

# Optional: AI weather summaries (choose one)
AI_PROVIDER="openai"          # or "gemini"
OPENAI_API_KEY="sk-..."
GEMINI_API_KEY="..."
```

**Frontend:**
```bash
cd frontend
cp .env.example .env.local
# NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1  (default, no change needed)
```

### 3. Initialize the database

```bash
cd backend
npx prisma migrate dev --name init
npx prisma db seed
```

### 4. Start development servers

```bash
# Terminal 1 — backend (port 3001)
cd backend && npm run dev

# Terminal 2 — frontend (port 3000)
cd frontend && npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

#### Quick PostgreSQL with Docker

```bash
docker run -d --name weatherdb \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=weatherapp \
  -p 5432:5432 postgres:16
```

## API Reference

All endpoints are prefixed `/api/v1`.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/location/search?q=` | Resolve location — city name, ZIP code, or fuzzy match |
| `GET` | `/location/:id` | Get saved location by ID |
| `POST` | `/weather` | Create weather session |
| `GET` | `/weather/sessions` | List sessions (paginated) |
| `GET` | `/weather/sessions/:id` | Get session with all records |
| `DELETE` | `/weather/sessions/:id` | Soft-delete session and records |
| `GET` | `/weather/export` | Download CSV / JSON / Markdown |
| `PATCH` | `/weather/:id/notes` | Update notes on a record |
| `DELETE` | `/weather/:id` | Soft-delete a single record |
| `GET` | `/maps/embed` | Get Google Maps embed URL |
| `GET` | `/youtube/search` | Search YouTube videos for a location |
| `GET` | `/info` | PM Accelerator info sections |

### POST /weather

```json
{
  "locationId": "uuid",        // use this OR lat+lon below
  "lat": 48.8566,
  "lon": 2.3522,
  "startDate": "2025-03-01",
  "endDate": "2025-03-05",
  "temperatureUnit": "CELSIUS"  // CELSIUS | FAHRENHEIT | KELVIN
}
```

## Database Schema

```
SavedLocation          — resolved geocoding results (city name, country, lat/lon)
WeatherQuerySession    — one session per date-range query
WeatherRecord          — one record per day within a session
PmAcceleratorInfo      — PM Accelerator content sections
```

Soft delete on sessions and records (`deletedAt` timestamp). Session deletion cascades to records.

## Security

- Helmet + CORS allowlist
- Rate limiting: 100 req / 15 min globally; 10 req / 1 min on `POST /weather`
- API keys redacted from all log output
- Gemini key sent via `x-goog-api-key` header (not URL query param)
- CSP + security response headers on the frontend
- All DB queries use Prisma parameterized statements

## License

MIT
