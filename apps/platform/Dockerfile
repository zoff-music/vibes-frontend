ARG NODE_VERSION=26.15.1
ARG NODE_RUNTIME_IMAGE=node:26.15.1-bookworm-slim@sha256:f0998f07e1c8e9b5a537a36d4ca451c4a396716763543034a03d417f437af702
ARG PNPM_VERSION=12.29.0

FROM node:${NODE_VERSION}-bookworm-slim AS base

ARG PNPM_VERSION

WORKDIR /src

RUN apt-get update \
    && apt-get install -y --no-install-recommends libatomic1 \
    && rm -rf /var/lib/apt/lists/* \
    && npm install -g pnpm@${PNPM_VERSION} \
    && test "$(pnpm --version)" = "${PNPM_VERSION}"

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml biome.json tsconfig.json ./
COPY patches ./patches
COPY apps/platform/package.json apps/platform/package.json
COPY apps/cast/package.json apps/cast/package.json
COPY packages/api/package.json packages/api/package.json
COPY packages/models/package.json packages/models/package.json
COPY packages/serve/package.json packages/serve/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/tailwind/package.json packages/tailwind/package.json
COPY packages/tracker/package.json packages/tracker/package.json
COPY packages/ui/package.json packages/ui/package.json

FROM base AS deps

RUN pnpm install --frozen-lockfile

FROM deps AS builder

COPY packages ./packages

ARG ASSET_ORIGIN=""
ENV ASSET_ORIGIN=${ASSET_ORIGIN}

COPY apps/platform ./apps/platform

RUN pnpm --filter @vibes/platform build

FROM base AS production-deps

RUN pnpm --filter @vibes/platform... install --prod --frozen-lockfile

FROM ${NODE_RUNTIME_IMAGE} AS prod

WORKDIR /app

COPY --from=production-deps /src/package.json ./package.json
COPY --from=production-deps /src/node_modules ./node_modules
COPY packages ./packages
COPY --from=production-deps /src/packages ./packages
COPY --from=production-deps /src/apps/platform/package.json ./apps/platform/package.json
COPY --from=production-deps /src/apps/platform/node_modules ./apps/platform/node_modules
COPY --from=builder /src/apps/platform/server ./apps/platform/server
COPY --from=builder /src/apps/platform/src/utils/platformPaths.ts ./apps/platform/src/utils/platformPaths.ts
COPY --from=builder /src/apps/platform/dist ./apps/platform/dist

ENV NODE_ENV=production
ENV VITE_API_URL_INTERNAL=http://vibes-backend.vibes.svc.cluster.local

EXPOSE 3000
EXPOSE 3002

WORKDIR /app/apps/platform

CMD ["node", "server/index.ts"]
