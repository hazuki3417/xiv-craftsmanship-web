# デプロイメントガイド

このドキュメントでは、プロジェクトのデプロイメント方法について説明します。

## 概要

このプロジェクトは以下の環境へのデプロイを想定しています：

- AWS ECS
- Kubernetes

## ビルド

### プロダクションビルド

```bash
npm run build
```

### Dockerイメージのビルド

```bash
docker build -f docker/develop/xiv-craftsmanship-web/Dockerfile -t xiv-craftsmanship-web .
```

## デプロイメント手順

### AWS ECS

1. ECRにDockerイメージをプッシュ
2. タスク定義の更新
3. サービスの更新

詳細な手順は AWS ECS のドキュメントを参照してください。

### Kubernetes

1. イメージレジストリへのプッシュ
2. マニフェストファイルの適用

```bash
kubectl apply -f k8s/
```

## ローカルでのDocker実行

開発時の動作確認用にDockerコンテナを実行する場合：

```bash
docker run -p 3000:3000 xiv-craftsmanship-web
```

## 環境変数

デプロイ時に必要な環境変数：

- `NODE_ENV`: 実行環境（production/development）
- `API_URL`: バックエンドAPIのURL
- `PORT`: アプリケーションのポート番号（デフォルト: 3000）

## CI/CD

GitHub ActionsのECRデプロイはリリース用 `main` のpush（既存の対象パス変更時）または `main` を選択した手動実行に限定します。デフォルトブランチ `develop` のpushや手動実行ではデプロイジョブを実行しません。Dockerディレクトリ名・デプロイ環境名の `develop` はGitブランチとは別の設定であり、変更しません。
詳細な設定は `.github/workflows/` ディレクトリ内のワークフローファイルを参照してください。

## GHCRイメージ公開

`main` のpushと `develop` / `main` からの手動実行では、Lint・型・単体・Build・Storybook Interaction/VRTの成功後にGHCRへ公開する。PRではビルド検証のみ。通常のAPIアクセスは同一オリジンのNext.jsプロキシを経由するため、公開イメージのビルド時に接続先を埋め込まず、実行時の `API_URL` で設定する。SHAタグと `develop`（最後に公開した開発用イメージ）/ `latest` の別名を用意し、結合テストはdigest固定を推奨する（SHAタグは再実行で更新され得る）。パッケージ可視性・参照権限はGHCR側で管理する。既存ECR公開・本番環境は変更しない。
