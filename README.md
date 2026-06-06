# AutoBDC

Autonomous lead generation and appointment booking for used car dealers.

## Quick start

Prerequisites: Python 3.11+ (`brew install python@3.11`), Node 20+, Postgres, Redis.

```bash
cp .env.example .env
make setup
createdb autobdc   # uses your local Postgres user
brew services start redis
make migrate
make seed
```

Run in three terminals:

```bash
make dev-api      # http://localhost:8000
make dev-worker   # ARQ pipeline worker
make dev-web      # http://localhost:3000
```

## Presenter flow (demo video)

1. Run **`make seed-demo`** once — loads 50 vehicles, 38 live campaigns, ~2,500 leads, appointments, and chat threads
2. Start **`make dev-api`**, **`make dev-worker`**, **`make dev-web`**
3. Refresh the **Dashboard** — live command center, animated funnel, calls in progress
4. Open **Inventory** — 50 cars with running campaign spinners
5. Open **Inbox** — active calls and Marketplace conversations
6. **Calendar** — booked showroom visits

The API runs a background ticker (`DEMO_LIVE_MODE=true`) so counts, calls, and activity feed keep moving after every refresh.

### Scripted demo mode (1:45 video)

Presentation mode staggers the UI to match the presenter script over **1 minute 45 seconds**:

```bash
# web/.env — enabled by default in web/.env.example
VITE_DEMO_PRESENTATION=true

# or open with query param
open "http://localhost:3000?present=1"
```

- Bottom **script bar** shows the current cue, timer, and “Go to Inventory / Inbox / Calendar” prompts
- Metrics count up slowly (inventory → campaigns → leads → calls → funnel → inbox → calendar)
- Click **Restart** on the script bar to replay

Set `VITE_DEMO_PRESENTATION=false` or `?present=0` for normal live polling UI.

Run `make dev-api`, `make dev-worker`, and `make dev-web`.

Without ElevenLabs credentials, the pipeline simulates a successful call and books an appointment automatically.

## Project layout

```text
agent/     CrewAI agents, pipeline orchestrator, ARQ worker
backend/   FastAPI CRM API, database models, integrations
web/       CRM dashboard
scripts/   Seed data and demo helpers
```

## API

- `GET /api/dashboard` — stage counts, today's appointments, recent activity
- `POST /api/demo/inject-lead` — simulate inbound Marketplace lead
- `POST /api/webhooks/elevenlabs` — post-call webhook from ElevenLabs
