# モックAPI開発環境

## 正本と責務

[schemas/openapi.json](../schemas/openapi.json) をAPI I/Fの正本とする。バックエンド未起動でも Orval が読み込める。既存RESTパスは維持し、検索レスポンスを `{ items, hasMore }` とする。既存の検索結果フィールド（itemId、itemLevel、pieces等）は維持する。RecipeのitemName・craftLevelは保存復元や製作一覧に必要なため、ルート・ネストとも必須。素材分類属性の整合性は [分類契約](./api-item-attributes-contract.md) に従う。既存11文字のID制約、素材係数・piecesの上限999を維持する。検索の照合規則・順位・50件上限は [計画UI設計](./ui-design/craft-planning.md) に従う。エラーはJSONのerrorフィールドを返し、404は存在しないレシピの確定時に限る。通信障害・不整合は正常な空データ扱いしない。

- `GET /craft?name=...` → 検索結果
- `GET /recipe/{recipeId}` → 再帰的Recipe
- ブラウザからはNext.jsプロキシ `/api/craft`、`/api/recipe/:recipeId` にアクセスする。レスポンス契約は同じ。通常モードの接続・API_URLは変更しない。

## OrvalとMSW

`npm run codegen:openapi` でローカルOpenAPIからFetchクライアント・通信型を生成する。生成コードはGit管理し、手動編集しない。通常の開発・ビルド・テストはコミット済みのコードを利用し、`npm run check:openapi` で正本・設定・lockfileから再生成した結果との一致（追加・削除も含む）を検証する。ランダムモックは生成せず、生成型とURL関数を利用するMSWハンドラーに固定カタログを与える。フロントのバリデーション・BOM・保存処理は通常モードと共通。ブラウザのMSWはNext.jsプロキシより前で通信を横取りするため、実サーバーやプロキシの上流通信そのものは別途検証する。

## コード生成依頼

[常設Issue #52](https://github.com/hazuki3417/xiv-craftsmanship-web/issues/52) に `/openapi generate <対象ブランチ>` とコメントするか、Actionsの `Automation / OpenAPI Code Generation` を対象ブランチ指定で手動実行する。生成結果の `src/openapi/` のみを生成元ブランチに向けたPRとして作成・更新する。差分なしならPRを作らない。利用者が候補PRをレビューしてマージする。Issueコメントによる起動はワークフローがデフォルトブランチdevelopに導入された後に利用できる。生成と候補PR作成は権限の異なるJobで実行される。生成後に対象ブランチが更新されている場合は、候補PRを作成せずに終了するため、利用者は再度生成を依頼する。Issueコメントと手動実行のどちらで依頼しても同じ候補ブランチに対する書き込みが制御される。

## 起動

```sh
npm ci
npm run dev:mock
```

http://localhost:3001 を開く。スクリプトがMSW workerをpublicへコピーしてNext devを起動する。workerはインストール済みバージョンから生成しGit管理しない。MockApiProviderではworkerが起動するまでWorkspaceがマウントされず、保存復元時の通信はモックに送られる。通常起動は `npm run dev:next`（3000）。モックと通常モードのlocalStorageキーは別に維持する。

`package.json` の `imports` で、`#api-provider` と `#planning-storage-key` の参照先を切り替える。`next dev` の `development` 条件ではモック有効判定を持つ実装が選ばれ、`NEXT_PUBLIC_API_MOCK=1` の場合だけモックが起動する。`next build` など `development` 条件がない場合は、モック用モジュールを参照せず通常の保存キーだけを使用する `default` の実装が選ばれる。本番用DockerイメージにはMSWのService Workerを含めない。

## 確認データ

名称・レシピ構成・数量は架空の確認用で、ゲームの正確なデータではない。

| 検索語 | 確認項目 |
| --- | --- |
| コバルト | 複数製品、異ジョブの同一中間素材、3段階の製作工程 |
| コバルトインゴット | 1回3個/2個の別レシピ、完成品・中間素材の両区分 |
| ボア | 共通中間素材、レザー |
| 検証用 | 55候補から50件、hasMore |
| 存在しない名称 | 正常な0件 |
| 境界長名称 | 長い完成品・中間素材・末端素材名、希望数量999 |
| 境界大量素材 | 1製品から80中間素材・80末端素材とクリスタル、全8ジョブ |
| 境界深層BOM | 10段の中間素材と完成品（工程11） |
| 境界大量中間素材 | 多数の中間素材候補、個別登録 |

コバルトキュイラス・コバルトガントレットを追加し、数量を変更。中間レシピの選択を変えて調達・製作の再計算を確認する。両チェックの独立性と計画変更時リセット、ページ再読み込み後の復元も確認する。通常起動へ戻したときはモック計画が混入しない。

境界3製品を登録し希望数量をそれぞれ999にすると、長い名称・大きな数値・大量一覧・深いBOMを同時に確認できる。StorybookのFeatures/Workspace/Boundary...では同じモックカタログから実BOMを計算した登録済み状態を表示する。BoundaryPlanningManyProductsは83製品を一括登録済みの状態。visual/vrtとinteractionは分離する。VRTは承認後にベースラインを登録する。

DBの分類算出、検索照合・順位、実データの一貫性はAPIのDataset Integrationと[3層結合テスト](./integration-testing.md)で検証する。

検索順位の名称比較は実APIと同じUTF-8バイト順（PostgreSQL C照合順）とする。ロケール依存の比較は使わない。
