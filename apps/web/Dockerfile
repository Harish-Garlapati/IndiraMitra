FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
COPY packages/shared-types/package.json packages/shared-types/
COPY packages/validation/package.json packages/validation/
COPY packages/config/package.json packages/config/
COPY apps/web/package.json apps/web/

RUN npm ci --workspace=@sakhisetu/shared-types --workspace=@sakhisetu/validation --workspace=@sakhisetu/config --workspace=@sakhisetu/web

COPY tsconfig.base.json ./
COPY packages/ packages/
COPY apps/web/ apps/web/

ARG NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

RUN npm run build:packages && npm run build --workspace=@sakhisetu/web && npm prune --omit=dev

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/packages ./packages
COPY --from=builder --chown=node:node /app/apps/web/.next ./apps/web/.next
COPY --from=builder --chown=node:node /app/apps/web/public ./apps/web/public
COPY --from=builder --chown=node:node /app/apps/web/package.json ./apps/web/

USER node
EXPOSE 3000
CMD ["npm", "run", "start", "--workspace=@sakhisetu/web"]
