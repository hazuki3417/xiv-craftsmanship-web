# XIV Craftsmanship Web

FFXIVの製作計画と必要素材の管理を支援するWebアプリケーションです。

## 現在の開発状況

計画・調達・製作のUIと本体接続を実装しています。バックエンドとの接続に加え、独立したモックモードでも本体を確認できます。

既決仕様は [UI設計](docs/ui-design/README.md) と [BOM計算仕様](docs/bom-calculation-spec.md) を参照してください。

## 開発環境

Node.js 24、Next.js 16、React 19、TypeScript、Mantine、Vitest、Biomeを使用します。依存関係はリポジトリルートの `package-lock.json` を正本とします。

```sh
devbox shell
npm ci
npm run dev
```

`http://localhost:3000` で計画画面を確認できます。検索・詳細取得にはサーバー環境変数 API_URL によるバックエンド接続が必要です。Storybookはテスト専用データで表示・操作を確認できます。

### バックエンドなしで動作確認

```sh
npm ci
npm run dev:mock
```

`http://localhost:3001` を開き、検索欄に `コバルト`、`ボア`、`検証用`、`境界長名称`、`境界大量素材`、`境界深層BOM` などを入力してください。計画への複数登録、数量・中間レシピ変更、調達・製作進捗、再読み込みによる保存復元を確認できます。モック用localStorageは通常モードと分離します。MSWの起動に失敗した場合は本体を起動せずエラーを表示します。

API契約は [schemas/openapi.json](schemas/openapi.json) を正本とし、`npm run openapi:codegen` でバックエンド不要のクライアント・MSW生成を行います。詳細は [モックAPI開発環境](docs/mock-api.md) を参照してください。

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバー |
| `npm run build` | Next.js本番ビルド |
| `npm run test:unit` | Vitest単体テスト |
| `npm run check:type` | TypeScript型チェック |
| `npm run check:lint` | Biome Lint |
| `npm run storybook` | Storybook |

REST APIはリポジトリ内のOpenAPI契約を基準に生成します。APIとの素材分類フラグの契約を維持します。フロントで属性を推測補完しません。

旧GraphQL・フォーム等の未使用直接依存を削除済みです。React Flowは製作画面の設計まで、Axios・React Query・Orvalは生成RESTクライアントの見直しまで維持します。これまでの要件・ADR・開発履歴は削除しません。

## CI

通常の開発PRはデフォルトブランチ `develop`、リリースPRは `develop` → `main` を対象にします。両ブランチ向けPRで変更対象に応じたCI（単体テスト・型チェック・Lint・ビルド・Docker・Storybook Interaction/VRT）を実行します。詳細は [フロントエンドCI・テスト環境](docs/frontend-ci.md) を参照してください。

## 3層結合テスト

公開済み GHCR イメージを用いる手動起動・疎通確認手順は [3層結合テスト環境](docs/integration-testing.md) を参照してください。
