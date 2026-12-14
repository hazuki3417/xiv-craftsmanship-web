# フロントエンド開発ガイド

## 基本方針

変更時は[画面設計](./ui-design/README.md)、[BOM仕様](./bom-calculation-spec.md)、[フロントエンド構造](./project-structure.md)から実装する。

Next.js App Router・React・TypeScriptを使用する。UIはMantineを採用する。

## 責務と状態

- `domain`：BOM・レシピ経路と数量の純粋関数。React・ブラウザの処理を入れない。
- `application`：登録済み計画、独立プレビュー、調達済み・製作済みチェックの状態と永続化フロー。
- `infrastructure`：API validation/adaptation、保存処理。APIに欠ける分類フラグを推測しない。
- `features`：計画・調達・製作の画面固有UIとWorkspace。重複するドメインロジックを作らない。
- `ui`：再利用可能な非ドメインUI。必要な場合に追加する。

登録済み計画の有効な変更による両チェック集合の全件解除は単一の状態遷移で実装する。API取得失敗・不完全なBOMを正常な空一覧として扱わず、ブラウザ保存の一時的な失敗でユーザーデータを破壊しない。

## コーディングとテスト

- OpenAPIからOrvalで生成したFetchクライアントと通信型を使用する。生成コードはGit管理し、手動編集せず、APIの実行時検証とドメイン型は独立して維持する。
- TypeScriptのstrict型検査と、Vitestによる純粋関数・状態遷移・永続化・表示selectorのテストを行う。
- ドメインの計算は入力を破壊せず、数量の端数処理・レシピ選択・循環をテストする。
- UIの実装時はキーボード操作、アクセシビリティ、Compact/Medium/Wideの表示を検証する。
- Storybookは独立したUI開発・Interaction Test・VRTに使用する。visual/vrtとinteractionのStoryは分離する。
- CIは`npm run test:unit`、`npm run check:type`、変更TSのBiome Lint、`npm run build:next`。変更対象に応じてDocker build・Storybook Interaction/VRTも確認する。詳細は[CIガイド](./frontend-ci.md)。
- 実API/DBを利用するSmoke・E2Eは[結合テストガイド](./integration-testing.md)に従う。個別テストと重複する網羅的なケースはE2Eに追加せず、層間の結合・利用者フロー・保存復元を優先する。
- formatter/linterは**Biome**。

OpenAPI変更時は [生成依頼](./mock-api.md#コード生成依頼) またはローカル生成で `src/openapi/` を更新し、`npm run check:openapi` で一致を確認する。

## 自動化・スクリプトの実装方針

- CI/CD、ビルド、検証、運用の汎用スクリプトは原則 Bash で実装する。JSON 等の構造化データは jq など目的に合う既存 CLI を利用し、Bash で無理に解析しない。
- ローカルでも有用な処理・検証ロジックは `scripts/` 等に配置し、GitHub Actions はその呼び出しと実行制御を担当する。必要に応じ npm scripts や Makefile を入口として利用する。
- 新規の Python スクリプトや Workflow 内の Python コードは原則追加しない。Bash が不適切な場合は理由と代替案を提示して判断を得る。アプリケーション固有の TypeScript / JavaScript 等の既存技術選定は変更しない。
- 既にマージ済みの Python 実装は直ちに一括置換せず、関連改修のタイミングで必要性と移行リスクを評価し、段階的に対応する。
- スクリプトの前提ツール、ローカル実行方法、失敗時の終了コードを明記する。

## ブランチ運用

- `develop` はデフォルトかつ開発の基準ブランチ。機能開発・不具合修正・保守ブランチは原則 `develop` から作成し、PRも `develop` に向ける。
- `main` はリリース用。通常のリリースは `develop` → `main` のPRとし、直接の開発コミットは行わない。
- VRT候補PRは通常の開発PRではなく、画像生成対象の作業ブランチへ向ける。承認済み画像を含めてから開発PRをマージする。
- 両基準ブランチ向けのCIを確認し、明示的な承認後にマージする。

## 開発・レビュー

機能的にまとまった単位でDraft PRを作る。UI・状態・APIの境界の変更は仕様と設計判断を併せて説明し、CIを確認してから明示的なマージ承認を得る。

今後の機能変更でも責務が明確になるまで不要な抽象化・横断的フォルダを増やさない。

## ドキュメントの管理

現行仕様を正本とし、変更箇所そのものを更新する。設計理由・重要な代替案・再検討条件はADRに残す。完了済みの作業計画、実装進捗、CI結果、旧仕様の履歴はGit・PRで管理し、現行文書に追記しない。仕様・実装・テストを同じ変更単位で整合させる。文書の責務は[目次](./README.md)を参照する。

開発者向けドキュメントの本文・見出し・説明は日本語とする。ファイル名・識別子・コマンド・一般的な技術用語は既存の命名規則に従う。
