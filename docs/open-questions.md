# 未決定事項・設計上の確認事項

本書は未確定の論点のみを管理する。決定した内容は [要求](./product-requirements.md) または [数量・集計仕様](./bom-calculation-spec.md) に移し、ここには重複保持しない。

## 要件確認が必要な論点

1. **登録前の選択と登録済み製品の選択の関係**: 検索からプレビューした未登録製品と、登録済み製品の詳細編集をどのUI操作で切り替えるか。入力確定時の即時反映は確定済み。
2. **取得エラーの詳細UIと自動再試行**: API取得失敗ではエラー表示・手動再試行を提供し、既存の製作計画・ブラウザ保存内容を保持すると確定。エラー表示の詳細な位置、再試行中の多重実行抑止、自動再試行の要否・回数は未決定。実データにレシピ候補0件の素材が存在するかは未確認。
3. **ブラウザ内永続ストレージの例外処理**: 保存データの形式変更・不正値・容量制限、参照レシピ変更で保存済みの中間素材レシピ選択が無効になった場合の代替選択や通知方法。参照不可の登録製品を消さず部分復元・不完全な集計表示をすることは確定済み。製作リストの全削除操作と事前確認ダイアログ、および現在選択中の製品・BOMを維持することは確定済み。ブラウザ・タブ終了後も保持することは確定済み。
4. **中間素材の計算範囲**: ツリーの出現箇所ごとに製作回数を切り上げる現在の合意を、同一製品内の複数出現にも適用するかを例で確認する。

## 解決済みの設計判断

- 同じ登録製品内の同一中間素材についてはレシピ選択を共有し、登録製品間では独立する。理由は[設計判断](./decisions/intermediate-recipe-selection.md)を参照。数量計算は引き続き経路単位で切り上げる。

- 検索選択でBOM表示、完成品数量Inputで即時再計算、リスト追加を別操作とする。選択/リストはフロントエンドのみで管理し、ブラウザ・タブ終了後も同じブラウザで復元可能にする。バックエンドへ永続化しない。製作リストは確認ダイアログを経て全削除でき、ブラウザ保存分にも反映するが、選択中の製品・数量・BOMツリーは維持する。理由は[設計判断](./decisions/frontend-only-craft-state.md)を参照。

- 完成品の希望数量Inputは製作回数ではなく1〜999個（999個＝1スタック）。レシピの1回あたりの完成個数で製作回数を切り上げる。数量Inputはデバウンスなしで有効値のみ即時反映し、無効な下書きはフォーカスアウト時に直前の有効値へ戻す。理由と実装上の差分は[設計判断](./decisions/quantity-input-and-crafting-rounds.md)を参照。

- 同一recipeIdの重複追加では登録情報を変更せず、Mantine Notificationsでユーザーに理由を通知する。経緯は[設計判断](./decisions/duplicate-recipe-notification.md)を参照。

- レシピ候補が正常に0件なら当該枝のみ末端素材として展開を停止する。API取得失敗とは区別する。判断の理由は[設計判断](./decisions/missing-intermediate-recipe.md)を参照。

- 検索・レシピ・BOM取得失敗時はエラー表示と手動再試行を提供し、登録済み製作計画とブラウザ保存内容を維持する。根拠と代替案は[設計判断](./decisions/api-error-and-retry.md)を参照。

- 保存リストの一部製品が取得不可になっても登録行は維持し、取得可能な製品を使えるようにする。素材集計を表示する場合は部分集計と明示する。根拠は[設計判断](./decisions/persisted-list-partial-restore.md)を参照。

## 既存実装との照合が必要な事項

以下は静的なコード調査から得た候補であり、再現試験による確定不具合とは区別する。

- `app/src/app/_component/Recipe/parseRecipeTree.ts`: 初期レシピとして `material.recipes[0]` を利用している。recipeId昇順の保証が必要。`material.recipes.length === 0` でleaf扱いとしており、今回の候補0件仕様と概ね整合する。API異常時との区別、素材種別別の集計表示を確認する。
- `app/src/hooks/useMaterialTree.ts`: ノード配列の階層情報とStackで親を追跡し、必要数量を再計算している。子ノードではすでに `ceil(parent.quantity / parent.pieces)` を使用しているが、ルートの `quantity = node.data.unit * request` も希望個数の意味へ修正が必要。深い分岐や数量変更時の正しさをテストする。
- `app/src/app/_component/MaterialManagerProvider/MaterialManagerProvider.tsx`: 登録済みレシピのノード情報を集計入力として保持する。重複したrecipeIdなら追加処理を無視するが、呼び出し元に結果を返していないため重複通知の発火方法は実装検討が必要。編集後の再計算結果と登録済み状態の同期も確認する。
- `app/src/functions/material.tsx`: 同一itemIdで数量を加算している。計算対象と分類が正しいかテストする。
- `app/package.json`: `@mantine/core` / `@mantine/hooks` はあるが、`@mantine/notifications` は現時点で依存関係に存在しない。実装時に追加し、Notificationsコンテナとスタイルの配置を確認する。
- `app/src/app/_component/Recipe/RecipeProvider.tsx`: **数量の意味に確定仕様との差分あり**。ルートノードの `quantity: quantity * craft.pieces` と `unit: craft.pieces` により、入力数量を製作回数として扱う計算となる。希望個数として扱い `ceil(希望個数 / pieces)` 回を算出するよう修正・境界テストが必要。検索選択と登録済み詳細編集の区別も確認する。
- `app/src/app/_component/Recipe/RecipeSearch.tsx`: 候補の選択で `getRecipe` を呼び、選択レシピ/BOMを更新する。バックエンドへの状態保存は行わない。`getCraft` / `getRecipe` のcatchは現在 `console.error` のみで、画面エラー表示や再試行操作がないため実装が必要。
- `app/src/app/_component/Recipe/QuanitityChangeInput.tsx`, `app/src/reducers/quantity.ts`: 数量Inputは `onChange` に連動し1〜999に制限している。現行reducerは `Number("")` や範囲外値を直ちに1/999にクランプするため、draft/committed分離・フォーカスアウト時の復帰と合致させる必要がある。
- `app/src/app/_component/MaterialManagerProvider/MaterialManagerProvider.tsx`: 登録リストはReactの `useState` で管理し、追加・削除・変更をフロントエンドで処理する。現状は参照不可を示す登録状態を持たないため、部分復元・部分集計の状態管理が実装課題。コメントに「バックエンドで集約」とあるが実コードではクライアント集計であり、コメント修正候補。
- `app/src/app/_component/Recipe/CraftItemSelect/CraftItemSelect.tsx`: 現状の登録済みレシピ選択が `RecipeProvider` に反映される連携は見当たらないため、詳細編集の期待動作と要照合。
- `app/src/app/page.tsx`: `MaterialManagerProvider` が表示セグメントに依存する箇所にあり、切替時に状態が破棄される可能性がある。保持期間の仕様決定後に確認する。

## 実施順序

先に未決定のユーザー操作・計算ルールを確定する。その後、具体的な入力と期待数量に基づくテストを追加し、実装との差分を修正する。DB/APIの変更は必要性が判明した場合のみ検討する。
