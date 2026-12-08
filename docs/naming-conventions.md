# 命名規則

## 前提

フロントエンドの目標配置と依存関係は [project-structure.md](./project-structure.md) を正本とする。
`memoria-web` の構造は参考にするが、汎用UIの正式な配置先は **`src/ui/`** とする。
旧 `src/component/`・`src/app/_component/` からの移行は完了している。

## ディレクトリ名

| 対象 | 規則 | 例 |
| --- | --- | --- |
| 汎用UI | `ui/` 配下にPascalCaseのコンポーネント名 | `ui/CopyActionIcon/` |
| 製品固有機能 | `features/` 配下にPascalCaseの機能名 | `features/Recipe/` |
| 横断Context/Provider | `providers/` | `providers/MaterialManagerProvider.tsx` |
| Hooks・Reducer・純粋関数 | 機能ごとの不要な専用ディレクトリを作らず、各分類の直下へ配置 | `hooks/useCraftList.ts` |
| Next.jsのroute | App Routerの規約に従う | `app/page.tsx` |
| その他の技術・設定ディレクトリ | 既存の命名規則を維持する | `graphql/`、`openapi/` |

`ui/` の判定は「画面上に表示されるか」ではなく「製品ドメインに依存しない再利用可能な部品か」とする。
製作リストやレシピのContextを必要とするUIは `features/` に置く。
複数部品で構成されたUIに限って、コンポーネント用フォルダを用意してよい。

## ファイル名

| 種類 | 形式 | 対応テスト |
| --- | --- | --- |
| Reactコンポーネント | `PascalCase.tsx` | `PascalCase.test.tsx` |
| カスタムHook | `useName.ts` | `useName.test.ts` |
| Reducer | `nameReducer.ts` | `nameReducer.test.ts` |
| 純粋関数 | `camelCase.ts` | `camelCase.test.ts` |
| Storybook | `PascalCase.stories.tsx` | 実装・テストとは別ファイル |
| Context・型 | `NameContext.ts` / `type.ts` 等 | 複雑なロジックを持つ場合は対応するテスト |
| 再export | `index.ts` | 原則不要 |
| Next.jsのエントリポイント | `page.tsx`・`layout.tsx`・`route.ts` | 振る舞いに応じて別途検証 |

公開する関数、Hook、Reducer、コンポーネントは原則 **1ファイルに1つ**。
実装のテストは原則 **1ファイル対1テストファイル** とし、同じディレクトリに置く。
複数の `describe` やテストケースを1つの対応テストファイルに記載してよい。
小さな内部関数・型・定数・index再export・自動生成コードを無理に個別ファイル化しない。

## コード上の名前

- Reactコンポーネントと共有型: PascalCase（`RecipeInfoPanel`、`QuantityState`）。
- Hooks: `use` + PascalCase（`useCraftList`）。
- Reducers: 対象 + `Reducer`（`craftListReducer`）。Actionの形は `(state, action) => nextState`。
- 純粋関数・変数: camelCase（`getCraftMaterialNodes`、`calculateTotal`）。
- 定数: SCREAMING_SNAKE_CASE（`MAX_ITEMS`）。
- コンポーネントProps: `{ComponentName}Props`。
- Reducer State / Action: `{Name}State` / `{Name}Action`。
- イベントのProps: `on{Event}`（`onClick`）。
- 内部のイベントハンドラ: `handle{Action}`（`handleSubmit`）。
- BooleanのProps: `is`、`has`、`should` で始める。

## 依存・import

- 汎用UIは製品固有Context・API・Reducerに依存しない。
- Reducerと純粋関数からReactのHookや画面コンポーネントをimportしない。
- 同じコンポーネント群では親が子をimportし、子から親をimportしない。
- 移動時はimportパス・Storybook参照・テスト・生成設定を確認する。
- 旧名称を残すためだけの恒久的な互換フォルダを増やさない。

## npmスクリプト名

`処理分類:対象・種類[:追加操作]` の形式に統一する。第1階層は処理分類、第2階層は対象または種類、第3階層以降は必要な追加操作を表す。対象を暗黙に決める `dev`・`build` などの単独名や互換エイリアスは設けない。

| 分類 | 例 |
| --- | --- |
| 開発 | `dev:next`、`dev:storybook`、`dev:mock` |
| ビルド | `build:next`、`build:storybook` |
| 起動 | `start:next` |
| 静的検証 | `check:type`、`check:lint`、`check:format` |
| 整形 | `format:src` |
| テスト | `test:unit`、`test:unit:watch`、`test:visual:update` |
| コード生成 | `codegen:openapi` |

コード生成は `codegen` を接頭辞にする。将来別の生成対象を追加する場合も同様とする（例：`codegen:graphql`）。スクリプト改名時はCI・Dockerfile・手順書の参照を同時に更新する。
