# 旧UI撤去・新アプリ入口の最小化

> **2026-12-03 実装PR。** 旧UIの参照継続や互換性維持をせず、Next.jsの空の画面から新UIを構築する方針。

## 削除内容

- 旧 `features`（`required-materials/listSelectors` の新実装だけは保持）、旧 `ui`、`hooks`、`reducers`、`providers`、旧 `functions`・`lib`・`types` のうち旧UI依存のコード
- 旧GraphQL用の画面外クライアント・コード生成された操作とAPI proxyルート、旧GraphQLコード生成設定
- 旧画面専用の`React Flow`読み込み、強制1200px幅・仮のAxios global設定、旧Header
- Next.js `page.tsx`と`layout.tsx`は最小構成へ書き直し、今後の画面を組み込める状態にする

## 保持内容

- `src/domain`、`src/application`、`src/infrastructure`、新 `src/features/required-materials/listSelectors*`
- REST API生成クライアントおよび現行のAPI生成設定（将来の実API接続用）
- Next.js、React、Mantine、Vitest、Biome、Storybook等の基盤
- 合意済みのドキュメント、ADR、UI設計、CI、デプロイメント関連

## 境界と注意

- 現在のトップページは機能未接続のプレースホルダーであり、製作計画・必要素材を操作できる状態ではない。
- 現行フロントが呼んでいたGraphQL proxyおよびローカル開発用rewritesは新UIから使わないため撤去。これらの旧経路を利用している外部クライアントがある場合は別途確認が必要。
- 依存パッケージの大規模な再編は今回の主目的ではない。lockfileを伴う依存削除とOpenAPI生成方針の最終見直しは、新UI実装に合わせて行う。
- 本変更は旧画面の破棄を伴うので、PRのマージ承認前には既存画面が利用できなくなることを明示する。
