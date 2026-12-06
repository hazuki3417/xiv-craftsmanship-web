# アイテム分類属性のAPI I/F契約（2026-12-03合意）

> **状態：I/F仕様確定、DB・APIの実装は保留。** 既存APIはこの追加項目をまだ返さない。フロントエンド設計の前提とし、サーバー側実装は後続PRで行う。

## 対象

既存の `GET /recipe/{recipeId}` レスポンスにある、再帰的な `Recipe.materials[]` の各 `Material` へ **`isCraftable: boolean` と `isCrystal: boolean` を必須追加**する。

```ts
type Material = {
  itemId: string;
  itemName: string;
  quantity: number;
  type: "material" | "crystal"; // 既存フィールド：レシピ中での使用区分
  recipes: Recipe[];            // 既存フィールド：当該アイテムを生成する候補レシピ
  isCraftable: boolean;         // 新規必須：DB収録レシピで製作可能
  isCrystal: boolean;           // 新規必須：製作コストのクリスタル
};

type Recipe = {
  recipeId: string;
  itemId: string;
  job: string;
  itemName: string; // 完成品・中間素材の表示と保存復元に必須
  craftLevel: number; // 製作レベル
  pieces: number;
  materials: Material[];
};
```

- `isCraftable`：DB `items.is_craftable` に保持された値。データセット全取り込み後に `recipes.item_id` の存在から算出する。
- `isCrystal`：DB `items.is_crystal` に保持された値。全取り込み後に `item_tree.type='crystal'` の子 `item_id` の存在から算出する。
- `type` は既存互換性のため残す。**レシピ中の使用区分**を示し、アイテム固有の分類とは区別する。
- `category: 'intermediate' | 'leaf' | 'crystal'` のような表示分類値はAPIに追加しない（A案採用）。
- `isCraftable`・`isCrystal` は **optional / nullable にしない**。欠落や型不正は判定不能であり、フロントエンドは旧形式のレスポンスを補完して正常扱いしない。
- ネストした中間素材の `materials[]` にも同一契約を再帰的に適用する。
- 検索用 `GET /craft` やルート `Recipe` に分類フラグは追加しない。製作画面と保存復元で必要なため、`Recipe.itemName` と `Recipe.craftLevel` はルート・ネストとも必須とする（2026-12-06 I/F具体化）。

## 整合性条件

| 条件 | API/Webの扱い |
| --- | --- |
| `type='crystal'` かつ `isCrystal=true, isCraftable=false`、候補0件 | クリスタルとして正常 |
| `type='material'` かつ `isCrystal=false, isCraftable=false`、候補0件 | 末端素材として正常 |
| `type='material'` かつ `isCrystal=false, isCraftable=true`、候補1件以上 | 中間素材として正常 |
| `type` と `isCrystal` が矛盾 | データ不整合 |
| `isCrystal=true, isCraftable=true` | データ不整合 |
| `isCraftable=true` なのに候補0件、または `isCraftable=false` なのに候補あり | データ不整合 |
| API通信失敗、属性欠落、型不正 | 取得エラー・判定不能 |

矛盾した枝を末端素材へ読み替えず、不完全なBOM・数量集計を正常確定しない。既存の登録／ブラウザ保存は取得失敗・不整合を理由に破壊しない。API取得失敗には手動再試行を提供する。データ不整合は通信失敗と区別する。

## フロントエンド先行作業と実装の保留

- UI設計・BOMのテスト・将来の実装用fixtureでは、**このI/Fに準拠したテストデータ**を使える。
- 本番APIの欠落項目を `recipes.length` や既存 `type` から埋める移行用の推測ロジックは設けない。モックと実データの接続境界を分離する。
- DB・APIの実装／移行は**後回し**とする。2026-12-06より先行して[OpenAPI契約](../schemas/openapi.json)をリポジトリに保持し、OrvalでクライアントとMSWモックを生成できる構成にする。バックエンドはこの契約に合わせる。
- フロントエンドを実装する場合も、現行APIがI/Fに未対応の間は実データでの新分類BOMを完成済みとは判定しない。

## 関連

- [機能要件](./product-requirements.md)
- [BOM計算仕様](./bom-calculation-spec.md)
- [アイテム分類ADR](./decisions/missing-intermediate-recipe.md)
- [UI設計Draft PR #23](https://github.com/hazuki3417/xiv-craftsmanship-web/pull/23)
