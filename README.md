# XIV Craftsmanship Web

FF14のクラフター向け支援ツールのWebアプリケーションです。クラフトレシピツリーの可視化、必要素材の計算、材料リスト管理、数量調整などを提供します。

## 開発環境

Next.jsアプリケーションはリポジトリ直下に配置しています。DevboxでNode.js 24を使用し、依存関係はルートの `package-lock.json` を正本として管理します。

```sh
git clone https://github.com/hazuki3417/xiv-craftsmanship-web.git
cd xiv-craftsmanship-web
devbox shell
npm ci
npm run dev
```

開発サーバーは `http://localhost:3000` で起動します。APIへのリクエストは既存のNext.jsリライト設定に従ってローカルのAPIサーバー（`localhost:8080`）へ転送されるため、APIを使う機能の確認にはAPIサーバーも必要です。

### 主なコマンド

以下はリポジトリルートで実行します。

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | Next.js開発サーバー |
| `npm run build` | Next.js本番ビルド |
| `npm run test:unit` | Vitest単体テスト（CIと同じ非watchモード） |
| `npm run check:type` | TypeScript型チェック |
| `npm run check:lint` | Biomeによるソース全体のLint |
| `npm run format` | Biomeフォーマット |
| `npm run storybook` | 既存Storybookの起動（Storybook・VRTはCIでは検証しない） |

## 技術スタック

- Next.js 16 / React 19 / TypeScript 5
- Mantine 8、React Flow、Apollo Client、React Query
- Vitest 4、Biome 2
- Devbox（Node.js 24）、GitHub Actions

## CI

`main`向けのプルリクエストで、GitHub Actionsが単体テスト、型チェック、変更されたTypeScriptファイルへのBiome Lint、本番ビルドを実行します。**既存コード全件のLint合格を意味するものではありません。**

構成と実行方法の詳細は[フロントエンドCI・テスト環境](docs/frontend-ci.md)を参照してください。

## ドキュメント

- [プロジェクト構成](docs/project-structure.md)
- [開発ガイドライン](docs/development-guide.md)
- [デプロイメントガイド](docs/deployment.md)

## 作者

[hazuki3417](https://github.com/hazuki3417)
