FROM node:22-alpine AS base
WORKDIR /app/backend
RUN apk add --no-cache openssl

FROM base AS deps
COPY backend/package*.json ./
RUN npm ci

FROM base AS prod-deps
COPY backend/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

FROM base AS builder
COPY --from=deps /app/backend/node_modules ./node_modules
COPY backend/ ./
RUN npx prisma generate && npm run build

FROM base AS runner
ENV NODE_ENV=production
ENV PORT=4000

COPY --from=prod-deps --chown=node:node /app/backend/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/backend/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder --chown=node:node /app/backend/node_modules/@prisma/client ./node_modules/@prisma/client
COPY --from=builder --chown=node:node /app/backend/dist ./dist
COPY --from=builder --chown=node:node /app/backend/prisma ./prisma
COPY --from=builder --chown=node:node /app/backend/contracts ./contracts
COPY --from=builder --chown=node:node /app/backend/package.json ./package.json

RUN mkdir -p /app/backend/uploads && chown -R node:node /app/backend/uploads

USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD wget -qO- http://127.0.0.1:4000/api/v1/health/ready >/dev/null 2>&1 || exit 1
CMD ["node", "dist/src/main.js"]
