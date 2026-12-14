# Dependabot の条件付き自動マージ

GitHub公式の [Automating Dependabot with GitHub Actions](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/automating-dependabot-with-github-actions) を基準とする。DependabotがPRを作成し、公式Action `dependabot/fetch-metadata` が更新情報を取得する。Workflowは対象のPRでGitHub標準のAuto-mergeを有効化するだけとし、品質検査の待機・マージはGitHubに任せる。

## 対象

develop向け、同一リポジトリ、Dependabot作成、draftでないnpm PRを対象とする。公式メタデータの全更新が1.x以上の安定版パッチ更新である場合のみ自動マージを有効化する。グループの全更新情報が取得できない場合、0.x、プレリリース、マイナー・メジャー、Docker、GitHub Actionsは手動マージとする。独自のmanifest/lockfile解析、commit status、承認コメントは使用しない。公式メタデータは依存更新情報であり、lockfile内の全変更を独自監査するものではない。

## 設定と検証

1. PRをマージする前に公式Actionのリリースと出力仕様を確認し、利用するタグに対応する完全なコミットSHAへ固定する。現在のv2指定は検証用であり、稼働時の固定を前提とする。
2. Settings → Rules → Rulesets でdevelop向けの既存RulesetにPR必須、最新ブランチ必須、Quality Gate Result、Analyze JavaScript/TypeScript、Dependabot Auto-merge Policy の必須チェックを追加する。GitHub上の実際のチェック名と発行元を確認する。削除/force-push禁止は維持し、bypassを設けない。mainは変更しない。
3. Settings → General で Allow auto-merge を有効にする。merge commitを許可する。WorkflowのGITHUB_TOKENに必要な権限を付与できることを確認する。
4. `DEPENDABOT_AUTO_MERGE_ENABLED` を未設定のまま、既存Dependabot PRでメタデータ取得・対象外判定を確認する。PR #92/#93/#94の更新・rebaseはこの検証段階まで行わない。新規の安定版パッチPRで正例も確認する。
5. 必須チェックと実PRの検証後に Settings → Secrets and variables → Actions → Variables で `DEPENDABOT_AUTO_MERGE_ENABLED=true` を設定する。対象PRで `gh pr merge --auto --merge` が実行される。実際のマージはGitHubが必須チェック成功後に実施する。
6. 更新種別の混在を減らすため、既存PRの検証後にDependabotのnpmグループをpatch/minor/majorに分割する。

必須のDependabot Auto-merge Policyは通常PRでも成功する（処理なし）。対象外Dependabot PRでは以前のAuto-mergeが有効なら解除してから成功するため、通常の手動マージが可能となる。メタデータ取得失敗はWorkflow失敗となり、再実行が必要。新しいheadのチェックが必須であること、古いheadに対するマージが発生しないことを実環境で確認する。PRコードのcheckout・実行は行わない。

停止時は変数をfalseにし、既にAuto-mergeが有効なPRはGitHub UIで個別に解除する。リリースとデプロイは既存の手動運用を維持する。
