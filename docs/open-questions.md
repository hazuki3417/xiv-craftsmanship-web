# 未決定事項・確認事項

現在の仕様・設計判断は[製品要求](./product-requirements.md)、[BOM仕様](./bom-calculation-spec.md)、[ADR](./decisions/README.md)を参照する。

- サービス提供用デプロイ環境：既存IaC/ECRの適合性、公開経路、実行時設定、運用・ロールバックの設計と実環境検証。
- データセットの更新・収録範囲：スクレイピング元を正本とし、抽出・変換・分類・API契約の整合性を検証する。全レシピの完全性は保証しない。
- APIクライアントの統一： [Issue #49](https://github.com/hazuki3417/xiv-craftsmanship-web/issues/49) でFetch・SWRを比較し、Orval生成コードと現行OpenAPIの整合性、TanStack Query・Axiosの依存関係を整理する。
- 実データの複数中間レシピ変更と永続化、参照データ変更・障害を伴う復元については下位テストを優先しており、実環境での追加検証の必要性を個別に判断する。

対応範囲外の利用者要求は[調達ユースケース](./ui-design/procurement-use-cases.md)・[製作ユースケース](./ui-design/crafting-use-cases.md)を参照する。対象外であることは未実装の必須課題を意味しない。
