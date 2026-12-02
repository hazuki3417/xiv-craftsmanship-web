# プロジェクト構造

## 目的と適用範囲

この文書は `xiv-craftsmanship-web` のフロントエンドで使用する配置ルールを定義する。
`memoria-web` および `memoria-design` の Presentation/Container 分離を参考にするが、ディレクトリ名や階層はそのまま複製しない。

**移行先の正式名称は `ui/` とする**。`components/` は新設しない。
この文書はフロントエンドの**現行配置規則**を示す。

## ディレクトリ構成

```text
.
├── app/                           # Next.jsアプリケーションルート
│   ├── src/
│   │   ├── app/                   # App Router: route、layout、page、route handler
│   │   ├── ui/                    # ドメイン非依存の再利用可能なUI部品
│   │   ├── features/              # 製作・レシピ検索・素材一覧など製品固有の機能UI
│   │   ├── providers/             # 横断的なContextとProvider
│   │   ├── hooks/                 # Reactの状態管理・連携用Hook
│   │   ├── reducers/              # (state, action) => nextState の純粋な状態遷移
│   │   ├── functions/             # Reactから独立した純粋関数・業務計算
│   │   ├── graphql/               # GraphQL操作定義・クライアント・生成コード
│   │   ├── openapi/               # OpenAPIクライアント生成コード
│   │   ├── lib/                   # 汎用的な基盤ライブラリ・共通処理
│   │   └── types/                 # 共有型定義
│   ├── package.json
│   ├── next.config.mjs
│   ├── tsconfig.json
│   ├── codegen.ts
│   └── orval.config.js
├── docker/
├── docs/
└── devbox.json
```

## 配置の判断基準

| 場所 | 入れるもの | 入れないもの |
| --- | --- | --- |
| `app/` | App Routerのエントリポイント、ページ固有の薄い組み立て | 別ページでも使う機能UI、BOM計算 |
| `ui/` | Propsで表示内容・操作を受け取る、製作ドメインに依存しないUI部品 | `useRecipe`等の製品固有Context、API通信、製作リスト操作 |
| `features/` | `Craft`、`RecipeSearch`、`Diagram`、素材表など製品固有のUIとその組み立て | 汎用のボタンや入力部品、横断的Provider |
| `providers/` | 複数機能にまたがって提供するContextとProvider | コンポーネントの表示・業務計算 |
| `hooks/` | `useReducer`等を使うReactとの接続と状態操作の公開 | DOMを描画するUI、単独の業務計算 |
| `reducers/` | Actionを受け取って次のstateを返す純粋Reducer | Actionのない一般の配列操作・計算 |
| `functions/` | BOM・素材ノード抽出など、副作用のない計算 | Hook、Context、UI |
| `lib/` | 技術的な共通処理、基盤ラッパー | 製作ドメインの計算 |

### UIと機能UIの境界

UIに見えるものを一律 `ui/` に入れるわけではない。
`ClipBoardCopyButton` や `CopyActionIcon` のような用途非依存の部品は `ui/` に配置する。
`RecipeSearch` や `Diagram` のように製作レシピ・BOM固有のデータや状態に依存するものは `features/` に配置する。
画面構成だけを行うファイルは `app/` に残す。
製品固有の文字列を直接表示する `Header` は `features/Header/` に置く。汎用的なソートアイコンは `ui/SortIcon/` に置く。

### 依存方向

- `app/` は `features/`、`providers/`、`ui/` を組み立てる。
- `features/` は `ui/`、`hooks/`、`providers/`、`functions/` を利用できる。
- `ui/` は製品固有の `features/`、製作Context、Reducerに依存しない。
- `hooks/` はReducerや純粋関数を利用できるが、その逆は避ける。
- `reducers/` と `functions/` はUI・Provider・Hookからランタイム値をimportしない。共有型が必要な場合は、循環依存しない場所へ分離する。
- GraphQL・OpenAPIの生成コードは手編集せず、生成設定と実際の利用先を一致させる。

## ファイルとテストの規則

- 公開コンポーネント・Hook・Reducer・純粋関数は、原則として**1ファイルに1つ**とする。
- 手書きのロジックは、`useCraftList.ts` と `useCraftList.test.ts` のように、**実装ファイルと対応テストを1対1**にする。
- テストを別の機能の巨大な結合テストに集約しない。UIのStorybookはテストファイルとは別に、必要に応じて同じ場所に置く。
- 型・定数・小さな内部コールバック・indexの再export・自動生成コードは、この規則を機械的に適用する対象外。
- 特定の関数のためだけの専用フォルダは作らない。複数の構成要素からなるUIコンポーネント群については、関係するファイルをまとめる目的で既存のコンポーネントフォルダを利用できる。

## 段階的な移行

1. この文書と `docs/naming-conventions.md` で分類・命名・依存ルールを確定する。
2. `src/component/` から再利用可能な表示部品を `src/ui/` へ移す。Providerや製品固有のHeaderは個別に分類する。
3. `src/app/_component/` に集中している製品固有の機能UIを `src/features/` へ移す。
4. 横断的Context/Providerを `src/providers/` に整理し、循環依存とContextへの不要な依存を解消する。
5. `functions/`・`lib/`・`hooks/`・`reducers/` の責務と型依存を再点検する。

移行時は原則として挙動を維持し、最低限Vitest・型チェック・Biome・Next.jsビルドを確認する。複数の関連修正を1つのPRにまとめることもできる。
UI移動時には必要に応じてStorybookの参照・importも更新する。
表示の目視確認ができない期間にスタイル変更・VRTスナップショット更新は行わない。

## 現在の構成

`src/component/` と `src/app/_component/` からの移行を完了し、UIは `ui/` と `features/` に分類する。
横断的な状態管理Hook・Reducerは、それぞれ `hooks/`・`reducers/` に配置する。
BOM数量計算などの純粋関数は `functions/` に配置し、UIのレンダリング関数を混在させない。
型は `types/` に集約し、純粋関数がHookからランタイム値をimportする依存方向を避ける。
