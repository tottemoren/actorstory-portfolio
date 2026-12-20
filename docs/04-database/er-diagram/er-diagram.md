# ER図

03-system-designの構成図と同様、drawioの編集アプリを直接操作できないためMermaid記法で記述する。各カラムの型・制約の詳細は[table-definitions.md](../table-definitions.md)を参照。

---

## 全体ER図

```mermaid
erDiagram
    users ||--o{ memos : "所有"
    users |o--o{ memo_themes : "足す"
    memo_themes |o--o{ memos : "テーマ"
    users ||--o{ stories : "所有"
    users ||--o{ folders : "所有"
    stories ||--o{ dialogues : "含む(台本)"
    users ||--o{ mangas : "所有"
    users ||--o{ boards : "所有"
    boards ||--o{ mangas : "使う"
    boards ||--o{ board_stories : "並べる"
    stories ||--o{ board_stories : ""
    boards ||--o{ board_memos : "並べる"
    memos ||--o{ board_memos : ""
    stories |o--o{ board_memos : "横に置く"
    mangas ||--o{ manga_episodes : "含む"
    manga_episodes ||--o{ manga_spreads : "含む"
    manga_episodes ||--o{ manga_pages : "含む"
    manga_spreads |o--o{ manga_pages : "組"
    stories ||--o{ story_genres : ""
    genres ||--o{ story_genres : ""
    manga_pages ||--o{ manga_items : "含む"
    manga_items |o--o{ manga_items : "コマ枠の中"
    folders ||--o{ materials : "含む"
    users ||--o{ materials : "所有"
    materials |o--o{ folders : "アイコンの絵"
    materials |o--o{ manga_items : "配置元"

    users {
        bigint id PK
        varchar username UK
        varchar email UK
        varchar password
        varchar role
        varchar profile_image_url
    }

    memos {
        bigint id PK
        bigint user_id FK
        varchar title
        text content
        varchar writing_direction
        varchar visibility
        bigint theme_id FK
    }

    memo_themes {
        bigint id PK
        bigint user_id FK
        varchar code
        varchar name
        varchar normalized_name
    }

    stories {
        bigint id PK
        bigint user_id FK
        varchar title
        text summary
        varchar writing_direction
        varchar visibility
    }

    genres {
        bigint id PK
        varchar name
        varchar normalized_name UK
    }

    story_genres {
        bigint story_id PK_FK
        bigint genre_id PK_FK
        int order_no
    }

    mangas {
        bigint id PK
        bigint user_id FK
        bigint board_id FK
        varchar title
        varchar visibility
    }

    boards {
        bigint id PK
        bigint user_id FK
        varchar title
        text concept
        varchar orientation
        varchar visibility
    }

    board_stories {
        bigint board_id PK_FK
        bigint story_id PK_FK
        int order_no
    }

    board_memos {
        bigint board_id PK_FK
        bigint memo_id PK_FK
        char side
        bigint story_id FK
        int line_no
    }

    manga_episodes {
        bigint id PK
        bigint manga_id FK
        int order_no
    }

    manga_spreads {
        bigint id PK
        bigint episode_id FK
    }

    manga_pages {
        bigint id PK
        bigint episode_id FK
        bigint spread_id FK
        int order_no
    }

    dialogues {
        bigint id PK
        bigint story_id FK
        int order_no
        varchar talker_name
        text line
    }

    folders {
        bigint id PK
        bigint user_id FK
        varchar name
        bigint icon_material_id FK
        varchar visibility
    }

    materials {
        bigint id PK
        bigint folder_id FK
        bigint user_id FK
        varchar file_name
        text url
        varchar visibility
    }

    manga_items {
        bigint id PK
        bigint page_id FK
        varchar type
        bigint material_id FK
        bigint frame_id FK
        text text
        varchar writing_direction
        double x
        double y
        double width
        double height
        int z_index
    }
```

---

## 補足

- `story_genres`は`stories`と`genres`の多対多を表す中間テーブル。1ストーリーあたり最大3件までという制約はアプリケーション側で担保し、DB制約としては設けない（[table-definitions.md](../table-definitions.md)参照）。
- 漫画は「`mangas` → `manga_episodes`（話）→ `manga_spreads`（見開きの組）→ `manga_pages`（ページ）→ `manga_items`（配置）」の形で持つ（[設計ルール 9章](../../03-system-design/design-rules.md#9-漫画のデータ)）。
- `dialogues`は台本で、配置の情報は持たない。漫画に置いた吹き出しは`manga_items`が自分の文字を持ち、セリフとはつながない（設計ルール M4）。
- 漫画は白紙ボード（`boards`）を1つ使い、ボードにストーリー（1つ以上）とアイデア帳を参照として並べる（設計ルール 9.5）。`board_memos` は 2026-12-11 に作った（V11）。
- `memo_themes`は、決まった7つ（`user_id` が NULL、`code` あり）と、利用者が足したテーマ（`user_id` あり）を1つの表で持つ。アイデア帳に1つだけ付け、テーマを消すとアイデア帳は「なし」に戻る（2026-12-12。V12）。
- `folder_shares`（フォルダの共有）は、将来の共有機能のための案で、今の DB には無いので図から外した（2026-12-16。[table-definitions.md 10章](../table-definitions.md)）。
- 図は、Flyway の V1〜V12 を当てた今の DB の形（2026-12-16 に合わせた）。`materials.url` は、画像を S3 へ移すとき（段階4）に保存先のキーへ変わる予定。
- `manga_items.material_id`は`materials`への外部キーで、画像の写しや住所は持たない（設計ルール M1）。
- `stories` / `folders`の`visibility`は、将来の拡張時にカラム追加なしで対応できるよう先に用意したもの。v1では常に`PRIVATE`で登録し、公開に関するAPI・画面は提供しない。

---

## 作成情報

| 項目 | 内容 |
|------|------|
| 工程名 | データベース設計 |
| 最終更新日 | 2026-12-16 |
| 更新者 | Ren Nakamoto |
