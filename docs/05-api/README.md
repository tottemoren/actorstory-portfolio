# API設計

> 02-screen-design（画面設計）・03-system-design（システム設計）・04-database（DB設計）の内容を、実際のエンドポイントとして定義する工程。
> ここでの成果物は、06-test（テスト）およびバックエンド実装のインプットとなる。

---

## 1. フォルダ構成

| パス | 内容 |
|---|---|
| [README.md](README.md) | このファイル。05フォルダ全体の概要 |
| [api-list.md](api-list.md) | API一覧（今ある45本のエンドポイントと、S3 へ移すときに足す2本。共通仕様、現行実装との差分） |
| [specifications/](specifications/) | API詳細（リクエスト・レスポンス・エラーをAPIグループごとに記載） |

---

## 2. サマリー

設計した当時（2026-08）の実装（`RebuildJava`の各Controller）を確認したところ、エンドポイントのパスが不統一（`/api`が付くものと付かないものが混在）、認証・認可が存在しない、他人のデータを閲覧・改ざんできてしまう等の課題があった。これらを踏まえ、次の方針でAPIを再設計した。

| 論点 | 設計した当時 | 方針 | 今（2026-12-16） |
|---|---|---|---|
| パスの一貫性 | `/login`, `/stories`, `/dialogues`など`/api`が無いものが混在 | `/api/**`に統一 | 済み（2026-11-06） |
| 認証 | 認証の仕組みが無い（`permitAll`） | 03-system-designの方針通りJWTを必須化 | 済み（2026-11-06） |
| データの持ち主判定 | `userId`をリクエストパラメータで受け取り、そのまま信用している | JWTから取得した自分のIDを正とし、他人のデータは`404`（無い）として返す（設計ルール B3。存在するかどうかも分からないようにするため。当初は`403`の案だった） | 済み（段階1） |
| メモAPIの実装場所 | 汎用コントローラーに直書きされ、Service層を経由しない | `MemoController` → `MemoService`のレイヤー構成に統一 | 済み（2026-10-27） |
| エラー時のレスポンス形式 | 文字列だったりJSONだったりバラバラ | `{ "message": "..." }`形式に統一 | ログイン・登録以外は済み。ログイン・登録は今も文字で返す（[auth.md](specifications/auth.md)） |

APIグループは02-screen-designの画面、04-databaseのテーブルとおおよそ対応している。

| APIグループ | 対応画面 | 対応する主なテーブル |
|---|---|---|
| [認証](specifications/auth.md) | Login, Register | `users` |
| [ユーザー](specifications/users.md) | Home等（ヘッダーのアカウント情報） | `users` |
| [メモ](specifications/memos.md) | Memo | `memos` |
| [アイデア帳のテーマ](specifications/memo-themes.md) | Memo | `memo_themes` |
| [ストーリー・ジャンル](specifications/stories.md) | StoryCreate | `stories`, `genres`, `story_genres` |
| [セリフ](specifications/dialogues.md) | StoryCreate | `dialogues` |
| [漫画](specifications/manga.md) | MangaList, CreateManga | `mangas`, `manga_episodes`, `manga_spreads`, `manga_pages`, `manga_items`, `boards`, `board_stories` |
| [白紙ボード](specifications/boards.md) | MangaList, CreateManga | `boards`, `board_stories`, `board_memos` |
| [イラスト素材フォルダ・素材](specifications/materials.md) | Material, CreateManga | `folders`, `materials` |

---

## 3. 申し送り事項

- トークンの有効期限は24時間、リフレッシュトークンは作らない（[auth.md 備考](specifications/auth.md)参照。2026-12-16 に「未確定」から直した）。
- ジャンルは、初期データを入れない。利用者が入力した名前を、その場で `genres` に足す（表記ゆれはまとめる。2026-11-30 に決め、2026-12-09 に作った。[stories.md](specifications/stories.md)参照）。
- フォルダを消すと、中の素材も一緒に消す（2026-12-01 に利用者と決めた。[materials.md](specifications/materials.md)参照）。
- `folder_shares`（フォルダ共有）に対応するAPIは作らない（v1 の範囲外。表も今の DB には無い）。
- 見本データ（REQ-010）は、専用の API を持たない。登録（`POST /api/auth/register`）の後に、サーバーの中で入れる（[auth.md](specifications/auth.md)）。
- 設定画面・アカウント情報編集画面に対応するAPIは、画面が段階5のため本ドキュメントには含めていない（プロフィール画像の変更だけは `POST /api/users/me/profile-image` がある）。

---

## 作成情報

| 項目 | 内容 |
|------|------|
| 工程名 | API設計 |
| 最終更新日 | 2026-12-16 |
| 更新者 | Ren Nakamoto |
