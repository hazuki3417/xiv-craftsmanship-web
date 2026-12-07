# ドキュメント目次

現在の仕様・設計・手順を正本とする。変更経緯はGit・PRに記録し、現行文書に作業履歴を蓄積しない。

| 分類 | 文書と責務 |
| --- | --- |
| 要求 | [製品要求](product-requirements.md)：目的・機能・ユースケース・制約 |
| 計算・受入 | [BOM仕様](bom-calculation-spec.md)：数量・分類・集計・受入条件 |
| 通信契約 | [OpenAPI](../schemas/openapi.json)、[分類属性契約](api-item-attributes-contract.md) |
| UI | [画面設計](ui-design/README.md)：計画・調達・製作 |
| 構造 | [アーキテクチャ](ui-design/frontend-architecture-proposal.md)、[プロジェクト構造](project-structure.md) |
| 判断理由 | [ADR](decisions/README.md)：設計の根拠・重要な代替案 |
| 開発 | [開発ガイド](development-guide.md)、[命名規則](naming-conventions.md)、[AI開発ガイド](ai-development-guide.md) |
| 品質保証 | [CI・テスト戦略](frontend-ci.md)、[VRT/Interaction](../tests/vrt/README.md) |
| 実行環境 | [モック](mock-api.md)、[結合テスト](integration-testing.md)、[イメージ公開・デプロイ](deployment.md) |
| 課題 | [未決定事項](open-questions.md) |

要求の変更は要求・仕様を更新し、設計の変更は該当設計と必要なADRを更新する。テストの責務と実行条件はCI・結合テストガイドに集約する。同じ情報を複数文書で独立に定義しない。
