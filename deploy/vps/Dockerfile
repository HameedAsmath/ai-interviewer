# Runs the bundle made by build.sh. Node, not Bun: the VPS's CPU lacks SSE4.2, which Bun needs.
FROM node:24-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
# Only for "prisma migrate deploy" at startup; keep the version in step with bun.lock
RUN npm install --no-audit --no-fund prisma@7.8.0 dotenv@17
COPY dist/ ./
ENV NODE_ENV=production
USER node
EXPOSE 3001
# Apply pending migrations, then start (same as the old docker-entrypoint.sh)
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && exec node backend.mjs"]
