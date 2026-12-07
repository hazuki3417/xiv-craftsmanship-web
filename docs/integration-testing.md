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

## Playwright ブラウザ結合テスト

既存の Playwright 依存関係を使い、Storybook VRT とは別の設定・テストディレクトリで Chromium を実行する。モックは使わない。検索入力「インゴット」から実 API の検索結果を選択し、レシピ詳細の応答、必要素材の内訳表示、追加ボタンの有効化を確認する。検索結果の ID は固定せず、実際の応答を使用する。

ローカル実行（GHCR にログイン済みの状態）:

```sh
npm ci
npx --no-install playwright install chromium
bash scripts/integration/smoke.sh
npx --no-install playwright test --config=playwright.integration.config.ts
docker compose -p craftsmanship-integration -f compose.integration.yaml down -v --remove-orphans
```

Linux でブラウザのシステム依存関係が不足する場合は install に --with-deps を追加する。失敗時も調査後に down を実行する。ポートを変更する場合は Smoke と Playwright で同じ INTEGRATION_WEB_PORT を使用する。

GitHub Actions の CI / Integration E2E を実行すると、依存関係のインストール、既存 Smoke Test による起動・疎通確認、ブラウザテスト、診断レポートの保存、コンテナの後片付けを順に実行する。タグ指定と GHCR 権限は Smoke と共通。既存 CI / Integration Smoke は単独で引き続き実行できる。手動実行では各イメージタグを指定できる。

develop への push で以下のいずれかが変更された場合のみ E2E を自動実行する（マージによる push も含む）。

- `tests/integration/**`
- `playwright.integration.config.ts`
- `.github/workflows/integration-e2e.yml`

自動実行時のイメージタグは全層 develop。手動実行も引き続き可能。PR の作成・更新、アプリケーションコードのみの変更、イメージ公開に連動した自動実行はまだ行わない。テストとアプリケーションを同時に変更した場合も、公開済みイメージを検証するため、変更前のイメージを使用する可能性がある。Smoke の単独ワークフローは手動実行のままとする。
