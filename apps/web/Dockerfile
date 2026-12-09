FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY apps/web/package*.json ./
COPY apps/web/packages/core/package.json ./packages/core/
COPY apps/web/packages/api/package.json ./packages/api/
RUN npm ci --no-audit --no-fund
COPY apps/web/ ./
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build
FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node","server.js"]
