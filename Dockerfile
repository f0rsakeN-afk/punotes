# syntax=docker/dockerfile:1.7

ARG BUN_VERSION=1.5.0
ARG NODE_VERSION=24-alpine

# ---------------------------------------------------------------------------
# deps: install dependencies with the repo's pinned package manager (Bun).
# Kept separate from the source copy so lockfile changes are the only thing
# that invalidates this layer. Prisma schema/scripts are copied because the
# root postinstall runs prisma generate and the Stack key patch.
# ---------------------------------------------------------------------------
FROM oven/bun:${BUN_VERSION}-alpine AS deps
WORKDIR /app

COPY package.json bun.lock ./
COPY prisma ./prisma
COPY scripts ./scripts

RUN --mount=type=cache,id=bun,target=/root/.bun/install/cache \
    bun install --frozen-lockfile

# ---------------------------------------------------------------------------
# builder: generate the Prisma client, apply the Stack UI patch, build Next.js.
# ---------------------------------------------------------------------------
FROM node:${NODE_VERSION} AS builder
WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# postinstall = scripts/fix-stack-keys.mjs + prisma generate
RUN node scripts/fix-stack-keys.mjs \
    && node node_modules/prisma/build/index.js generate

# Next.js needs env at build time for static generation (DB/Redis) and to
# inline NEXT_PUBLIC_* values. Pass the env file as a BuildKit secret so
# secrets never land in image layers, build history, or the build context.
# Next.js also needs to stay in production mode regardless of NODE_ENV in .env.
RUN --mount=type=secret,id=env,target=/tmp/build.env \
    node --env-file-if-exists=/tmp/build.env node_modules/next/dist/bin/next build --webpack

# ---------------------------------------------------------------------------
# migrate: one-shot Prisma migration runner used by docker compose.
# ---------------------------------------------------------------------------
FROM node:${NODE_VERSION} AS migrate
WORKDIR /app

ENV NODE_ENV=production

COPY --from=deps /app/node_modules ./node_modules
COPY package.json prisma.config.ts ./
COPY prisma ./prisma

USER node

CMD ["node", "node_modules/prisma/build/index.js", "migrate", "deploy"]

# ---------------------------------------------------------------------------
# runner: minimal production image using Next.js standalone output.
# No package manager, source code, or dev dependencies in the final image.
# ---------------------------------------------------------------------------
FROM node:${NODE_VERSION} AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN addgroup -S -g 1001 nodejs \
    && adduser -S -u 1001 -G nodejs nextjs \
    && mkdir -p .next/cache \
    && chown nextjs:nodejs .next/cache

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD wget -q --spider "http://127.0.0.1:${PORT}/manifest.json" || exit 1

CMD ["node", "server.js"]
