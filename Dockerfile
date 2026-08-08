# syntax=docker/dockerfile:1

FROM node:22-slim AS deps
WORKDIR /app
RUN npm install -g pnpm@11.20.0
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages/api/package.json ./packages/api/
COPY packages/web/package.json ./packages/web/
COPY packages/shared/package.json ./packages/shared/
RUN pnpm install --frozen-lockfile

FROM deps AS web-build
COPY tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY packages/web ./packages/web
RUN pnpm --filter @irba/web build

FROM deps AS api-build
COPY tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY packages/api ./packages/api
RUN pnpm --filter @irba/shared build
RUN pnpm --filter @irba/api build
RUN pnpm --filter @irba/api deploy --prod --legacy /prod/api && \
    rm -f /prod/api/node_modules/@irba/shared && \
    mkdir -p /prod/api/node_modules/@irba/shared && \
    cp -r packages/shared/dist /prod/api/node_modules/@irba/shared/dist && \
    cp packages/shared/package.json /prod/api/node_modules/@irba/shared/package.json

FROM node:22-alpine AS runner
ENV NODE_ENV=production
ENV PORT=3000
ENV STATIC_DIR=/app/public

WORKDIR /app

COPY entrypoint.sh ./
RUN chmod +x entrypoint.sh

COPY --from=api-build /prod/api ./api

COPY --from=web-build /app/packages/web/dist ./public

USER node

EXPOSE 3000

ENTRYPOINT ["sh", "./entrypoint.sh"]
CMD ["node", "api/dist/main.js"]
