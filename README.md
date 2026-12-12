# Campus Air Quality Monitoring

Production-style Next.js dashboard for KIET Campus air-quality monitoring.

## Setup

```bash
npm install
cp .env.example .env
npm run db:migrate
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

## Commands

- `npm run dev` — development server
- `npm run build` — production build
- `npm run lint` — lint
- `npm run db:migrate` — create/update the PostgreSQL schema
- `npm run db:seed` — seed the eight campus nodes

## Data modes

The app runs in demo mode by default, with seed values matching the dashboard screenshot. Set `NEXT_PUBLIC_DEMO_MODE=false` for live mode. Configure ThingSpeak channels with `THINGSPEAK_CHANNELS`, using a JSON map from node ID to `{channelId, readKey}`.

API routes:

- `GET /api/nodes`
- `GET /api/nodes/[id]`
- `GET /api/summary`
- `GET /api/trend?hours=24`
- `POST /api/ingest`
