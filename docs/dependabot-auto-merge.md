# Dependabot の条件付き自動マージ

[GitHub公式の自動化手順](https://docs.github.com/ja/code-security/tutorials/secure-your-dependencies/automate-dependabot-with-actions)に従い、公式Action `dependabot/fetch-metadata` で更新内容を取得する。対象PRにGitHub標準のAuto-mergeを設定し、必須チェックの完了待ちとマージはGitHubに任せる。リリースとデプロイは既存の手動運用を維持する。

## 対象

初期運用はdevelop向け、同一リポジトリ、Dependabot作成、draftでないnpm PRに限る。グループ内の全依存関係が以下の条件を満たす場合にのみ自動マージする。

- ルートのnpm依存関係（`packageEcosystem == "npm_and_yarn"`、`directory == "/"`）
- 本番用または開発用の直接依存関係、依存関係名が取得できる
- 更新前・更新後ともに1.0.0以上の通常バージョン、メジャー・マイナーが同一、パッチ番号が増加
- `updateType == "version-update:semver-patch"`、`maintainerChanges == false`
- PRの全変更ファイルがルートの既存 `package.json` または `package-lock.json` の修正

minor、major、0.x、プレリリース、間接依存、Docker、GitHub Actions、メンテナー変更指標あり、判定不能、上記に該当しないファイルの変更は手動マージとする。セキュリティ更新も同じ条件で判定し、検査の省略や例外的な自動マージは行わない。アラート検索は有効化しない。メンテナー変更指標はパッケージ所有者の独立した監査ではない。

### npmのグループ設定

通常のバージョン更新を `npm-patch`、`npm-minor`、`npm-major` に分割する。更新種別の混在によってpatch更新が手動マージになることを減らす。各グループの `applies-to: version-updates` はセキュリティ更新のグループ設定ではない。自動マージの可否はグループ名ではなく、実際のメタデータと変更ファイルをもとに判定する。0.xのpatchや判定不能な更新が混在する場合、patchグループでも手動マージとする。

グループ設定変更後、Dependabotの更新確認で既存PRが閉じられたり再作成されたりする場合がある。新規PRの内容と実行結果を確認する。DockerとGitHub Actionsのグループは変更しない。

### メタデータ・権限

[fetch-metadata v3.1.0](https://github.com/dependabot/fetch-metadata/releases/tag/v3.1.0) を完全なSHA `25dd0e34f4fe68f24cc83900b1fe3fe149efef98` で固定する。[公式出力仕様](https://github.com/dependabot/fetch-metadata/blob/v3.1.0/action.yml) の `updated-dependencies-json` を使用し、配列内の `prevVersion`、`newVersion`、`updateType` 等を全件判定する。集約 `update-type` は判定不能な項目を除いて最大の更新種別を返すため、単独では使用しない。コミット検証は無効化しない。公式メタデータは依存更新情報であり、lockfile内の全変更を独自監査するものではない。

ワークフローは `pull_request` で実行し、PRに必須チェックを紐づける。PRのコードはcheckout・実行しない。GITHUB_TOKENの `contents: write`、`pull-requests: write` はこのジョブに限定し、リポジトリのデフォルト権限は変更しない。自動承認、PAT、独自commit statusは使用しない。[Dependabot起点のActionsの権限と制約](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-on-actions)を参照する。実PRで書き込み権限が得られることを確認し、403の場合は有効化せず構成を再検討する。

## 実行フロー

```mermaid
flowchart TD
    A[develop向けPR] --> B{Dependabot / 同一repo}
    B -->|No| C[Policyチェック成功・手動マージ]
    B -->|Yes| D[公式メタデータ取得・全依存判定・変更ファイル確認]
    D --> E{対象かつ有効化済み}
    E -->|Yes| F[Rulesets・現在のHEADを確認]
    F --> G[GitHub Auto-mergeを設定]
    E -->|対象外| H[有効化済みなら既存Auto-merge解除]
    G --> I[Policyチェック成功]
    H --> I
    I --> J[必須品質チェック・CodeQL]
    C --> J
    J --> K[条件を満たしたPRのみマージ]
```

通常PRではPolicyチェックが処理なしで成功する。対象外のDependabot PRも判定が正常に完了すれば手動マージできる。メタデータ取得失敗、不正・空のJSON、変更ファイル取得失敗、HEAD不一致、必要なRulesetsの欠落ではチェックが失敗する。有効化済みの場合は対象外または判定失敗時に現在のHEADを確認して既存Auto-mergeを解除する。解除操作も失敗した場合は手動で確認する。

## 設定・段階的な導入

1. ワークフローをdevelopへ手動でマージする。変数 `DEPENDABOT_AUTO_MERGE_ENABLED` は未設定またはfalse、Allow auto-mergeは無効のままにする。
2. Settings → Rules → Rulesetsでdevelop向けの既存RulesetをActiveにし、PR必須、承認数0、最新base必須、下記の必須ステータスチェックを追加する。既存の削除・force-push禁止は維持し、Bypassを追加しない。従来のブランチ保護も確認する。mainは変更しない。
3. 既存PR #92（Actions）、#93（npm混合）、#94（Docker）を更新・再実行し、対象外となることを確認する。対象外の検証後にnpmグループをpatch/minor/majorに分割し、新規の安定版npm patch PRで正例を確認する。変数未設定のままなのでAuto-mergeは設定されない。
4. 必須チェックの失敗・キャンセル時にマージが禁止されること、新HEADに対してチェックが必要になることを確認する。Policyチェックの発行元、Rulesetsの実効設定、GITHUB_TOKENの書き込み権限を確認する。
5. Settings → General → Pull Requests で Allow auto-mergeを有効にする。既存のmerge commit方式を維持する。Settings → Secrets and variables → Actions → Variablesで `DEPENDABOT_AUTO_MERGE_ENABLED=true` を設定する。対象PRで `gh pr merge --auto --merge --match-head-commit` が実行され、必須チェック成功後にマージされることを確認する。

| 必須チェック | 発行元 |
| --- | --- |
| Quality Gate Result | GitHub Actions |
| Analyze JavaScript/TypeScript | GitHub Actions（CodeQL） |
| Dependabot Auto-merge Policy | GitHub Actions |

Quality GateとCodeQLの名前は統合CIの実行結果で確認済み。Policyの名前と3チェックの発行元はGitHub UIで登録前に確認する。実効Rulesetsの取得APIでもPR必須、strict required checks、上記3チェックの存在を確認してからマージを依頼する。APIによる確認はBypassや発行元の監査を代替しない。

参考: [Rulesetsの作成](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)、[Auto-merge設定](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-auto-merge-for-pull-requests-in-your-repository)、[gh pr merge](https://cli.github.com/manual/gh_pr_merge)。

## 停止・例外対応

- 変数をfalseにし、必要に応じAllow auto-mergeも無効化する。既にAuto-mergeが設定されたPRはGitHub UIで個別に解除する。変数だけでは既存の予約は解除されない。
- メタデータの不足・権限エラー・Rulesetsの欠落はログを確認し、原因修正後に再実行する。必須チェックやコミット検証を無効化して通過させない。
- Auto-merge設定時にHEADを照合するが、設定後の更新を恒久的に固定するものではない。新HEADの必須チェックと最新base条件を実環境で確認する。PR更新と解除処理には競合の余地があるため、未検証の状態で有効化しない。
