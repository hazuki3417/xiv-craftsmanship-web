# フロントエンドCI・テスト環境

## 導入時の整備方針（2026-12-01の履歴）

- [memoria-web](https://github.com/hazuki3417/memoria-web) は**参考実装**であり、設定・構造をそのまま一致させることは目的としない。最終的には類似する開発環境を目指しつつ、本リポジトリ固有の構成と必要性を優先する。
- **今回整備する範囲**は GitHub Actions、Vitest、TypeScript、Biome、Devbox およびローカル実行手順の基本的なCI・テスト基盤。
- **今回対象外**は Storybookテスト連携、Playwright、VRT/Dockerテスト環境、およびCD。現時点で無理に同等化しない。
- 既存テストは現在成功しているため維持する。CI構築を優先し、既存Lint違反の全面修正やアプリ改修はその後に進める。

## 現行のテスト戦略（2026-12-07）

| 検証 | 責務・実行環境 | 実行条件 |
| --- | --- | --- |
| 型チェック・Lint・Build | TypeScript・Biome・Next.js、静的検証と本番ビルド | develop/main向けPRの対象差分、手動、GHCR公開前 |
| Unit | Vitest、Domain/Application/Infrastructure・表示用純粋関数 | 同上 |
| Interaction | Storybook play、Chromium、共有3画面幅 | develop/main向けPRの対象差分、手動、GHCR公開前 |
| VRT | Storybookのopt-in Story、3画面幅×2テーマ、承認済みPNG比較 | develop/main向けPRの対象差分、手動、GHCR公開前 |
| Docker Build | コンテナビルド検証 | develop/main向けPRのDocker関連差分、手動 |
| Smoke | 公開済みWeb/API/DBの起動・疎通・代表API応答 | 手動 |
| E2E | 実ブラウザ・実API・実DBの主要ユーザーフロー、保存復元 | develop向けPR / developへのpushでE2E関連差分がある場合、手動 |

VRTの候補生成と承認は [VRTガイド](../tests/vrt/README.md) を参照。E2Eの対象パス、タグ、受入条件は [3層結合テスト環境](./integration-testing.md) を正本とする。E2Eでは個別ロジックの組合せ・UI単体操作・見た目を網羅し直さない。実際の層間接続とブラウザ永続化を検証する。2026-12-07のPR #46で主要3シナリオの成功を確認。

開発用GHCR公開は手動。イメージ公開に連動するE2E実行やリポジトリ間の自動実行連携は対象外。mainの既存公開設定は維持し、デプロイ環境の整備・公開先での検証は別工程とする。

以下の導入時の方針・検証履歴は変更経緯として保持する。現行設定と矛盾する場合は本節・ワークフロー本体を優先する。

## ブランチ運用（2026-12-07更新）

`develop` をデフォルト・開発基準、`main` をリリース用とする。CIは両方へのPRで変更対象に応じて実行する。Storybook Interaction/VRTとDocker buildは独立したCIとして維持する。VRT候補は明示した作業ブランチへPRを作成する。ECRへのデプロイは `main` に限定する。

## 目的と参考実装

本リポジトリ直下にある Next.js フロントエンドに対して、PRごとの自動チェックと再現可能なローカル実行手順を用意する。

GitHub Actionsのワークフロー分割、`npm ci`、型チェック、Vitestおよび本番ビルドの考え方は [memoria-web](https://github.com/hazuki3417/memoria-web) の `develop` ブランチを参考にした。

その後、xiv-craftsmanship-webもNode.js 24 / Next.js 16 / React 19を採用した。依存関係のバージョンは参考にしつつ、アプリ固有の依存関係やディレクトリ構造を維持する。

## ローカル実行

リポジトリルートでDevboxに入り、そのままnpmコマンドを実行する。

```sh
devbox shell
npm ci
npm run test:unit
npm run check:type
npm run check:lint
npm run build
```

- Node.js は Devbox およびCIで **24** を使用する（Next.js 16 / React 19への更新後）。
- パッケージのインストールは `package-lock.json` に基づく `npm ci` を使う。
- 単体テストは `vitest run` を使い、終了しないwatchモードでCIが停止しないようにする。
- `vitest.config.ts` は既存のテスト用にNode環境を維持し、アプリの `@/` エイリアスを解決する。
- Biomeによるlintは `src` を対象とし、ソースの自動修正は行わない。

## GitHub Actions

基本CIの4ワークフローを以下に示す。Storybook・Docker・結合テスト等の追加CIは上の現行テスト戦略を参照する。

| ワークフロー | 実行 | 目的 |
| --- | --- | --- |
| `frontend-unit-test.yml` | `npm run test:unit` | Vitest単体テスト |
| `frontend-typecheck.yml` | `npm run check:type` | TypeScript型チェック |
| `frontend-lint.yml` | PRで変更された `src` のTypeScriptファイルのみ `biome lint` | Biome lint（既存Lint違反は一旦ベースライン扱い） |
| `frontend-build.yml` | `npm run build` | Next.js本番ビルド |

- `develop`（通常開発）および `main`（リリース）向けpull requestの `src/**`・ルート設定ファイル、CI設定またはDevbox設定変更で起動する。
- `workflow_dispatch` から手動実行も可能。
- `actions/checkout`、`actions/setup-node`、`npm ci` を使い、`package-lock.json` に依存するキャッシュを使用。
- 権限は `contents: read` に限定し、pull request間の古い実行はキャンセルする。
- 既存コードに大量のLint違反があるため、PRのLintゲートは**変更されたTypeScriptファイルに限定**する。git diffはPRのbase/head SHAを用い、削除済みファイルを除外する。workflow_dispatchでは直前のコミットとの差分を確認する。手元の `npm run check:lint` は引き続きソース全体を検査できる。`npm run check:format` の既定比較元は `origin/develop` とし、リリース差分などは `BIOME_BASE_REF=origin/main` で上書きできる。
- 変更された既存ファイルに過去から残るLint違反がある場合は、そのファイルを修正して合格させる。Lintルールを無効化したり既存テストを削除して通過させたりはしない。
- デプロイやAWS認証・秘密情報へのアクセスは行わない。

## 導入時のスコープ・注意点（2026-12-01の履歴）

- 今回は **CIとユニットテスト実行基盤** を整備する。E2E、ブラウザVRT、Storybookテストの自動実行、CD、Terraform/EC2/Docker Composeは対象外。
- CIは追加した時点で合格が保証されるわけではない。既存コードの型エラー、lint指摘、テスト失敗や本番ビルドの問題があれば、実装修正PRで対応する。
- この設定の作成・プッシュだけではCIが成功した証拠にはならない。PRのGitHub Actions結果、ローカルでの `npm ci`・各コマンドの実行を確認する。
- CIワークフローはbase branchで使用可能となった後、別PRのチェックにも適用する。現在の実装修正Draft PRへの適用はCI PRとのマージ順に依存する。

## 初回GitHub Actions検証（2026-12-01）

PR #5 の最初のコミット `4e29ebdc` に対するGitHub Actionsの結果は以下のとおり。

| チェック | 初回結果 | 確認した問題 |
| --- | --- | --- |
| Next.js build | 成功 | `npm ci` と本番ビルドが成功 |
| Vitest | 失敗 | 18件中17件成功。既存`quantity.test.ts`が旧上限99を期待し、現行実装の上限999と矛盾 |
| TypeScript | 失敗 | `parseRecipeTree.test.ts` のfixtureで `craftLevel: null` が数値型と不一致 |
| Biome lint | 失敗 | 既存の98ファイルから135件の指摘（未使用インポート、型のみのimport、hooksの依存関係など） |

- 単体テストと型エラーの2件は、確定した999個上限と現在の型定義に沿ってfixtureを修正した。修正後のCI再実行結果は確認が必要。
- **Lintの135件は未解消**。警告を無効にして緑に見せるのではなく、既存コード改善の対象として扱う。
- `npm ci` は全チェックで成功。インストール時のnpm audit出力に121件（low 4、moderate 22、high 66、critical 29）の警告を確認。個々の影響範囲は未調査であり、必ずしも実行環境で悪用可能な脆弱性が121件あるという意味ではない。依存関係更新の前に分類が必要。
- GitHub Actionsランナーが `actions/checkout@v4` と `actions/setup-node@v4` のNode.js 20内部ランタイムについて非推奨警告を出力。**アプリ用Node.js 20**と**Actionsの内部ランタイム**は区別し、actionsのバージョンは別途見直す。

上記はCI導入当時の履歴。PR #5はマージ済みであり、2026-12-01の依存関係更新PR #7でパッケージとNode.jsを更新している。

## CI初回検証後の対応

2026-12-01、修正後のGitHub Actionsでは **Vitest・TypeScript・Next.js buildが成功**し、Biome lintのみ既存の違反で失敗した。ユーザーの「CI構築を先に完了する」方針に従い、BiomeのPRチェックを変更されたTS/TSXファイルに限定する暫定運用へ変更。既存のテストは成功しているため削除しない。全件Lintのコマンドは継続して利用可能。

## Next.js 16 / React 19への依存関係更新（2026-12-01）

Draft PR #7で、Node.js 24・Next.js 16・React 19・Mantine 8・Vitest 4・Biome 2などへ更新した。既存Storybookのパッケージは互換性のため必要最小限の更新を行うが、Storybookテスト連携・Playwright・CDは今回の対象外。Next.jsビルドが自動更新していた `tsconfig.json` の `jsx`・`target`・開発時型定義のincludeも明示した。

- `npm install --package-lock-only --ignore-scripts` をGitHub Actions上で実行してlockfileを再生成。一時的な書き込み権限付きメンテナンスワークフローは生成後に削除済み。
- 最初のフルCI（コミット `97337ea4`）では、Vitest・TypeScript・Biome・Next.js buildが成功した。ただしこの時のLintは変更対象0件。
- 追加の数量境界テストで変更ファイルを発生させ、**Biome 2が実際に1ファイルを検査し成功したことを確認**。以後のCIについては最新コミットの実行結果を確認する。
- 依存関係のインストール時に報告された警告は**4件（すべてmoderate）**に減少。導入前の警告は121件だった。個別の脆弱性内容や本番到達性は別途調査が必要。
- 既存のLint違反全件は修正していない。PRごとのLint対象を変更ファイルに限定する暫定運用は維持する。
