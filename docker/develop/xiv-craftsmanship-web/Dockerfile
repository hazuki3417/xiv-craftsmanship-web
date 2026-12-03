################################################################################
# build stage
################################################################################
FROM node:24-alpine AS builder

# NOTE: ビルド時に外部から値を変更できるように指定
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_HOST_URL

# NOTE: process.envで読み取るために環境変数へ橋渡し
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
ENV NEXT_PUBLIC_HOST_URL=${NEXT_PUBLIC_HOST_URL}

WORKDIR /app

# ルートのlockfileを利用して再現可能な依存関係をインストール
COPY package.json package-lock.json ./
RUN npm ci

# Next.jsアプリケーションをルートからコピーしてビルド
COPY . .
RUN npm run build

################################################################################
# final stage
################################################################################
FROM node:24-alpine AS runner

# NOTE: NODE_ENVは常にproductionに設定する
ENV NODE_ENV=production
# 環境変数を設定
ENV API_URL=
ENV HOST_URL=
ENV CORS_ALLOW_HEADERS=
ENV CORS_ALLOW_METHODS=
ENV CORS_ALLOW_ORIGIN=

# 作業ディレクトリを設定
WORKDIR /app

# 必要なファイルだけをコピー
COPY --from=builder /app/package.json /app/package-lock.json ./
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/next.config.mjs ./next.config.mjs
# The app currently has no public/ assets; do not require an absent directory.

# 依存関係をインストール (productionモード)
RUN npm ci --omit=dev

# アプリケーションを起動
CMD ["npm", "start"]

HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD wget --quiet --spider http://localhost:3000 || exit 1
