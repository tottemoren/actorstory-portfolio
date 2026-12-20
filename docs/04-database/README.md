# データベース設計

> 01-requirements・02-screen-design・03-system-designの内容を、実際のテーブル構造に落とし込む工程。
> ここでの成果物は、05-api（API設計）のインプットとなる。

---

## 1. フォルダ構成

| パス | 内容 |
|---|---|
| [README.md](README.md) | このファイル。04フォルダ全体の概要 |
| [table-definitions.md](table-definitions.md) | テーブル定義書（今ある17の表と、案だけの `folder_shares` のカラム定義・制約・現行実装との差分） |
| [er-diagram/](er-diagram/) | ER図（Mermaid記法） |

---

## 2. サマリー

設計した当時（2026-08）の実装（`RebuildJava`のEntity・`database/init.sql`）を確認したところ、DB設計には以下の課題があった。これらをユーザーと合意のうえ、新しいテーブル設計を行った。2026-12-16 時点で、`folder_shares` 以外はすべて Flyway（V1〜V12）で今の DB に入っている。

| 論点 | 現状 | 方針 |
|---|---|---|
| メモの所有者 | `memo`テーブルに`user_id`が無く、全ユーザーで共有されてしまう | `memos`テーブルに`user_id`を追加（実質バグ修正） |
| ストーリーのジャンル（最大3つ） | `stories.genre`が単一カラム | `genres`マスタ＋`story_genres`中間テーブルで正規化 |
| メモの横書き/縦書き | カラムなし | `writing_direction`カラムを追加（1件のメモにつき1方向） |
| イラスト素材・フォルダ | テーブル自体が存在しない | `folders` / `materials`テーブルを新設。今は画像の住所（`url`）を持ち、S3 へ移すとき（段階4）に保存先のキーを持たせる |
| 素材の共有・コラボ | 未検討 | 将来の案として`folder_shares`を設計した（今の DB には作っていない。UI・APIも無し） |
| コマ画像の参照方法 | `manga_panels.image_src`が単なるパス文字列 | `manga_items.material_id`（`materials`への外部キー）に変更 |
| 漫画のデータ | 「漫画」「ページ」の表が無い（`manga_panels`が`story_id`に直接紐づくのみ） | `mangas`（漫画）・`manga_episodes`（話）・`manga_spreads`（見開きの組）・`manga_pages`（ページ）・`manga_items`（配置）を新設（設計ルール 9章）。見比べるストーリー・アイデア帳は `boards`（白紙ボード）・`board_stories`・`board_memos` に並べ、漫画はボードを1つ使う |
| テーブル間の整合性 | 外部キー制約が一切無い | 全ての関連カラムにFK制約を追加 |
| ストーリー・フォルダの公開範囲 | カラムなし | `stories` / `folders`に`visibility`を追加。v1では常に`PRIVATE`で運用し、将来の拡張時にカラム追加なしで対応できるようにする |

全体像は[er-diagram.md](er-diagram/er-diagram.md)、各テーブルの詳細は[table-definitions.md](table-definitions.md)を参照。

---

## 3. 申し送り事項

- 本設計は**現行実装からの破壊的変更**を複数含む（`memo`→`memos`のリネーム、`stories.genre`の廃止、`manga_panels`から`manga_items`への置き換え等）。実装時の移行対応は[table-definitions.md 末尾](table-definitions.md#現行実装との差分マイグレーション時の申し送り)を参照。
- `genres`は、利用者の自由入力をその都度足す（2026-11-30 に決めた。表記ゆれはまとめる）。2026-12-09（V10）に作った
- `folder_shares`は将来の共有機能のための案だけで、今の DB には作っていない。対応する画面（02-screen-design）・API（05-api）も無い。
- イラスト素材（`materials`）は、今はバックエンドが受け取って EC2 のディスクに保存する。S3 への保存は03-system-designで方式のみ決定しており、段階4で行う。
- DB の構造は Flyway で管理する（`RebuildJava/src/main/resources/db/migration`。今は V12 まで）。構造を変える PR は、本番に出す前に DB Backup を取る（[設計ルール 4章](../03-system-design/design-rules.md)）。

---

## 作成情報

| 項目 | 内容 |
|------|------|
| 工程名 | データベース設計 |
| 最終更新日 | 2026-12-16 |
| 更新者 | Ren Nakamoto |
