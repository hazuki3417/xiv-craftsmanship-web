# 開発ガイド（新フロントエンド）

## 基本方針

既存UIを新設計の参考・制約とせず、合意済みの[画面設計](./ui-design/README.md)、[BOM仕様](./bom-calculation-spec.md)、[フロントエンド構造](./project-structure.md)から実装する。

Next.js App Router・React・TypeScriptを使用する。UIはMantineを第一候補とするが、必要に応じて新画面の要件から個別に選択する。

## 責務と状態

- `domain`：BOM・レシピ経路と数量の純粋関数。React・ブラウザの処理を入れない。
- `application`：登録済み計画、独立プレビュー、調達済みチェックの状態と永続化フロー。
- `infrastructure`：API validation/adaptation、保存処理。APIに欠ける分類フラグを推測しない。
- `features`：製作計画と必要素材の画面固有UI。重複するドメインロジックを作らない。
- `ui`：再利用可能な非ドメインUI。必要な場合に追加する。

登録済み計画の有効な変更によるチェック全件解除は単一の状態遷移で実装する。API取得失敗・不完全なBOMを正常な空一覧として扱わず、ブラウザ保存の一時的な失敗でユーザーデータを破壊しない。

## コーディングとテスト

- TypeScriptのstrict型検査と、Vitestによる純粋関数・状態遷移・永続化・表示selectorのテストを行う。
- ドメインの計算は入力を破壊せず、数量の端数処理・レシピ選択・循環をテストする。
- UIの実装時はキーボード操作、アクセシビリティ、Compact/Medium/Wideの表示を検証する。
- Storybookは新UIの部品検証に使用できる。旧コンポーネントのStoryを復元しない。
- CIは`npm run test:unit`、`npm run check:type`、変更TSのBiome Lint、`npm run build`。必要に応じてDocker buildも確認する。
- formatter/linterは**Biome**。旧ドキュメントにあったESLint/Prettierを現行ツールとして案内しない。

## ブランチ運用

- `develop` はデフォルトかつ開発の基準ブランチ。機能開発・不具合修正・保守ブランチは原則 `develop` から作成し、PRも `develop` に向ける。
- `main` はリリース用。通常のリリースは `develop` → `main` のPRとし、直接の開発コミットは行わない。
- VRT候補PRは通常の開発PRではなく、画像生成対象の作業ブランチへ向ける。承認済み画像を含めてから開発PRをマージする。
- 両基準ブランチ向けのCIを確認し、明示的な承認後にマージする。

## 開発・レビュー

機能的にまとまった単位でDraft PRを作る。UI・状態・APIの境界の変更は仕様と設計判断を併せて説明し、CIを確認してから明示的なマージ承認を得る。

現段階では新画面が未接続のため、トップページは機能なしの最小表示。新UIの実装時に責務が明確になるまで不要な抽象化・横断的フォルダを増やさない。
