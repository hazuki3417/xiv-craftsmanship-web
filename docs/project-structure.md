# プロジェクト構造（新規フロントエンド）

> **2026-12-03** 旧UIと旧配置を廃止し、新アーキテクチャに移行。UI未接続の段階では、将来の空ディレクトリは作成しない。

## 正本と設計原則

実装上の依存方向・状態所有権・保存復元の判断は[新規フロントエンドアーキテクチャ](./ui-design/frontend-architecture-proposal.md)を参照する。旧`hooks/`・`reducers/`・`functions/`などの技術分類別ディレクトリを復活させる必要はない。

- `domain`：React・HTTP・ブラウザに依存しない型と純粋関数。BOMの計算・分類・合算や製作計画の基本モデルを所有。
- `application`：計画と進捗の状態遷移、復元、セッションの調停。ブラウザ保存の具体実装への依存は注入で分離。
- `infrastructure`：API DTOの検証・変換、fixture、ブラウザ保存アダプター。
- `features`：製作計画と必要素材などユースケース固有のUI・画面selector。
- `ui`：製作品やBOMのドメインを知らない汎用UI。必要になってから追加する。
- `app`：Next.jsのrouteとcomposition root。ドメイン計算の正本を持たない。

## 現在のディレクトリ構成

```text
src/
  app/
    layout.tsx                     # Next.jsとUIライブラリの最小構成
    page.tsx                       # 新画面実装前の最小表示
  domain/
    bom/                           # 分類・経路別BOM計算・集計・テスト
    planning/                      # 計画のドメインモデル
  application/
    planning/                      # 計画と調達チェックの単一状態遷移
    persistence/                   # スナップショット検証・復元
  infrastructure/
    api/                           # 新API契約の検証とfixture
    storage/                       # ブラウザ永続化アダプター
  features/
    required-materials/            # 必要素材一覧selectorとテスト
  openapi/                         # 既存REST API生成クライアント
```

実際に`features/craft-planning`、`ui`などが必要になれば、新画面実装に合わせて追加する。旧UIの模倣・移植を目的にフォルダを増やさない。

## 依存規約

```text
app ──> features ──> application ──> domain
 │           └─────────────────────> domain
 ├───────────────────────────────> infrastructure
 └───────────────────────────────> ui
infrastructure ──────────────────> domain
```

- `domain`からReact/Mantine/Next.js/HTTP/ブラウザ/描画ノードへ依存させない。
- `application`から`infrastructure`の具体実装を直接importせず、必要な入出力を渡す。
- `features`間の内部UIを直接共有しない。共通の状態はapplication側から参照する。
- `ui`にドメイン知識を持たせない。
- 生成されたREST APIクライアントは手編集しない。新分類属性が実APIへ導入されるまではfixtureと実APIを混同しない。
- UIやアプリ状態のテストは責務のあるソースと近くに配置する。

## 旧構造の取り扱い

旧`src/hooks/`・`src/reducers/`・`src/functions/`・`src/providers/`・`src/graphql/`・旧UI群は削除対象。以前の構成や挙動を保つことを新実装の要件にしない。意思決定の経緯を含むドキュメントは保持し、**この文書と新アーキテクチャを今後の配置の正本**とする。
