# XIV Craftsmanship Web

FFXIVの製作計画と必要素材の管理を支援するWebアプリケーションです。

## 著作物・データ出典

本サービスはファイナルファンタジーXIVの製作計画を支援する非公式ファンサイトです。

© SQUARE ENIX

- [ファイナルファンタジーXIV 著作物利用条件](https://support.jp.square-enix.com/rule.php?id=5381&la=0&tag=authc)
- データ取得元：[エオルゼアデータベース](https://jp.finalfantasyxiv.com/lodestone/playguide/db/)

## 現在の開発状況

計画・調達・製作の3画面を実装し、実API・DBと接続済みです。公開済みGHCRイメージによるSmoke Testと主要ユーザーフローのE2E Testを提供します。独立したモックモードでも本体を確認できます。サービス公開先の構築・検証は別工程です。

既決仕様は [UI設計](docs/ui-design/README.md) と [BOM計算仕様](docs/bom-calculation-spec.md) を参照してください。

## 開発環境

Node.js 26、Next.js 16、React 19、TypeScript、Mantine、Vitest、Biomeを使用します。依存関係はリポジトリルートの `package-lock.json` を正本とします。

```sh
devbox shell
npm ci
API_URL=http://127.0.0.1:8080 npm run dev:next
```

先に[API側のローカル開発手順](https://github.com/hazuki3417/xiv-craftsmanship-api/blob/develop/docs/local-development.md)でAPI・DB・Jaegerを起動してください。APIはComposeまたはDevboxで起動できます。`http://localhost:3000` で計画画面を確認できます。検索・詳細取得にはNext.jsのサーバー環境変数 `API_URL` が必要です。

```sh
curl -i --get --data-urlencode 'name=インゴット' http://127.0.0.1:3000/api/craft
```

503の場合は `API_URL` の設定、502の場合はAPIの起動状態とログを確認してください。Storybookはテスト専用データで表示・操作を確認できます。

### Docker ComposeでWebをローカルビルドする

APIリポジトリでAPI・DB・JaegerをComposeから起動した後、Webリポジトリで次を実行します。ホストで起動したNext.jsが3000ポートを使用している場合は先に停止してください。

```sh
docker compose build web
docker compose up -d --wait --wait-timeout 120
```

現在のチェックアウトから `xiv-craftsmanship-web:local` が作成され、GHCRからWebイメージは取得されません。`http://localhost:3000` で動作を確認できます。WebコンテナはAPI側の共有ネットワーク `xiv-craftsmanship-api-network` を使用し、`API_URL=http://api:8080` でAPIに接続します。APIをDevboxで直接起動する場合は、Webもホスト上の `dev:next` で起動してください。

ソース変更後は `docker compose up -d --build --wait --wait-timeout 120` を実行します。起動確認後はWeb側で `docker compose down` を実行してからAPI側の環境を停止してください。

## Composeファイルの用途

| 設定ファイル | 用途 |
| --- | --- |
| `compose.yaml` | GHCRのWebイメージを使用する基本構成。既定タグは `develop` |
| `compose.override.yaml` | ローカル開発時に自動適用し、現在のソースから `xiv-craftsmanship-web:local` をビルドする |
| `compose.tasks.yaml` | 3層結合テスト・性能計測（`integration`）、VRT（`vrt`） |

通常のローカル起動では `-f` を指定せず、基本構成とローカル用overrideを読み込ませます。GHCRのWebイメージで起動する場合は `docker compose -f compose.yaml up -d --wait` を使用します。この場合、API側も先にGHCR用の基本構成で起動し、既存のローカル起動を停止しておきます。

タスク用Composeにはすべてのサービスにプロファイルを設定し、実行時は `-f` と `--profile` を明示します。ローカル用overrideはタスク実行時に読み込ませません。VRTはlockfileに基づくPlaywrightのバージョンが必須のため、他のタスクと設定ファイルを分けます。タスクは [結合テストガイド](docs/integration-testing.md) または [VRTガイド](tests/vrt/README.md) の手順で実行します。

### バックエンドなしで動作確認

```sh
npm ci
npm run dev:mock
```

`http://localhost:3001` を開き、検索欄に `コバルト`、`ボア`、`検証用`、`境界長名称`、`境界大量素材`、`境界深層BOM` などを入力してください。計画への複数登録、数量・中間レシピ変更、調達・製作進捗、再読み込みによる保存復元を確認できます。モック用localStorageは通常モードと分離します。MSWの起動に失敗した場合は本体を起動せずエラーを表示します。

API契約は [schemas/openapi.json](schemas/openapi.json) を正本とし、`npm run codegen:openapi` でバックエンド不要のFetchクライアントと通信型を生成します。生成コードはGit管理し、手動編集せず、CIで正本との一致を検証します。生成依頼の方法は[モックAPI開発環境](docs/mock-api.md)を参照してください。MSWは生成型を用いた固定カタログを利用します。詳細は [モックAPI開発環境](docs/mock-api.md) を参照してください。

| コマンド | 内容 |
| --- | --- |
| `npm run dev:next` | 開発サーバー |
| `npm run build:next` | Next.js本番ビルド |
| `npm run test:unit` | Vitest単体テスト |
| `npm run codegen:openapi` | OpenAPIコード生成 |
| `npm run check:openapi` | 生成コードの整合性検証 |
| `npm run check:type` | TypeScript型チェック |
| `npm run check:lint` | Biome Lint |
| `npm run dev:storybook` | Storybook |
| `npm run test:interaction` | Storybook Interaction Test |
| `npm run test:visual` | Storybook VRT（承認済み画像との比較） |

REST APIはリポジトリ内のOpenAPI契約を基準に生成します。APIとの素材分類フラグの契約を維持します。フロントで属性を推測補完しません。

依存関係は利用実態を確認してから変更します。不要依存の棚卸しは[未決定事項](docs/open-questions.md)を参照してください。

## CI

通常の開発PRはデフォルトブランチ `develop`、リリースPRは `develop` → `main` を対象にします。両ブランチ向けPRで変更対象に応じたCI（単体テスト・型チェック・Lint・ビルド・Docker・Storybook Interaction/VRT）を実行します。詳細は [フロントエンドCI・テスト環境](docs/frontend-ci.md) を参照してください。

## 3層結合テスト

公開済みGHCRイメージを使う3層のSmoke TestとPlaywright E2E Testを提供します。Smoke・E2Eは手動実行のみです。変更した層の開発用GHCRイメージを手動公開し、必要なイメージが揃ったことを確認してから実行します。PR・push・イメージ公開による自動実行は行いません。タグの既定値は各層developです。実行手順・受入観点は [3層結合テスト環境](docs/integration-testing.md) を参照してください。

## イメージ公開とデプロイ

開発用GHCRイメージはdevelopから手動公開します。mainへのpushによる公開とmainからの手動公開、PRでのビルド検証は既存設定を維持します。詳細は [デプロイメントガイド](docs/deployment.md) を参照してください。

## ドキュメント

現行の仕様・設計・手順を正本とします。[ドキュメント目次](docs/README.md)から参照してください。
