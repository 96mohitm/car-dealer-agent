.PHONY: setup install migrate seed seed-demo dev-api dev-worker dev-web health demo

PYTHON ?= python3.11
VENV ?= .venv
PIP := $(VENV)/bin/pip
PY := $(VENV)/bin/python
UVICORN := $(VENV)/bin/uvicorn
ARQ := $(VENV)/bin/arq
ALEMBIC := $(VENV)/bin/alembic

setup: install
	@test -f .env || cp .env.example .env
	@echo "Setup complete. Edit .env with your API keys."

install:
	$(PYTHON) -m venv $(VENV)
	$(PIP) install -e .

migrate:
	PYTHONPATH=. $(ALEMBIC) upgrade head

seed:
	PYTHONPATH=. $(PY) scripts/seed_inventory.py

seed-demo:
	PYTHONPATH=. $(PY) scripts/seed_demo_data.py --force

dev-api:
	PYTHONPATH=. $(UVICORN) backend.app.main:app --reload --host 0.0.0.0 --port 8000

dev-worker:
	PYTHONPATH=. $(ARQ) agent.worker.WorkerSettings

dev-web:
	cd web && npm install && npm run dev

health:
	curl -s http://localhost:8000/health | $(PYTHON) -m json.tool

demo:
	./scripts/demo_inject.sh
