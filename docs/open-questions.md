# 未決定事項・設計上の確認事項

本書は未確定の論点のみを管理する。決定した内容は [要求](./product-requirements.md) または [数量・集計仕様](./bom-calculation-spec.md) に移し、ここには重複保持しない。

## 要件確認が必要な論点

1. **取得エラーの詳細UI**: API取得失敗ではエラー表示と手動再試行を提供し、自動再試行は初期実装では行わない。多重再試行を抑止し、古い応答による上書きを防ぐことは確定。エラーの具体的な表示位置などUI詳細と、実データでのレシピ候補0件の発生有無は未確認。
2. **ブラウザ内永続ストレージの実装詳細**: 保存形式のバージョン管理、読み込み時の検証、復元中の初期状態による上書き禁止、通信失敗時の保存保護は確定。具体的な旧形式の移行手順、容量超過・ストレージ利用不可時の通知方法、利用者による保存データ削除時の表示は実装時に整理する。

## 実装前に確認する分類データの詳細

- DB最終工程での属性算出・検証の再実行性と、不整合時の構築失敗条件。
- API I/Fは[契約](./api-item-attributes-contract.md)で確定済み（再帰的なMaterialに両属性を必須追加）。実装時の属性検証配置やエラー表示の具体的なUIは引き続き確認する。
- 収録レシピの完全性は保証されていないため、データセットのメンテナンス・更新に関する検討。

## 解決済みの設計判断

- 検索結果の選択はpreview、製作リスト内の選択はregisteredとして、URL遷移なしに同じBOM詳細UIをstateで切り替える。Mantine SegmentedControlによる表示切替時も状態を維持する。[設計判断](./decisions/state-based-bom-detail-selection.md)を参照。

- 同じ登録製品内でも、同一中間素材の必要製作回数はBOMツリーの**出現箇所ごと**に切り上げた後で合算する。中間素材の選択レシピの共有と製作回数の合算は別。具体例とT-012は[計算仕様](./bom-calculation-spec.md)を参照。

- 同じ登録製品内の同一中間素材についてはレシピ選択を共有し、登録製品間では独立する。理由は[設計判断](./decisions/intermediate-recipe-selection.md)を参照。数量計算は引き続き経路単位で切り上げる。

- 検索選択でBOM表示、完成品数量Inputで即時再計算、リスト追加を別操作とする。選択/リストはフロントエンドのみで管理し、ブラウザ・タブ終了後も同じブラウザで復元可能にする。バックエンドへ永続化しない。製作リストは確認ダイアログを経て全削除でき、ブラウザ保存分にも反映するが、選択中の製品・数量・BOMツリーは維持する。理由は[設計判断](./decisions/frontend-only-craft-state.md)を参照。

- 完成品の希望数量Inputは製作回数ではなく1〜999個（999個＝1スタック）。レシピの1回あたりの完成個数で製作回数を切り上げる。数量Inputはデバウンスなしで有効値のみ即時反映し、無効な下書きはフォーカスアウト時に直前の有効値へ戻す。理由と実装上の差分は[設計判断](./decisions/quantity-input-and-crafting-rounds.md)を参照。

- 同一recipeIdの重複追加では登録情報を変更せず、Mantine Notificationsでユーザーに理由を通知する。経緯は[設計判断](./decisions/duplicate-recipe-notification.md)を参照。

- 候補0件で末端素材と判定できるのは、`isCraftable=false, isCrystal=false` が確定した場合のみ。属性と候補の矛盾・取得失敗は別扱いとする。[改訂ADR](./decisions/missing-intermediate-recipe.md)を参照。

- 検索・レシピ・BOM取得失敗時はエラー表示と手動再試行を提供し、登録済み製作計画とブラウザ保存内容を維持する。根拠と代替案は[設計判断](./decisions/api-error-and-retry.md)を参照。

- **以前の部分復元・取得不可行維持の判断を撤回**。正常な参照結果から保存時の選択どおりに再構築できないと確定した登録製品は復元しない。一時的な通信失敗では元の保存情報を維持して復元を保留する。[設計判断](./decisions/persisted-list-partial-restore.md)を参照。

## 既存実装との照合が必要な事項（記録当時の静的調査）

以下は2026-11月時点の静的なコード調査の履歴であり、再現試験による確定不具合とは区別する。PR #20〜#22などの改修前のパス・実装に関する記録であり、現行mainの未対応一覧として扱わない。次の実装フェーズで現行コードと照合して更新する。

- `app/src/app/_component/Recipe/parseRecipeTree.ts`: 初期レシピとして `material.recipes[0]` を利用している。recipeId昇順の保証が必要。`material.recipes.length === 0` でleaf扱いとしており、今回の候補0件仕様と概ね整合する。API異常時との区別、素材種別別の集計表示を確認する。
- `app/src/hooks/useMaterialTree.ts`: ノード配列の階層情報とStackで親を追跡し、必要数量を再計算している。子ノードではすでに `ceil(parent.quantity / parent.pieces)` を使用しているが、ルートの `quantity = node.data.unit * request` も希望個数の意味へ修正が必要。深い分岐や数量変更時の正しさをテストする。
- `app/src/app/_component/MaterialManagerProvider/MaterialManagerProvider.tsx`: 登録済みレシピのノード情報を集計入力として保持する。重複したrecipeIdなら追加処理を無視するが、呼び出し元に結果を返していないため重複通知の発火方法は実装検討が必要。編集後の再計算結果と登録済み状態の同期も確認する。
- `app/src/functions/material.tsx`: 同一itemIdで数量を加算している。計算対象と分類が正しいかテストする。
- `app/package.json`: `@mantine/core` / `@mantine/hooks` はあるが、`@mantine/notifications` は現時点で依存関係に存在しない。実装時に追加し、Notificationsコンテナとスタイルの配置を確認する。
- `app/src/app/_component/Recipe/RecipeProvider.tsx`: **数量の意味に確定仕様との差分あり**。ルートノードの `quantity: quantity * craft.pieces` と `unit: craft.pieces` により、入力数量を製作回数として扱う計算となる。希望個数として扱い `ceil(希望個数 / pieces)` 回を算出するよう修正・境界テストが必要。検索選択と登録済み詳細編集の区別も確認する。
- `app/src/app/_component/Recipe/RecipeSearch.tsx`: 候補の選択で `getRecipe` を呼び、選択レシピ/BOMを更新する。バックエンドへの状態保存は行わない。`getCraft` / `getRecipe` のcatchは現在 `console.error` のみで、画面エラー表示や再試行操作がないため実装が必要。
- `app/src/app/_component/Recipe/QuanitityChangeInput.tsx`, `app/src/reducers/quantity.ts`: 数量Inputは `onChange` に連動し1〜999に制限している。現行reducerは `Number("")` や範囲外値を直ちに1/999にクランプするため、draft/committed分離・フォーカスアウト時の復帰と合致させる必要がある。
- `app/src/app/_component/MaterialManagerProvider/MaterialManagerProvider.tsx`: 登録リストはReactの `useState` で管理し、追加・削除・変更をフロントエンドで処理する。保存時のレシピ選択を再構築できない登録を復元対象から除外する処理が必要。取得不可の行や部分集計を管理する追加stateは不要。コメントに「バックエンドで集約」とあるが実コードではクライアント集計であり、コメント修正候補。
- `app/src/app/_component/Recipe/CraftItemSelect/CraftItemSelect.tsx`: 現状のSelectは内部stateを更新するのみで、登録済み製品のレシピ・数量を共通BOM詳細へ読み込む連携が必要。
- `app/src/app/page.tsx`: Mantine SegmentedControlで `crafts` / `materials` を切り替える。`MaterialManagerProvider` は切替対象の外側にある一方、`RecipeProvider` はcraftsセグメントの条件分岐内にあるため、切替時に詳細stateが再マウントで初期化され得る。製作リストと共通BOM詳細の状態を切替後も保持する必要がある。

## 既存実装の問題に対する修正方針（2026-12-01確定）

- 現行実装には未発見の不具合や設計上の問題が多数含まれる可能性を前提に、確認できた問題は**原則すべて修正**する。上記の列挙項目は網羅的な一覧ではなく、調査の出発点とする。
- 確定した製品要求・BOM計算仕様に沿う修正、明白な不具合の修正、必要なテスト追加は個別の都度報告・都度承認を求めず進める。修正範囲は既存コードの関連箇所へ広げてよい。
- ただし新しい機能要求・仕様変更・影響の大きい設計変更が必要となった場合は、論点を整理して利用者に判断を求める。
- 不具合の対応状況や検証結果は、都度のチャット報告ではなくPRやテスト結果でまとめて追跡する。
- アプリの中心的価値であるBOM計算と基本操作の正確性を優先し、付加的なUXや例外救済機能を不要に増やさない。
- **このドキュメント更新自体は実装修正ではない**。実装変更は別の作業として進め、保留中のインフラ移行やDraft PRのマージは自動で行わない。

## 実施順序

確定した要求と既存コードの差分を洗い出し、必要な修正と受け入れテストを実施する。明確な不具合は個別承認なしで修正する。DB/APIの変更が必要かは実装上の根拠に基づいて判断し、大きな仕様変更は事前に相談する。
