#!/usr/bin/env bash
# Builds the frontend (first run) and starts the server on port 8000.
set -e
cd "$(dirname "$0")"
[ -d backend/.venv ] || python3 -m venv backend/.venv
backend/.venv/bin/pip install -q -r backend/requirements.txt
[ -d frontend/node_modules ] || (cd frontend && npm install)
(cd frontend && npm run build)
exec backend/.venv/bin/python backend/main.py
