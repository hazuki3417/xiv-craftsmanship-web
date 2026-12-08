################################################################################
# build stage
################################################################################
FROM node:24-alpine AS builder

WORKDIR /app

# ルートのlockfileを利用して再現可能な依存関係をインストール
COPY package.json package-lock.json ./
RUN npm ci

# Next.jsアプリケーションをルートからコピーしてビルド
COPY . .
RUN npm run build:next

################################################################################
# final stage
################################################################################
FROM node:24-alpine AS runner

# NOTE: NODE_ENVは常にproductionに設定する
ENV NODE_ENV=production
# 環境変数を設定
ENV API_URL=

# 作業ディレクトリを設定
WORKDIR /app

# 必要なファイルだけをコピー
COPY --from=builder /app/package.json /app/package-lock.json ./
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/next.config.mjs ./next.config.mjs

# 依存関係をインストール (productionモード)
RUN npm ci --omit=dev

# アプリケーションを起動
CMD ["npm", "run", "start:next"]

HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD wget --quiet --spider http://localhost:3000 || exit 1
