# Build context is the repo root (this is a bun workspace monorepo),
# so the backend needs the root package.json/lockfile to resolve versions.
#
# docker build -f apps/backend/Dockerfile .

FROM oven/bun:1

WORKDIR /repo

COPY package.json bun.lock ./
COPY apps/backend/package.json ./apps/backend/package.json
COPY apps/frontend/package.json ./apps/frontend/package.json
COPY packages/eslint-config/package.json ./packages/eslint-config/package.json
COPY packages/typescript-config/package.json ./packages/typescript-config/package.json
COPY packages/ui/package.json ./packages/ui/package.json

RUN bun install --filter=backend --frozen-lockfile

COPY apps/backend ./apps/backend

WORKDIR /repo/apps/backend

RUN bunx prisma generate

EXPOSE 3001

RUN chmod +x docker-entrypoint.sh
ENTRYPOINT ["./docker-entrypoint.sh"]
