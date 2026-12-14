# フロントエンドCI・テスト戦略

## 責務と実行条件

| 検証 | 責務・実行環境 | 実行条件 |
| --- | --- | --- |
| 型チェック | TypeScript・OpenAPI生成コードと正本の一致検証 | develop/main向けPRの対象差分、手動、GHCR公開前 |
| Lint | Biome、差分またはsrc全件 | 同上 |
| Build | Next.js本番ビルド | 同上 |
| Unit | Vitest、Domain/Application/Infrastructure・表示用純粋関数 | 同上 |
| Interaction | Storybook play、Chromium、共有3画面幅 | develop/main向けPRの対象差分、手動、GHCR公開前 |
| VRT | Storybook、3画面幅×2テーマ、承認済みPNG比較 | develop/main向けPRの対象差分、手動、GHCR公開前 |
| Docker Build | コンテナビルド検証 | develop/main向けPRのDocker関連差分、手動 |
| Smoke | 公開済みWeb/API/DBの起動・疎通・代表API応答 | 手動 |
| E2E | 実ブラウザ・実API・実DBの主要ユーザーフロー、保存復元 | 手動 |

Unitは計算の組合せ・境界・異常系・状態遷移を、InteractionはUI操作を、VRTは表示の回帰を検証する。E2Eで下位テストを網羅し直さず、実環境での層間接続と主要フローを確認する。代表データの検証は全カタログの監査ではない。

VRT候補生成・承認は[VRTガイド](../tests/vrt/README.md)、E2Eの実行条件・受入観点は[結合テストガイド](./integration-testing.md)を正本とする。

## ローカル実行

```sh
devbox shell
npm ci
npm run test:unit
npm run check:openapi
npm run check:type
npm run check:lint
npm run build:next
```

型チェックCIでは `check:openapi` で再生成結果とコミット済みコードの一致を検証する。通常のビルド・開発・テストはGit管理された生成コードを使用する。Node.js 26、npm ciによるlockfile準拠のインストール、Vitestの非watch実行を使用する。BiomeのローカルLintは生成コードを除くsrc全体を対象にする。StorybookテストとVRTの実行手順はVRTガイドを参照する。

## Node.js バージョン方針

Node.js の採用メジャーバージョンは `package.json` の `engines.node`（現在は26系）を基準とする。Devbox、CI、VRT、製品Dockerのbuilder/runnerを同じメジャーに揃える。パッチバージョンの完全一致は要求しない。製品Dockerのベースイメージはbuilder/runnerで同じタグとdigestを指定する。

Dependabotによるメジャー更新の提案も受け付けるが、単独ではマージせず、採用バージョン方針との整合を確認する。メジャー移行は個別の変更として互換性を確認し、開発・CI・VRT・Dockerの設定をまとめて更新する。Docker Build CIはbuilderとrunnerの実際のNode.jsメジャーがenginesの方針に一致することを検証する。依存更新の提案だけでバージョン方針を変更しない。

ローカルでもリポジトリルートから同じ検証を実行できる（Bash、jq、Docker が必要）。

```sh
bash scripts/check-node-version.sh
```

builder/runner のイメージをビルドし、実際の Node.js メジャーを照合する。不一致またはビルド・実行失敗時は非ゼロで終了する。CIでは既に同じソースからビルドした runtime イメージを再利用するため `--reuse-runtime-image` を指定する。通常のローカル実行では指定しない。

## 基本CI

Lint / Typecheck / Unit / Build / Interaction は Checkout 後にローカル Composite Action `.github/actions/setup-project/action.yml`を呼び出し、Node.js セットアップ・npm キャッシュ・npm ci を共通化する。共通 Action の変更時は利用する5検査を実行する。Checkout・検査コマンド・Chromium のセットアップは各 Workflow に残す。Docker Build / VRT はコンテナ環境を使用する。結合テスト・生成依頼の共通化は別途評価する。

- frontend-unit-test.yml / frontend-typecheck.yml / frontend-lint.yml / frontend-build.yml は独立したワークフロー。対象差分は各YAMLのpathsに従う。
- PRのLintは通常、merge-baseからの変更されたsrcのTS/TSXに限定し、削除済みファイルと生成コードを除外する。Biome設定・依存関係・Lint実装・共通Action・品質ゲート関連の変更時、および非PRの手動・再利用実行時はsrc全件を検査する。`bash scripts/ci/lint-frontend.sh` で全件、`bash scripts/ci/lint-frontend.sh <base-ref> <head-ref>` で差分判定をローカル再現できる（対象headに対応するソースをcheckoutし、Git/Bash/jq/Node.js/npmとインストール済み依存が必要）。
- 変更箇所の問題を修正し、Lintやテストを無効化して通過させない。
- `npm run check:format` はsrc全体のフォーマット検証、`npm run format:src` は整形の適用を行う。PRの差分Lintとは独立している。
- CIはnpm ci、読み取り権限、PR更新時の旧実行キャンセルを基本とする。成功は実際のActions結果で確認する。

生成コード更新は[OpenAPI生成依頼](./mock-api.md#コード生成依頼)で行い、検証CIは自動コミットしない。

## イメージ公開・運用

開発用GHCR公開はdevelopから手動実行する。mainの既存公開条件は維持し、PRはビルド検証のみ。Smoke・E2Eは手動実行のみとし、イメージ公開完了とテスト対象の組合せを確認してから実行する。PR・push・イメージ公開によるE2E連動とリポジトリ間の自動実行連携は対象外。[デプロイガイド](./deployment.md)・[結合テスト運用ADR](./decisions/integration-testing-policy.md)を参照する。

## 変更影響ルール

`.github/config/path-filters.json` に Lint、Docker Build、Typecheck、Unit Test の判定ルールを定義する。パターンは GitHub Actions の glob ではなく jq の正規表現（リポジトリルート相対パス）とし、必要に応じて ^ / $ で範囲を限定する。include は包含、exclude は除外、lint.full は全件Lint、all は共通の全検査条件を表す。全件条件は差分条件に優先する。

```sh
bash scripts/ci/detect-changes.sh develop HEAD
```

Git の merge-base からの変更を取得し、Lint の mode（full / changed / skip）と対象ファイル、Docker Build / Typecheck / Unit Test の実行要否を JSON で出力する。移動は削除・追加として扱い、削除ファイルは差分Lintの対象外とする。Git や設定解析の失敗は非ゼロ終了とする。Lint スクリプトはこの判定結果を利用する。

現段階では Lint/Docker Build/Typecheck/Unit Test を定義している。Typecheck は JavaScript / TypeScript、schemas、tsconfig、依存関係、共通Action、自身のWorkflowの変更を対象とし、実行時はOpenAPI整合性検証と型検査を全件行う。Unit Test は src の TS/TSX（単体テスト・Story・生成コードを含む）、Vitest設定、tsconfig、依存関係、共通Action、自身のWorkflowの変更を対象とし、全件実行する。schemas・orval設定のみの変更はTypecheckに委ねる。Docker Build / Typecheck / Unit Test の実行要否は後続 Quality Gate で利用する予定であり、現行 Workflow の paths は移行完了まで維持する。未知パスの全検査へのフォールバックと他検査の定義は、全マトリクス確定時に追加する。

## PRの発火条件

Markdownのみの差分では自動検証を起動しない。各CIは自身のワークフローと実行に関係するソース・依存関係・設定に限定する。Docker Buildは配布コンテナの構築・実行環境・パッケージングを責務とし、PRではdocker/**、.dockerignore、package.json、package-lock.json、next.config.mjs、Node.jsバージョン検証スクリプト、自身のWorkflowの変更を対象とする。通常のsrc・tsconfig・OpenAPI・静的資産変更だけでは発火させない。リリース・GHCR公開前の非PR Quality Gateでは全検査を維持する。GHCRの独立PRビルド条件は別途見直す。他のCIのYAML変更だけでは発火しない。UnitはStoryの契約テストを含むためsrc内のStory変更も対象。Interaction/VRTは単体テストファイルを対象外とし、VRTのREADME変更も除外する。Typecheck/Buildはtsconfigの対象となるテスト・設定のTypeScriptも検証する。GHCRのPRビルド検証と公開前の再利用CI、mainの公開条件は維持する。結合テストはPRのパス判定の対象外とする。

パス判定はPR全体の差分に基づく。手動実行・workflow_callはパス制限を受けない。必須チェック設定にパス制限付きワークフローを登録する場合はスキップ時の待機状態に注意する。
