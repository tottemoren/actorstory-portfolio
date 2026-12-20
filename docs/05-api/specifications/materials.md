# イラスト素材フォルダ・素材API

共通仕様は[api-list.md](../api-list.md)を参照。全API認証必須。フォルダ・素材はJWTから判定したログインユーザー自身の所有物のみを対象とする。[素材画面](../../02-screen-design/specifications/Material.md)と[漫画作成画面](../../02-screen-design/specifications/CreateManga.md)で使用する。

---

## GET /api/folders

自分のフォルダ一覧を、作った順（古い順）で取得する。一覧は `items` で包んで返す（設計ルール H6）。

### レスポンス（成功時 200）

```json
{ "items": [
  { "id": 3, "name": "主人公", "iconMaterialId": 22, "createdAt": "2026-08-18T10:00:00Z", "updatedAt": "2026-08-18T10:00:00Z" }
] }
```

`iconMaterialId` はアイコンにする絵（素材の ID）。選んでいなければ `null` で、画面はフォルダの最初の素材をアイコンにする（[要件定義 REQ-009](../../01-requirements/README.md)）。

---

## POST /api/folders

フォルダを作成する。

### リクエスト

```json
{ "name": "string（必須）" }
```

---

## PUT /api/folders/{id}/icon

フォルダのアイコンにする絵を選ぶ。選べるのは、そのフォルダの中の自分の素材だけ。アイコンにした素材を消すと、`iconMaterialId` は `null` に戻る（DB の外部キーで、`ON DELETE SET NULL`）。

### リクエスト

```json
{ "materialId": 22 }
```

### レスポンス（成功時 200）

変更したフォルダ（`GET /api/folders` の1件と同じ形）。

### エラー

| ステータス | ケース |
|---|---|
| 400 | `materialId` が無い。自分の別のフォルダの素材（`code`：`MATERIAL_NOT_IN_FOLDER`） |
| 404 | フォルダ・素材が存在しない。自分以外のフォルダ・素材も 404（設計ルール B3） |

---

## GET /api/folders/{id}/usage

フォルダの中の素材の数と、それらを置いている漫画の数を返す。[素材画面](../../02-screen-design/specifications/Material.md)で、フォルダを消す前の確認に出す。

### レスポンス（成功時 200）

```json
{ "materialCount": 5, "mangaCount": 2 }
```

### エラー

| ステータス | ケース |
|---|---|
| 404 | 存在しない。自分以外のフォルダも 404（設計ルール B3） |

---

## DELETE /api/folders/{id}

フォルダを、**中の素材ごと**削除する（2026-12-01 に利用者と決めた。それまでは、中に素材があると `409`（`FOLDER_NOT_EMPTY`）で消せなかった）。素材の画像のファイルも消す（設計ルール F4）。素材を置いた漫画からは、その配置だけが消える（[設計ルール M5](../../03-system-design/design-rules.md#9-漫画のデータ)）。画面では、消す前に `GET /api/folders/{id}/usage` の数を知らせる。

### エラー

| ステータス | ケース |
|---|---|
| 404 | 存在しない。自分以外のフォルダも 404（設計ルール B3） |

---

## GET /api/folders/{folderId}/materials

フォルダ内の素材一覧を取得する。[TopicChoice画面](../../02-screen-design/specifications/TopicChoice.md)でフォルダをクリックした際のプレビュー表示、および[CreateManga画面](../../02-screen-design/specifications/CreateManga.md)の素材一覧で使用する。

### レスポンス（成功時 200）

```json
[
  {
    "id": 22,
    "folderId": 3,
    "fileName": "yonagi_smile.png",
    "url": "https://xxxx.cloudfront.net/materials/xxxx.png",
    "contentType": "image/png",
    "uploadedAt": "2026-08-18T10:00:00"
  }
]
```

> `url`はS3に保存された画像をCloudFront経由で参照するためのURL（[system-architecture.md](../../03-system-design/system-architecture/system-architecture.md)参照）。DB上は`storage_key`のみ保持し、APIレスポンスとして返す際にURLへ変換する。

---

## POST /api/materials/upload-url（未実装。段階4）

イラスト素材のアップロードを開始する。S3への署名付きURL（presigned URL）を発行する（[system-architecture.md 3章](../../03-system-design/system-architecture/system-architecture.md#3-イラスト素材アップロードのシーケンス本番目標構成における想定)のシーケンス参照）。

### リクエスト

```json
{
  "folderId": 3,
  "fileName": "yonagi_smile.png",
  "contentType": "image/png"
}
```

### レスポンス（成功時 200）

```json
{
  "uploadUrl": "https://xxxx.s3.amazonaws.com/...(署名付きURL)",
  "storageKey": "materials/3/xxxxxxxx.png"
}
```

フロントエンドは`uploadUrl`に対して画像ファイルを直接`PUT`する。

---

## POST /api/materials（未実装。段階4）

S3への直接アップロード完了後、素材のメタデータを登録する。

### リクエスト

```json
{
  "folderId": 3,
  "fileName": "yonagi_smile.png",
  "storageKey": "materials/3/xxxxxxxx.png",
  "contentType": "image/png"
}
```

### レスポンス（成功時 201）

作成された素材を返す（`GET /api/folders/{folderId}/materials`のレスポンスと同じ形式）。

### エラー

| ステータス | ケース |
|---|---|
| 400 | `storageKey`に対応するS3オブジェクトが存在しない |
| 404 | 自分以外のフォルダに登録しようとした（設計ルール B3） |

---

## GET /api/materials/{id}/usage

この素材を置いている漫画の数を返す。[素材画面](../../02-screen-design/specifications/Material.md)で、素材を消す前の確認に出す（設計ルール M5）。同じ漫画の中に何度置いていても、1つと数える。

### レスポンス（成功時 200）

```json
{ "mangaCount": 2 }
```

### エラー

| ステータス | ケース |
|---|---|
| 404 | 存在しない。自分以外の素材も 404（設計ルール B3） |

---

## PUT /api/materials/{id}/folder

素材を、自分の別のフォルダへ移す。[素材画面](../../02-screen-design/specifications/Material.md)で、素材をフォルダのカードへドラッグしたときに使う（2026-12-01）。移した素材を返す（形は素材の一覧の1件と同じ）。

- 漫画に置いた配置はそのまま残る（配置は素材の ID でつながっているため）
- 画像のファイルは動かさず、`url` も変わらない（元のフォルダの置き場所に残る。元のフォルダを消しても、移した素材のファイルは消えない）
- 移す素材が元のフォルダのアイコンだったら、元のフォルダの `iconMaterialId` は `null` に戻る（画面は最初の素材を出す）。移した先のアイコンは変わらない
- 同じフォルダを指したときは、何も変えずに素材を返す

### リクエスト

```json
{ "folderId": 3 }
```

### レスポンス（成功時 200）

```json
{ "id": 10, "folderId": 3, "fileName": "正面.png", "url": "/uploads/materials/1/xxxx.png", "createdAt": "2026-12-01T00:00:00Z" }
```

### エラー

| ステータス | ケース |
|---|---|
| 400 | `folderId` が無い（項目のエラーは `REQUIRED`） |
| 404 | 素材・移す先のフォルダが存在しない。自分以外の素材・フォルダも 404（設計ルール B3） |

---

## DELETE /api/materials/{id}

素材を削除する。この素材を配置している漫画があるときは、画面で消す前に「この素材は ◯ 個の漫画で使われています」と知らせる。消すと、その配置だけが消え、コマ枠・吹き出し・ほかの素材は動かない（[設計ルール M5](../../03-system-design/design-rules.md#9-漫画のデータ)）。

### エラー

| ステータス | ケース |
|---|---|
| 404 | 存在しない。自分以外の素材も 404（設計ルール B3） |

---

## 備考

- **今の実装（v1。S3 へ移すまで）**：アップロードは `POST /api/folders/{folderId}/materials` に multipart/form-data（キー `file`）で画像を送り、サーバーのディスクに保存する。作った素材を `201` で返す。空のファイルは `400`（`code`：`FILE_REQUIRED`）、PNG・JPEG・WebP 以外は `400`（`UNSUPPORTED_IMAGE_TYPE`。ファイルの中身で確かめる。[設計ルール 6章](../../03-system-design/design-rules.md#6-画像)）、5MB を超えたら `413`（`FILE_TOO_LARGE`）、自分以外のフォルダは `404`。下の3ステップ（署名付きURL）は、画像を S3 に移すとき（段階4）に入れる。素材の一覧も `items` で包んで返す
- 素材は、フォルダとは別に自分の持ち主を持つ（設計ルール B4・E1）

- アップロードは「①`/api/materials/upload-url`で署名付きURLを取得 → ②ブラウザからS3へ直接PUT → ③`/api/materials`で完了通知」という3ステップ構成（presigned URL方式）。バックエンド（ECS）を経由せず大容量ファイルでもサーバー負荷を抑えられる（[system-design.md 3章](../../03-system-design/system-design.md#3-イラスト素材のアップロード保存設計)参照）。
- `folder_shares`（フォルダ共有）に対応するAPIは作らない（v1 の範囲外。表も今の DB には無い。04-database README参照）。
- `visibility`は常に`"PRIVATE"`で登録・返却する。v1では値を選択するUI・公開範囲を変更するAPIは提供しない。

---

## 作成情報

| 項目 | 内容 |
|------|------|
| 工程名 | API設計 |
| 最終更新日 | 2026-12-16 |
| 更新者 | Ren Nakamoto |
