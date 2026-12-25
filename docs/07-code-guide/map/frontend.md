# フロントエンドの地図（`RebuildReact/src`）

> 画面側のフォルダとファイルが「何の役目で、どことつながり、なぜ分かれているか」。
> 細かさはファイル単位まで（[README の決まり](../README.md#3-古くしないための決まり)）。各ファイルの中身は、ファイルの先頭のコメントとテストを見る。

---

## 1. 全体の形

### データの流れ

画面に出すデータも、利用者の操作も、次の順に流れる。**左ほど利用者に近く、右ほどサーバーに近い。**

```
画面（pages/）  →  hook（use〜.ts）  →  API の関数（api/）  →  共通の入口（utils/api.ts）  →  バックエンド
 並べるだけ        読み込み・保存       住所ごとの関数         合言葉を付けて送る             （/api/...）
```

たとえ：レストランで、**客席（画面）** は料理を並べるだけ、**ホール係（hook）** が注文を取りまとめ、**伝票（API の関数）** に書いて、**厨房の窓口（共通の入口）** から厨房（バックエンド）へ渡す。客席から厨房へ直接叫ばないので、窓口のルール（合言葉を付ける、期限切れならログインへ戻す）を1か所で変えられる。

### 新しい形と古い形が混ざっている

| 形 | どの画面 | 特徴 |
|---|---|---|
| **新しい形**（2026-11 から） | 漫画一覧・漫画作成・素材・ストーリー創作 | 上の流れのとおり。API は `api/` の関数から呼び、文字は辞書（`utils/messages.ts`）、メッセージは共通の部品（`Notice`・`Dialog`）。設計ルール [P1〜P9](../../03-system-design/design-rules.md) に沿う |
| **古い形** | ログイン・登録・ホーム・アイデア帳・ヘッダー | 画面の中で `apiFetch('/api/...')` を直接呼び、`alert()` を使う所もある。動いているので、**作り直すときに新しい形にそろえる**（P1・P6 は「新しく作る物から」の決まり） |

フロントのルール（P1〜P9）は #78 で決め、#79 の漫画一覧・漫画作成画面から使い始めた。

---

## 2. 一番上の階層

| ファイル・フォルダ | 役目 | つながり |
|---|---|---|
| `main.tsx` | アプリの**入口**。HTML の `#root` に `App` を描く。全体の色（`styles/theme.css`）と基本の見た目（`index.css`）を読む | `index.html` から読まれる |
| `App.tsx` | **URL と画面の対応表**（ルーティング）。ログインが要る画面は `ProtectedRoute` の内側に並べる。漫画作成画面だけは、開いたときに読み込む（`lazy`。キャンバスのライブラリが大きいため、ほかの画面を軽くする） | すべての `pages/` |
| `App.css`・`index.css` | 古くからある全体の見た目 | |
| `README.md` | `src` の入口の案内（フォルダ構成と、どこに何を置くか）。詳しくはこの地図へ案内する | |
| `api/` | サーバーの API を、**種類ごとの関数**にまとめる（[3章](#3-api--サーバーとの通信)） | |
| `components/` | **2つ以上の画面で使う部品**（[4章](#4-components--共通の部品)） | |
| `guest/` | **お試しモード**（ログイン画面の「登録せずに試す」）。お試し中は、`api/` の呼び出し先をサーバーからブラウザの中のお試し用データに差し替える（[3章](#3-api--サーバーとの通信)の後ろ） | `api/http.ts`・`ProtectedRoute`・`Header`・`MainLayout`・`LoginPage` |
| `hooks/` | 画面をまたいで使う hook | |
| `pages/` | **画面ごとのフォルダ**（[5章](#5-pages--画面)） | |
| `styles/` | 全体の色・共通の見た目 | |
| `types/` | サーバーとやりとりするデータの**形（型）** | `api/`・`pages/` |
| `utils/` | 画面を問わない小さな道具（[6章](#6-utils--小さな道具)） | |
| `test/setup.ts` | テストの準備（Testing Library の追加の確かめ方を読み込む） | Vitest |

`src` の外（`RebuildReact` の直下）にある、E2E テストのための物：

| ファイル・フォルダ | 役目 | つながり |
|---|---|---|
| `e2e/` | **E2E テスト**（Playwright）。ブラウザを自動で動かし、動いているアプリを画面から確かめる。`npm run test:e2e` で動く。Vitest は読まない（`vite.config.ts` で外している）。動かし方は [06-test](../../06-test/README.md) | 手元の Docker のアプリ |
| `e2e/smoke.spec.ts` | ログイン画面が出るか、登録してログインすると漫画一覧が出るか、の小さな確かめ | `e2e/header-height.spec.ts` | ヘッダーの高さと、ロゴ・ログアウトの上下の位置が、ホーム・漫画一覧・素材・アイデア帳・ストーリー・漫画作成で同じか（CSS の効き方は jsdom では測れないので、ブラウザで測る） | `e2e/support/account.ts` |
| `e2e/support/account.ts` |
| `e2e/first-flow.spec.ts` | **最初の1本の流れ**（ストーリー → 漫画を作る → 素材フォルダと画像 → 素材をコマ枠へ → 吹き出し → 見開きを足す → 保存 → 見開き PNG の書き出し）。手で確かめる手順は [06-test](../../06-test/README.md) の同じ名前の章 | `e2e/support/account.ts` |
| `e2e/guest-mode.spec.ts` | **お試しモード**（登録せずに試す → 見本の漫画に素材を置く → 保存 → 見開き PNG の書き出し）。サーバーを呼ばないので、招待コードもバックエンドも要らない（サーバーへ1回も送っていないことも確かめる） | |
| `e2e/support/account.ts` | 登録してログインするまでの共通の手順（毎回違う利用者名と、その場で作るパスワード） | `e2e/` のテスト |
| `playwright.config.ts` | E2E テストの設定（テストの置き場所、相手の住所 `E2E_BASE_URL`、Chromium だけ） | `e2e/` |

---

## 3. `api/` — サーバーとの通信

画面に API の住所（`/api/...`）を書かず、ここの関数を呼ぶ（設計ルール P1）。住所が変わっても、直すのはここだけで済む。

| ファイル | 役目 |
|---|---|
| `http.ts` | API の関数の**共通部分**。失敗したら、サーバーが返すエラーの種類（`code`）を持った `ApiError` を投げる。CloudFront の HTML の返事や通信の失敗も、`code` にそろえる |
| `mangas.ts` | 漫画・見開きの API（一覧・作成・開く・名前の変更・削除、見開きの追加・並べ替え・保存・削除） |
| `folders.ts` | 素材フォルダと素材（一覧・作成・画像のアップロード） |
| `stories.ts` | ストーリー（一覧・作成・置き換え・使っている漫画と白紙ボード・削除）、ジャンルの候補、セリフ（一覧・まとめて置き換え） |
| `memos.ts` | アイデア帳の一覧・作成・置き換え・削除・並べている白紙ボード（アイデア帳の画面と、ストーリー画面の右の列） |
| `memoThemes.ts` | アイデア帳のテーマの一覧（使っている数つき）・足す・名前を変える・消す |
| `boards.ts` | 白紙ボード（一覧・中身・名前と構想・並べた物のまとめての置き換え） |

中では `utils/api.ts` の `apiFetch`（合言葉を付けて送る共通の入口）を使う。古い形の画面は、`apiFetch` を直接呼んでいる。

### お試しモード（`guest/`）

ログイン画面の「登録せずに試す」で始まる。お試し中は `http.ts` が、`apiFetch` の代わりに `guest/guestServer.ts` の `guestFetch` を呼ぶ。画面ごとには分けず、**この1か所で差し替える**ので、`api/` の関数を使う画面はすべて、そのまま動く。たとえ：お店（サーバー）に電話する代わりに、手元の練習用の帳面（メモリ）に書く。帳面はページを閉じると捨てる。

| ファイル | 役目 | つながり |
|---|---|---|
| `guest/guestMode.ts` | お試しの**印**（タブの間だけ sessionStorage に覚える）、始める・終える、お試しの利用者（id 0。漫画作成画面の書きかけの退避を働かせない） | `http.ts`・`ProtectedRoute`・`useLoginUser`・`Header`・`MainLayout`・`LoginPage` |
| `guest/guestServer.ts` | **ブラウザの中のサーバー**。サーバーと同じ住所・同じ形の返事を、メモリの中のデータで返す（[05-api](../../05-api/README.md)）。画像のアップロードはブラウザの中（object URL）に置く。受け持っていない住所（プロフィール画像の変更など）は `GUEST_UNAVAILABLE` で断る。データはメモリにだけあるので、再読み込みすると最初の見本に戻る | `guestSeed.ts`・`utils/genreNames.ts` |
| `guest/guestSeed.ts` | 最初に入っている見本：新しく登録した人に入れる見本（アイデア帳3・ストーリー1・白紙ボード1）と同じ物に、素材フォルダ「学校の2人」と素材5枚、それを置いた漫画1本を足した物。素材の絵は `public/guest/` の PNG（お試し用にプログラムで描いた絵） | `public/guest/` |

お試し中でもサーバーを直接呼ぶ所（`apiFetch` を直接使うヘッダーのプロフィール画像の変更）は、お試し中は押せなくしている。

---

## 4. `components/` — 共通の部品

| ファイル | 役目 | 使っている所 |
|---|---|---|
| `Dialog/` | 確認や選ぶための**小さな窓**。`confirm()` の代わり（P6） | 漫画一覧（削除の確認、始め方の窓）、漫画作成（見開きの削除） |
| `MoreMenu/` | 「…」（その他）のボタンと、押すと開く小さなメニュー。削除のような取り消せない操作を普段は見せず、押し間違えで確認まで進まないようにする | 漫画一覧（漫画の削除）、漫画作成（見開きの削除） |
| `GenreInput/` | ジャンルの入力（3つまで）。Enter で札にし、入力中にサーバーの候補を出す | ストーリー |
| `Notice/` | 画面の中に出す**メッセージ**。`alert()` の代わり（P6）。エラーは読み上げソフトがすぐ読む | 漫画一覧・漫画作成 |
| `auth/ProtectedRoute.tsx` | ログインしていなければ、ログイン画面へ戻す**門番**。お試し中（`guest/`）は通す | `App.tsx` |
| `layout/GuestBanner/` | お試し中に、全画面の一番上に出す知らせ（「お試し中です。閉じると消えます…」と「登録する」） | `MainLayout` |
| `layout/PageLayouts/MainLayout.tsx` | ログイン後の画面の**枠**（ヘッダー・左のメニュー・右の広告・中央）。広告が要らない画面は消せる（`showAdvertisement`）。`scrollWholePage` を付けた画面は、真ん中の列の中ではなく、ヘッダー・左のメニューごと画面全体がスクロールする。一番上の画面（ヘッダー・左のメニュー・本文）は見えている高さいっぱいで、その下に `belowContent` を左のメニューの列も含めた横幅いっぱいで出す（漫画作成画面だけ）。左のメニューと右の枠の開け閉めの状態を持ち、ヘッダーのボタンと左のメニュー・右の枠に渡す（右の枠の無い画面には、右の枠のボタンを渡さない） | ログイン後のすべての画面 |
| `layout/Header/` | 上の帯：左のメニューの開け閉めのボタン（ロゴの左）、検索、プロフィール画像の変更、ログアウト（お試し中は「お試しを終える」で、プロフィール画像は変えられない）、右の枠の開け閉めのボタン（右端。右の枠のある画面だけ）。高さは全画面で同じ（`styles/theme.css` の `--header-height`） | `MainLayout` |
| `layout/AppLogo/AppLogo.tsx` | アプリのロゴ（印とアプリの名前の文字）。ヘッダーと、ログイン・登録画面で同じ物を出す（大きさは `size`） | `Header`・`LoginPage`・`RegisterPage` |
| `layout/LeftMenu/LeftMenu.tsx` | 左のメニュー（ホーム・漫画創作・イラスト・白紙ボード・ストーリー創作・アイデア帳）。文字は種類ごとの色（`styles/theme.css` の `--color-kind-*`）。閉じたときの細い形（アイコンだけ。`variant="rail"`）も描ける | `MainLayout` |
| `layout/LeftMenu/leftMenuConfig.ts` | 左のメニューの決まりごと：ヘッダーの開け閉めのボタンが指す、左のメニューの id | `Header`・`LeftMenu` |
| `layout/RightMenu/Advertisement.tsx` | 右の広告の枠（今は仮の画像を切り替えて見せる） | `MainLayout` |
| `layout/RightMenu/rightPanelConfig.ts` | 右の枠の決まりごと：ヘッダーの開け閉めのボタンが指す、右の枠の id | `Header`・`Advertisement` |

漫画作成画面も `MainLayout` を使うが、広告を消し、画面全体をスクロールする形（`scrollWholePage`）にして、白紙ボードを `belowContent`（一番上の画面の下、横幅いっぱい）に置き、ヘッダーの中に漫画の情報（`EditorHeader`）と素材フォルダの帯（`FolderStrip`）を入れる。

---

## 5. `pages/` — 画面

1つの画面に1つのフォルダ。画面・CSS・テストを一緒に置き、300行を超えそうなら部品に分ける（P7）。

| フォルダ | 画面 | URL | 形 |
|---|---|---|---|
| `LoginPage/` | ログイン。受け取った合言葉と利用者の情報を、端末（localStorage）に覚える | `/` | 古い |
| `RegisterPage/` | 新規登録（招待コードが要る） | `/register` | 古い |
| `HomePage/` | ホーム。漫画・イラスト・白紙ボード・ストーリー・アイデア帳を、種類を混ぜて更新が新しい順に並べる（件数・「更新 ◯時間前」）。読み込みは `useHomeData.ts`、並べる1枚1枚を作るのは `homeEntries.ts`、ヘッダーの種類の切り替えは `HomeKindToggles.tsx`（選んだ種類をブラウザに覚えるのは `homeKinds.ts`）。カードは `HomeCard.tsx`（上の帯と名札を種類の色に。テーマの名札も出す）、中身の量で大きさを3段階に分けるのは `cardSize.ts`、漫画のカードの縮小画像は `MangaThumbnail.tsx`（漫画作成画面の `SpreadThumbnail` を使う。漫画の中身を読むのは `useManga.ts`）。カードを押すと、中央の枠が詳しく見る画面（外枠 `HomeDetail.tsx`、中身は種類ごとに `MemoDetail.tsx`・`StoryDetail.tsx`・`MangaDetail.tsx`・`IllustrationDetail.tsx`・`BoardDetail.tsx`）になる。見ている物は URL（`?open=memo-12`）に入れ、種類と URL の書き方・「編集」の行き先は `homeItem.ts`（種類を足すときは、ここと `homeEntries.ts`・詳しく見る部品に足す） | `/home` | 古い |
| `MemoPage/` | アイデア帳（[5.5](#55-memopage--アイデア帳)） | `/MemoPage` | 新しい |
| `StoryCreatePage/` | ストーリー創作（[5.4](#54-storycreatepage--ストーリー創作)） | `/StoryCreatePage` | 新しい |
| `MangaListPage/` | 漫画一覧（[5.1](#51-mangalistpage--漫画一覧)） | `/MangaListPage` | 新しい |
| `CreateMangaPage/` | 漫画作成（[5.2](#52-createmangapage--漫画作成)） | `/CreateMangaPage?mangaId=…` | 新しい |
| `MaterialPage/` | 素材画面。左のメニューの「イラスト」（[5.3](#53-materialpage--素材画面)） | `/IllustrationPage` | 新しい |
| `ComingSoonPage/` | 準備中の表示（白紙ボード） | `/BlankBoardPage` | |

URL の書き方（`/MemoPage` など大文字が混ざる形）は古いままにそろえている（P9）。

### 5.1 `MangaListPage/` — 漫画一覧

| ファイル | 役目 |
|---|---|
| `MangaListPage.tsx` | 作った漫画を並べ、「新規作成」の枠・続きの編集・削除の入口にする |
| `StartMangaDialog.tsx` | 始め方の窓：ストーリーを1つ選ぶか、今ある白紙ボードを選んで漫画を作る（最初の見開きに基本枠を置いてから開く） |
| `BoardChoiceList.tsx` | 始め方の窓の「今あるボードから」の一覧（ストーリーの入ったボードだけ） |
| `useMangaList.ts` | 一覧の読み込みと削除（画面ごとの hook。P2） |

昔は、ここに「ストーリー選択画面」（`CreateMangaPage/TopicChoice.tsx`）があり、ストーリーを選んでから作成画面へ進んだ。1つのストーリーから漫画を何本も作れるよう、漫画一覧に作り替えた（#79。古い URL `/TopicChoice` は一覧へ案内する）。

### 5.2 `CreateMangaPage/` — 漫画作成

アプリで一番複雑な画面。**`editor/` は「作品のデータと計算」、`layout/` は「画面に見える部品」** に分けている。

```
CreateMangaPage.tsx（画面：部品を並べ、つなぐだけ）
 ├─ editor/useMangaEditor.ts …… 読み込み・保存・書きかけの退避
 │    └─ editor/mangaEditorReducer.ts …… 作品の変更はすべてここを通る（元に戻すの履歴も）
 │         ├─ editor/frameEdits.ts・stacking.ts・balloonActions.ts …… 変更の計算
 │         └─ editor/canvasConvert.ts …… 保存の形 ⇔ 画面の形
 ├─ editor/useMaterialLibrary.ts …… 素材フォルダと素材（読み込みと画像の追加）
 ├─ editor/useSpreadExport.ts …… PNG の書き出し
 ├─ layout/（ヘッダー・アイコンの欄・キャンバス・見開き一覧・素材一覧…）
 └─ board/（原稿の下の白紙ボード。ボードはほかの漫画とも共有するので、原稿の保存とは別に、変えたらすぐ保存する）
```

たとえ：`editor/` は**台本と小道具の係**（何がどこにあるかを決める）、`layout/` は**舞台**（それを見せて、客の操作を係に伝える）。舞台の上では位置の計算をしない。

**なぜ分けたか**
- キャンバスの中は、自動のテストで確かめるのが難しい。そこで、位置の計算や変更は `editor/` の **React にもキャンバスにも頼らない関数**にして、テストで確かめる（P4・P8）
- 作品の変更を1か所（reducer）に集めると、「元に戻す」と「保存していない変更」の判定を1か所で正しく作れる（P3）
- 昔の作成画面は、1つの大きなファイルと `utils/DragAndDrop.tsx` で、画面の上の位置を直接動かしていた。コマ枠・見開き・元に戻すを入れるため、キャンバスのライブラリ（Konva）を使って作り直した（#79）

#### `editor/` — 作品のデータと計算

| ファイル | 役目 | 主なつながり |
|---|---|---|
| `useMangaEditor.ts` | 漫画の読み込み・保存・見開きの追加/削除/並べ替え・書きかけの退避をまとめる hook | `api/mangas.ts`、reducer、`draftStore` |
| `createMangaWithBaseFrames.ts` | 漫画を作るとき・見開きを足すときに、新しい見開きへ基本枠を置いて保存する（設計ルール M19）。漫画を作る入口が2つあるので、ここにまとめた | `useMangaEditor`、`MangaListPage/StartMangaDialog` |
| `mangaEditorReducer.ts` | 編集中の作品の持ち方。**変更はすべてここを通る**。元に戻す（最大20回）、見開きごとの「保存していない変更」の判定 | 下の計算のファイル |
| `canvasConvert.ts` | 保存の形（API）と画面の形の**変換**を1か所で。座標の決まり（1ページ 1000×1414、見開きの左上から）もここに書いてある | `types/Manga.ts` |
| `frameEdits.ts` | コマ枠を考えた移動・大きさの変更・枠への出し入れ・枠の区切り | reducer、`SpreadCanvas` |
| `stacking.ts` | 重ね順（前面へ・背面へなど） | reducer |
| `balloonActions.ts` | 吹き出しの操作（置く・文字・書き方・白紙ボードの文を貼る）。reducer が長くなりすぎないよう分けた | reducer |
| `balloonText.ts` | 吹き出しの文字の決まりと、縦書きで1文字ずつ置く位置の計算（Konva は縦書きができないため） | `CanvasNodes` |
| `itemsAt.ts` | 1点にある物を手前から並べる（右クリックの「この場所にある物」）。白紙ボードの文を貼る先の吹き出しも探す（`balloonAt`） | `usePickUnder`・`PasteLayer` |
| `editingBalloon.ts` | 文字を入力している吹き出しの、入力欄を重ねる位置（`SpreadCanvas` が300行を超えないよう分けた） | `SpreadCanvas` |
| `draftStore.ts` | 保存していない見開きを端末に退避する。利用者ごとに分ける | `useMangaEditor` |
| `spreadName.ts` | 見開きの名前「1–2 ページ」（ページ番号は保存せず数える） | 見開き一覧など |
| `useMaterialLibrary.ts` | 素材フォルダと素材の読み込みと、画像の追加（作る・消す・移すのは素材画面）。タブに戻ったときに読み直す | `api/folders.ts`・`utils/uploadMaterials.ts` |
| `missingMaterials.ts` | 素材画面で消された素材の配置を、端末に退避した書きかけから外す計算 | reducer、画面 |
| `useSpreadExport.ts` | 見開きの PNG 書き出しの流れ（撮る → 名前を付けて保存させる） | `exportFile`、`SpreadCanvas` |
| `exportFile.ts` | 書き出しの決まり（大きさ・ファイル名）と、ファイルを保存させる処理 | `useSpreadExport` |

#### `layout/` — 画面に見える部品

| ファイル | 役目 | 主なつながり |
|---|---|---|
| `EditorHeader.tsx` | ヘッダーの漫画の情報（タイトル・ストーリー・保存していない変更・書き出し・保存） | 画面 |
| `FolderStrip.tsx` | ヘッダーの素材フォルダの帯（選ぶだけ。作るのは素材画面） | `useMaterialLibrary` |
| `ToolRail.tsx`・`ToolIcons.tsx` | 左端の編集アイコンの欄と、その絵（ライブラリを足さず SVG で描く） | 画面 |
| `SpreadCanvas.tsx` | **編集キャンバス**。表示中の見開きを Konva で描き、操作（選ぶ・動かす・大きさ・素材を落とす・区切る）を画面へ伝える | 下のファイル、`frameEdits` |
| `CanvasNodes.tsx` | キャンバスに描く1つ1つの物（素材・コマ枠・枠の中の物・吹き出し） | `SpreadCanvas` |
| `useFitScale.ts` | 見開き全体が収まる倍率を計算する | `SpreadCanvas` |
| `useMaterialDrop.ts` | 素材一覧からキャンバスへ、素材をドラッグして落とす | `SpreadCanvas` |
| `usePickUnder.ts`・`ItemPickMenu.tsx` | 右クリックで「この場所にある物」の一覧を出し、下の物を選ぶ | `SpreadCanvas`、`itemsAt` |
| `BalloonTextEditor.tsx` | 吹き出しの文字の入力欄（キャンバスには文字を打てないので、入力の間だけ上に重ねる） | `SpreadCanvas` |
| `exportStage.ts` | キャンバスを、画面だけの印（持ち手・点線など）を一瞬隠して PNG に撮る | `SpreadCanvas` |
| `SplitOptions.tsx` | 区切るモードの欄（隙間の太さ） | 画面 |
| `PasteLayer.tsx` | 白紙ボードの文を選んでいる間（貼るモード）、紙を覆う透明な板。押した所の吹き出し（無ければ点）を伝える | `SpreadCanvas` |
| `PasteBar.tsx` | 貼るモードの間、画面の下にいつも出す帯（選んだ文と「やめる」） | 画面 |
| `SpreadList.tsx` | 原稿の下の見開き一覧（切り替え・並べ替え・追加。削除は「…」の中） | 画面、`SpreadThumbnail` |
| `SpreadThumbnail.tsx` | 見開き一覧のサムネイル（枠の線・素材・吹き出しの形。Konva を使わず SVG で描く）。ホームの漫画のカード・詳しく見る画面でも使う | `canvasConvert` |
| `MaterialPalette.tsx` | 右の列の素材一覧と「＋ 追加」（原稿へドラッグして置く。運ぶデータの種類は `useMaterialDrop` と同じ名前を使う）。素材画面でも使い、そのときは名前で探す欄と素材ごとの「…」も出す | `useMaterialDrop` |

#### `board/` — 原稿の下の白紙ボード

見た目や操作を後から変えやすいよう、部品を分けている（2026-12-11）。

| ファイル | 役目 | 主なつながり |
|---|---|---|
| `BoardSection.tsx` | ボードの枠。名前と構想・向き・流れと両側の枠・足す物を選ぶ窓・ストーリーを外す確認を組み合わせる（縦長は3列で上から下へ、横長は3段で右から左へ） | 画面 |
| `BoardInfo.tsx` | ボードの名前と構想（その場で直し、欄から離れたら保存） | `BoardSection` |
| `BoardOrientationSwitch.tsx` | ボードの向き（横長／縦長）の切り替え | `BoardSection` |
| `BoardFlowCell.tsx` | 中央の流れの1行（ストーリーの題の帯と「…」のメニュー・あらすじ・セリフ。セリフの行は押すと吹き出しに貼る文として選ぶ） | `BoardSection` |
| `BoardFrame.tsx` | 流れの1行の横の枠（空いていれば「＋ ここに置く」、置いていればアイデア帳のカード） | `BoardSection` |
| `BoardMemoCard.tsx` | 枠に置いたアイデア帳のカードと「…」のメニュー | `BoardFrame` |
| `BoardSelectionButton.tsx` | ボードの文字をなぞって選んだとき、そばに出す「吹き出しに使う」ボタン | `BoardSection` |
| `pickedText.ts` | 吹き出しに貼る文（選んだ文と、選んだ元）の形と、帯に出すときに縮める処理 | `BoardSection`・`PasteBar` |
| `usePasteFromBoard.ts` | 貼るモードの状態と、貼る処理（吹き出しに足す・新しい吹き出しを作る） | 画面 |
| `BoardAddDialog.tsx` | 足す物を選ぶ窓（ストーリーをつなげる／アイデア帳を置く） | `api/stories.ts`・`api/memos.ts` |
| `useBoard.ts` | ボードの読み込み（窓が前に来たら読み直す）・名前・構想・向きの保存・並べた物の置き換え。並べたストーリーが変わったら、ヘッダーのストーリー欄にも伝える | `api/boards.ts`、reducer |
| `boardItems.ts` | 流れを行に分ける（アイデア帳を行の横に割り当てる）・ストーリーをつなげる・外す・前後へ・アイデア帳を置く・外す・外せるかの判定・編集画面の住所（React に頼らない関数。テストする） | |

`SpreadCanvas.tsx` が300行を超えそうになるたび、倍率・素材を落とす処理・下の物を選ぶ処理を `use〜.ts` に分けてきた（P7）。`CreateMangaPage.tsx` は今423行あり、次に機能を足すときに分ける候補。

### 5.3 `MaterialPage/` — 素材画面

漫画作成画面と同じ構図：原稿の欄にあたる場所にフォルダのカード、右に漫画作成画面と同じ素材の列（`CreateMangaPage/layout/MaterialPalette.tsx` を使い回す）（[Material.md](../../02-screen-design/specifications/Material.md)）。素材を消すと、置いたすべての漫画から配置も消えるので、消す操作と、フォルダを作る・素材をほかのフォルダへ移す操作は、ここにまとめた。

| ファイル | 役目 |
|---|---|
| `MaterialPage.tsx` | 画面。フォルダのカードと素材の列を並べ、削除の確認の窓（使っている漫画の数を出す）・フォルダを作る窓・アイコンを選ぶ窓を開く |
| `FolderGrid.tsx` | 左の欄：「新しいフォルダを作る」の枠と、フォルダのカード（漫画一覧のカードの並べ方）。カードごとの「…」。素材をカードへ落とすと、そのフォルダへ移す |
| `CreateFolderDialog.tsx` | フォルダの名前を入れて作る窓 |
| `FolderIconDialog.tsx` | フォルダのアイコンにする絵を選ぶ窓 |
| `materialSearch.ts` | 名前で探すときの比べ方（全角・半角、大文字・小文字の違いを気にしない） |
| `useMaterialPage.ts` | フォルダと全フォルダの素材の読み込み・作成・アップロード・移動・削除（画面ごとの hook。P2） |

---|---|
| `MaterialPage.tsx` | 画面。左右の列を並べ、削除の確認の窓（使っている漫画の数を出す）を開く |
| `FolderList.tsx` | 左の列：フォルダの一覧と、フォルダを作る欄。フォルダごとの「…」 |
| `MaterialGrid.tsx` | 右の列：素材の一覧、名前で探す欄、画像を追加するボタン。素材ごとの「…」 |
| `materialSearch.ts` | 名前で探すときの比べ方（全角・半角、大文字・小文字の違いを気にしない） |
| `useMaterialPage.ts` | フォルダと全フォルダの素材の読み込み・作成・アップロード・削除（画面ごとの hook。P2） |

---


### 5.4 `StoryCreatePage/` — ストーリー創作

左の入力欄で新しく作り、右の一覧から選ぶと同じ欄で直せる（新規と編集を1つの欄にそろえた。2026-12）。

| ファイル | 役目 |
|---|---|
| `StoryCreatePage.tsx` | 画面の組み立て。保存していない変更があるときに、別のストーリーを開く前に確かめる窓 |
| `useStoryPage.ts` | ストーリー・アイデア帳の読み込み、左の欄の中身（`draft`）、保存（ストーリー → セリフの順に送る）・削除（画面ごとの hook。P2）。ホームの詳しく見る画面の「編集」から来たとき（`?storyId=`）は、読み込みの後でそのストーリーを開く |
| `storyDraft.ts` | 左の欄の中身の形と、保存したときとの見比べ |
| `StoryForm.tsx` | 左の入力欄（タイトル・あらすじ・ジャンル・吹き出しの書き方・セリフ）と保存のボタン |
| `StoryReference.tsx` | 右の列：ストーリーの一覧（ジャンルで絞り込み・「…」から削除）と、アイデア帳（読むだけ）の切り替え |
| `StoryDeleteDialog.tsx` | 消す前に、使っている漫画を調べる。使われていれば消させず、漫画の題を出す |

### 5.5 `MemoPage/` — アイデア帳

右の一覧から真ん中へドラッグ（または押す）して開き、同時に3つまで並べて書ける（画面が狭いときは2つ。2026-12 に作り直した）。欄ごとに書き方（横／縦）と保存がある。

| ファイル | 役目 |
|---|---|
| `MemoPage.tsx` | 画面の組み立て：開いている欄を並べ、空いている所（「＋ 新しいアイデア帳」とドラッグを落とす場所）を出す。保存していない欄を閉じる・入れ替える前に確かめる窓 |
| `useMemoPage.ts` | 一覧の読み込み、開いている欄、開く・入れ替える・閉じる・保存・削除（画面ごとの hook。P2）。画面の幅で開ける数を変える。ホームの詳しく見る画面の「編集」から来たとき（`?memoId=`）は、読み込みの後でそのアイデア帳を開く。選べるテーマも読み、テーマの窓で変えた結果を一覧と欄に写す |
| `memoSlot.ts` | 欄1つの形（保存したときの中身と見比べて「保存していない変更」を出す）、開ける数、ドラッグの種類の名前、書きかけを端末（sessionStorage）に残す・戻す（A1） |
| `MemoColumn.tsx` | 真ん中の欄1つ：タイトル・書き方の切り替え・閉じる・テーマ・本文・保存。一覧のカードを落とせる |
| `MemoThemeSelect.tsx` | 欄のタイトルの下の「テーマ［… ▾］」（なし・最初からある7つ・自分のテーマ・「テーマを足す・直す…」） |
| `MemoThemeDialog.tsx` | 自分のテーマを足す・名前を変える・消す窓。消す前に、そのテーマのアイデア帳の数を出す |
| `MemoList.tsx` | 右の一覧：カード（ドラッグできる・押すと開く・「…」から削除） |
| `MemoDeleteDialog.tsx` | 消す前の確認 |

前は、横書きと縦書きの欄が2つ並び、一覧の1件の表示を `components/MemoItem.tsx` に置いていた。作り直しで使わなくなったので消した。
## 6. `utils/` — 小さな道具

| ファイル | 役目 |
|---|---|
| `api.ts` | バックエンドを呼ぶ**共通の入口**（`apiFetch`）。合言葉（JWT）を付けて送り、合言葉が無い・期限切れ・偽物（401）ならログイン画面へ戻す。ログイン・登録には合言葉を付けない |
| `redirect.ts` | ログイン画面へ移る（テストで差し替えられるよう、1つの関数に分けた） |
| `messages.ts` | 画面の文字の**辞書**。サーバーのエラーの `code` も、ここで文章にする（P5。英語版を作るときは言語ごとに用意する）。**新しく作る・作り直す画面の文字（ボタン・ラベル・`aria-label`・`alert` の文など）は、直接書かずにここへ置き、`messageFor("項目名")` で使う**。項目名は画面ごとの頭文字（`HEADER_`・`MENU_`・`MANGA_LIST_`・`EDITOR_` など）。共通の部品と、漫画一覧・漫画作成は移し済み。古い画面は作り直すときに移す |
| `imageSrc.ts` | 素材の画像の住所に、サーバーの住所を補う（DB にはサーバー名を含めずに保存するため） |
| `imageUpload.ts` | 画像を送る前の確かめ（種類・大きさ）。本当の確認はサーバーが行い、ここは早く知らせるためのもの |
| `folderCover.ts` | フォルダのアイコンにする絵の決め方（選んだ絵、無ければ最初の素材）。素材画面と漫画作成画面のフォルダの帯で共通 |
| `uploadMaterials.ts` | 素材の画像をまとめて上げる（1枚ずつ。だめな物は理由を知らせて残りは続ける）。素材画面と漫画作成画面で共通 |
| `formatDate.ts` | 日付を「2026/11/13」の形にする |
| `relativeTime.ts` | 更新の時刻を「3時間前」の形にする（7日以上前は `formatDate` の日付）。ホームのカードで使う |
| `memoTheme.ts` | テーマの画面の名前（最初からある7つは辞書から、自分のテーマは名前のまま）。アイデア帳の画面とホームで使う |
| `genreNames.ts` | ジャンル名の表記ゆれをまとめる（バックエンドの `GenreNames` と同じ決まり。同じジャンルを2つ入れないために使う） |
| `searchHighlight.ts` | ヘッダーの検索で、画面の中の一致した文字を光らせる |
| `isComposing.ts` | 日本語入力などで、変換の途中のキー操作かを見分ける（変換を確定する Enter・変換をやめる Escape で、欄の確定や画面の操作が動かないように。Safari の `keyCode` 229 も見る）。Enter・Escape を見る入力欄で使う |

`hooks/useLoginUser.ts` は、端末に覚えたログイン中の利用者の情報を読む（お試し中は、お試しの利用者）。`hooks/useRememberedOpen.ts` は、左のメニュー・右の枠を開いているかを、それぞれの名前（`leftMenuOpen`・`rightPanelOpen`）で端末（localStorage）に覚える（読めないときは開いた状態）。

---

## 7. `types/` — データの形

サーバーとやりとりするデータの形（TypeScript の型）。名前はサーバーのデータの種類に合わせる。

| ファイル | 中身 |
|---|---|
| `Manga.ts` | 漫画・話・見開き・ページ・配置（素材・コマ枠・吹き出し）。座標は仮の原稿用紙の上の値 |
| `Folder.ts`・`Material.ts` | 素材フォルダと素材 |
| `Story.ts`・`Dialogue.ts` | ストーリーとセリフ |
| `Board.ts` | 白紙ボードと、流れのストーリー・枠に置いたアイデア帳 |
| `Memo.ts` | アイデア帳（昔の名前「メモ」のまま。API や DB の名前に合わせている）と、付いているテーマ |
| `MemoTheme.ts` | テーマの一覧の1行（使っているアイデア帳の数つき） |
| `User.ts` | 利用者 |

---

## 作成情報

| 項目 | 内容 |
|------|------|
| 作成日 | 2026-11-23 |
| 最終更新日 | 2026-11-30 |
| 更新者 | Ren Nakamoto |
