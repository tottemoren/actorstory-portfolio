# メモAPI

共通仕様は[api-list.md](../api-list.md)を参照。全API認証必須。すべてJWTから判定したログインユーザー自身のメモのみを対象とする。

---

## GET /api/memos

自分のメモ一覧を、更新日時の降順で取得する（[Memo画面](../../02-screen-design/specifications/Memo.md)・[Home画面](../../02-screen-design/specifications/Home.md)で使用）。

### レスポンス（成功時 200）

```json
[
  {
    "id": 1,
    "title": "アイデアメモ",
    "content": "ここに本文",
    "writingDirection": "horizontal",
    "theme": { "id": 3, "code": "CHARACTER", "name": "キャラ設定" },
    "createdAt": "2026-08-18T10:00:00",
    "updatedAt": "2026-08-18T10:00:00"
  }
]
```

---

## POST /api/memos

メモを新規作成する。

### リクエスト

```json
{
  "title": "string（必須）",
  "content": "string",
  "writingDirection": "horizontal または vertical（必須）",
  "themeId": "number（省くか null なら「なし」）"
}
```

`theme` は付いているテーマ（2026-12-12）。「なし」なら `null`。`code` があるものは決まった7つで、画面の名前はフロントの文字の辞書で `code` から決める。`code` が `null` のものは利用者が足したテーマで、`name` をそのまま出す（[memo-themes.md](memo-themes.md)）。

### レスポンス（成功時 201）

作成されたメモを返す（`GET`のレスポンスと同じ形式）。

### エラー

| ステータス | ケース |
|---|---|
| 400 | `title`未入力、または`writingDirection`が不正な値 |
| 404 | `themeId` が他人のテーマ・無いテーマ |

---

## PUT /api/memos/{id}

メモを更新する。

### リクエスト

`POST`と同じボディ形式。

### エラー

| ステータス | ケース |
|---|---|
| 400 | バリデーションエラー |
| 403 | 自分以外のメモを更新しようとした |
| 404 | 指定したメモが存在しない |

---

## GET /api/memos/{id}/usage

消す前の確認に出す「このアイデア帳を並べている白紙ボード」（2026-12-11）。消すと、ボードからつながりだけが外れる（設計ルール F3）。

```json
{ "boards": [{ "id": 5, "title": "星の手紙" }] }
```

他人のアイデア帳・無いアイデア帳は `404`。

---

## DELETE /api/memos/{id}

メモを削除する。白紙ボードに並べていた場合は、そのつながりだけが外れる（F3）。

### エラー

| ステータス | ケース |
|---|---|
| 403 | 自分以外のメモを削除しようとした |
| 404 | 指定したメモが存在しない |

---

## 備考

- 設計した当時は、メモAPIが汎用のコントローラーに実装され、`user_id`による絞り込みも無かった（全ユーザーのメモが見えていた）。2026-10-27 に `MemoController` → `MemoService` の構成にし、JWTから取得した利用者で必ず絞り込むようにした（設計ルール B1・B2）。

---

## 作成情報

| 項目 | 内容 |
|------|------|
| 工程名 | API設計 |
| 最終更新日 | 2026-12-12 |
| 更新者 | Ren Nakamoto |
