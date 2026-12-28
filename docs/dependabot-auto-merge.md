# Dependabot の条件付き自動マージ

[GitHub公式の自動化手順](https://docs.github.com/ja/code-security/tutorials/secure-your-dependencies/automate-dependabot-with-actions)に従い、公式Action `dependabot/fetch-metadata` で更新内容を取得する。対象PRにGitHub標準のAuto-mergeを設定し、必須チェックの完了待ちとマージはGitHubに任せる。リリースとデプロイは既存の手動運用を維持する。

## 検証方針

OSS内部の品質保証は提供側が担当する。利用側は既存の公開インターフェースを用いて期待する振る舞いが維持されることを確認する。npmはアプリケーションの検査、Dockerはビルド・起動・疑似バックエンドへの通信、GitHub Actionsは既存Workflowの検証結果を利用する。Dependabotの自動マージのために品質検査・結合テスト・リリース・デプロイの起動条件を追加・変更しない。Dockerの検査はQuality Gate配下のContainer Validationで実行される。結合テストは既存の手動運用を維持する。

Quality Gateは検査した範囲での品質を保証する。PRで実行されない手動Workflowや実際のWeb/API/DB間の疎通は、既存の手動リリース・結合テストで確認する。すべての互換性やOSS内部の安全性を保証するものではない。

## 対象

develop向け、同一リポジトリ、Dependabot作成、draftでないPRを対象とする。グループ内の全依存関係と全変更ファイルが条件を満たし、既存の必須チェックが成功した場合にのみ自動マージする。

| エコシステム | 自動マージ対象 | 手動マージ対象 |
| --- | --- | --- |
| npm | 1.0.0以上の安定版Patch・Minor | Major、0.x、プレリリース |
| Docker | 同一イメージ・同一タグのdigest更新、同一メジャー・同一種類のタグでのPatch・Minor | Major、配布元・種類の変更、判定不能 |
| GitHub Actions | 1.0.0以上の安定版Patch・Minor | Major、0.x、プレリリース、自動マージ判定自体の更新 |

共通して、既知の直接依存関係、メンテナー変更指標なし、単一エコシステムのPRとする。間接依存、判定不能、ダウングレード、対象外のファイル変更は手動マージとする。セキュリティ更新も同じ条件で判定し、検査の省略や例外的な自動マージは行わない。アラート検索は有効化しない。メンテナー変更指標はパッケージ所有者の独立した監査ではない。

- npm: ルートの `package.json` / `package-lock.json` の修正に限定する。更新前後の実バージョンとメタデータの更新種別を照合する。
- Docker: 現在使用する公式 `node` イメージに限定し、`docker/xiv-craftsmanship-web/Dockerfile` のbuilder・runnerの2つのFROM参照のみが変わることを確認する。両ステージでタグと完全なdigestが一致し、変更前後でNode.jsのメジャーとAlpineの種類が変わらないことを要求する。同一タグはdigestの変更を許可する。バージョン付きタグの変更は両方が同じ桁数の数値バージョン（例: 26.1.2-alpine）で、MinorまたはPatchが増加する場合のみ許可する。fetch-metadataがdigest変更をMajorと分類する場合があるため、Dockerの更新種別は実差分から判定する。
- GitHub Actions: `uses:` のAction名を維持した完全なSHAの更新に限定する。Actionが利用されるWorkflowやComposite Action以外の変更を除外する。新しいActionを追加したり、入力や権限を変えたりするPRは手動とする。通常の品質判定・リリース用Actionも同じ条件で扱う。自動マージの判定に使用する `dependabot/fetch-metadata` や `dependabot-policy.yml` 自身を変更するPRは手動とし、更新された判定Actionを実行する前に除外する。

### グループ設定と更新時期

通常のバージョン更新は、同じエコシステムで同じ判断が必要な更新をまとめる。自動マージ候補のPatch・Minorを統合し、それ以外の更新もエコシステム単位でまとめる。依存関係ごとのPRを減らし、同じファイルの変更による競合やCIの再実行を減らす。

| エコシステム | グループ | 更新内容 |
| --- | --- | --- |
| npm | `npm-pre-v1` | 現在0.x系の依存関係（`oxc-parser`、`@joshwooding/vite-plugin-react-docgen-typescript`） |
| npm | `npm-compatible` | Patch・Minor（`npm-pre-v1` に該当しない更新） |
| npm | `npm-review` | 上記に該当しない更新（Major等） |
| GitHub Actions | `github-actions-compatible` | Patch・Minor（`dependabot/fetch-metadata` を除く） |
| GitHub Actions | `github-actions-review` | 上記に該当しない更新（Major、`dependabot/fetch-metadata` 等） |
| Docker | `docker-images` | 既存のイメージ更新グループ |

複数のグループの条件に該当する更新は、先に定義されたグループへ割り当てられる想定で設定する。全件に一致するreviewグループは最後に定義する。`npm-pre-v1` は `npm-compatible` より先に定義する。Dependabotのグループは現在のバージョンを条件に指定できないため、`package.json` の0.x系の依存関係名（overridesを含む）を列挙する。依存関係の追加や1.0.0以上への移行時はこの一覧を見直す。各グループの `applies-to: version-updates` はセキュリティ更新の設定ではない。セキュリティ更新設定は変更しない。

グループ名で自動マージの可否は決まらない。実際のメタデータと変更ファイルを判定し、対象外の更新が1件でも含まれる場合はグループ全体を手動マージとする。

更新確認は次の曜日・時刻に実行されるよう設定する。時刻は日本時間とし、開始時刻を分散することでCIが同時に実行される可能性を減らす。

| 曜日・時刻 | エコシステム |
| --- | --- |
| 月曜日 09:30 | GitHub Actions |
| 平日（月〜金）12:00 | npm |
| 金曜日 10:30 | Docker |

スケジュールはエコシステム単位の設定であり、npmの手動レビュー対象も平日に確認される。スケジュールはグループの作成順序や正確な開始時刻、前のPRのマージ完了を保証しない。PR上限は各エコシステム5件を維持する。手動マージ待ちのPRが新しい更新を妨げないよう、上限を1件にはしない。

compatibleとreviewの両方が作成された場合、自動マージ対象のPRを先にマージし、reviewを最新のdevelopに更新した上で確認する。競合時は `@dependabot rebase` で更新を依頼する。グループ変更後は既存PRが閉じられたり再作成されたりする場合があるため、新しいPRの内容と実行結果を通常運用の中で確認する。グループ設定の変更だけを理由として、実証済みの自動マージ経路の検証を繰り返さない。

参考: [Dependabotの設定オプション](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference)。

### メタデータ・権限

[fetch-metadata v3.1.0](https://github.com/dependabot/fetch-metadata/releases/tag/v3.1.0) を完全なSHA `25dd0e34f4fe68f24cc83900b1fe3fe149efef98` で固定する。[公式出力仕様](https://github.com/dependabot/fetch-metadata/blob/v3.1.0/action.yml) の `updated-dependencies-json` を使用し、配列内の `prevVersion`、`newVersion`、`updateType` 等を全件判定する。集約 `update-type` は判定不能な項目を除いて最大の更新種別を返すため、単独では使用しない。コミット検証は無効化しない。公式メタデータは依存更新情報であり、lockfile内の全変更を独自監査するものではない。

ワークフローは `pull_request` で実行し、PRに必須チェックを紐づける。変更ファイルはPR APIから取得し、ページ数にかかわらず取得件数とPRの変更ファイル数を照合する。判定処理 `scripts/ci/dependabot-policy.jq` はベースコミットSHAを指定して取得する。PRのコードはcheckout・実行しない。GITHUB_TOKENの `contents: write`、`pull-requests: write` はこのジョブに限定し、リポジトリのデフォルト権限は変更しない。自動承認、PAT、独自commit statusは使用しない。[Dependabot起点のActionsの権限と制約](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-on-actions)を参照する。実PRで書き込み権限が得られることを確認し、403の場合は有効化せず構成を再検討する。

## 実行フロー

```mermaid
flowchart TD
    A[develop向けPR] --> B{Dependabot / 同一repo}
    B -->|No| C[Policyチェック成功・手動マージ]
    B -->|Yes| D[変更ファイル確認・公式メタデータ取得・全依存判定]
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

## ポリシーの回帰テスト

Bashとjqが利用できる環境で `bash scripts/ci/test-dependabot-policy.sh` を実行する。各エコシステムの対象・対象外の判定を検証する。OSS本体のテストではなく、当リポジトリの自動マージ条件のテストである。ポリシーファイルや回帰テストを変更した際は、上記のコマンドで判定結果を確認する。既存のQuality Gateの検査内容と必須チェックは変更しない。

## 設定・段階的な導入

1. ワークフローをdevelopへ手動でマージする。変数 `DEPENDABOT_AUTO_MERGE_ENABLED` は未設定またはfalse、Allow auto-mergeは無効のままにする。
2. Settings → Rules → Rulesetsでdevelop向けの既存RulesetをActiveにし、PR必須、承認数0、最新base必須、下記の必須ステータスチェックを追加する。既存の削除・force-push禁止は維持し、Bypassを追加しない。従来のブランチ保護も確認する。mainは変更しない。
3. 更新後のポリシーとグループ設定をマージした後、Dependabotの更新確認を実行する。安定版npm patch/minor、Actions patch/minor、Docker digest更新が対象となり、Major・0.x・判定不能な更新が対象外となることを確認する。実PRまたは回帰テストで各条件の判定を確認する。変数未設定またはfalseのままなのでAuto-mergeは設定されない。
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
