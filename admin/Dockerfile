FROM node:22-alpine AS base
WORKDIR /app/admin

FROM base AS deps
COPY admin/package*.json ./
RUN npm ci

FROM base AS prod-deps
COPY admin/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

FROM base AS builder
COPY --from=deps /app/admin/node_modules ./node_modules
COPY backend/contracts/ ../backend/contracts/
COPY admin/ ./

ARG NEXT_PUBLIC_API_URL=/api/v1
ARG NEXT_PUBLIC_FRONTEND_URL=
ARG API_INTERNAL_URL=http://backend:4000/api/v1
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_FRONTEND_URL=$NEXT_PUBLIC_FRONTEND_URL
ENV API_INTERNAL_URL=$API_INTERNAL_URL
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build && rm -rf .next/cache

FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3001
ENV HOSTNAME=0.0.0.0

COPY --from=prod-deps --chown=node:node /app/admin/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/admin/.next ./.next
COPY --from=builder --chown=node:node /app/admin/next.config.mjs ./next.config.mjs
COPY --from=builder --chown=node:node /app/admin/package.json ./package.json

RUN mkdir -p /app/admin/.next/cache && chown -R node:node /app/admin/.next/cache

USER node
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD wget -qO- http://127.0.0.1:3001/api/health >/dev/null 2>&1 || exit 1
CMD ["npm", "run", "start"]
