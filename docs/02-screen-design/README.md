# 画面設計

> 01-requirements（要件定義）の内容をもとに、ユーザーが実際に操作する画面の構成・遷移・レイアウト・挙動を定義する工程。
> ここでの成果物（画面一覧・画面遷移図・ワイヤーフレーム・画面仕様書）は、03-system-design以降の設計のインプットとなる。

---

## 1. フォルダ構成

| パス | 内容 |
|---|---|
| [README.md](README.md) | このファイル。02フォルダ全体の概要 |
| [screen-list.md](screen-list.md) | 画面一覧表（画面ID・画面名・概要） |
| [screen-flow/](screen-flow/) | 画面遷移図（drawio形式＋画像） |
| [wireframes/](wireframes/) | 各画面のワイヤーフレーム（drawio形式＋画像） |
| [specifications/](specifications/) | 各画面の詳細仕様書（Markdown） |

---

## 2. 画面遷移図

2026-12-16 時点の画面の遷移（Mermaid 記法。GitHub 上で図として表示される）。

```mermaid
flowchart LR
    Login["SCR-001 ログイン"]
    Register["SCR-002 ユーザー登録"]
    Home["SCR-003 ホーム"]
    Memo["SCR-004 アイデア帳管理"]
    Story["SCR-005 ストーリー管理"]
    MangaList["SCR-008 漫画一覧"]
    CreateManga["SCR-007 漫画作成"]
    Material["SCR-009 素材（イラスト）"]
    Board["白紙ボード（準備中の表示だけ。段階5）"]

    Login -->|新規登録| Register
    Register -->|登録できたら・戻る| Login
    Login -->|ログイン| Home
    Home -->|サイドメニュー| MangaList
    Home -->|サイドメニュー| Material
    Home -->|サイドメニュー| Story
    Home -->|サイドメニュー| Memo
    Home -->|サイドメニュー| Board
    Home -->|詳しく見る画面の「編集」| CreateManga
    MangaList -->|新規作成・続きの編集| CreateManga
    MangaList -->|ストーリーが無いとき| Story
```

- ログイン画面・ユーザー登録画面が起点。ログイン後はホーム画面が開く。
- ログイン後の画面どうしは、サイドメニューでどの画面からでも1回で移れる（図では、ホームからの線だけを書いた）。ホームの詳しく見る画面の「編集」からは、アイデア帳管理・ストーリー管理・漫画作成・素材の各画面へ、その物を開いた状態で移る（[Home.md](specifications/Home.md)）。
- 漫画作成は「漫画一覧画面 → 漫画作成画面」の構成（2026-11-16 にストーリー選択画面（SCR-006）を漫画一覧画面へ作り替えた）。
- どの画面からもログアウトでログイン画面に戻る。合言葉（JWT）の期限が切れたときも、ログイン画面に戻る。
- 旧版の画面遷移図（ストーリー選択画面がある形）は [screen-flow2.drawio.png](screen-flow/screen-flow2.drawio.png) に残している。

---

## 3. 画面一覧

今ある画面は8つ（SCR-006 は廃止して欠番）。詳細は[screen-list.md](screen-list.md)、各画面の仕様は下表からワイヤーフレーム・仕様書にリンクしている。白紙ボード単独の画面は、サイドメニューから開くと「準備中」と出すだけで、段階5で作る。

| No | 画面ID | 画面名 | 概要 | ワイヤーフレーム | 仕様書 |
|----|-------|--------|------|------|------|
| 01 | SCR-001 | ログイン画面 | ユーザー認証を行う | [Login.drawio](wireframes/Login.drawio.png) | [Login.md](specifications/Login.md) |
| 02 | SCR-002 | ユーザー登録画面 | アカウントの新規登録（招待コード制）を行う | [Register.drawio](wireframes/Register.drawio.png) | [Register.md](specifications/Register.md) |
| 03 | SCR-003 | ホーム画面 | アイデア帳・ストーリー・漫画を一覧表示する | [Home.drawio](wireframes/Home.drawio.png) | [Home.md](specifications/Home.md) |
| 04 | SCR-004 | アイデア帳管理画面 | アイデア帳の作成・編集・削除を行う | [Memo.drawio](wireframes/Memo.drawio.png) | [Memo.md](specifications/Memo.md) |
| 05 | SCR-005 | ストーリー管理画面 | あらすじ・ジャンル・セリフ台本の作成を行う | [StoryCreate.drawio](wireframes/StoryCreate.drawio.png) | [StoryCreate.md](specifications/StoryCreate.md) |
| 07 | SCR-007 | 漫画作成画面 | ストーリーと素材フォルダを選び、見開き単位で漫画を作成する | [CreateManga2.svg](wireframes/CreateManga2.svg) | [CreateManga.md](specifications/CreateManga.md) |
| 08 | SCR-008 | 漫画一覧画面 | 作成済みの漫画を一覧で表示し、新規作成・続きの編集を開く | なし | [MangaList.md](specifications/MangaList.md) |
| 09 | SCR-009 | 素材画面 | イラスト素材をフォルダごとに探す・追加する・移す・削除する | なし | [Material.md](specifications/Material.md) |

SCR-006（漫画作成 - ストーリー選択画面）は 2026-11-16 に廃止した。仕様書（[TopicChoice.md](specifications/TopicChoice.md)）とワイヤーフレームは、記録として残している。

---

## 4. ワイヤーフレーム一覧

<table>
<tr>
<td width="50%">

**SCR-001 ログイン画面**
<img src="wireframes/Login.drawio.png" width="360">

</td>
<td width="50%">

**SCR-002 ユーザー登録画面**
<img src="wireframes/Register.drawio.png" width="360">

</td>
</tr>
<tr>
<td width="50%">

**SCR-003 ホーム画面**
<img src="wireframes/Home.drawio.png" width="360">

</td>
<td width="50%">

**SCR-004 アイデア帳管理画面**
<img src="wireframes/Memo.drawio.png" width="360">

</td>
</tr>
<tr>
<td width="50%">

**SCR-005 ストーリー管理画面**
<img src="wireframes/StoryCreate.drawio.png" width="360">

</td>
<td width="50%">

**SCR-007 漫画作成画面**
<img src="wireframes/CreateManga2.svg" width="360">

</td>
</tr>
</table>

ホーム・アイデア帳管理・ストーリー管理・漫画作成のワイヤーフレームは、作り直す前の形のまま（今の形は各仕様書の表とスクリーンショットを正とする）。

---

## 5. 共通レイアウトルール

各画面の仕様書に個別に記載しているが、認証後の画面（SCR-003〜SCR-005、SCR-007〜SCR-009）に共通する要素は以下のとおり。個別画面の仕様変更時は、この共通ルールとの整合性も確認すること。

| 要素 | 内容 |
|---|---|
| ヘッダー | サイドメニューの開け閉めボタン（ロゴの左）、サービスロゴ（押すと画面を読み込み直す）、検索バー、設定ボタン、アカウントボタン、ログアウトボタンを共通で表示。右の枠（今は広告）のある画面だけ、右端に右の枠の開け閉めボタンも出す。漫画作成画面は、検索バーの代わりに漫画のタイトルなどを置く（[CreateManga.md](specifications/CreateManga.md)） |
| 検索バー | 今開いている画面の中で、入れた文字とぴったり同じ所を光らせ、見つかった数を知らせる（データを探しに行く検索ではない） |
| 設定ボタン | 今は押しても何も起きない（設定画面は段階5で作る） |
| アカウントボタン | プロフィール画像（無ければユーザー名の1文字目）を出す。押すと、プロフィール画像に使う画像を選んで変えられる（アカウント情報の画面は段階5で作る） |
| サイドメニュー | ホーム／漫画創作／イラスト／白紙ボード／ストーリー創作／アイデア帳への遷移ボタンを、この順に表示（イラストは[素材画面](specifications/Material.md)、白紙ボードは準備中の画面）。文字の色は作るものの種類で分ける（白紙ボード・ストーリー創作・アイデア帳／漫画創作／イラスト）。ヘッダーの開け閉めボタンで閉じて、本文を横に広げられる。全画面（漫画作成画面も）で同じ働きで、開け閉めの状態はブラウザに覚える（読めないときは開いた状態）。閉じると、アイコンだけを細く残す（全部隠す形と見比べて、2026-12-01 に決めた。閉じたままでもほかの画面へ1回で移れ、マウスを重ねると名前が出る）。画面の幅が 900px 以下で縦に積むときは、細く残す形も隠す |
| 右の枠 | 今は広告を出す（中身を広告にするか、運営からのお知らせにするかは後で決める）。今はホームだけにある。ヘッダーの右端の開け閉めボタンで閉じて、本文を横に広げられる。開け閉めの状態は、サイドメニューとは別にブラウザに覚える（読めないときは開いた状態）。閉じると全部隠す（サイドメニューのアイコンのような、細く残せる物が無いため。2026-12-16） |
| ログアウト | どの画面からもログイン画面へ遷移する |

---

## 6. 命名規則

| 対象 | 規則 | 例 |
|---|---|---|
| wireframes配下 | 画面の英語名（PascalCase） | `Login.drawio` / `TopicChoice.drawio` |
| specifications配下 | 対応するワイヤーフレームと同名（末尾の改訂番号は付けない） | `Login.md` / `TopicChoice.md` |

新しい画面を追加する場合も、ワイヤーフレームとその仕様書のファイル名（拡張子を除く）を一致させる。

**ワイヤーフレームの形式**：2026年10月以降に作るワイヤーフレームは、SVG 形式（`.svg`）で作る。AI（Claude Code）が直接書いて直せること、GitHub 上でそのまま表示され変更の差分を追えること、Figma や draw.io に取り込んで編集できることが理由。それ以前に作ったものは drawio 形式のまま残す。

**改訂版のファイル名について**：ワイヤーフレームを修正した場合、元のファイルは上書きせず末尾に連番（`2`, `3`…）を付けて別ファイルとして保存する運用になっている（例：`TopicChoice.drawio.png` → `TopicChoice2.drawio.png`）。**同じ名前で番号違いのファイルが複数存在する場合、番号が最大のものが常に最新かつ正式版**。番号なし（無印）が最も古い版になる。本READMEおよび各仕様書からは、その時点での最新版（最大番号のファイル）にリンクする。

---

## 7. 申し送り事項・未確定事項

段階2（プロトタイプ）の範囲で決まっていないことは無い（2026-12-16 に見直した）。次は、段階2の範囲外として残しているもの。

| 事項 | 扱い |
|---|---|
| 設定画面・アカウント情報編集画面 | 範囲外（段階5）。今は、設定ボタンは押しても何も起きず、アカウントボタンはプロフィール画像を変えるだけ |
| 白紙ボード単独の画面 | 範囲外（段階5）。今は「準備中」と出すだけ |
| 公開ページ（トップ・使い方・読み物）、ログイン前の体験 | 範囲外（段階5。[要件定義 REQ-011・REQ-012](../01-requirements/README.md)） |
| パスワードの再設定の画面 | 範囲外（一般公開（段階5）の前に作る。[要件定義 REQ-013](../01-requirements/README.md)） |
| ワイヤーフレームの画像 | 素材画面・漫画一覧画面は作っていない。ホーム・アイデア帳管理・ストーリー管理・漫画作成は、画像が古い形のまま。それぞれの仕様書の表とスクリーンショットを正とする |

決まったこと（2026-12-16 に、ここから外した）：

- 素材画面：2026-12-01 に作った（[Material.md](specifications/Material.md)。サイドメニューの「イラスト」で開く）
- 画面遷移図：2章の Mermaid の図に置き換えた
- アイデア帳管理画面とストーリー管理画面の行き来：サイドメニューで直接移る。ストーリー管理画面の右の列では、アイデア帳を読める（[StoryCreate.md](specifications/StoryCreate.md)）

---

## 作成情報

| 項目 | 内容 |
|------|------|
| 工程名 | 画面設計 |
| 対象画面数 | 8画面（SCR-006 は廃止） |
| 最終更新日 | 2026-12-16 |
| 更新者 | Ren Nakamoto |
