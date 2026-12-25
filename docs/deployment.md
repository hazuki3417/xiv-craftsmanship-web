# デプロイメントガイド

このドキュメントでは、プロジェクトのデプロイメント方法について説明します。

## 概要

GHCRへのイメージ公開とDocker Composeによる3層結合テストを提供します。実際のサービス提供用デプロイ環境は未構築・未検証です。本番環境はTerraformとEC2上のDocker Composeで構築する方針です。

## ビルド

### プロダクションビルド

```bash
npm run build:next
```

### Dockerイメージのビルド

```bash
docker build -f docker/xiv-craftsmanship-web/Dockerfile -t xiv-craftsmanship-web .
```

Dockerビルドでは NEXT_OUTPUT_STANDALONE=1 をビルド時だけ設定し、Next.jsのstandalone成果物、static、publicを実行ステージにコピーします。通常のローカルビルドと npm run start:next は従来どおりです。実行ステージはNode.jsのnodeユーザーで server.js を起動し、依存関係の再インストールは行いません。API_URLとPORTは起動時に指定します。CI Runnerと本番EC2はlinux/amd64を前提とし、マルチアーキテクチャビルドは採用しません。ベースイメージは検証済みDigestで固定し、Dependabot等のPRと既存CIで更新を検証します。

## デプロイメント手順

コンテナイメージの公開先はGHCRに統一します。イメージ公開はサービスへのデプロイ完了を意味しません。実行環境、ネットワーク、シークレット、公開経路、ロールバックの確定および公開先でのSmoke Testは今後のデプロイ工程で扱います。

## ローカルでのDocker実行

Web単体のローカル起動例（Docker Desktop上でホスト側8080にAPIが起動している場合）。Linux等ではホストへの接続方法を環境に合わせる。3層の実動作確認は[結合テスト手順](./integration-testing.md)を使用する。

```bash
docker run -p 127.0.0.1:3000:3000 -e API_URL=http://host.docker.internal:8080 xiv-craftsmanship-web
```

## 環境変数

デプロイ時に必要な環境変数：

- `NODE_ENV`: 実行環境（production/development）
- `API_URL`: バックエンドAPIのURL
- `PORT`: アプリケーションのポート番号（デフォルト: 3000）

## CI/CD

GitHub ActionsはGHCRへのイメージ公開を担当します。本番デプロイはIaCリポジトリで管理します。
詳細な設定は `.github/workflows/` ディレクトリ内のワークフローファイルを参照してください。

## GHCRイメージ公開

開発用イメージの公開とリリースでは、Quality GateのLint・型・単体・Build・Storybook Interaction/VRT・Container Validationが成功した後にGHCRへ公開する。公開とリリースの起動条件・手順は[リリースガイド](release.md)を参照する。PRではビルド検証のみ。開発用イメージの公開・3層Smoke/E2Eは手動実行のみとし、変更した層のイメージ公開が完了してから結合テストを実行する。通常のAPIアクセスは同一オリジンのNext.jsプロキシを経由するため、公開イメージのビルド時に接続先を埋め込まず、実行時の `API_URL` で設定する。SHAタグと `develop`（最後に公開した開発用イメージ）/ `latest` の別名を用意し、結合テストはタグを直接指定する（既定develop、必要時はSHAタグなど）。タグは更新され得るため、実際に起動したImage ID / RepoDigestsをSmoke Testで記録する。digestへの事前解決・固定は通常の結合テストでは行わない。パッケージ可視性・参照権限はGHCR側で管理する。GHCRへの公開とサービス提供環境へのデプロイは別の責務とする。
