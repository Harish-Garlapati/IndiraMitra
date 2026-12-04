FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
COPY frontend/package.json frontend/

RUN npm ci --workspace=@sakhisetu/frontend

COPY tsconfig.base.json ./
COPY backend/contracts/ backend/contracts/
COPY frontend/ frontend/

ARG NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
ARG NEXT_PUBLIC_ADMIN_URL=http://localhost:3001
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_ADMIN_URL=$NEXT_PUBLIC_ADMIN_URL

RUN npm run build --workspace=@sakhisetu/frontend && npm prune --omit=dev

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/frontend/.next ./frontend/.next
COPY --from=builder --chown=node:node /app/frontend/public ./frontend/public
COPY --from=builder --chown=node:node /app/frontend/package.json ./frontend/

USER node
EXPOSE 3000
CMD ["npm", "run", "start", "--workspace=@sakhisetu/frontend"]
