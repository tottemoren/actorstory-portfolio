# ユーザーAPI

共通仕様は[api-list.md](../api-list.md)を参照。全API認証必須。

---

## GET /api/users/me

JWTから判定した、ログイン中ユーザー自身の情報を取得する。

### レスポンス（成功時 200）

```json
{
  "id": 1,
  "username": "mika",
  "role": "USER",
  "profileImageUrl": "/uploads/profile-images/xxxx.png"
}
```

### エラー

| ステータス | ケース |
|---|---|
| 401 | JWTが無効・期限切れ |
| 404 | JWTの利用者がもういない |

---

## POST /api/users/me/profile-image

JWTから判定した、ログイン中ユーザー自身のプロフィール画像をアップロードする。`multipart/form-data`で送信する。差し替えたら、古い画像のファイルは消す（[設計ルール](../../03-system-design/design-rules.md) B8・F4）。

### リクエスト

| 項目 | 内容 |
|---|---|
| Content-Type | `multipart/form-data` |
| パート名 `file` | 画像ファイル（最大5MB。現行の`spring.servlet.multipart.max-file-size`設定を踏襲） |

### レスポンス（成功時 200）

```json
{
  "id": 1,
  "username": "mika",
  "role": "USER",
  "profileImageUrl": "/uploads/profile-images/user-1-xxxxxxxx.png"
}
```

### エラー

| ステータス | ケース |
|---|---|
| 400 | ファイルが選択されていない（`FILE_REQUIRED`）。PNG・JPEG・WebP ではない（`UNSUPPORTED_IMAGE_TYPE`。ファイルの中身で確かめる。[設計ルール 6章](../../03-system-design/design-rules.md#6-画像)） |
| 401 | JWTが無効・期限切れ |
| 404 | JWTの利用者がもういない（ファイルは保存しない） |
| 413 | 5MB を超えた（`FILE_TOO_LARGE`） |
| 500 | 保存処理に失敗した |

---

## 備考

- 以前は`GET /api/users/{id}`・`POST /api/users/{id}/profile-image`で任意のユーザーIDを指定でき、ログインせずに他人の情報を取得し、画像を上げられたため、2026-11-01 に`/api/users/me`に変更した（住所にIDを入れる形はもう無い）。
- プロフィール画像の保存先は現状ローカルディスクのままとする（S3移行は[tech-stack.md](../../03-system-design/tech-stack.md)で保留事項として記載済み）。

---

## 作成情報

| 項目 | 内容 |
|------|------|
| 工程名 | API設計 |
| 最終更新日 | 2026-11-01 |
| 更新者 | Ren Nakamoto |
