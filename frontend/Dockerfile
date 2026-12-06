FROM node:22-alpine AS base
WORKDIR /app/frontend

FROM base AS deps
COPY frontend/package*.json ./
RUN npm ci

FROM base AS prod-deps
COPY frontend/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

FROM base AS builder
COPY --from=deps /app/frontend/node_modules ./node_modules
COPY backend/contracts/ ../backend/contracts/
COPY frontend/ ./

ARG NEXT_PUBLIC_API_URL=/api/v1
ARG NEXT_PUBLIC_ADMIN_URL=
ARG API_INTERNAL_URL=http://backend:4000/api/v1
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_ADMIN_URL=$NEXT_PUBLIC_ADMIN_URL
ENV API_INTERNAL_URL=$API_INTERNAL_URL
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build && rm -rf .next/cache

FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY --from=prod-deps --chown=node:node /app/frontend/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/frontend/.next ./.next
COPY --from=builder --chown=node:node /app/frontend/public ./public
COPY --from=builder --chown=node:node /app/frontend/next.config.mjs ./next.config.mjs
COPY --from=builder --chown=node:node /app/frontend/package.json ./package.json

RUN mkdir -p /app/frontend/.next/cache && chown -R node:node /app/frontend/.next/cache

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD wget -qO- http://127.0.0.1:3000/api/health >/dev/null 2>&1 || exit 1
CMD ["npm", "run", "start"]
