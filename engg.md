# AutoBDC AI

## Autonomous Lead Generation and Appointment Booking System for Used Car Dealers

### Version

v1.0

### Architecture Style

Multi-Agent System using CrewAI, local-first

### Core Objective

Convert dealer inventory into qualified appointments without human intervention.

The system autonomously:

1. Publishes inventory to Facebook Marketplace
2. Monitors incoming leads
3. Qualifies prospects
4. Calls prospects using ElevenLabs Voice AI
5. Schedules dealership or home visits
6. Creates calendar events through MCP
7. Updates CRM

The outcome is not a chatbot.

The outcome is booked appointments.

---

# Success Metric

Traditional Demo

```text
User chats with AI
```

Our Demo

```text
Vehicle Inventory

↓

Marketplace Listing

↓

Lead Generated

↓

AI Calls Lead

↓

Appointment Confirmed

↓

Google Calendar Updated

↓

CRM Updated
```

Success = Appointment Created

---

# System Overview

## Technology Stack

### Agent Framework

CrewAI

### Browser Automation

OpenClaw

### Voice Calls

ElevenLabs Conversational AI

### Calendar Integration

Google Calendar MCP

### CRM

Built-in CRM (FastAPI + Postgres + simple web UI)

No external CRM dependency. All lead, appointment, and activity data lives in the local database and is viewable in a lightweight dashboard.

### Storage

Postgres

### Queue

Redis

### Observability

Langfuse

---

# Local Development

The entire system runs on a single machine. No RideMonk or other external CRM is required.

## Prerequisites

* Docker and Docker Compose
* Python 3.11+
* API keys for ElevenLabs (voice) and Google Calendar (optional for calendar demo)

## Quick Start

```bash
cp .env.example .env
docker compose up
```

This starts:

| Service | Port | Purpose |
|---------|------|---------|
| `app` | 8000 | FastAPI backend, CrewAI agents, CRM API |
| `web` | 3000 | Simple CRM dashboard |
| `postgres` | 5432 | Primary data store |
| `redis` | 6379 | Task queue and agent state |

Open `http://localhost:3000` to view the CRM dashboard.

## Local Demo Without Facebook

For hackathon demos and development, skip Marketplace publishing and inject leads directly:

```bash
curl -X POST http://localhost:8000/api/demo/inject-lead \
  -H "Content-Type: application/json" \
  -d '{"message": "Hi, is this available?", "phone": "+919876543210"}'
```

This triggers the full agent pipeline: qualification → call → appointment → calendar → CRM update.

## Environment Variables

```text
DATABASE_URL=postgresql://autobdc:autobdc@localhost:5432/autobdc
REDIS_URL=redis://localhost:6379
ELEVENLABS_API_KEY=           # required for voice calls
GOOGLE_CALENDAR_CREDENTIALS=  # optional; skips calendar step if unset
DEALERSHIP_NAME=AutoBDC Motors # used in call scripts
```

---

# Built-in CRM

A minimal CRM ships with the application. It is the single source of truth for leads, inventory, appointments, and agent activity.

## Data Model

### `vehicles`

```json
{
  "id": "123",
  "make": "Hyundai",
  "model": "Creta",
  "year": 2022,
  "price": 1199000,
  "status": "available",
  "images": []
}
```

### `leads`

```json
{
  "id": "L123",
  "phone": "+91xxxx",
  "name": "Rahul Sharma",
  "vehicle_id": "123",
  "stage": "qualified",
  "interest_score": 0.82,
  "intent_score": 0.91,
  "budget": 1200000,
  "timeline": "this_week",
  "conversation_summary": "",
  "created_at": "2026-06-06T10:00:00Z",
  "updated_at": "2026-06-06T11:30:00Z"
}
```

### `appointments`

```json
{
  "id": "A456",
  "lead_id": "L123",
  "vehicle_id": "123",
  "type": "showroom",
  "scheduled_at": "2026-06-07T10:00:00Z",
  "status": "confirmed",
  "calendar_event_id": "google_123"
}
```

### `activities`

Append-only log of every agent action:

```json
{
  "id": "act_789",
  "lead_id": "L123",
  "agent": "CallAgent",
  "action": "call_completed",
  "detail": "Customer agreed to showroom visit",
  "created_at": "2026-06-06T11:00:00Z"
}
```

## Pipeline Stages

```text
new → contacted → qualified → appointment_scheduled → completed
                                                    ↘ lost
```

Agents advance leads through stages automatically. The dashboard reflects changes in real time.

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/leads` | List leads, filter by stage |
| GET | `/api/leads/{id}` | Lead detail with activity history |
| PATCH | `/api/leads/{id}` | Update stage or notes (manual override) |
| GET | `/api/vehicles` | Inventory list |
| POST | `/api/vehicles` | Add vehicle |
| GET | `/api/appointments` | Upcoming appointments |
| POST | `/api/appointments` | Create appointment |
| GET | `/api/dashboard` | Stage counts and today's appointments |
| POST | `/api/demo/inject-lead` | Simulate inbound lead (local dev) |

## CRM Dashboard

A simple web UI at `http://localhost:3000` shows:

* Lead table with stage badges and scores
* Today's appointments
* Activity feed (agent actions)
* Basic inventory list

No authentication in v1 — intended for local demo and single-dealer use.

---

# Agent Architecture

## Listing Agent

Purpose:

Publish vehicles to Facebook Marketplace.

Input:

```json
{
  "vehicle_id": "123",
  "make": "Hyundai",
  "model": "Creta",
  "year": 2022,
  "price": 1199000,
  "images": [...]
}
```

Responsibilities:

* Generate listing title
* Generate description
* Upload photos
* Post listing
* Save marketplace listing id

Tools:

* OpenClaw browser automation
* Inventory APIs

Output:

```json
{
  "listing_id": "fb_12345",
  "status": "published"
}
```

---

## Lead Monitoring Agent

Purpose:

Monitor Marketplace responses.

Responsibilities:

* Detect new leads
* Parse buyer messages
* Extract contact details
* Create lead record

Examples:

```text
Is this available?
```

```text
Can I see it tomorrow?
```

```text
Interested.
```

Output:

```json
{
  "lead_id": "L123",
  "phone": "+91xxxx",
  "interest_score": 0.82
}
```

---

## Lead Qualification Agent

Purpose:

Determine purchase intent.

Responsibilities:

Extract:

* Budget
* Timeline
* Financing requirement
* Trade-in requirement
* Visit preference

Output:

```json
{
  "lead_id": "L123",
  "budget": 1200000,
  "timeline": "this_week",
  "intent_score": 0.91
}
```

---

## Call Agent

Purpose:

Initiate AI phone calls.

Technology:

ElevenLabs Conversational AI

Input:

```json
{
  "lead_id": "L123",
  "phone": "+91xxxx"
}
```

Conversation Goals:

1. Introduce dealership
2. Confirm interest
3. Qualify customer
4. Answer questions
5. Book appointment

Example:

```text
Hello Rahul,

This is Sarah from AutoBDC Motors.

I noticed you showed interest in the 2022 Hyundai Creta.

Would you like to schedule a test drive?
```

Possible outcomes:

### Interested

Proceed to booking.

### Not Interested

Update CRM.

### Callback Requested

Schedule retry.

### No Answer

Retry workflow.

---

## Appointment Agent

Purpose:

Convert qualified interest into meetings.

Appointment Types:

### Dealership Visit

```json
{
  "type": "showroom"
}
```

### Home Visit

```json
{
  "type": "home_visit"
}
```

Agent validates:

* Date
* Time
* Vehicle availability
* Sales representative availability

Output:

```json
{
  "appointment_confirmed": true
}
```

---

## Calendar Agent

Purpose:

Create Google Calendar event.

Technology:

Google Calendar MCP

Input:

```json
{
  "lead_name": "Rahul",
  "vehicle": "2022 Creta",
  "appointment_time": "2026-06-07T10:00",
  "appointment_type": "showroom"
}
```

Actions:

* Create calendar event
* Invite sales representative
* Send customer confirmation

Output:

```json
{
  "event_id": "google_123"
}
```

---

## CRM Agent

Purpose:

Write all state changes to the built-in CRM.

Technology:

Local CRM API (`/api/leads`, `/api/appointments`, `/api/activities`)

Responsibilities:

* Create lead on capture
* Advance pipeline stage after each agent step
* Record appointment on booking
* Append activity log entry for every agent action
* Store conversation summaries and qualification facts on the lead record

Updates:

* Lead created → `new`
* Call initiated → `contacted`
* Qualification complete → `qualified`
* Appointment booked → `appointment_scheduled`
* Visit completed → `completed`
* Not interested / no response → `lost`

Every update is persisted to Postgres and visible immediately in the CRM dashboard.

---

# CrewAI Design

## Crew

```python
AutoBDCCrew
```

Agents:

```python
ListingAgent

LeadMonitorAgent

QualificationAgent

CallAgent

AppointmentAgent

CalendarAgent

CRMAgent
```

Process:

```python
Process.sequential
```

Workflow:

```text
Inventory

↓

Listing Agent

↓

Lead Monitor Agent

↓

Qualification Agent

↓

Call Agent

↓

Appointment Agent

↓

Calendar Agent

↓

CRM Agent
```

---

# State Management

Every lead receives:

```json
{
  "lead_id": "",
  "status": "",
  "last_action": "",
  "next_action": "",
  "conversation_summary": ""
}
```

Stored in Postgres as part of the built-in CRM (`leads` table).

CrewAI tasks can resume from state. The CRM dashboard reads the same records.

---

# Failure Recovery

## Listing Failure

Example:

Facebook rejects listing.

Action:

* Retry
* Human review queue

---

## Lead Capture Failure

Action:

* Polling retry
* Browser session recovery

---

## Call Failure

Example:

No answer.

Workflow:

```text
Attempt 1

↓

Attempt 2

↓

Attempt 3

↓

Human Follow-up Queue
```

---

## Calendar Failure

Action:

Retry via MCP.

If failure persists:

Notify sales manager.

---

# Memory Layer

Each lead stores:

## Facts

```json
{
  "budget": "",
  "preferred_vehicle": "",
  "trade_in": ""
}
```

## Conversation Summary

```json
{
  "last_call_summary": ""
}
```

## Appointment History

```json
{
  "appointments": []
}
```

Allows agents to continue conversations over days or weeks.

---

# Demo Flow

Demo Start

Inventory contains:

```text
2022 Hyundai Creta
```

Step 1

Listing Agent posts vehicle to Facebook Marketplace.

Step 2

Lead arrives.

```text
Hi, is this available?
```

Step 3

Lead Monitoring Agent captures lead.

Step 4

Call Agent automatically initiates ElevenLabs voice call.

Step 5

Customer agrees to visit dealership.

Step 6

Calendar Agent creates Google Calendar event through MCP.

Step 7

CRM Agent updates lead stage.

Final Screen (CRM Dashboard at localhost:3000):

```text
Appointment Confirmed

Customer: Rahul Sharma

Vehicle: Hyundai Creta

Date: Tomorrow 10:00 AM

Location: Dealership

Google Calendar Event Created

Lead stage: appointment_scheduled
```

---

# Why This Fits The Hackathon

The hackathon emphasizes agents that perform real work rather than demo-only interactions.

This project demonstrates:

* Autonomous execution
* Long-running workflows
* Multi-agent collaboration
* Human fallback paths
* Real-world integrations (voice, calendar)
* Local-first with built-in CRM
* Revenue-generating outcomes
* Persistent memory
* Failure recovery

The system directly transforms inventory into booked appointments, making it measurable, scalable, and production-oriented.
