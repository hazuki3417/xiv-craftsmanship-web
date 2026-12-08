# プロジェクト構造

## 正本と設計原則

依存方向・状態所有権・保存復元の判断は[フロントエンドアーキテクチャ](./ui-design/frontend-architecture.md)を参照する。横断的なhooks/reducers/functions等の技術分類別ディレクトリを増やさない。

- domain：React・HTTP・ブラウザに依存しない型と純粋関数。BOM計算・分類・合算と製作計画モデル。
- application：状態遷移、復元、保存との調停。保存アダプターは注入。
- infrastructure：API通信と検証、ブラウザ永続化。fixture はテスト専用。開発モックはmocksに分離する。
- features：ユースケース固有の画面・コンポーネント・hook・表示用変換。
- providers：アプリ共通テーマとProvider。
- ui：ドメインを知らない汎用UI。必要になってから追加する。
- app：Next.js routeとcomposition root。

## 現行構成

```text
src/
  app/
    layout.tsx
    page.tsx
    api/                           # 同一オリジンのAPIアダプター
  domain/
    bom/                           # 分類・経路別計算・集計
    planning/                      # 計画モデル
  application/
    planning/                      # reducer・保存トランザクション
    persistence/                   # スナップショット検証・復元
  infrastructure/
    api/                           # 検索・詳細取得・契約検証
      fixtures/                    # テスト専用データ
      mocks/                       # 開発時限定のMSW・固定カタログ
    storage/                       # ブラウザ保存
  features/
    application-shell/             # ヘッダー・共通レイアウト
    craft-planning/                # 検索・一覧・詳細・BOM・数量・スクロール
    workspace/                     # Segment切替・計画の状態所有
    procurement/                   # 調達画面・素材一覧・表示条件
    crafting/                      # 製作画面・レシピ一覧・表示条件
  ui/                              # 汎用UI（CopyIconButton）
  providers/                       # Mantineテーマ
  openapi/                         # 生成Fetchクライアント・通信型（Git管理・手編集禁止）
```

- 調達はWorkspaceの登録済み計画・永続化済みチェック状態に接続する。製作も登録済み計画・永続化済み製作チェックに接続する。素材集計・調達チェックのドメイン仕様は維持する。
- 計画・調達・製作の外側のコンテンツ幅・左右余白はApplicationShellの共通Container（size="xl"）で管理し、各画面では独自の最大幅を設けず内部レイアウトを管理する。
- Storybookとテストは対象ソースの近くに置く。本番API経路にデモデータを置かない。
- domainからReact/Mantine/Next.js/HTTP/ブラウザへ依存させない。
- applicationからinfrastructureの具体実装を直接importしない。
- features間の接続は画面構成・共有状態の受け渡しに限定し、汎用UIは必要に応じてuiへ移す。
- 生成RESTクライアントは手編集しない。ルートのschemas/openapi.jsonをAPI契約の正本とし、Orvalで再生成する。ブラウザは生成クライアントを使用し、Next.jsの共通Route Handlerで同一オリジンの `/api` プレフィックスだけを除いて上流RESTパスへ転送する。開発モックは明示的な起動コマンドだけで有効とする。
- 設計判断はADR、実装配置は本書を正本とする。
