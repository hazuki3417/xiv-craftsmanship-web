FROM node:26-alpine@sha256:86e5f875d14818ce8131f24a3e8936c20694140045b8f03b645e60534852424e AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# public may be absent in a clean checkout.
RUN mkdir -p public && NEXT_OUTPUT_STANDALONE=1 npm run build:next

FROM node:26-alpine@sha256:86e5f875d14818ce8131f24a3e8936c20694140045b8f03b645e60534852424e AS runner

ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    API_URL=

WORKDIR /app

COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public

RUN mkdir -p .next/cache && chown node:node .next/cache

USER node

EXPOSE 3000

CMD ["node", "server.js"]

HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD wget --quiet --spider http://127.0.0.1:3000 || exit 1
