# フロントエンド新規実装 — 構造・依存関係・状態管理の一括設計案

> **状態：構造・単一状態管理・段階的移行の3方針を採用（2026-12-03）。詳細は実装時に検証。マージ未実施。**
>
> 合意済み：旧UI・旧実装構造を制約にせず新規実装を基本とする、DB/API実装は保留、調達画面と製作計画の仕様は既存設計文書を正本とする。本書の3つの基本設計方針は採用済み。個々のファイル名、追加ライブラリ、細部は実装上の選択として扱う。

## 1. 設計原則

1. **ドメインの計算は純粋なTypeScript**。React、Mantine、ブラウザAPI、描画ノード、HTTP DTOに依存しない。
2. **状態の正本を一箇所にする**。登録計画と調達済み集合の変更は同一の状態遷移で行い、副作用として後追い解除しない。
3. **派生値を保存しない**。必要素材一覧・BOM展開結果・進捗件数・ソート済み配列は都度計算。登録計画と完了済みID、復元すべきプレビュー等の操作状態だけ永続保存する。
4. **依存はUI・外部境界から内側へ向かう**。ドメインがUIやAPIにアクセスしない。必要時はapplication層が抽象的なportを定義し、infrastructureが実装する。
5. **再利用は要件適合を確認したものだけ**。Next.js/React/Mantine、既存Vitest/Storybook/Biomeの基盤を第一候補とするが、旧コンポーネントと旧状態APIの互換性は求めない。
6. **構造は最小限から**。空ディレクトリや一度しか使わない汎用レイヤーを量産しない。境界に意味があるときのみ分離する。

## 2. 推奨ディレクトリ構造

```text
src/
  app/                              # Next.js route / composition root
    page.tsx
    providers.tsx                   # 必要になった場合のみ
  domain/
    planning/
      model.ts                      # 登録製品、数量、選択レシピ
      transitions.ts                # 計画の純粋な遷移
    bom/
      model.ts                      # 材料・レシピ・ツリー（DTO非依存）
      classify.ts                   # 3分類、属性整合検証
      calculate.ts                  # 経路展開と端数の切上げ
      aggregate.ts                  # itemId単位集計
    procurement/
      model.ts                      # 完了済み itemId 集合の型・操作
  application/
    planning/
      state.ts                      # 計画＋進捗＋プレビュー等
      reducer.ts                    # atomicな登録計画変更と進捗解除
      selectors.ts                  # UIに提示する読み取り値
      usePlanningSession.ts         # Reactとの接続（必要な場合）
    persistence/
      restore.ts                    # 復元検証・保留・除外
      snapshot.ts                   # version付保存形式
  infrastructure/
    api/
      recipeRepository.ts           # API参照境界の実装
      validateRecipe.ts             # DTO→domain検証・変換
      fixtures/                     # 新I/F準拠データ（開発・テスト限定）
    storage/
      browserPlanningStore.ts       # localStorage等への読み書き
  features/
    craft-planning/
      CraftPlanningScreen.tsx
      components/                   # 検索、登録一覧、BOMツリー、編集詳細
    required-materials/
      RequiredMaterialsScreen.tsx
      components/                   # 統合一覧、検索・フィルター、チェック
      listSelectors.ts              # 表示専用の検索・ソート
  ui/                               # 再利用可能な非ドメインUI部品のみ
```

**命名の意味**：`features/`は画面・ユースケース固有UIを持ち、`ui/`はドメインに依存しない共通部品を置く。旧`features/Material*`群や`src/providers/MaterialManager*`を維持する義務はない。`hooks/`、`reducers/`などを横断的な技術分類として必須にせず、機能の所有者の隣へ配置する。ディレクトリ数は実装時に実際のファイル数に合わせて縮小可能。

## 3. 依存方向と公開境界

```text
app ──> features ──> application ──> domain
 │           │             ▲
 │           └─────────────┤
 └──> infrastructure ───────┘  （API・storageの具体実装を注入）
features ──> ui
infrastructure ──> domain（DTOのadapter用）
```

- `domain` → `application/features/ui/infrastructure` の依存は禁止。
- `application` → HTTPクライアント／localStorage／Next.js／画面コンポーネントへの直接依存は禁止。入出力を必要とする場合はportか注入引数を介す。
- `features`同士の内部実装参照を禁止し、共有すべき計画情報はapplicationのselectorを介す。
- `ui` → `domain`への依存は禁止。非ドメインUI部品はアプリ固有のカテゴリやBOMを知らない。
- APIレスポンスの`Material`とドメイン型の`Material`を同一型として使い回さず、境界で検証後に変換する。
- APIの契約はPR #24が正本。`itemId`等の具体的な型は既存OpenAPIと照合し、文書内の例だけを根拠に決めない。

## 4. 状態所有権のモデル

| 状態 | 正本の所有者 | 永続化 | 更新時のルール |
| --- | --- | --- | --- |
| 登録済み製作品（recipeId・数量・レシピ選択） | application/planning | する | 有効な確定変更で調達済み集合を全件解除 |
| 調達済みitemId集合 | application/planning | する | チェックでトグル、計画変更で全件解除 |
| 現在の表示対象（preview/registered） | application/planning | する（既存の合意） | 別画面への切替で失わない |
| 未登録プレビューの数量・中間レシピ選択 | application/planning | する（既存の合意） | 登録済みの値を暗黙に上書きしない |
| 読取専用API参照データ | infrastructure/API + キャッシュ | しない | 取得・検証し計算へ渡す。再取得可能 |
| BOM計算結果・全必要素材・完了件数 | domain/selectorで派生 | しない | 入力が変われば再計算 |
| 必要素材の検索語・進捗フィルター・カテゴリ選択・ソート | featureの画面状態 | **しない** | 同じ表示セッション中は維持。再読み込みで初期化 |
| ツリーの表示開閉、フォーカス等 | featureの画面状態 | 原則しない | 画面切替でも意図せず喪失しない範囲をUIで定義 |

**注意**：復元対象の「現在の表示対象・プレビュー」は先行ADRで保存すると合意済み。一方、必要素材画面の検索・フィルター・ソートは保存しないことが合意済みであり、同一の汎用フォームstateとして保存しない。

### 推奨する純粋状態遷移

```ts
type PlanningState = {
  registered: RegisteredPlan[]
  acquiredItemIds: readonly string[]
  planRevision: number
  editor: EditorState
  hydration: "restoring" | "ready" | "blocked"
}
```

これは**概念型**。IDの具体型やhydration細分化は新コードとAPI I/Fに合わせる。

- `addRegistered`、`removeRegistered`、`clearRegistered`、`setRegisteredQuantity`、`selectRegisteredIntermediateRecipe`は、登録済み内容が**実際に変化した場合のみ**計画版を更新し、チェック全件を解除する。
- 重複登録・変更前後が同値の数量やレシピ・存在しないIDの削除・キャンセルでは状態変更を行わない。
- `setPreviewQuantity`、`selectPreviewIntermediateRecipe`、`changeSelectedScreen`等では登録計画とチェック集合を変えない。
- `toggleAcquired(itemId)`は計画版を変えず、現在の**有効な必要素材集合**にないIDを追加しない。
- 復元ではユーザー編集のactionを模倣してチェックを全解除せず、検証済みスナップショット全体を原子的に導入する。正常な参照結果により登録が除外されて計画が変化する場合は、旧チェックを新計画へ流用しない。

## 5. API・BOM境界

### API adapter

`GET /recipe/{recipeId}`の再帰的`Material`には`isCraftable`・`isCrystal`を必須とする。欠落・null・矛盾や`recipes`との不整合は、具体的なエラー型で失敗する。既存の`type`はレシピ内での使用区分であり、アイテムの本質的カテゴリを意味しない。新分類用の`category`はWebで計算する。

API実装が追いつくまでは、**fixture repository**と**real API repository**を明示的に分離する。fixture接続でUIとドメインを検証できるが、real APIの不完全レスポンスを推測補完して正常表示してはいけない。開発用mock切替は本番利用を暗黙にすり替えない。

### BOM domain

- 登録済み製品ごとに数量・選択済みレシピ経路を用いて展開。各出現経路で製作回数を切り上げてからitemIdで数量を合算。
- 選択中間素材レシピは`(登録完成レシピID, 中間素材itemId)`単位に管理。同一完成品内の同一素材へ共有し、異なる完成品間では共有しない。
- 中間素材／末端素材／クリスタルはドメイン分類として独立。図用のroot/internal/leafラベルで決めない。
- 循環・不整合・取得失敗は正常な0件と区別し、不完全な集計を調達済み状態とともに確定表示しない。
- 計算に使うBOMデータと表示用のインデントツリーを分離し、ツリー操作によって数量計算の入力が壊れないようにする。

## 6. 保存と復元

推奨スナップショットの概念：

```ts
type PersistedSession = {
  schemaVersion: number
  planRevision: number
  registered: PersistedRegisteredPlan[]
  acquiredItemIds: string[]
  editor: PersistedEditorState
}
```

- ひとつの保存オブジェクトに計画と完了チェックをまとめ、計画変更とチェック解除を同じ更新として保存する。
- `planRevision`は復元時に一致する形で保持し、毎起動時に生成し直さない。保存形式・ID・数量・レシピ選択キーを検証。
- 初期復元が未検証の間は、空初期状態を書いて既存スナップショットを上書きしない。
- 一時的API失敗で再構築を確定できない場合、元データを保持して再試行可能にする。正常なAPI応答で確実に再構築できない登録品だけ除外（既存の復元ADR）。
- 保存できない場合に「保存できた」と表示しない。ストレージ利用不可・破損データの扱いはUIエラーポリシーに合わせる。
- 複数タブ・別端末間のリアルタイム同期は今回の保証外。古い計画へのチェックを新しい計画に結びつけないという整合性は守る。

## 7. UIのcomposition rootと状態接続

`app/`はUIと具体実装を組み立てる。上位の計画セッションを**2画面の共通祖先**として所有し、画面切替で登録計画・プレビュー・チェック集合を破棄しない。表示中の画面だけをマウントする場合、必要素材の一時表示条件は共通祖先で管理するかアンマウントによらない仕組みで維持し、再読み込みでは初期化する。

必要素材の表示selectorのパイプライン：

```text
Validated BOM → per-path calculation → itemId aggregate
  → acquired flag join → unfiltered progress counts
  → name search AND progress filter AND (selected categories OR)
  → one of four stable, non-mutating sorts → unified list
```

- カテゴリ無選択＝全カテゴリ、初期sort＝名称昇順。
- チェック後に行位置が変わる進捗順ソートは提供しない。未調達フィルター中に対象行が消えることはフィルターに伴う自然な更新として扱う。
- UIプリミティブの`ui/`と、画面固有の`features/`を分ける。既存の旧`components`命名に拘束されない。

## 8. PR分割と移行（推奨）

| 段階 | PR案 | レビュー対象 |
| --- | --- | --- |
| 0 | 現在のDraft PR #23/#24は設計のレビューを継続 | 画面・BOM・I/F契約の整合 |
| 1 | 新しいドメイン・fixture・API adapter | 型・分類・BOM数量テスト。画面への影響なし |
| 2 | application session・state遷移・保存復元 | チェック全件解除、プレビュー独立、リロード復元 |
| 3 | 新製作計画UI | 検索・登録・レシピ切替・BOMの表示操作 |
| 4 | 新必要素材UI | 統合一覧・チェック・検索・フィルター・4種ソート |
| 5 | 新画面への切替と旧コード撤去 | 全受入条件と既存コード依存の解消 |

**新規実装は旧UIとは隔離して構築し、受入テストを満たした段階で画面の入口を切り替える**方式を推奨する。Next.js・React・Mantine・Vitest・Storybook・Biome等の基盤は適合性を確認して再利用し、不要な依存だけ撤去する。旧実装と新実装を長期的な二重運用にしない。各PRのマージは明示的な承認を待つ。

## 9. 承認済みの実装方針

**採用1：構造と依存方向** — 上記の`domain/application/infrastructure/features/ui`の責務分離、`features`は画面固有、`ui`は共通UIという配置。

**採用2：単一状態管理と保存** — 計画＋完了チェックを単一の純粋遷移・保存オブジェクトで扱い、プレビューは独立。復元とAPI待ちを区別。

**採用3：移行と資産再利用** — 新UIを隔離して作成後に切替、Next.js/Mantine等の基盤だけ適合性に応じて再利用。旧実装の互換性維持は不要。

**2026-12-03に一括採用。** まずはドメイン型・API I/F検証・fixtureの独立実装を開始し、続いてBOMと状態管理へ進む。既決のUI要件やAPI契約は再決定しない。
