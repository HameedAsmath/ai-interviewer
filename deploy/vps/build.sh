#!/usr/bin/env bash
# Bundle the backend into deploy/vps/dist (needs Bun). Used by deploy.sh and GitHub Actions.
set -euo pipefail
cd "$(dirname "$0")/../.."

bun install --frozen-lockfile
(cd apps/backend && bunx prisma generate)
rm -rf deploy/vps/dist
bun build apps/backend/index.ts --target=node --format=esm --external pg-native \
  --define 'process.env.NODE_ENV="production"' \
  --outfile deploy/vps/dist/backend.mjs
cp -R apps/backend/prisma apps/backend/prisma.config.ts deploy/vps/dist/
