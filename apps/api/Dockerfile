FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
COPY packages/shared-types/package.json packages/shared-types/
COPY packages/validation/package.json packages/validation/
COPY packages/config/package.json packages/config/
COPY apps/api/package.json apps/api/

RUN npm ci --workspace=@sakhisetu/shared-types --workspace=@sakhisetu/validation --workspace=@sakhisetu/config --workspace=@sakhisetu/api

COPY tsconfig.base.json ./
COPY packages/ packages/
COPY apps/api/ apps/api/

RUN npm run build:packages && cd apps/api && npx prisma generate && npm run build && cd /app && npm prune --omit=dev

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/packages ./packages
COPY --from=builder --chown=node:node /app/apps/api/dist ./apps/api/dist
COPY --from=builder --chown=node:node /app/apps/api/prisma ./apps/api/prisma
COPY --from=builder --chown=node:node /app/apps/api/package.json ./apps/api/

USER node
EXPOSE 4000
CMD ["node", "apps/api/dist/main.js"]
