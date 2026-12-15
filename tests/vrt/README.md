# Storybookの視覚的回帰テスト・操作テスト

独立したStorybookのStoryを共通の画面幅で検証します。

- `.storybook/responsiveViewports.ts` でCompact（375×812）、Medium（1024×768）、Wide（1440×900）を定義します。
- `vitest.storybook.config.ts` と `.storybook/vitest.setup.ts` で、3画面幅すべてのStorybookのplayによる操作テストをChromiumで実行します。配色テーマはVRTで検証し、操作テストで重複させません。
- `tests/vrt/storybook.spec.mts` はvrtタグ付きのStoryを検出します。`capture.ts` は対象ごとに3画面幅とライト・ダークの両テーマを撮影します。
- `playwright.vrt.config.ts` はStorybookを起動し、ブラウザ・ロケール・スナップショット・レポートの設定を管理します。
- `compose.yaml` はpackage-lock.jsonのPlaywrightバージョンに対応するイメージとNode.js 26を用いてVRTの環境を分離します。
- CIでは操作テストとVRTを独立したワークフローで実行します。

VRTはStorybookのキャンバスの撮影・比較に限定します。アプリケーションのE2Eは別のPlaywright設定と公開済みWeb/API/DBイメージを使用します。[結合テストガイド](../../docs/integration-testing.md)を参照してください。

## 実行方法

```sh
npm ci
npx playwright install chromium
npm run test:interaction
npm run test:visual:update   # 候補画像の撮影のみ
npm run test:visual          # 承認済みPNGとの比較
npm run test:visual:report

bash scripts/vrt/compose.sh run --rm -e VRT_UPDATE=1 vrt
bash scripts/vrt/compose.sh run --rm vrt
```

Dockerで実行する場合はNode.jsとDocker Composeが必要です。`scripts/vrt/compose.sh` はlockfileからPlaywrightのバージョンを取得してComposeへ渡します。Playwright関連3パッケージのバージョンが一致しない場合は停止します。直接 `docker compose --profile vrt` を実行する代わりにこのスクリプトを使用してください。イメージの個別上書きは行いません。

## Storyの責務と命名

表示検証用Storyは `tags: ["visual", "vrt"]` を使用し、argsまたはrenderで目的の状態を直接描画します。playを定義・継承してはいけません。

操作検証用Storyは `tags: ["interaction"]` とplayを使用します。Vitestアドオンはこのタグだけを対象とします。両カテゴリは排他的です。

操作検証用のexport名にはInteractionを接頭辞または接尾辞として付けます。表示検証用の既存export名はスナップショットID維持のため変更しません。ポータル表示の確認には補助タグvrt-modal、vrt-menu、vrt-search-openを使用します。ソースレベルのStory契約テストでカテゴリの整合性を検証します。

## CIとベースライン承認

通常PRはdevelop、リリースPRはmainを対象とし、両方でVRT比較を実行します。Issueコメントによる自動化はデフォルトブランチdevelopの設定を使用し、指定した対象ブランチを明示的にチェックアウトします。候補画像PRは指定の作業ブランチを対象とし、明示的に指定されない限りデフォルトブランチへ作成しません。

ベースラインは自動承認しません。Issue #32で `/vrt baseline <target-branch>` を実行するか、VRT Baseline Candidatesワークフローを手動実行します。生成された候補PRをレビューし、承認したPNGのみを `tests/vrt/baselines/` に反映します。候補画像の生成と候補PR作成は権限の異なるJobで実行されます。生成後に対象ブランチが更新されていた場合は候補PRを作成せずに終了します。その場合は再度生成を依頼してください。Issueコメントと手動実行のどちらで依頼しても同じ候補ブランチに対する書き込みが制御されます。

承認済みPNGがない場合、PR CIは未承認の候補を生成します。このモードの成功はベースライン比較の成功を意味しません。承認済みPNGがあれば比較を実行します。対象Storyがなければスキップされたプレースホルダーテスト1件を記録します。

## 配色テーマ

Storybookの配色テーマ用globalで撮影時の配色を制御します。既定のinteractiveモードではProviderのテーマを強制しません。VRTはライト・ダークを明示指定し、Mantineの適用テーマを確認します。テーマ切替を検証するStoryではallowColorSchemeToggleを使い、Providerのテーマを強制しません。VRTが両テーマを自動検証するため、表示検証用Storyでテーマ別のバリエーションを重複作成しません。

操作テストは実3層環境ではなく独立したStoryを対象とします。網羅的なUI操作やVRT撮影をアプリケーションE2Eで重複させません。
