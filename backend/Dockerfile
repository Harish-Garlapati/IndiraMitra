FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
COPY backend/package.json backend/

RUN npm ci --workspace=@sakhisetu/backend

COPY tsconfig.base.json ./
COPY backend/ backend/

RUN cd backend && npx prisma generate && npm run build && cd /app && npm prune --omit=dev

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/backend/dist ./backend/dist
COPY --from=builder --chown=node:node /app/backend/prisma ./backend/prisma
COPY --from=builder --chown=node:node /app/backend/contracts ./backend/contracts
COPY --from=builder --chown=node:node /app/backend/package.json ./backend/

USER node
EXPOSE 4000
CMD ["node", "backend/dist/src/main.js"]
