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
| Container Validation | Buildxによるビルド、Node.jsバージョン、非root実行、静的ファイル・プロキシ・実行アーキテクチャの検査 | develop/main向けPRのコンテナ関連差分、手動、GHCR公開前 |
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

Dependabotによるメジャー更新の提案も受け付けるが、単独ではマージせず、採用バージョン方針との整合を確認する。メジャー移行は個別の変更として互換性を確認し、開発・CI・VRT・Dockerの設定をまとめて更新する。Container Validationではbuilderとrunnerの実際のNode.jsメジャーがenginesの方針に一致することを検証する。依存更新の提案だけでバージョン方針を変更しない。

ローカルでもリポジトリルートから同じ検証を実行できる（Bash、jq、Docker が必要）。

```sh
bash scripts/check-node-version.sh
```

builder/runner のイメージをビルドし、実際の Node.js メジャーを照合する。不一致またはビルド・実行失敗時は非ゼロで終了する。CIでは同じBuildx環境とキャッシュでruntime・builderイメージをビルドし、RunnerのDockerへロードする。`--reuse-built-images` を指定すると、ビルド済みの両イメージが再利用される。通常のローカル実行では指定しない。

## 基本CI

Lint・Typecheck・Unit・Build・Interaction・OpenAPI生成・結合テストのE2Eモードでは、Checkout後にComposite Action `.github/actions/setup-project/action.yml` が呼び出され、Node.jsセットアップ・npmキャッシュ・npm ciが実行される。共通Actionの変更時はQuality Gate配下の5検査が実行される。SmokeモードではNode.jsだけがセットアップされる。Checkout・検査コマンド・Chromiumのセットアップは各Workflowに残す。Container ValidationとVRTはコンテナ環境を使用する。

- Quality Gate配下の7検査は `workflow_call` と `workflow_dispatch` を持つ。PRではQuality Gateから呼び出される。利用者は個別検査を手動でも実行できる。
- PRのLintは通常、merge-baseからの変更されたsrcのTS/TSXに限定し、削除済みファイルと生成コードを除外する。Biome設定・依存関係・Lint実装・共通Action・品質ゲート関連の変更時、および非PRの手動・再利用実行時はsrc全件を検査する。`bash scripts/ci/lint-frontend.sh` で全件、`bash scripts/ci/lint-frontend.sh <base-ref> <head-ref>` で差分判定をローカル再現できる（対象headに対応するソースをcheckoutし、Git/Bash/jq/Node.js/npmとインストール済み依存が必要）。
- 変更箇所の問題を修正し、Lintやテストを無効化して通過させない。
- `npm run check:format` はsrc全体のフォーマット検証、`npm run format:src` は整形の適用を行う。PRの差分Lintとは独立している。
- 品質検査は読み取り権限で実行される。同じPRへ追加コミットをpushすると、Quality Gate単位で旧実行と配下の検査がキャンセルされる。異なるPR、手動実行、リリースからの呼び出しは互いにキャンセルしない。個別検査には実行キャンセルを設定しない。

生成コード更新は[OpenAPI生成依頼](./mock-api.md#コード生成依頼)で行い、VRT候補生成は[VRTガイド](../tests/vrt/README.md)に従う。どちらも読み取り権限のJobで成果物が生成され、書き込み権限のJobで候補PRが作成・更新される。共通のブランチ判定・候補PR作成・Issue通知は `.github/scripts/generation-request.sh` に配置する。書き込み権限のJobでは実行中のWorkflowのコミットから取得したスクリプトを使用し、対象ブランチのスクリプトは実行しない。候補ブランチ単位で書き込みが制御される。利用者が候補PRをレビューしてマージする。

## イメージ公開・運用

開発用GHCR公開はdevelopから手動実行する。mainの既存公開条件は維持し、PRはビルド検証のみ。Smoke・E2Eは手動実行のみとし、イメージ公開完了とテスト対象の組合せを確認してから実行する。PR・push・イメージ公開によるE2E連動とリポジトリ間の自動実行連携は対象外。[デプロイガイド](./deployment.md)・[結合テスト運用ADR](./decisions/integration-testing-policy.md)を参照する。

## 性能計測

利用者は `CI / Performance measurement` を手動実行する。原則developから起動し、起動時のコミットの計測スクリプト・シナリオ・依存関係・Compose設定を使用する。実行中にdevelopを取得し直さない。計測スクリプトの改修時は作業ブランチからも起動できる。

| 入力 | 意味 |
| --- | --- |
| target | all（既定）、network、coverage、performance、memory、bundle、lighthouse |
| web_commit | 評価対象の完全なコミットSHA。未指定時はWorkflow起動時のSHA |
| db_tag / api_tag | GHCRのDB/APIイメージタグ。既定はdevelop |

評価対象のソースは計測側とは別にチェックアウトする。WebのDockerfileとlockファイルは評価対象側のものを使用し、Runner内でビルドする。WebイメージをGHCRへ公開しない。DB/APIの起動とSmoke Testは[結合環境](./integration-testing.md#性能計測用の環境)を使用する。bundle単独ではコンテナを起動せず、評価対象側でnpm ciを実行して、そのNext.jsのexperimental-analyzeを使用する。Bundle Analyzerはコンテナ内の成果物ではなく対象ソースの解析である。過去の実装と現在の計測方法の互換性は保証せず、ビルド・解析・起動・計測の失敗時に別バージョンへ切り替えない。

1実行で1コミットを計測し、生データとメタデータをアーティファクトとして3日間保存する。比較元・比較先の実行と成果物取得・解析側への共有は利用者が行う。比較時は計測側SHA、対象SHA、DB/APIの実際のDigest、Runner・ブラウザ・シナリオ等の条件を確認する。WebのローカルImage IDを記録するが、再ビルドで同じIDになることは要件としない。集計・比較・性能判定はWorkflowで行わない。

ローカルの `npm run measure -- bundle` は従来どおり現在のソースを解析する。別のチェックアウトを解析する場合は、そのディレクトリでnpm ciを実行し、`MEASURE_SUBJECT_DIR` にパスを指定する。ブラウザ計測の既存ローカル起動手順は維持する。

## 変更影響ルールと品質ゲート

`.github/config/path-filters.json` を検査対象の判定に使用する。jq正規表現（ルート相対パス）で include/exclude、lint.full、all（全検査）、ignored（検査不要の既知パス）を定義する。未知パス・空差分・共通ルール変更は全検査。Git/設定解析失敗は不合格。移動は削除・追加として扱う。

```sh
bash scripts/ci/detect-changes.sh develop HEAD # PR相当
bash scripts/ci/detect-changes.sh # 全検査計画
bash scripts/ci/test-path-filters.sh # 回帰テスト
```

Workflowの構築・変更時の動作は実際のWorkflowの実行結果で確認する。Workflowの構文検査やCIスクリプトのテストを実行するための専用Workflowは設けない。上記の回帰テストは必要に応じてローカルで実行する。

PRはpaths制限なしでQuality Gateを起動し、変更検知→必要な再利用Workflow→Quality Gate Resultの順に処理する。Lintは差分/全件、他検査は対象なら全件。集約は期待実行のsuccess、期待省略のskippedのみ合格とし、検知失敗・欠落・キャンセル・予期しない実行を不合格とする。手動・非PR呼び出しは全検査。Container Validationは従来のDocker BuildとGHCR Build Validationの検査を統合する。Buildxでイメージを作成し、公開せずに実際のランタイムを検査する。両検査の変更検知条件を維持する。イメージ公開Workflowは変更しない。VRT比較には承認済み画像が必要で、利用者はIssueコメントまたは手動実行で候補生成を依頼する。CodeQLとDependabot Policyは独立したWorkflowとして既存の起動条件を維持する。Rulesetsの必須チェックは Quality Gate Result、CodeQLの Analyze JavaScript/TypeScript、Dependabot Auto-merge Policy とする。

```mermaid
flowchart TD
  PR[PR作成・更新] --> QG[Quality Gate]
  M[手動実行・リリースからの呼び出し] --> QG
  QG --> D[変更検知]
  C[path-filters.json] --> D
  D --> L[Lint]
  D --> T[Typecheck]
  D --> U[Unit Test]
  D --> B[Build]
  D --> CV[Container Validation]
  D --> I[Interaction]
  D --> V[VRT]
  D --> R[Quality Gate Result]
  L & T & U & B & CV & I & V --> R
  PR --> CQ[CodeQL]
  PR --> DP[Dependabot Policy]
  MT[結合テスト手動実行] --> IT[Integration Test]
  IT --> S[Smoke]
  S -->|E2Eモード| E[E2E]
  REQ[Issueコメント・手動実行] --> O[OpenAPI生成]
  REQ --> VR[VRT候補生成]
  O & VR --> P[候補PR作成・更新]
```
