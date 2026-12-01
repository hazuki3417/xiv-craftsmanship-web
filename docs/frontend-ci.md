# フロントエンドCI・テスト環境

## 目的と参考実装

本リポジトリの `app/` にある Next.js フロントエンドに対して、PRごとの自動チェックと再現可能なローカル実行手順を用意する。

GitHub Actionsのワークフロー分割、`npm ci`、型チェック、Vitestおよび本番ビルドの考え方は [memoria-web](https://github.com/hazuki3417/memoria-web) の `develop` ブランチを参考にした。

ただし、memoria-web（Node.js 24 / Next.js 16）と xiv-craftsmanship-web（Next.js 14.2.5）は依存関係・ディレクトリ構造が異なるため、ツールのメジャーバージョンやビルド設定をそのままコピーしていない。

## ローカル実行

リポジトリルートで Devbox に入り、アプリの作業ディレクトリに移動する。

```sh
devbox shell
cd app
npm ci
npm run test:unit
npm run check:type
npm run check:lint
npm run build
```

- Node.js は Devbox およびCIで **20** を使用する。現状の Next.js 14 と依存関係に合わせた選択。
- パッケージのインストールは `app/package-lock.json` に基づく `npm ci` を使う。
- 単体テストは `vitest run` を使い、終了しないwatchモードでCIが停止しないようにする。
- `app/vitest.config.ts` は既存のテスト用にNode環境を維持し、アプリの `@/` エイリアスを解決する。
- Biomeによるlintは `app/src` を対象とし、ソースの自動修正は行わない。

## GitHub Actions

以下のワークフローをそれぞれ独立したCIジョブとして設ける。

| ワークフロー | 実行 | 目的 |
| --- | --- | --- |
| `frontend-unit-test.yml` | `npm run test:unit` | Vitest単体テスト |
| `frontend-typecheck.yml` | `npm run check:type` | TypeScript型チェック |
| `frontend-lint.yml` | `npm run check:lint` | Biome lint |
| `frontend-build.yml` | `npm run build` | Next.js本番ビルド |

- `main` 向けpull requestの `app/**`、CI設定またはDevbox設定変更で起動する。
- `workflow_dispatch` から手動実行も可能。
- `actions/checkout`、`actions/setup-node`、`npm ci` を使い、`app/package-lock.json` に依存するキャッシュを使用。
- 権限は `contents: read` に限定し、pull request間の古い実行はキャンセルする。
- デプロイやAWS認証・秘密情報へのアクセスは行わない。

## スコープ・注意点

- 今回は **CIとユニットテスト実行基盤** を整備する。E2E、ブラウザVRT、Storybookテストの自動実行、CD、Terraform/EC2/Docker Composeは対象外。
- CIは追加した時点で合格が保証されるわけではない。既存コードの型エラー、lint指摘、テスト失敗や本番ビルドの問題があれば、実装修正PRで対応する。
- この設定の作成・プッシュだけではCIが成功した証拠にはならない。PRのGitHub Actions結果、ローカルでの `npm ci`・各コマンドの実行を確認する。
- CIワークフローはbase branchで使用可能となった後、別PRのチェックにも適用する。現在の実装修正Draft PRへの適用はCI PRとのマージ順に依存する。
