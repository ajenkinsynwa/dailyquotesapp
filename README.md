# Daily Quote Card Service

Node.js + Express + TypeScript service that generates a daily inspirational quote image (OpenAI quote + background image), overlays the text with sharp, and stores the result in Supabase (Storage + Postgres). The mobile app can fetch today’s quote card via API.

## Tech stack

- **Node.js**, **Express**, **TypeScript**
- **OpenAI** (chat for quote, DALL·E 3 for background image)
- **Supabase** (Postgres + Storage)
- **sharp** (resize, gradient overlay, text overlay)
- **node-cron** (daily run at 6:00 AM)
- **zod** (env validation), **dotenv** (env loading)

## Setup

### 1. Clone and install

```bash
cd dailyquotesapp
npm install
```

### 2. Environment variables

Copy the example env and fill in your values:

```bash
cp .env.example .env
```

Required in `.env`:

| Variable | Description |
|----------|-------------|
| `OPENAI_API_KEY` | OpenAI API key (quote + image generation) |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (bypasses RLS) |
| `PORT` | Server port (default `3000`) |

### 3. Supabase

1. **Create the table**  
   Run the migration in the Supabase SQL editor (or via CLI):

   - File: `supabase/migrations/001_daily_cards.sql`

2. **Create Storage bucket**  
   In Supabase Dashboard → Storage:

   - Create a bucket named **`daily-quotes`**
   - Set it to **Public** so the app can use public URLs for the generated images

### 4. Run the app

**Development (watch mode):**

```bash
npm run dev
```

**Production:**

```bash
npm run build
npm start
```

## API

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Health check. Returns `{ "ok": true }`. |
| `GET` | `/v1/daily` | Returns the **latest** daily quote card (most recent by date). |
| `POST` | `/v1/generate-daily` | Manually triggers daily generation. Fails with 409 if a card for today already exists. |

### GET /v1/daily response

```json
{
  "date": "2025-02-10",
  "quoteText": "The only way to do great work is to love what you do.",
  "author": "Steve Jobs",
  "imageUrl": "https://...supabase.co/storage/v1/object/public/daily-quotes/2025-02-10.png"
}
```

### POST /v1/generate-daily response

Same shape as above, plus `category`. Returns 409 if a card for today already exists.

## Scheduling

- **node-cron** runs at **6:00 AM** server time every day.
- Before generating, the service checks if a row for **today** already exists in `daily_cards`. If it does, generation is skipped.

## Project structure

```
src/
  server.ts           # Express app, cron job, port bind
  config.ts           # Env validation (zod) and config
  routes/
    daily.ts          # GET /v1/daily, POST /v1/generate-daily
  services/
    openai.ts         # Quote generation, background image (DALL·E 3)
    imageRenderer.ts  # Resize, gradient + text overlay (sharp)
    dailyGenerator.ts # Orchestration: quote → image → render → upload → DB
  db/
    supabase.ts       # Supabase client and types
supabase/
  migrations/
    001_daily_cards.sql
```

## Database

Table **`daily_cards`**:

| Column       | Type         | Notes                          |
|-------------|--------------|--------------------------------|
| `id`        | uuid         | Primary key                    |
| `date`      | date         | Unique (one card per day)      |
| `quote_text`| text         | Quote content                  |
| `author`    | text         | Author name                    |
| `category`  | text         | e.g. Motivation, Wisdom        |
| `image_url` | text         | Public URL of stored image     |
| `created_at`| timestamptz  | Default `now()`                |

Images are stored in the **`daily-quotes`** bucket as `YYYY-MM-DD.png` (e.g. `2025-02-10.png`).
