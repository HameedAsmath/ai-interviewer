#!/usr/bin/env bash
# Deploy by hand from this machine.   bash deploy/vps/deploy.sh
set -euo pipefail
cd "$(dirname "$0")"
HOST="${VPS:-hameed@104.207.84.128}"

bash build.sh
tar -czf - --exclude .env --exclude app.env . | ssh "$HOST" 'bin/deploy-app ai-interviewer'
