# syntax=docker/dockerfile:1
# Local test image for apps/web (Next.js 16, served by `next start`).
# Build context = repository root, because the npm workspaces resolve the
# @dreamscape/* packages from the monorepo.

FROM node:24-slim

WORKDIR /app

# Install workspace dependencies first for layer caching: npm ci needs the
# lock file plus EVERY workspace package.json — including apps/web. If its
# manifest is missing at install time, npm skips the workspace entirely and
# `next`/`react`/`three` never install (build fails with "next: not found").
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/package.json
COPY packages/api-client/package.json packages/api-client/package.json
COPY packages/design-tokens/package.json packages/design-tokens/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json
RUN npm ci --no-audit --no-fund

# Application source
COPY packages ./packages
COPY apps/web ./apps/web

# NEXT_PUBLIC_* variables are inlined at build time.
# - NEXT_PUBLIC_API_URL empty (compose default) = same-origin mode: the browser
#   calls this server and the route handler at src/app/api/v1/[[...path]]/route.ts
#   forwards to API_PROXY_URL.
# - Set it (compose .env override) to have the browser call the API directly;
#   that requires CORS on the API for the site origin.
ARG NEXT_PUBLIC_API_URL=
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ARG API_PROXY_URL=http://api:8000
ENV API_PROXY_URL=$API_PROXY_URL
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build --workspace @dreamscape/web

ENV NODE_ENV=production
EXPOSE 3000
CMD ["npm", "run", "start", "--workspace", "@dreamscape/web", "--", "-H", "0.0.0.0", "-p", "3000"]
