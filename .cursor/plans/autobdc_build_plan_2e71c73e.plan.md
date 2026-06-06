---
name: AutoBDC Build Plan
overview: "Greenfield implementation of AutoBDC per [engg.md](engg.md): local-first FastAPI + Postgres + Redis stack, built-in CRM dashboard, and a demo inject-lead pipeline that runs qualification → real ElevenLabs outbound call → appointment → optional Google Calendar → CRM updates. Facebook/OpenClaw listing and lead monitoring are deferred to a later phase."
todos:
  - id: foundation
    content: Scaffold FastAPI app, local Postgres/Redis setup, Alembic migrations, seed Creta inventory, dev scripts
    status: completed
  - id: crm-api
    content: Implement CRM REST API, CRMService, pipeline stage enum, activity logging, inject-lead endpoint
    status: completed
  - id: crm-dashboard
    content: "Build Vite+React dashboard: lead table, appointments, activity feed, inventory (port 3000)"
    status: completed
  - id: pipeline-worker
    content: Add ARQ worker + LeadPipelineOrchestrator with lead state machine and resume-after-webhook support
    status: completed
  - id: crewai-agents
    content: Implement QualificationAgent and AppointmentAgent with Pydantic outputs, CRM tools, Langfuse tracing
    status: completed
  - id: elevenlabs
    content: Integrate ElevenLabs outbound calls + post-call webhook + retry policy + dev fallback
    status: completed
  - id: calendar-mcp
    content: Add optional Google Calendar MCP integration for confirmed appointments
    status: pending
  - id: demo-polish
    content: Demo script, README quick start, failure recovery paths, stub Listing/LeadMonitor agents
    status: completed
isProject: false
---

# AutoBDC Implementation Plan

## Current State

The repo is **documentation-only** ([engg.md](engg.md), [prd.md](prd.md)). No application code or dependencies exist yet. This plan builds v1 from scratch aligned with [engg.md](engg.md), scoped to your choices:

- **No Docker in v1** — run Postgres, Redis, FastAPI, worker, and frontend as local processes (Docker can be added later for deployment)

- **First milestone:** `POST /api/demo/inject-lead` → full pipeline → CRM dashboard
- **Voice:** Real ElevenLabs outbound calls, with a dev fallback when keys/telephony are missing
- **Deferred:** Facebook Marketplace listing + OpenClaw lead monitoring

## Target Architecture

```mermaid
flowchart TB
  subgraph clients [Clients]
    Dashboard[CRM_Dashboard_3000]
    DemoInject[Demo_inject_lead]
    ElevenWebhook[ElevenLabs_post_call_webhook]
  end

  subgraph app [FastAPI_app_8000]
    API[REST_API]
    Orchestrator[LeadPipelineOrchestrator]
    CrewAI[CrewAI_Agents]
    CRMService[CRMService]
  end

  subgraph infra [Infrastructure]
    Postgres[(Postgres)]
    Redis[(Redis)]
    Worker[ARQ_Worker]
  end

  subgraph external [External]
    ElevenLabs[ElevenLabs_ConvAI]
    GCalMCP[Google_Calendar_MCP]
  end

  DemoInject --> API
  Dashboard --> API
  API --> Orchestrator
  Orchestrator --> Worker
  Worker --> CrewAI
  CrewAI --> CRMService
  CRMService --> Postgres
  Worker --> ElevenLabs
  ElevenWebhook --> Orchestrator
  Orchestrator --> GCalMCP
  Worker --> Redis
  CRMService --> Redis
```

### Important design choice: event-driven pipeline, not one blocking crew run

[engg.md](engg.md) shows a sequential CrewAI crew, but **voice calls are async**. A single `crew.kickoff()` cannot block for a live phone call.

Split the workflow into phases:

| Phase | Trigger | Agents / services |
|-------|---------|-------------------|
| Intake | `inject-lead` | Create lead (`new`), log activity, enqueue job |
| Qualify | Worker job | `QualificationAgent` (CrewAI + CRM tools) → stage `qualified` |
| Call | After qualify | `CallAgent` service → ElevenLabs outbound API → stage `contacted` |
| Post-call | ElevenLabs webhook | Parse transcript → `AppointmentAgent` → `CalendarAgent` → CRM → stage `appointment_scheduled` |
| Failures | Retry counters | No-answer / call failure → retry up to 3 → stage `lost` |

**CRM Agent** is implemented as a shared **`CRMService` + CrewAI tools** (not a final sequential step). Every agent writes state immediately so the dashboard stays live.

**ListingAgent** and **LeadMonitorAgent** ship as **stubs** in v1 (interface + activity log entry saying "deferred") so the crew topology matches the doc without OpenClaw.

## Proposed Repository Layout

```text
car-dealer-agent/
├── Makefile                 # dev shortcuts (migrate, seed, run-all)
├── pyproject.toml           # shared Python deps (backend + agent)
├── .env.example
├── agent/                   # CrewAI agents + pipeline worker (top-level)
│   ├── crew.py              # AutoBDCCrew factory
│   ├── qualification.py
│   ├── appointment.py
│   ├── pipeline.py          # orchestrator + state machine
│   ├── worker.py            # ARQ tasks
│   └── tools/               # CRMTool, InventoryTool
├── backend/
│   ├── alembic/
│   └── app/
│       ├── main.py
│       ├── config.py
│       ├── db/              # SQLAlchemy models, session
│       ├── api/             # routes: leads, vehicles, appointments, dashboard, demo, webhooks
│       ├── schemas/         # Pydantic request/response models
│       └── services/
│           ├── crm.py       # stage transitions + activity append
│           ├── elevenlabs.py
│           └── calendar_mcp.py
├── web/                     # Vite + React CRM dashboard
│   ├── package.json
│   └── src/
│       ├── pages/Dashboard.tsx
│       ├── components/LeadTable.tsx
│       └── api/client.ts
└── scripts/
    ├── seed_inventory.py    # 2022 Hyundai Creta demo vehicle
    └── demo_inject.sh
```

## Phase 1 — Foundation and Local Dev Stack

**Goal:** Three terminal commands (or `make dev`) start the full stack locally; health checks pass.

**Prerequisites (install once via Homebrew on macOS):**
- Python 3.11+
- Node 20+
- Postgres (`brew install postgresql@16 && brew services start postgresql@16`)
- Redis (`brew install redis && brew services start redis`)

**Local processes (no Docker):**

| Process | Port | Command |
|---------|------|---------|
| FastAPI | 8000 | `uvicorn app.main:app --reload` |
| ARQ worker | — | `arq agent.worker.WorkerSettings` |
| CRM dashboard | 3000 | `npm run dev` (in `web/`) |
| Postgres | 5432 | `brew services` (background) |
| Redis | 6379 | `brew services` (background) |

- Add [`Makefile`](Makefile) with targets: `setup`, `migrate`, `seed`, `dev-api`, `dev-worker`, `dev-web`
- Add [`.env.example`](.env.example) with variables from engg.md plus:
  - `OPENAI_API_KEY` (or `ANTHROPIC_API_KEY`) for CrewAI LLM
  - `ELEVENLABS_AGENT_ID`, `ELEVENLABS_PHONE_NUMBER_ID`, `ELEVENLABS_WEBHOOK_SECRET`
  - `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY` (optional)
- FastAPI app skeleton with CORS for `localhost:3000`
- SQLAlchemy + Alembic migrations for four tables matching engg data model:

**`vehicles`** — id, make, model, year, price, status, images (JSON), marketplace_listing_id (nullable)

**`leads`** — id, phone, name, vehicle_id (FK), stage (enum), interest_score, intent_score, budget, timeline, conversation_summary, last_action, next_action, call_attempts, elevenlabs_conversation_id, created_at, updated_at

**`appointments`** — id, lead_id, vehicle_id, type (showroom/home_visit), scheduled_at, status, calendar_event_id

**`activities`** — append-only: id, lead_id, agent, action, detail, created_at

- Seed script: one demo vehicle (2022 Hyundai Creta) for the hackathon demo flow

## Phase 2 — Built-in CRM API

**Goal:** All REST endpoints from engg.md work against Postgres.

Implement routes under `backend/app/api/`:

| Endpoint | Behavior |
|----------|----------|
| `GET /api/leads` | List + filter by `stage` |
| `GET /api/leads/{id}` | Lead + joined activities |
| `PATCH /api/leads/{id}` | Manual stage/notes override |
| `GET/POST /api/vehicles` | Inventory CRUD |
| `GET/POST /api/appointments` | Appointment list/create |
| `GET /api/dashboard` | Stage counts + today's appointments |
| `POST /api/demo/inject-lead` | Create lead from `{message, phone, vehicle_id?}` and enqueue pipeline |

Pipeline stages (enum): `new → contacted → qualified → appointment_scheduled → completed | lost`

`CRMService` centralizes:
- Stage transitions with validation
- Activity append on every action
- Updating `last_action`, `next_action`, scores, summaries on the lead row

## Phase 3 — CRM Dashboard (port 3000)

**Goal:** Demo final screen from engg.md is visible at `http://localhost:3000`.

Lightweight **Vite + React + TypeScript** app (no auth in v1):

- **Lead table** — stage badges, interest/intent scores, phone, vehicle
- **Today's appointments** panel
- **Activity feed** — latest agent actions
- **Inventory list** — basic vehicle cards
- Poll `GET /api/dashboard` and `GET /api/leads` every 3–5s (SSE optional stretch)

Keep styling minimal and readable for live demo projection.

## Phase 4 — Pipeline Orchestrator + Redis Worker

**Goal:** `curl inject-lead` kicks off background processing.

- Use **ARQ** (async Redis queue) — lighter than Celery, fits FastAPI async stack
- `LeadPipelineOrchestrator` methods:
  - `start_lead_pipeline(lead_id)` — enqueue qualify step
  - `on_call_completed(conversation_id, transcript)` — resume post-call steps
  - `on_call_failed(lead_id, reason)` — increment attempts, schedule retry or mark `lost`
- Persist `next_action` on lead row so CrewAI/worker can resume after webhook
- Stub agents at intake:
  - Log `ListingAgent: skipped (demo mode)`
  - Log `LeadMonitorAgent: lead captured via inject-lead`

## Phase 5 — CrewAI Agents (LLM steps)

**Goal:** Structured agent reasoning for qualification and appointment extraction.

Install `crewai` + chosen LLM provider. Define `AutoBDCCrew` in [`agent/crew.py`](agent/crew.py):

**QualificationAgent task** (runs synchronously in worker):
- Input: inbound message + vehicle context from DB
- Extract: budget, timeline, financing/trade-in hints, visit preference
- Output: Pydantic model with `intent_score`, `interest_score`, qualification facts
- Tools: `CRMTool` (update lead), `InventoryTool` (read vehicle)
- On success: advance to `qualified`, set `next_action=initiate_call`

**AppointmentAgent task** (runs after call webhook):
- Input: call transcript + lead memory from DB
- Extract: appointment type, datetime, confirmed flag
- Output: structured appointment proposal
- Validate vehicle still `available`

Use `output_pydantic` + `context=[...]` between tasks where applicable. Wrap crew runs with **Langfuse** callbacks for observability.

Agents **not** run inside ElevenLabs call for v1 — the ElevenLabs agent handles live conversation; our CrewAI agents handle **pre-call prep** and **post-call structured extraction**.

## Phase 6 — ElevenLabs Real Outbound Calls

**Goal:** Call Agent initiates real outbound calls; webhook completes the pipeline.

**Pre-requisites (manual setup before demo):**
1. Create ElevenLabs Conversational AI agent with dealership script (intro, confirm interest, book visit)
2. Link telephony (Twilio or Exotel per your region — India likely Exotel)
3. Configure post-call transcription webhook → `POST /api/webhooks/elevenlabs`
4. Pass dynamic variables: `lead_name`, `vehicle_description`, `dealership_name`

**`ElevenLabsService`:**
- `initiate_call(lead_id, phone)` → calls outbound API (`/v1/convai/twilio/outbound-call` or Exotel equivalent)
- Store `conversation_id` on lead; log `CallAgent: call_initiated`
- Advance stage to `contacted`

**Webhook handler:**
- Verify HMAC signature (`ELEVENLABS_WEBHOOK_SECRET`)
- Handle `post_call_transcription` → enqueue appointment pipeline
- Handle `call_initiation_failure` → retry workflow

**Dev fallback** (when `ELEVENLABS_API_KEY` missing):
- Skip telephony; synthesize a mock transcript with agreed showroom visit
- Log activity `CallAgent: simulated_call (no API key)`
- Immediately run post-call pipeline so local dev works without phone setup

**Retry policy** (from engg.md failure recovery):
- Track `call_attempts` on lead
- Attempts 1–3 with backoff (e.g. 15m, 1h, 4h — shortened in demo mode)
- After 3 failures → stage `lost`, activity `human_followup_queue`

## Phase 7 — Google Calendar MCP (optional)

**Goal:** Create calendar event when appointment confirmed; skip gracefully if unset.

- Integrate Google Calendar via MCP client subprocess (or `google-api-python-client` if MCP setup is too heavy for hackathon timeline — prefer MCP per engg spec, with direct API as fallback)
- `CalendarAgent` service input: lead name, vehicle, `scheduled_at`, type
- Output: `calendar_event_id` stored on appointment row
- If `GOOGLE_CALENDAR_CREDENTIALS` unset: log skip, still create appointment in CRM

## Phase 8 — Demo Readiness and Failure Paths

**Goal:** Repeatable 5-minute hackathon demo matching engg.md success metric.

- [`scripts/demo_inject.sh`](scripts/demo_inject.sh) — one command to inject lead
- README quick start: `cp .env.example .env && make setup && make migrate && make seed`, then run api/worker/web in separate terminals (or `make dev`)
- Manual CRM override via `PATCH /api/leads/{id}` for stage corrections
- Listing failure / calendar failure retry logic (1–2 retries, then activity log)
- Langfuse traces linked to `lead_id` for debugging agent steps

**Demo script:**
1. Open dashboard — show seeded Creta inventory
2. Run inject-lead curl
3. Watch lead move `new → qualified → contacted` on dashboard
4. Answer phone (or show simulated path)
5. Dashboard shows appointment + `appointment_scheduled` + calendar event id

## Phase 9 — Deferred: Facebook + OpenClaw

Not in v1 milestone. When added later:

- `ListingAgent` → OpenClaw browser automation to post vehicle + save `marketplace_listing_id`
- `LeadMonitorAgent` → poll Marketplace inbox, parse messages, create leads
- Wire into same orchestrator entry point as inject-lead

Keep stub interfaces now (`ListingService.publish`, `LeadMonitorService.poll`) to avoid rework.

## Tech Choices Summary

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Dev environment | Local processes (no Docker) | Faster iteration; no container overhead for hackathon |
| Backend | FastAPI + SQLAlchemy 2 + Alembic | Matches engg spec, async-friendly |
| Queue | ARQ + Redis | Simple async jobs, resume after webhooks |
| Agents | CrewAI sequential tasks per phase | Matches engg spec; avoids blocking on calls |
| Dashboard | Vite + React | Fast to build, port 3000 |
| Voice | ElevenLabs ConvAI + webhook | Real calls per your choice |
| Calendar | Google Calendar MCP | Per engg spec, optional |
| Observability | Langfuse | Per engg spec |

## Risks and Mitigations

| Risk | Mitigation |
|------|------------|
| ElevenLabs telephony setup slow | Dev fallback + pre-demo checklist for agent/phone/webhook |
| CrewAI blocking on long I/O | Never put phone call inside `crew.kickoff()`; webhook resumes pipeline |
| Google Calendar MCP complexity | Optional skip flag; fallback to CRM-only appointment |
| Demo latency on live call | Show dashboard polling + activity feed so progress is visible during call |
| Local Postgres/Redis not running | Makefile `setup` docs + health check on app startup with clear error message |

## Definition of Done (v1)

- [ ] Local dev stack runs via Makefile: Postgres + Redis + api (8000) + worker + web (3000)
- [ ] CRM API endpoints match engg.md
- [ ] Dashboard shows leads, appointments, activity, inventory
- [ ] `POST /api/demo/inject-lead` runs full pipeline
- [ ] Real ElevenLabs call fires when configured; simulated path works without keys
- [ ] Appointment + optional calendar event persisted; lead reaches `appointment_scheduled`
- [ ] Activity log captures every agent step
- [ ] Listing/LeadMonitor stubbed with clear "deferred" activities
