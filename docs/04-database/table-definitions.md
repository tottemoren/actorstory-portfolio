# テーブル定義書

01〜03の内容を踏まえたDB設計。ER図は[er-diagram.md](er-diagram/er-diagram.md)を参照。

---

## 0. 命名規則・共通ルール

| 項目 | 規則 |
|---|---|
| テーブル名 | 複数形・snake_case（例: `stories`, `manga_items`） |
| カラム名 | snake_case |
| 主キー | 全テーブル共通で`id BIGINT AUTO_INCREMENT`（中間テーブルを除く） |
| 外部キー | 参照先テーブルの単数形 + `_id`（例: `stories`を参照する場合`story_id`） |
| 日時カラム | `created_at` / `updated_at`を全テーブルに付与する（中間テーブル・共有テーブルは`created_at`のみ） |
| 文字コード | `utf8mb4` / `utf8mb4_0900_ai_ci`（現行DBに合わせる） |
| ストレージエンジン | InnoDB |

---

## 1. users（ユーザー）

| 物理名 | 型 | PK | FK | NOT NULL | 説明 |
|---|---|---|---|---|---|
| id | BIGINT | ○ | | ○ | |
| username | VARCHAR(255) | | | ○ | ログインID。UNIQUE制約あり |
| email | VARCHAR(255) | | | | メールアドレス（小文字にそろえて保存）。UNIQUE制約あり。メールアドレスを登録に足す前の利用者は NULL |
| password | VARCHAR(255) | | | ○ | BCryptハッシュ化済みパスワード |
| role | VARCHAR(255) | | | ○ | 例: `USER`。将来`ADMIN`等の追加を想定 |
| profile_image_url | VARCHAR(255) | | | | プロフィール画像URL。未設定時はNULL |

今の DB の `users` には `created_at` / `updated_at` が無い（0章の共通ルールの例外。足すかは、判断が要るものとして残している）。

---

## 2. memos（メモ）

| 物理名 | 型 | PK | FK | NOT NULL | 説明 |
|---|---|---|---|---|---|
| id | BIGINT | ○ | | ○ | |
| user_id | BIGINT | | users.id | ○ | 所有ユーザー |
| title | VARCHAR(255) | | | ○ | メモのタイトル |
| content | TEXT | | | | 本文 |
| writing_direction | VARCHAR(20) | | | ○ | `horizontal`（横書き）/ `vertical`（縦書き） |
| visibility | VARCHAR(20) | | | ○ | 公開範囲。`PRIVATE`固定で運用（V2） |
| theme_id | BIGINT | | memo_themes.id | | テーマ。NULL は「なし」。テーマを消すと NULL に戻る（`ON DELETE SET NULL`。F3）。2026-12-12（V12）に追加 |
| created_at | DATETIME | | | ○ | |
| updated_at | DATETIME | | | ○ | |

現行実装からの変更：テーブル名を`memo`→`memos`に変更。`user_id`（所有者の紐付け。現行は存在せず全ユーザーで共有されてしまっている）、`title`、`writing_direction`、`created_at`、`updated_at`を追加。`text`カラムは`content`にリネーム。

### 2.1 memo_themes（アイデア帳のテーマ）

| 物理名 | 型 | PK | FK | NOT NULL | 説明 |
|---|---|---|---|---|---|
| id | BIGINT | ○ | | ○ | |
| user_id | BIGINT | | users.id | | 利用者が足したテーマの持ち主。決まった7つは NULL。利用者を消すと、その人のテーマも消える |
| code | VARCHAR(20) | | | | 決まった7つの種類（`WORLD` 世界観・`DIALOGUE` セリフ・`CHARACTER` キャラ設定・`IDEA` アイデア・`REFERENCE` 資料・`PROGRESS` 進捗・`PLOT` プロット）。UNIQUE。利用者が足したものは NULL。画面の名前はフロントの文字の辞書で code から決める |
| name | VARCHAR(20) | | | ○ | テーマの名前（全角・半角と空白を整えたもの。20文字まで）。決まった7つにも日本語の名前を入れ、同じ名前を足せないように比べるのに使う |
| normalized_name | VARCHAR(40) | | | ○ | 表記ゆれをまとめた名前（ジャンルと同じまとめ方。`utf8mb4_bin`）。（`user_id`, `normalized_name`）で UNIQUE |
| created_at | DATETIME | | | ○ | |
| updated_at | DATETIME | | | ○ | |

2026-12-12（V12）に新設。決まった7つは V12 で入れる。1つのアイデア帳に1つだけ付ける（「なし」も選べる）。利用者が足せるのは1人30個まで、同じ名前（決まった7つの名前も含む）は足せない（Service で確かめる）。テーマは作品ではなく名札なので、`visibility` は持たない（ジャンルと同じ）。

---

## 3. stories（ストーリー）

| 物理名 | 型 | PK | FK | NOT NULL | 説明 |
|---|---|---|---|---|---|
| id | BIGINT | ○ | | ○ | |
| user_id | BIGINT | | users.id | ○ | 所有ユーザー |
| title | VARCHAR(255) | | | ○ | |
| summary | TEXT | | | | あらすじ |
| writing_direction | VARCHAR(20) | | | ○ | `VERTICAL`（縦書き。既定）/ `HORIZONTAL`（横書き）。漫画作成画面で吹き出しを足すときの最初の書き方 |
| visibility | VARCHAR(20) | | | ○ | 公開範囲。`PRIVATE`固定で運用（v1では公開機能自体を提供しない） |
| created_at | DATETIME | | | ○ | |
| updated_at | DATETIME | | | ○ | |

現行実装からの変更：`genre`カラムを廃止し、`genres` / `story_genres`で正規化（2026-12-09。V10。`writing_direction` も同じときに追加）。`user_id`にFK制約を追加。`visibility`・`updated_at`を追加。

---

## 4. genres（ジャンルマスタ）

| 物理名 | 型 | PK | FK | NOT NULL | 説明 |
|---|---|---|---|---|---|
| id | BIGINT | ○ | | ○ | |
| name | VARCHAR(50) | | | ○ | 画面に出すジャンル名（最初に登録されたときの書き方） |
| normalized_name | VARCHAR(50) | | | ○ | 表記ゆれ（全角・半角、ひらがな・カタカナ、英字の大文字・小文字、空白）をまとめた名前。UNIQUE制約あり（比べ方は文字のまま：`utf8mb4_bin`）。まとめ方はアプリ（`GenreNames`）で決める |
| created_at | DATETIME | | | ○ | |

2026-12-09（V10）に新設。利用者が自由入力したジャンルを、その都度足す（全員で1つの表。持ち主は持たない）。入力中の候補には「3人以上が使っている名前」と「自分が使った名前」だけを出す（[stories.md](../05-api/specifications/stories.md)）。

---

## 5. story_genres（ストーリー×ジャンル 中間テーブル）

| 物理名 | 型 | PK | FK | NOT NULL | 説明 |
|---|---|---|---|---|---|
| story_id | BIGINT | ○ | stories.id | ○ | |
| genre_id | BIGINT | ○ | genres.id | ○ | |
| order_no | INT | | | ○ | 入力した順 |
| created_at | DATETIME | | | ○ | |

複合主キー（`story_id`, `genre_id`）。1ストーリーあたり最大3件までという制約は、DBのCHECK制約ではなくアプリケーション（Service層）でのバリデーションとして実装する。

---

## 6. 漫画（mangas・manga_episodes・manga_spreads・manga_pages）

[設計ルール 9章](../03-system-design/design-rules.md#9-漫画のデータ)の形（漫画 → 話 → 見開きの組 → ページ → 配置）。

### 6.1 mangas（漫画）

| 物理名 | 型 | PK | FK | NOT NULL | 説明 |
|---|---|---|---|---|---|
| id | BIGINT | ○ | | ○ | |
| user_id | BIGINT | | users.id | ○ | 持ち主 |
| board_id | BIGINT | | boards.id | ○ | 使う白紙ボード（設計ルール M14）。漫画が使っているボードは消せない（F3 の例外。判定は Service で行い、外部キーは「ボードを消すと消える」。利用者を消すときに、その人の物を全部消せるようにするため） |
| title | VARCHAR(255) | | | ○ | 最初は「無題の漫画」 |
| visibility | VARCHAR(20) | | | ○ | 見せる範囲。最初の値は `PRIVATE` |
| created_at | DATETIME | | | ○ | |
| updated_at | DATETIME | | | ○ | |

見比べるストーリー・アイデア帳は、漫画ではなく白紙ボード（[12章](#12-白紙ボードboardsboard_storiesboard_memos)）に並べる。

### 6.2 manga_episodes（話）

| 物理名 | 型 | PK | FK | NOT NULL | 説明 |
|---|---|---|---|---|---|
| id | BIGINT | ○ | | ○ | |
| manga_id | BIGINT | | mangas.id | ○ | 所属する漫画。漫画を消すと消える |
| order_no | INT | | | ○ | 漫画の中の順番 |
| created_at | DATETIME | | | ○ | |
| updated_at | DATETIME | | | ○ | |

段階2a の画面では1話だけを使う（漫画を作ると1話目ができる）。

### 6.3 manga_spreads（見開きの組）

| 物理名 | 型 | PK | FK | NOT NULL | 説明 |
|---|---|---|---|---|---|
| id | BIGINT | ○ | | ○ | |
| episode_id | BIGINT | | manga_episodes.id | ○ | 所属する話。話を消すと消える |
| created_at | DATETIME | | | ○ | |
| updated_at | DATETIME | | | ○ | |

見開きの順番は、含まれるページの `order_no` から決まる。

### 6.4 manga_pages（ページ）

| 物理名 | 型 | PK | FK | NOT NULL | 説明 |
|---|---|---|---|---|---|
| id | BIGINT | ○ | | ○ | |
| episode_id | BIGINT | | manga_episodes.id | ○ | 所属する話。話を消すと消える |
| spread_id | BIGINT | | manga_spreads.id | | 見開きの組。組を消すと消える。段階2a ではすべてのページが組を持つ |
| order_no | INT | | | ○ | 話の中の順番（読者に見せるページ番号は保存しない。設計ルール M10） |
| created_at | DATETIME | | | ○ | |
| updated_at | DATETIME | | | ○ | |

`order_no` の重複は Service で防ぐ（並び替えの途中で一時的に重なるため、DB の一意の制約は付けない）。

### 6.5 上限（設定で変えられる。設計ルールの原則7）

| 対象 | 最初の値 |
|---|---|
| 1話の見開きの組の数 | 100 |
| 1つの見開きの配置の数 | 200 |

---

## 7. dialogues（セリフ）

| 物理名 | 型 | PK | FK | NOT NULL | 説明 |
|---|---|---|---|---|---|
| id | BIGINT | ○ | | ○ | |
| story_id | BIGINT | | stories.id | ○ | 所属ストーリー（ストーリー作成時点で確定） |
| order_no | INT | | | ○ | 台本としての表示順（[StoryCreate](../02-screen-design/specifications/StoryCreate.md)でのセリフ作成順） |
| talker_name | VARCHAR(255) | | | | 発言者名（自由入力。キャラクターマスタは持たない） |
| line | TEXT | | | | セリフ本文 |
| created_at | DATETIME | | | ○ | |
| updated_at | DATETIME | | | ○ | |

現行実装からの変更：`created_at` / `updated_at` を追加。**配置の情報はこの表に持たない**。漫画に置いた吹き出しは、`manga_items` が自分の文字を持ち、セリフとはつながない（設計ルール M4）。

---

## 8. folders（イラスト素材フォルダ）

| 物理名 | 型 | PK | FK | NOT NULL | 説明 |
|---|---|---|---|---|---|
| id | BIGINT | ○ | | ○ | |
| user_id | BIGINT | | users.id | ○ | 所有ユーザー |
| name | VARCHAR(255) | | | ○ | フォルダ名 |
| icon_material_id | BIGINT | | materials.id | | アイコンにする絵（V9、2026-12-01）。空なら、画面はフォルダの最初の素材をアイコンにする。素材を消すと空に戻る（`ON DELETE SET NULL`） |
| visibility | VARCHAR(20) | | | ○ | 公開範囲。`PRIVATE`固定で運用（v1では公開機能自体を提供しない） |
| created_at | DATETIME | | | ○ | |
| updated_at | DATETIME | | | ○ | |

新規テーブル。[素材画面](../02-screen-design/specifications/Material.md)のフォルダの作成・削除・アイコンの絵に対応。`visibility`は`stories`と同様、将来の拡張に備えたカラム。

---

## 9. materials（イラスト素材）

| 物理名 | 型 | PK | FK | NOT NULL | 説明 |
|---|---|---|---|---|---|
| id | BIGINT | ○ | | ○ | |
| folder_id | BIGINT | | folders.id | ○ | 所属フォルダ。フォルダを消すと消える。フォルダの間で移せる |
| user_id | BIGINT | | users.id | ○ | 持ち主（V5。フォルダとは別に持つ。設計ルール 4章） |
| file_name | VARCHAR(255) | | | | アップロード時の元ファイル名（素材画面で名前として出し、検索に使う） |
| url | TEXT | | | | 画像の住所（`/uploads/materials/...`）。素材を別のフォルダへ移しても変えない |
| visibility | VARCHAR(20) | | | ○ | 公開範囲。`PRIVATE`固定で運用 |
| created_at | DATETIME | | | ○ | |
| updated_at | DATETIME | | | ○ | |

画像のファイルは、今はバックエンドのディスク（`uploads/materials/`）に置く。S3 へ移すとき（段階4）は、`url` の代わりに S3 の保存先のキー（`storage_key`）と MIME タイプ（`content_type`）を持たせる案（[03-system-design 3章](../03-system-design/system-design.md)）。

---

## 10. folder_shares（フォルダ共有：将来拡張用。今の DB には無い）

> 2026-12-16 時点で、この表は作っていない（Flyway の V1〜V12 に無い）。下は、将来の共有機能のための案として残している。

| 物理名 | 型 | PK | FK | NOT NULL | 説明 |
|---|---|---|---|---|---|
| id | BIGINT | ○ | | ○ | |
| folder_id | BIGINT | | folders.id | ○ | 共有対象フォルダ |
| shared_with_user_id | BIGINT | | users.id | ○ | 共有先ユーザー |
| permission | VARCHAR(20) | | | ○ | 例: `VIEW` / `EDIT` |
| created_at | DATETIME | | | ○ | |

新規テーブル。03-system-designでの合意（将来的な素材共有・コラボ機能を見据える）を受けて用意。**現時点でこのテーブルを利用するUI・APIは存在しない**。02-screen-designに共有関連の画面が追加された段階で、具体的な権限設計とあわせて利用を開始する。

---

## 11. manga_items（配置：素材・コマ枠・吹き出し）

| 物理名 | 型 | PK | FK | NOT NULL | 説明 |
|---|---|---|---|---|---|
| id | BIGINT | ○ | | ○ | |
| page_id | BIGINT | | manga_pages.id | ○ | 所属するページ（見開きをまたぐ絵は、中心があるページ。M8）。ページを消すと消える |
| type | VARCHAR(20) | | | ○ | `IMAGE`（素材）・`FRAME`（コマ枠）・`BALLOON`（吹き出し） |
| material_id | BIGINT | | materials.id | | `IMAGE` のとき必須。素材を消すと、この行も消える（M5） |
| frame_id | BIGINT | | manga_items.id | | `IMAGE`・`BALLOON` がコマ枠に入っているときの、コマ枠の ID。コマ枠を消すと消える（M3） |
| text | TEXT | | | | `BALLOON` の文字 |
| writing_direction | VARCHAR(20) | | | | `BALLOON` の書き方（`VERTICAL`・`HORIZONTAL`） |
| x | DOUBLE | | | ○ | 仮の原稿用紙（幅1000 × 高さ1414）の上の、ページの左上からの位置。コマ枠に入っているときは、コマ枠の左上から |
| y | DOUBLE | | | ○ | 同上 |
| width | DOUBLE | | | ○ | |
| height | DOUBLE | | | ○ | |
| z_index | INT | | | ○ | 重なり順。見開きの中の通し番号（コマ枠の中は、そのコマ枠の中の順番） |
| created_at | DATETIME | | | ○ | |
| updated_at | DATETIME | | | ○ | |

種類ごとの必須の項目は、API の入口で確かめる（設計ルール H7）。コマ枠の中にコマ枠は入れない（M3）。原稿用紙の枠線などの背景は、作品のデータではないので DB に持たない。

---

## 12. 白紙ボード（boards・board_stories・board_memos）

漫画を作るときに見比べるストーリー・アイデア帳を並べる場所（設計ルール 9.5）。漫画はボードを1つ使い、1つのボードを複数の漫画で使える。

### 12.1 boards（白紙ボード）

| 物理名 | 型 | PK | FK | NOT NULL | 説明 |
|---|---|---|---|---|---|
| id | BIGINT | ○ | | ○ | |
| user_id | BIGINT | | users.id | ○ | 持ち主 |
| title | VARCHAR(255) | | | ○ | ボードの名前。ストーリーから自動で作ったときは、ストーリーのタイトル（タイトルが空の古いストーリーなら「無題のボード」） |
| concept | TEXT | | | | 構想（ホームのカードに表示する） |
| orientation | VARCHAR(20) | | | ○ | ボードの向き。`LANDSCAPE`（横長：ストーリーが右から左へ流れる）か `PORTRAIT`（縦長：上から下へ流れる）。今あるボードは `LANDSCAPE`。ストーリーから自動で作るときは、ストーリーの書き方に合わせる（縦書き→横長、横書き→縦長）（2026-12-11。V11） |
| visibility | VARCHAR(20) | | | ○ | 見せる範囲。最初の値は `PRIVATE` |
| created_at | DATETIME | | | ○ | |
| updated_at | DATETIME | | | ○ | |

### 12.2 board_stories（ボードに並べたストーリー）

| 物理名 | 型 | PK | FK | NOT NULL | 説明 |
|---|---|---|---|---|---|
| board_id | BIGINT | ○ | boards.id | ○ | ボードを消すと消える |
| story_id | BIGINT | ○ | stories.id | ○ | 漫画が使っているボードに入っているストーリーは消せない（F3 の例外）。それ以外のボードでは、ストーリーを消すとこの行だけが消える |
| order_no | INT | | | ○ | 中央の流れの順番（1から） |
| created_at | DATETIME | | | ○ | |

### 12.3 board_memos（ボードの両側の枠に置いたアイデア帳）

| 物理名 | 型 | PK | FK | NOT NULL | 説明 |
|---|---|---|---|---|---|
| board_id | BIGINT | ○ | boards.id | ○ | ボードを消すと消える |
| memo_id | BIGINT | ○ | memos.id | ○ | アイデア帳を消すと、この行だけが消える（F3） |
| side | CHAR(1) | | | ○ | どちら側か。`A`（縦長の左・横長の上）か `B`（縦長の右・横長の下） |
| story_id | BIGINT | | stories.id | | どのストーリーの横か。NULL なら流れの最後の枠。ストーリーを消すと、この行も消える |
| line_no | INT | | | ○ | 何行目の横か。0＝題、1＝あらすじ、2 から＝セリフ。流れの最後の枠では、0 からの何番目か |
| created_at | DATETIME | | | ○ | |

- 段階2a で作ったのは `boards`・`board_stories`（漫画を作るときに、選んだストーリー1つでボードを自動で作る）。`board_memos` は 2026-12-11 に足した（V11）
- ボードは「中央＝ストーリーの流れ、両側＝アイデア帳を置く枠の列」の形（2026-12-11 に利用者と決めた）。枠は流れの1行（題・あらすじ・セリフ1つ）ごとに左右1つずつ。アイデア帳は「どちら側・どのストーリーの・何行目の横か」で覚え、ストーリーを並び替えると一緒に動く。同じ側・同じ行に2つ置かないことと、`story_id` が流れに入っていることは Service で確かめる（`story_id` が NULL の行は DB の一意の制約で止められないため）
- 自由な位置に置く白板ではないので、座標の列は持たない
- **段階3以降の課題**：ストーリー画面で上にセリフを挟むと、横のアイデア帳が1行ずれる（ストーリー画面がセリフを全部消して入れ直すので、セリフの ID には結びつけられない）
- 漫画が使っているボードには、ストーリーが1つ以上残るようにする（最後の1つは外せない）。判定は Service で行う

---

## 現行実装との差分・マイグレーション時の申し送り

> 2026-12-16 時点で、下の変更は `folder_shares` と `users` の日時の列を除いてすべて済んだ（Flyway の V1〜V12）。記録として残す。

現行の`database/init.sql`は開発初期のシンプルなスキーマであり、上記設計への移行にはいくつか破壊的変更（既存データ・既存API実装への影響）を伴う。実装時に対応すること。

| 変更内容 | 影響 |
|---|---|
| `memo`→`memos`にリネーム、`user_id`等を追加 | 済み（2026-10-27。V2） |
| `stories.genre`を廃止し正規化 | 2026-12-09（V10）に対応済み。今の中身は、空白で区切って最初の3つまでを移した |
| `mangas` / `manga_episodes` / `manga_spreads` / `manga_pages` / `manga_items` / `boards` / `board_stories`の新設 | 済み（V6・V7。`board_memos` は V11）。今の `manga_panels` のデータは新しい形に移さない（画像の住所しか持たず、素材の ID に正確に変換できない。利用者の確認済み） |
| `manga_panels`の削除 | 済み（2026-11-25。V8）。新しい画面を本番に出したあと、本番の DB のバックアップを取ってから、古い API と一緒に消した（設計ルール H9・G3） |
| `folders` / `materials` / `genres` / `story_genres`の新規追加 | 済み（`folders`・`materials` は前からあった表に持ち主などを足した。V5・V9。`genres`・`story_genres` は V10）。`folder_shares` は作っていない（10章） |
| 全テーブルへの`created_at` / `updated_at`追加 | `users` 以外は済み（V2〜V5 ほか） |
| 外部キー制約の追加 | 済み（V2〜V12 で、表を足す・直すときに付けた） |

---

## 作成情報

| 項目 | 内容 |
|------|------|
| 工程名 | データベース設計 |
| 最終更新日 | 2026-12-16 |
| 更新者 | Ren Nakamoto |
