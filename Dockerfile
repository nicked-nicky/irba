# syntax=docker/dockerfile:1

# ==========================================
# STAGE 1: Install all dependencies
# ==========================================
FROM node:22-slim AS deps
WORKDIR /app
# Pin the same pnpm as the repo's packageManager field.
RUN npm install -g pnpm@11.20.0
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages/api/package.json ./packages/api/
COPY packages/web/package.json ./packages/web/
COPY packages/shared/package.json ./packages/shared/
RUN pnpm install --frozen-lockfile

# ==========================================
# STAGE 2: Build the Frontend (React/Vite)
# tsc -b compiles the @irba/shared project reference, so its source must
# be present in this stage.
# ==========================================
FROM deps AS web-build
COPY tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY packages/web ./packages/web
RUN pnpm --filter @irba/web build

# ==========================================
# STAGE 3: Build & Prune the Backend (Express)
# ==========================================
FROM deps AS api-build
COPY tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY packages/api ./packages/api
RUN pnpm --filter @irba/shared build
RUN pnpm --filter @irba/api build
# Creates a standalone folder with ONLY production dependencies.
# Legacy deploy symlinks @irba/shared to the (absent) workspace path, so
# replace it with a real copy of the built package. Shared's only runtime
# dep (zod) is also a direct dep of @irba/api, so it resolves from
# /prod/api/node_modules.
RUN pnpm --filter @irba/api deploy --prod --legacy /prod/api && \
    rm -f /prod/api/node_modules/@irba/shared && \
    mkdir -p /prod/api/node_modules/@irba/shared && \
    cp -r packages/shared/dist /prod/api/node_modules/@irba/shared/dist && \
    cp packages/shared/package.json /prod/api/node_modules/@irba/shared/package.json

# ==========================================
# STAGE 4: Final Production Runtime
# ==========================================
FROM node:22-alpine AS runner
ENV NODE_ENV=production
ENV PORT=3000
ENV STATIC_DIR=/app/public

WORKDIR /app

COPY entrypoint.sh ./
RUN chmod +x entrypoint.sh

# Copy the pruned, standalone API folder
COPY --from=api-build /prod/api ./api

# Copy the built Frontend static files into /app/public
COPY --from=web-build /app/packages/web/dist ./public

# Run as a non-root user
USER node

EXPOSE 3000

ENTRYPOINT ["sh", "./entrypoint.sh"]
CMD ["node", "api/dist/main.js"]
