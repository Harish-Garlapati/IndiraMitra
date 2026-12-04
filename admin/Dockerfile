FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
COPY admin/package.json admin/

RUN npm ci --workspace=@sakhisetu/admin

COPY tsconfig.base.json ./
COPY backend/contracts/ backend/contracts/
COPY admin/ admin/

ARG NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
ARG NEXT_PUBLIC_FRONTEND_URL=http://localhost:3000
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_FRONTEND_URL=$NEXT_PUBLIC_FRONTEND_URL

RUN npm run build --workspace=@sakhisetu/admin && npm prune --omit=dev

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/admin/.next ./admin/.next
COPY --from=builder --chown=node:node /app/admin/package.json ./admin/

USER node
EXPOSE 3001
CMD ["npm", "run", "start", "--workspace=@sakhisetu/admin"]
