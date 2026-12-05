FROM node:22-alpine AS builder
WORKDIR /app/admin

COPY admin/package*.json ./
RUN npm ci

COPY backend/contracts/ ../backend/contracts/
COPY admin/ ./

ARG NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
ARG NEXT_PUBLIC_FRONTEND_URL=http://localhost:3000
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_FRONTEND_URL=$NEXT_PUBLIC_FRONTEND_URL

RUN npm run build && npm prune --omit=dev

FROM node:22-alpine AS runner
WORKDIR /app/admin
ENV NODE_ENV=production

COPY --from=builder --chown=node:node /app/admin/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/admin/.next ./.next
COPY --from=builder --chown=node:node /app/admin/package.json ./

USER node
EXPOSE 3001
CMD ["npm", "run", "start"]
