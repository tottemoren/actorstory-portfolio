# API一覧

04-databaseのテーブル設計・03-system-designの認証方針（JWT）をもとに設計したAPI一覧。各APIの詳細（リクエスト/レスポンス/エラー）は[specifications/](specifications/)を参照。

---

## 共通仕様

| 項目 | 内容 |
|---|---|
| ベースパス | `/api` に統一する（2026-11-06 に統一した） |
| 認証 | ログイン・登録を除く全APIで`Authorization: Bearer <JWTトークン>`ヘッダーを必須とする |
| データの持ち主の判定 | URLやリクエストボディの`userId`をそのまま信用せず、JWTから取得した「自分のID」を正として扱う。他人のデータは`404`（無い）として返す（設計ルール B1〜B3） |
| 成功時レスポンス | 対象のリソースをそのままJSONで返す（一覧は配列） |
| エラー時レスポンス | `{ "message": "エラー内容" }`形式で統一し、意味に応じたHTTPステータスコードを返す（`400`不正なリクエスト、`401`未認証、`403`権限なし、`404`存在しない（他人のデータも）、`409`競合、`429`試行回数の超過、`500`サーバーエラー）。ログイン・登録だけは、今も文字で返す（[auth.md](specifications/auth.md)） |
| 一覧取得のページング | v1ではページングを行わず全件返却する（データ量が増えた場合は別途追加を検討） |

---

## 1. 認証（auth）

| No | メソッド | パス | 概要 | 認証 | 詳細 |
|---|---|---|---|---|---|
| 1-1 | POST | `/api/auth/register` | ユーザー登録（招待コード確認は開発段階限定） | 不要 | [auth.md](specifications/auth.md) |
| 1-2 | POST | `/api/auth/login` | ログイン。成功時にJWTを発行する | 不要 | [auth.md](specifications/auth.md) |

## 2. ユーザー（users）

| No | メソッド | パス | 概要 | 認証 | 詳細 |
|---|---|---|---|---|---|
| 2-1 | GET | `/api/users/me` | ログイン中ユーザーの情報を取得する | 必要 | [users.md](specifications/users.md) |
| 2-2 | POST | `/api/users/me/profile-image` | プロフィール画像をアップロードする | 必要 | [users.md](specifications/users.md) |

## 3. メモ（memos）

| No | メソッド | パス | 概要 | 認証 | 詳細 |
|---|---|---|---|---|---|
| 3-1 | GET | `/api/memos` | 自分のメモ一覧を取得する | 必要 | [memos.md](specifications/memos.md) |
| 3-2 | POST | `/api/memos` | メモを新規作成する | 必要 | [memos.md](specifications/memos.md) |
| 3-3 | PUT | `/api/memos/{id}` | メモを更新する | 必要 | [memos.md](specifications/memos.md) |
| 3-4 | DELETE | `/api/memos/{id}` | メモを削除する | 必要 | [memos.md](specifications/memos.md) |
| 3-5 | GET | `/api/memos/{id}/usage` | アイデア帳を並べている白紙ボードを取得する（消す前の確認） | 必要 | [memos.md](specifications/memos.md) |
| 3-6 | GET | `/api/memo-themes` | 選べるテーマ（決まった7つと自分のテーマ）と、それぞれを付けているアイデア帳の数を取得する | 必要 | [memo-themes.md](specifications/memo-themes.md) |
| 3-7 | POST | `/api/memo-themes` | 自分のテーマを足す | 必要 | [memo-themes.md](specifications/memo-themes.md) |
| 3-8 | PUT | `/api/memo-themes/{id}` | 自分のテーマの名前を直す | 必要 | [memo-themes.md](specifications/memo-themes.md) |
| 3-9 | DELETE | `/api/memo-themes/{id}` | 自分のテーマを消す（付けていたアイデア帳は「なし」に戻る） | 必要 | [memo-themes.md](specifications/memo-themes.md) |

## 4. ストーリー・ジャンル（stories）

| No | メソッド | パス | 概要 | 認証 | 詳細 |
|---|---|---|---|---|---|
| 4-1 | GET | `/api/genres/suggestions` | 入力中のジャンルの候補（3人以上が使っている名前と、自分が使った名前）を取得する | 必要 | [stories.md](specifications/stories.md) |
| 4-2 | GET | `/api/stories` | 自分のストーリー一覧を取得する | 必要 | [stories.md](specifications/stories.md) |
| 4-3 | POST | `/api/stories` | ストーリーを新規作成する（ジャンルの紐付けを含む） | 必要 | [stories.md](specifications/stories.md) |
| 4-4 | GET | `/api/stories/{id}/usage` | ストーリーを使っている漫画と、並べている白紙ボードを取得する（消す前の確認） | 必要 | [stories.md](specifications/stories.md) |
| 4-5 | PUT | `/api/stories/{id}` | ストーリーを更新する | 必要 | [stories.md](specifications/stories.md) |
| 4-6 | DELETE | `/api/stories/{id}` | ストーリーを削除する | 必要 | [stories.md](specifications/stories.md) |

## 5. セリフ（dialogues）

| No | メソッド | パス | 概要 | 認証 | 詳細 |
|---|---|---|---|---|---|
| 5-1 | GET | `/api/stories/{storyId}/dialogues` | ストーリーの台本（セリフ一覧）を取得する | 必要 | [dialogues.md](specifications/dialogues.md) |
| 5-2 | POST | `/api/stories/{storyId}/dialogues` | セリフを追加する | 必要 | [dialogues.md](specifications/dialogues.md) |
| 5-3 | PUT | `/api/stories/{storyId}/dialogues` | ストーリーのセリフを、まとめて置き換える | 必要 | [dialogues.md](specifications/dialogues.md) |

## 6. 漫画（manga）

| No | メソッド | パス | 概要 | 認証 | 詳細 |
|---|---|---|---|---|---|
| 6-1 | GET | `/api/mangas` | 自分の漫画の一覧を取得する | 必要 | [manga.md](specifications/manga.md) |
| 6-2 | POST | `/api/mangas` | 漫画を作る（ストーリーかボードを必ず指定。1話目と空の見開きも作る） | 必要 | [manga.md](specifications/manga.md) |
| 6-3 | GET | `/api/mangas/{id}` | 漫画の全体を取得する | 必要 | [manga.md](specifications/manga.md) |
| 6-4 | PUT | `/api/mangas/{id}` | タイトルを変える | 必要 | [manga.md](specifications/manga.md) |
| 6-5 | DELETE | `/api/mangas/{id}` | 漫画を消す | 必要 | [manga.md](specifications/manga.md) |
| 6-6 | POST | `/api/manga-episodes/{episodeId}/spreads` | 見開きを追加する | 必要 | [manga.md](specifications/manga.md) |
| 6-7 | PUT | `/api/manga-episodes/{episodeId}/spread-order` | 見開きを並び替える | 必要 | [manga.md](specifications/manga.md) |
| 6-8 | PUT | `/api/manga-spreads/{spreadId}/items` | 見開きの配置を保存する | 必要 | [manga.md](specifications/manga.md) |
| 6-9 | DELETE | `/api/manga-spreads/{spreadId}` | 見開きを消す | 必要 | [manga.md](specifications/manga.md) |

## 6.5 白紙ボード（boards）

| No | メソッド | パス | 概要 | 認証 | 詳細 |
|---|---|---|---|---|---|
| 6.5-1 | GET | `/api/boards` | 自分のボードの一覧を取得する | 必要 | [boards.md](specifications/boards.md) |
| 6.5-2 | GET | `/api/boards/{id}` | ボードの中身（流れのストーリーと、両側の枠のアイデア帳）を取得する | 必要 | [boards.md](specifications/boards.md) |
| 6.5-3 | PUT | `/api/boards/{id}` | 名前・構想・向き（横長・縦長）を変える | 必要 | [boards.md](specifications/boards.md) |
| 6.5-4 | PUT | `/api/boards/{id}/items` | 流れのストーリーと、両側の枠に置いたアイデア帳を、まとめて置き換える（つなげる・置く・外す・並び替え） | 必要 | [boards.md](specifications/boards.md) |

## 7. イラスト素材フォルダ・素材（materials）

| No | メソッド | パス | 概要 | 認証 | 詳細 |
|---|---|---|---|---|---|
| 7-1 | GET | `/api/folders` | 自分のフォルダ一覧を取得する | 必要 | [materials.md](specifications/materials.md) |
| 7-2 | POST | `/api/folders` | フォルダを作成する | 必要 | [materials.md](specifications/materials.md) |
| 7-3 | DELETE | `/api/folders/{id}` | フォルダを、中の素材ごと削除する | 必要 | [materials.md](specifications/materials.md) |
| 7-3b | PUT | `/api/folders/{id}/icon` | フォルダのアイコンにする絵を選ぶ | 必要 | [materials.md](specifications/materials.md) |
| 7-3c | GET | `/api/folders/{id}/usage` | フォルダの中の素材の数と、それらを置いている漫画の数を取得する（消す前の確認） | 必要 | [materials.md](specifications/materials.md) |
| 7-4 | GET | `/api/folders/{folderId}/materials` | フォルダ内の素材一覧を取得する | 必要 | [materials.md](specifications/materials.md) |
| 7-4b | POST | `/api/folders/{folderId}/materials` | 素材の画像をアップロードする（今の実装。S3 に移すと 7-5・7-6 に置き換わる） | 必要 | [materials.md](specifications/materials.md) |
| 7-5 | POST | `/api/materials/upload-url` | 素材アップロード用のS3署名付きURLを発行する（**未実装**。S3 へ移す段階4で作る） | 必要 | [materials.md](specifications/materials.md) |
| 7-6 | POST | `/api/materials` | アップロード完了を通知し、素材メタデータを登録する（**未実装**。段階4） | 必要 | [materials.md](specifications/materials.md) |
| 7-7 | DELETE | `/api/materials/{id}` | 素材を削除する | 必要 | [materials.md](specifications/materials.md) |
| 7-8 | GET | `/api/materials/{id}/usage` | 素材を置いている漫画の数を取得する（消す前の確認） | 必要 | [materials.md](specifications/materials.md) |
| 7-9 | PUT | `/api/materials/{id}/folder` | 素材を自分の別のフォルダへ移す | 必要 | [materials.md](specifications/materials.md) |

---

## 現行実装との主な差分

| 現行実装 | 目標設計 | 理由 |
|---|---|---|
| すべての API が `/api` の下にある（2026-11-06。ログイン・登録は `/api/auth/...`。古い `/login`・`/api/users/register` は、認証の必須化と一緒に消した） | 目標どおり | エンドポイントの一貫性 |
| メモAPIは `MemoController` → `MemoService` → `MemoRepository` の構成（2026-10-27。それまでは汎用のコントローラーに直書きだった） | 目標どおり | 03-system-designのアーキテクチャ方針との整合 |
| 一覧の API は、合言葉から決めた自分のデータだけを返す（段階1。それまでは `GET /stories` が全ユーザーのストーリーを返していた） | 目標どおり | 他人のデータが見えてしまう問題の解消 |
| 素材の画像は、バックエンドが受け取って EC2 のディスクに保存する（7-4b） | S3 の署名付き URL で直接上げる（7-5・7-6） | 段階4で移す |
| ログイン・登録の返事とエラーは、文字で返す | 共通の形（JSON） | 画面がその文をそのまま出しているため、今は変えていない（[auth.md](specifications/auth.md)） |
| 合言葉（JWT）を必須にした（2026-11-06）。合言葉なしで使えるのは、ログイン・登録・画像の配信・起動の確認だけ | 目標どおり | 03-system-designの認証方針（設計ルール A2） |

---

## 作成情報

| 項目 | 内容 |
|------|------|
| 工程名 | API設計 |
| 最終更新日 | 2026-12-16 |
| 更新者 | Ren Nakamoto |
