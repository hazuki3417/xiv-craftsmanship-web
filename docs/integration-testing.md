# 3層結合テスト環境

DB・API・Web の公開済み GHCR イメージのみを起動する。既存 VRT、Scraping、AWS、モックは使用しない。DB は seed から初期化し、終了時に破棄する。

## 手動起動・疎通確認

Docker Compose v2（up --wait 対応）と Node.js 26 が必要。非公開パッケージの場合は GHCR に読み取り権限のある認証情報で docker login ghcr.io を実行しておく。

```sh
bash scripts/integration/smoke.sh
```

`compose.tasks.yaml` の `integration` プロファイルを選択する。プロファイルやサービスを指定しない場合は起動されない。毎回この結合テスト専用 Compose プロジェクトの既存コンテナ・ボリュームを削除し、3層を起動する。Web リバースプロキシ経由の実データ検索・詳細取得とエラー応答を検証し、使用イメージの ID / RepoDigests をログ出力する。成功後も調査用に起動状態を維持する。

ブラウザで http://127.0.0.1:3002 を開く。DB・API はホストへポート公開しない。

```sh
docker compose -p craftsmanship-integration -f compose.tasks.yaml --profile integration logs
docker compose -p craftsmanship-integration -f compose.tasks.yaml --profile integration down -v --remove-orphans
```

タグは各層とも既定で develop。必要な場合のみ DB_TAG / API_TAG / WEB_TAG を変更する。毎回 pull し、digest の事前解決は行わない。INTEGRATION_WEB_PORT でホスト側のポートを変更できる。

## GitHub Actions

利用者は `CI / Integration Test` を手動実行し、`mode` に `smoke` を指定する。各タグの既定値は develop。Smokeモードではnpm依存関係とChromiumはインストールされない。GHCR の DB / API パッケージが非公開の場合は、各パッケージの Manage Actions access で Web リポジトリに Read 権限を付与する。GITHUB_TOKEN の packages: read だけでは他リポジトリの非公開パッケージを取得できない場合がある。ログと後片付けは失敗時も実行する。

## Playwright ブラウザ結合テスト

既存の Playwright 依存関係を使い、Storybook VRT とは別の設定・テストディレクトリで Chromium を実行する。モックは使わない。実APIの検索・詳細取得、複数登録の素材／製作集計、ブラウザ保存・復元と進捗を検証する。シナリオの対応は後述する。

ローカル実行（GHCR にログイン済みの状態）:

```sh
npm ci
npx --no-install playwright install chromium
bash scripts/integration/smoke.sh
npx --no-install playwright test --config=playwright.integration.config.ts
docker compose -p craftsmanship-integration -f compose.tasks.yaml --profile integration down -v --remove-orphans
```

Linux でブラウザのシステム依存関係が不足する場合は install に --with-deps を追加する。失敗時も調査後に down を実行する。ポートを変更する場合は Smoke と Playwright で同じ INTEGRATION_WEB_PORT を使用する。

利用者は `CI / Integration Test` を手動実行し、`mode` に `e2e`（既定値）を指定する。Node.js・npm依存関係・Chromiumがセットアップされ、Smokeによる起動・疎通確認、ブラウザテストの順に実行される。診断レポートの保存、コンテナのログ出力・後片付けは失敗時も実行される。タグ指定とGHCR権限はSmokeモードと共通とする。

Smoke・E2E ともに `workflow_dispatch` による手動実行のみとする。結合テストコードの差分を含む PR・push やイメージ公開でも自動起動しない。変更した層の開発用 GHCR イメージを手動公開し、公開の成功と使用するタグ・テストコードの対応を確認したうえで結合テストを実行する。変更のない層は既存イメージを使用する。複数層に変更がある場合は必要なすべてのイメージが揃ってから実行する。公開と結合テストのライフサイクル・実行順序の自動制御は別途設計する。

### E2E の受入観点と責務

参照: [BOM 受入観点](bom-calculation-spec.md)、[製品要求](product-requirements.md)、[調達画面](ui-design/procurement.md)、[製作ユースケース](ui-design/crafting-use-cases.md)、[結合テスト方針](ui-design/frontend-implementation-policy.md#テスト方針)。

| シナリオ | 実環境で確認する境界 | 主な受入観点（部分対応を含む） |
| --- | --- | --- |
| craft-search | ブラウザ検索・詳細取得・BOM表示 | T-013, UC-005 |
| planning-lifecycle: 完成品＋中間素材 | 実レシピの親子関係・複数登録の素材合算・製作回数と工程・再取得 | T-003, T-008, T-015, T-017, T-065, UC-C01〜05, 調達仕様1 |
| planning-lifecycle: 保存と進捗 | 同一ブラウザのタブ再訪、別コンテキストの分離、計画変更後の両進捗解除・全削除後の再読込 | T-017〜019, T-021, T-023, T-046, UC-C09, 調達仕様5〜6 |

レシピID・数量は実 API 応答から取得し、アイアンプレートとアイアンインゴットを実データの代表として使用する。親子関係・末端素材の前提が変わった場合はテストを失敗させて検討する。期待値は本体の BOM 計算・集計関数を呼び出さず、対象レシピの直接素材と製作個数から算出する。

端数・異常入力・複数候補の選択・循環・分類矛盾等の組合せは Domain/Application/Infrastructure の単体テスト、画面操作・検索条件・ソート・表示幅・テーマ等は Storybook Interaction/VRT を優先する。正常な実 API/DB を利用する E2E で障害レスポンスを捏造しない。実障害や参照データ変更を伴う復元ケース、実データの複数候補変更の永続化はE2Eの代表シナリオには含めない。すべての受入条件をE2Eで網羅する方針ではない。

## 性能計測用の環境

通常の結合テストとは異なり、性能計測時のみWebを指定コミットからRunner内でビルドする。DB/APIは従来と同じGHCRのタグ指定で取得する。互換性の事前判定や自動探索は行わない。

`compose.override.web-local.yaml` を `compose.tasks.yaml` に重ねてWebの参照先をローカルイメージに変更し、pull_policyをneverにする。性能計測Workflowは `MEASURE_LOCAL_WEB=1` とローカルイメージ名 `MEASURE_WEB_IMAGE`、ビルド後に取得した `MEASURE_WEB_IMAGE_ID` を指定して既存Smoke Testを実行する。起動したWebのImage IDがビルド結果と一致することを確認する。起動・Smoke失敗時は計測せず、ログを出力し、コンテナとボリュームを削除する。通常のSmoke/E2Eでは追加のCompose設定を使用しない。

計測の起動手順と成果物は[性能計測](./frontend-ci.md#性能計測)を参照する。
