# XIV Craftsmanship Web

FFXIVの製作計画と必要素材の管理を支援するWebアプリケーションです。

## 現在の開発状況

計画画面のUI・ページ実装を完了しました。調達・製作は空Segmentです。BOM計算・調達進捗・永続化のドメイン処理とテストは維持しています。

既決仕様は [UI設計](docs/ui-design/README.md) と [BOM計算仕様](docs/bom-calculation-spec.md) を参照してください。

## 開発環境

Node.js 24、Next.js 16、React 19、TypeScript、Mantine、Vitest、Biomeを使用します。依存関係はリポジトリルートの `package-lock.json` を正本とします。

```sh
devbox shell
npm ci
npm run dev
```

`http://localhost:3000` で計画画面を確認できます。検索・詳細取得にはサーバー環境変数 API_URL によるバックエンド接続が必要です。Storybookはテスト専用データで表示・操作を確認できます。

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバー |
| `npm run build` | Next.js本番ビルド |
| `npm run test:unit` | Vitest単体テスト |
| `npm run check:type` | TypeScript型チェック |
| `npm run check:lint` | Biome Lint |
| `npm run storybook` | Storybook |

REST APIの生成クライアントは今後の接続に備えて維持していますが、現行APIは新素材分類フラグに未対応です。フロントで属性を推測補完しません。

旧GraphQL・フォーム等の未使用直接依存を削除済みです。React Flowは製作画面の設計まで、Axios・React Query・Orvalは生成RESTクライアントの見直しまで維持します。これまでの要件・ADR・開発履歴は削除しません。

## CI

通常の開発PRはデフォルトブランチ `develop`、リリースPRは `develop` → `main` を対象にします。両ブランチ向けPRで変更対象に応じたCI（単体テスト・型チェック・Lint・ビルド・Docker・Storybook Interaction/VRT）を実行します。詳細は [フロントエンドCI・テスト環境](docs/frontend-ci.md) を参照してください。
