#!/bin/sh
set -e

# Applies any pending migrations before the server starts. Safe to run on
# every boot (no-op if already up to date) - fine for a single instance;
# would need a proper release step if this ever runs with >1 instance
# deploying concurrently.
bunx prisma migrate deploy

exec bun run index.ts
