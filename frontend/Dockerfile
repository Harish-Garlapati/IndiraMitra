FROM node:22-alpine AS builder
WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm ci

COPY backend/contracts/ ../backend/contracts/
COPY frontend/ ./

ARG NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
ARG NEXT_PUBLIC_ADMIN_URL=http://localhost:3001
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_ADMIN_URL=$NEXT_PUBLIC_ADMIN_URL

RUN npm run build && npm prune --omit=dev

FROM node:22-alpine AS runner
WORKDIR /app/frontend
ENV NODE_ENV=production

COPY --from=builder --chown=node:node /app/frontend/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/frontend/.next ./.next
COPY --from=builder --chown=node:node /app/frontend/public ./public
COPY --from=builder --chown=node:node /app/frontend/package.json ./

USER node
EXPOSE 3000
CMD ["npm", "run", "start"]
