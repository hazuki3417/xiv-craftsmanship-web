# Dependabot 条件付き自動マージ運用

Issue #95。初期対象は develop 宛ての同一リポジトリ npm Dependabot PR で、依存解決結果を含めた安定版のパッチ更新のみ。リリース、main、Docker、GitHub Actions、Terraform、Go、マイナー/メジャー、0.x、プレリリース、パッケージ追加削除、想定外ファイル/メタデータ変更は自動マージしない。セキュリティ更新にも例外的な品質検査省略を設けない。

## 信頼境界と判定

pull_request_target では対象PRのheadをcheckoutしない。baseの信頼済みスクリプトのみ実行し、GitHub APIで正確なbase/head SHAのpackage.jsonとpackage-lock.jsonをデータとして取得する。npmインストールやPRコードの実行は行わない。read-only inspectと書込みapplyをJob単位で分離する。API失敗、判定不能、古いbase/head、予期しない変更は自動マージしない。version、registry、integrity、依存集合、lockメタデータを保守的に比較するため、パッチでも手動対象となる場合がある。

## ローカル検証

```sh
bash scripts/ci/test-dependabot-policy.sh
bash scripts/ci/test-dependabot-integration.sh
# GitHub APIを読むだけ（gh認証が必要）
bash scripts/ci/inspect-dependabot-pr.sh hazuki3417/xiv-craftsmanship-web 93
```

## 段階的な有効化（初期状態は無効）

1. Quality Gateと本Workflowをdevelopへ反映し、GitHub Actions上でWorkflow Validation、Quality Gate Result、CodeQLの成功を確認する。
2. Automation / Dependabot Policy のworkflow_dispatchをdevelopから実行し、PR番号を指定して読み取り専用で判定を確認する。既存PRのRebaseは検証段階まで行わない。
3. Repository Variablesに DEPENDABOT_POLICY_ENABLED=true を設定。DEPENDABOT_AUTO_MERGE_ENABLEDは未設定/falseのまま。PRの更新で ci/dependabot-policy を発行することを確認する。通常PRは成功、対象外Dependabot PRは失敗となる。
4. Settings → Rules → Rulesets でdevelopの既存RulesetにPR必須、厳密な最新化、必須チェック Quality Gate Result / Analyze JavaScript/TypeScript / ci/dependabot-policy を登録する。実際のチェック名と発行元を確認し、GitHub Actions由来のチェックに限定する。削除/force-push禁止は維持し、bypassを設けない。mainの設定は変更しない。
5. Settings → General で Allow auto-merge / merge commits を有効にする。必要な権限・PR作成制限は現実のGitHub UIで確認する。最後に DEPENDABOT_AUTO_MERGE_ENABLED=true を設定する。Workflowはこれらの設定・必須チェックをAPIで確認してからnative auto-mergeを依頼する。
6. 既存PRのRebase・対象外のままであることを確認する。正例は安定版パッチのみの実PRで確認する。npmのgroupsはpatch/minor/majorに分割するが、既存グループPRの再作成に影響し得るため既存PR検証後に別途変更する。

## 手動マージ・承認

対象外Dependabot PRは自動マージせず、所有者が実際の差分・品質結果を確認する。必須ポリシーチェックを解除するのではなく、正確な現在のhead SHAを指定してPRにコメントする。

```text
/dependabot approve <40桁head SHA>
```

所有者のコメントのみ受け付け、head不一致なら拒否。残存auto-mergeを無効化した後に当該headのポリシーstatusだけを成功にする。Quality GateとCodeQLは引き続き必須で、最終マージは手動。次のheadは再評価する。通常の人間PRには追加承認を要求しない。workflow_dispatchは変数の値に関係なく読み取り専用。

## 停止・注意

DEPENDABOT_AUTO_MERGE_ENABLEDをfalseにして新規の有効化を停止し、既にnative auto-mergeが有効なPRはGitHub UIで個別に解除する。必要な場合のみpolicy変数をfalseにする（必須チェックが新規headに出なくなるためRulesetとの整合が必要）。自動マージを止めるために品質チェックを迂回しない。

実GitHub上のAPI権限、commit statusのRuleset認識、gh CLIのnative auto-merge、head更新時の負例は有効化前に実地検証が必要。ローカルのghモックはこれらのサービス動作を保証しない。
