#!/usr/bin/env bash
set -euo pipefail

curl -s -X POST http://localhost:8000/api/demo/inject-lead \
  -H "Content-Type: application/json" \
  -d '{"message": "Hi, is this available?", "phone": "+919876543210", "name": "Rahul Sharma"}' \
  | python3 -m json.tool
