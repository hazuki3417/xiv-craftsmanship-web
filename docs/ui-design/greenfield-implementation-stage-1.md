# 新規実装 第1段階：ドメイン分類とAPI境界

> **状態：コード提案・検証待ち。旧UIと旧BOMに非接続。** 新アーキテクチャの独立した最初の実装単位。

- `src/domain/bom/model.ts`：React・HTTP DTO・図ノードに依存しない、レシピと素材の読み取り専用モデル。
- `src/domain/bom/classify.ts`：`isCraftable`・`isCrystal`・既存レシピ中`type`・候補レシピ数の整合性検証と第三分類の判定。
- `src/infrastructure/api/validateRecipe.ts`：`unknown`のJSONに対する必須フィールド・数量・入れ子候補の検証とDTO→ドメイン変換。
- `src/infrastructure/api/fixtures/sampleRecipe.ts`：将来API I/Fの明示的なfixture。実APIのフラグ欠落を補うフォールバックではない。
- 仕様の受入観点に基づくVitestの独立テストを追加。

**未対応**：BOM数量計算、計画の状態遷移、ブラウザ保存、新画面。後続のPRに分ける。現在のOpenAPIクライアントは分類フラグ追加前の生成物であり改変しない。

新契約の正本は[PR #24](https://github.com/hazuki3417/xiv-craftsmanship-web/pull/24)。ドメイン形状は現行の生成型（recipeId・itemIdはstring、jobはstring、piecesはnumber）と照合済み。テスト実行の結果はPRレビュー時に確認すること。
