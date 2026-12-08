# フロントエンドアーキテクチャ

実際のディレクトリ構造は[プロジェクト構造](../project-structure.md)、機能契約は[製品要求](../product-requirements.md)・[BOM仕様](../bom-calculation-spec.md)を正本とする。

## 設計原則・依存方向

- Domainは純粋なTypeScript。React、Mantine、HTTP DTO、ブラウザAPI、図形ノードに依存しない。
- Applicationは計画と進捗の状態遷移・保存復元の調停を担当する。HTTPやlocalStorageの具体実装に直接依存せず、関数を注入する。
- InfrastructureはAPI取得・DTO検証・ストレージの具体実装を担当する。
- Featuresは画面・ユースケース固有のUI。WorkspaceがApplicationとInfrastructureを組み合わせ、3画面に共有状態と操作を渡す。
- UIは非ドメインの共通部品のみ。ドメイン知識はfeaturesに置く。
- 技術分類だけでディレクトリを増やさず、意味のある責務境界で分離する。

```text
app → features/workspace → application → domain
                 │             ↑
                 ├→ infrastructure → domain
                 ├→ 各画面feature → domain
                 └→ ui
```

## 状態の所有権

| 状態 | 所有者 | 永続化 |
| --- | --- | --- |
| 登録済みrecipeId・希望数量・中間素材選択 | Application | する |
| 調達済みitemId集合・製作済みrecipeId集合・計画版 | Application | する |
| editor（none/preview/registered）とプレビューの操作状態 | Application | する |
| API参照データ | Workspaceの参照キャッシュ | しない |
| BOM・素材集計・製作工程・進捗件数 | Domain・projectionの派生値 | しない |
| 検索・フィルター・ソート・画面切替・スクロール・開閉 | Features | しない |

計画の確定変更と両進捗の全解除はreducerの単一状態遷移で行う。後追いのeffectによる解除は、保存とUIの不整合を生むため採用しない。無効入力、同値変更、重複登録、プレビュー操作、閲覧条件変更では解除しない。進捗トグルは現在の有効な素材・レシピ集合に属するIDに限る。

## API・BOM・表示境界

- OpenAPIの正本は[schemas/openapi.json](../../schemas/openapi.json)。Orval生成Fetchクライアントと通信型をInfrastructureで利用する。Next.jsの共通Route Handlerは同一オリジンの `/api` プレフィックスを除いたOpenAPIパスを実行時API_URLへキャッシュなしで転送する。DTOは実行時に検証しドメイン型へ変換する。自動再取得・リトライは導入しない。
- モックは明示的な開発モードでのみ有効。実APIの欠落・不整合をfixtureや推測値で補わない。
- BOMは登録製品ごと、各経路で切り上げてから素材をitemId、製作作業をrecipeIdで集計する。詳細はBOM仕様と[製作画面](./crafting.md)。
- BOM表示ツリーは計算結果から生成する。開閉・表示順・UIノードが数量計算の入力や正本にならない。
- 調達・製作のprojectionは登録済み計画全体の計算が成立した場合だけ集計を提供する。未登録プレビューや計算不能な部分結果を含めない。
- 各一覧は集計結果と進捗を受け取り、全件基準の進捗件数を算出してから検索・絞り込み・安定した複合ソートを適用する。

## 永続化・復元

計画、editor、両進捗集合、planRevisionを1つのバージョン付きスナップショットとしてlocalStorageへ保存する。通常モードとモックのキーは分離する。schemaVersion 2を使用し、version 1は製作済み集合を空として読み込む。保存キーは維持する。

- 保存はdispatchAndPersistで調停し、書き込み失敗時は変更を確定せずエラーを表示する。
- 復元は保存形式、数量、選択キー、参照レシピとBOMを検証する。復元完了前の空初期状態で保存を上書きしない。
- 正常な参照データで再構築不能が確定した登録だけ除外する。一時的なAPI失敗、未知の保存形式・破損、読み込み失敗では復元を停止し元データを保持する。
- 復元成功時は検証済み状態を導入し、通常の編集actionを再生しない。登録除外で計画が変化した場合は旧進捗を流用しない。
- 複数タブ間のリアルタイム同期・競合解決、別端末同期は保証対象外。

## 画面接続

Workspaceが共通の計画状態を所有し、Stepperで計画・調達・製作を切り替える。各画面をマウントしたまま非表示にすることで、検索・選択・表示条件・スクロールを維持する。再読み込みで一時表示条件を初期化し、保存した操作状態のみ復元する。

参照：[設計判断](../decisions/README.md)、[開発ガイド](../development-guide.md)、[CI・テスト](../frontend-ci.md)。
