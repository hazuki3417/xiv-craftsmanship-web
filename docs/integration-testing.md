# 3層結合テスト環境

DB・API・Web の公開済み GHCR イメージのみを起動する。既存 VRT、Scraping、AWS、モックは使用しない。DB は seed から初期化し、終了時に破棄する。

## 手動起動・疎通確認

Docker Compose v2（up --wait 対応）と Node.js 24 が必要。非公開パッケージの場合は GHCR に読み取り権限のある認証情報で docker login ghcr.io を実行しておく。

```sh
bash scripts/integration/smoke.sh
```

毎回この結合テスト専用 Compose プロジェクトの既存コンテナ・ボリュームを削除し、3層を起動する。Web BFF 経由の実データ検索・詳細取得とエラー応答を検証し、使用イメージの ID / RepoDigests をログ出力する。成功後も調査用に起動状態を維持する。

ブラウザで http://127.0.0.1:3002 を開く。DB・API はホストへポート公開しない。

```sh
docker compose -p craftsmanship-integration -f compose.integration.yaml logs
docker compose -p craftsmanship-integration -f compose.integration.yaml down -v --remove-orphans
```

タグは各層とも既定で develop。必要な場合のみ DB_TAG / API_TAG / WEB_TAG を変更する。毎回 pull し、digest の事前解決は行わない。INTEGRATION_WEB_PORT でホスト側のポートを変更できる。

## GitHub Actions

CI / Integration Smoke を手動実行する。各タグの既定値は develop。GHCR の DB / API パッケージが非公開の場合は、各パッケージの Manage Actions access で Web リポジトリに Read 権限を付与する。GITHUB_TOKEN の packages: read だけでは他リポジトリの非公開パッケージを取得できない場合がある。ログと後片付けは失敗時も実行する。

この段階は起動・HTTP 疎通確認のみ。Playwright ブラウザ操作と自動実行は後続工程。
