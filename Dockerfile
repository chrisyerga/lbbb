FROM node:22.13-alpine AS base
WORKDIR /app
RUN corepack enable

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/bedtime-mobile/package.json apps/bedtime-mobile/
COPY packages/generation-core/package.json packages/generation-core/
COPY packages/generation-lbbb/package.json packages/generation-lbbb/
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
ARG VITE_CONVEX_URL
ARG GIT_SHA=unknown
ENV VITE_CONVEX_URL=$VITE_CONVEX_URL
ENV GIT_SHA=$GIT_SHA
RUN pnpm run build

FROM base AS runner
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/.output ./.output
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
