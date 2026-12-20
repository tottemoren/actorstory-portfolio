# 漫画API

共通仕様は[api-list.md](../api-list.md)を参照。全API認証必須。持ち主は親をたどって判定し、他人のデータ・存在しないデータは 404（設計ルール B3・B4・H8）。[CreateManga画面](../../02-screen-design/specifications/CreateManga.md)に対応する。データの形は[設計ルール 9章](../../03-system-design/design-rules.md#9-漫画のデータ)。

**保存の単位**：変更のあった見開きごとに `PUT /api/manga-spreads/{spreadId}/items` を呼ぶ。一部の見開きの保存に失敗したときは、成功した見開きは保存され、失敗した見開きは画面で「保存していない」状態のまま残す。

---

## GET /api/mangas

自分の漫画の一覧を、更新が新しい順に取得する。

### レスポンス（成功時 200）

```json
{
  "items": [
    { "id": 1, "title": "無題の漫画", "boardId": 3, "updatedAt": "2026-11-09T09:00:00Z" }
  ]
}
```

---

## POST /api/mangas

漫画を作る。1話目と、空の見開き（2ページ）も一緒に作る。漫画は白紙ボードを1つ使い、ボードにはストーリーが1つ以上入っている（設計ルール M14）。

### リクエスト

ストーリーから作る（そのストーリー1つが入ったボードも一緒に作る。ボードの名前はストーリーのタイトル）：

```json
{ "title": "無題の漫画", "storyId": 10 }
```

今あるボードから作る（漫画一覧の「今あるボードから」。ボードにストーリーが1つ以上入っていること）：

```json
{ "title": "無題の漫画", "boardId": 3 }
```

`title` を省くと「無題の漫画」になる。`storyId` と `boardId` は、どちらか一方だけを必ず送る。

### レスポンス（成功時 201）

`GET /api/mangas/{id}` と同じ形。

### エラー

| ステータス | ケース |
|---|---|
| 400 | `title` が長すぎる、`storyId` と `boardId` が両方ある・どちらも無い |
| 404 | `storyId` のストーリー・`boardId` のボードが無い、または他人のもの |
| 409 | `boardId` のボードにストーリーが1つも入っていない（`BOARD_NEEDS_STORY`。設計ルール M14） |

---

## GET /api/mangas/{id}

漫画の全体（話・見開き・ページ・配置）を取得する。見開きは順番に並ぶ。

### レスポンス（成功時 200）

```json
{
  "id": 1,
  "title": "無題の漫画",
  "updatedAt": "2026-11-09T09:00:00Z",
  "board": {
    "id": 3,
    "title": "海辺の約束",
    "stories": [ { "id": 10, "title": "海辺の約束", "writingDirection": "VERTICAL" } ]
  },
  "episodes": [
    {
      "id": 7,
      "spreads": [
        {
          "id": 20,
          "pages": [
            {
              "id": 31,
              "items": [
                {
                  "id": 100, "type": "FRAME",
                  "x": 100.0, "y": 100.0, "width": 400.0, "height": 300.0, "zIndex": 1,
                  "children": [
                    { "id": 101, "type": "IMAGE", "materialId": 22, "x": 0.0, "y": 0.0, "width": 400.0, "height": 500.0, "zIndex": 1 }
                  ]
                },
                {
                  "id": 102, "type": "BALLOON", "text": "行こう", "writingDirection": "VERTICAL",
                  "x": 300.0, "y": 80.0, "width": 120.0, "height": 200.0, "zIndex": 2
                }
              ]
            },
            { "id": 32, "items": [] }
          ]
        }
      ]
    }
  ]
}
```

DB では行が平らに並ぶが、API ではコマ枠の中の素材を `children` に入れて返す。座標は仮の原稿用紙（幅1000 × 高さ1414）の上の値（M7）。`board` は、ヘッダーに使っているストーリーを出すための要約（ボードの中身の全部は、段階2b のボードの API で取る）。

---

## PUT /api/mangas/{id}

タイトルを変える。使うボードを替える（`boardId`）のは、段階3以降に反応を見て足す（2026-12-11 に利用者と決めた）。

### リクエスト

```json
{ "title": "新しいタイトル" }
```

### レスポンス（成功時 200）

`GET /api/mangas` の1件と同じ形。

---

## DELETE /api/mangas/{id}

漫画を、話・見開き・ページ・配置ごと消す。使っていたボードは消さずに残す（ほかの漫画でも使えるため）。成功時は 204。

---

## POST /api/manga-episodes/{episodeId}/spreads

話の最後に、空の見開き（2ページ）を追加する。複製は、これで追加してから `PUT .../items` で中身を保存する。

### レスポンス（成功時 201）

```json
{ "id": 21, "pages": [ { "id": 33, "items": [] }, { "id": 34, "items": [] } ] }
```

### エラー

| ステータス | ケース |
|---|---|
| 400 | 1話の見開きの上限（100）を超える（`SPREAD_LIMIT_EXCEEDED`） |
| 404 | 話が無い、または他人の話 |

---

## PUT /api/manga-episodes/{episodeId}/spread-order

見開きを並び替える。組は崩さず、組ごと動かす（M9）。

### リクエスト

```json
{ "spreadIds": [21, 20] }
```

### レスポンス（成功時 200）

並び替えた後の話（`GET /api/mangas/{id}` の `episodes` の1件と同じ形）を返す。

### エラー

| ステータス | ケース |
|---|---|
| 400 | `spreadIds` が、その話の見開きと過不足なく一致しない（`SPREAD_ORDER_MISMATCH`） |
| 404 | 話が無い、または他人の話 |

---

## PUT /api/manga-spreads/{spreadId}/items

見開きの配置を、まるごと置き換える（配置の ID は変わる）。

### リクエスト

```json
{
  "pages": [
    {
      "pageId": 31,
      "items": [
        {
          "type": "FRAME", "x": 100.0, "y": 100.0, "width": 400.0, "height": 300.0, "zIndex": 1,
          "children": [
            { "type": "IMAGE", "materialId": 22, "x": 0.0, "y": 0.0, "width": 400.0, "height": 500.0, "zIndex": 1 }
          ]
        }
      ]
    },
    { "pageId": 32, "items": [] }
  ]
}
```

### レスポンス（成功時 200）

```json
{ "id": 20, "pages": [ { "id": 31, "items": [] }, { "id": 32, "items": [] } ] }
```

（`GET /api/mangas/{id}` の見開き1件と同じ形で、保存後の配置を返す。）

### エラー

| ステータス | ケース |
|---|---|
| 400 | 種類ごとの必須の項目が無い・幅や高さが0以下・吹き出しの文字が1000文字を超える（`VALIDATION_FAILED`）、コマ枠の中にコマ枠がある（`NESTED_FRAME`）、配置の上限（200。コマ枠の中の素材・吹き出しも数える）を超える（`ITEM_LIMIT_EXCEEDED`）、`pageId` がこの見開きのページと一致しない（`PAGE_MISMATCH`） |
| 404 | 見開き、`materialId` の素材が無い、または配置できない（他人の素材） |

---

## DELETE /api/manga-spreads/{spreadId}

見開きを、ページ・配置ごと消す。成功時は 204。

### エラー

| ステータス | ケース |
|---|---|
| 400 | 話に見開きが1つしか無い（`LAST_SPREAD`） |
| 404 | 見開きが無い、または他人の見開き |

---

## 備考

- **実装の状況**（2026-11-12）：6-1〜6-9 はすべてできた。`POST /api/mangas` の `boardId` は 2026-12-11 に足した。上限（見開き100・配置200）は `application.properties` の `app.manga.*` で変えられる（設計ルールの原則7）
- `children` を持てるのはコマ枠だけで、中に入れられるのは素材と吹き出し（M3。吹き出しは 2026-11-18 から）。吹き出しの文字は空でもよい（置いてから書くため）。位置（`x`・`y`）はマイナスも許す（ページからはみ出してよい。M8）。種類に関係の無い項目（コマ枠に送られた文字など）は保存しない
- 古い漫画作成画面の配置の API（`GET`・`PUT /api/stories/{storyId}/manga-panels`）は、新しい画面を本番に出した後、本番の DB のバックアップを取ってから、`manga_panels` の表と一緒に消した（2026-11-25。V8。設計ルール H9・G3）
- 見開きの書き出し（PNG）はブラウザの中で完結するため、対応する API は無い
- 素材を消したときの配置の扱いは [materials.md](materials.md) を参照
- 白紙ボードの API は [boards.md](boards.md)（2026-12-11）。漫画が使っているボードの最後のストーリーは外せない（`409`。設計ルール F3 の例外）
- ストーリーを消すときの扱いは [stories.md](stories.md) を参照

---

## 作成情報

| 項目 | 内容 |
|------|------|
| 工程名 | API設計 |
| 最終更新日 | 2026-11-25 |
| 更新者 | Ren Nakamoto |
