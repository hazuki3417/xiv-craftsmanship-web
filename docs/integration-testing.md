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

develop への push（マージを含む）、または develop をマージ先とする PR の作成・更新・再オープン時に、以下のいずれかに差分がある場合のみ E2E を自動実行する。PR では PR 全体の差分で判定する。

- `tests/integration/**`
- `playwright.integration.config.ts`
- `.github/workflows/integration-e2e.yml`

自動実行時のイメージタグは全層 develop。手動実行も引き続き可能。PR とマージ後の push ではそれぞれ実行する。アプリケーションコードのみの変更、イメージ公開、リポジトリ間連携による自動実行は対象外とする。fork からの PR では GITHUB_TOKEN の権限や承認設定により非公開 GHCR イメージを取得できない場合がある。テストとアプリケーションを同時に変更した場合も、公開済みイメージを検証するため、変更前のイメージを使用する可能性がある。Smoke の単独ワークフローは手動実行のままとする。

### E2E の受入観点と責務

参照: [BOM 受入観点](bom-calculation-spec.md)、[製品要求](product-requirements.md)、[調達画面](ui-design/required-materials.md)、[製作ユースケース](ui-design/crafting-use-cases.md)、[結合テスト方針](ui-design/frontend-implementation-plan.md#6-テスト方針)。

| シナリオ | 実環境で確認する境界 | 主な受入観点（部分対応を含む） |
| --- | --- | --- |
| craft-search | ブラウザ検索・詳細取得・BOM表示 | T-013, UC-005 |
| planning-lifecycle: 完成品＋中間素材 | 実レシピの親子関係・複数登録の素材合算・製作回数と工程・再取得 | T-003, T-008, T-015, T-017, T-065, UC-C01〜05, 調達仕様1 |
| planning-lifecycle: 保存と進捗 | 同一ブラウザのタブ再訪、別コンテキストの分離、計画変更後の両進捗解除・全削除後の再読込 | T-017〜019, T-021, T-023, T-046, UC-C09, 調達仕様5〜6 |

レシピID・数量は実 API 応答から取得し、アイアンプレートとアイアンインゴットを実データの代表として使用する。親子関係・末端素材の前提が変わった場合はテストを失敗させて検討する。期待値は本体の BOM 計算・集計関数を呼び出さず、対象レシピの直接素材と製作個数から算出する。

端数・異常入力・複数候補の選択・循環・分類矛盾等の組合せは Domain/Application/Infrastructure の単体テスト、画面操作・検索条件・ソート・表示幅・テーマ等は Storybook Interaction/VRT を優先する。正常な実 API/DB を利用する E2E で障害レスポンスを捏造しない。実障害や参照データ変更を伴う復元ケース、実データの複数候補変更の永続化は今回の追加範囲外であり、すべての受入条件を E2E で網羅したという意味ではない。
