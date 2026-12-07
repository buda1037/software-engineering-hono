# Copyright (C) 2026 - present The software-engineering-hono authors
# SPDX-License-Identifier: GPL-3.0-or-later

ARG NODE_VERSION=26.13.0

# Installs the production dependencies. pg needs no native build.
FROM node:${NODE_VERSION}-trixie-slim AS dependencies
ARG PNPM_VERSION=12.23.0
WORKDIR /opt/app
RUN npm install --global pnpm@${PNPM_VERSION}
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile && mkdir log

# The hardened image has no shell and runs as user 1000.
FROM dhi.io/node:${NODE_VERSION}-debian13 AS final
WORKDIR /opt/app
COPY --from=dependencies /opt/app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
# The only directory the server writes to
COPY --from=dependencies --chown=1000:1000 /opt/app/log ./log
USER 1000:1000
EXPOSE 3000
LABEL org.opencontainers.image.title="software-engineering-hono" \
      org.opencontainers.image.description="REST server for students with Hono" \
      org.opencontainers.image.licenses="GPL-3.0-or-later"
# There is no shell or curl, so Node asks the readiness endpoint. While the
# server starts, Docker checks every two seconds.
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --start-interval=2s \
    CMD ["node", "src/admin/health-check.mts"]
# Node runs the TypeScript files directly, so there is no build step.
ENTRYPOINT ["node", "src/index.mts"]
