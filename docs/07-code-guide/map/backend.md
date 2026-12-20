# バックエンドの地図（`RebuildJava`）

> サーバー側のフォルダとファイルが「何の役目で、どことつながり、なぜ分かれているか」。
> 細かさはファイル単位まで（[README の決まり](../README.md#3-古くしないための決まり)）。各ファイルの中身は、ファイルの先頭のコメントとテストを見る。

---

## 1. 全体の形

### リクエストの流れ

画面から届いたリクエストは、次の順に流れる。**左ほど画面に近く、右ほど DB に近い。**

```
画面 → [門番] SecurityConfig  →  Controller  →  Service  →  Repository  →  DB（MySQL）
        合言葉を確かめる          受付             仕事          棚から出し入れ
                                  DTO で受け取り・返す           Entity（表の1行）
```

たとえ：役所の窓口。**門番（SecurityConfig）** が入館証（合言葉）を確かめ、**受付（Controller）** が申請書（DTO）を受け取って担当へ回し、**担当（Service）** が「この人の書類か」を確かめて仕事をし、**書庫係（Repository）** が棚（DB の表）から書類（Entity）を出し入れする。受付は仕事をせず、担当は棚の場所を知らない。だから、決まり（持ち主の確かめ方など）を担当の1か所で守れる。

### どの API も同じ形

データを扱う API は、すべて同じ形をなぞっている（段階1で、メモを「型」にして揃えた）。

| 決まり | どこで | 設計ルール |
|---|---|---|
| 合言葉（JWT）が無ければ断る | `SecurityConfig` | 3章 |
| 本人の ID は、送られてきた値ではなく**合言葉から**決める | `security/CurrentUser` → Controller | B1 |
| 取るときは、最初から**持ち主で絞る**。他人の物も「無い」（404）にする | Service・Repository | B2・B3 |
| 受け取る形・返す形は **DTO**。Entity をそのまま返さない | `dto/` | H4 |
| エラーの返し方は**1か所**にまとめる | `exception/GlobalExceptionHandler` | I1〜I3 |
| 表の形の変更は **Flyway** の番号付きのファイルで | `resources/db/migration/` | 4章 |

---

## 2. 一番上の階層（`RebuildJava/`）

| ファイル・フォルダ | 役目 |
|---|---|
| `build.gradle` | 使うライブラリと、ビルドの設定（Gradle）。見本データを書き出す手元専用のタスク（`exportSampleData`）もここ |
| `gradlew`・`gradle/` | Gradle を入れなくても動かせる仕組み（`./gradlew test` など） |
| `Dockerfile` | バックエンドの Docker のイメージの作り方（`compose.yml` から使う。本番の EC2 でもこれで作る） |
| `src/main/java/…/demo/` | 本体（[3章](#3-本体srcmainjavacomexampledemo)） |
| `src/main/resources/` | 設定と DB の構造の変更（[4章](#4-設定と-db-の構造srcmainresources)） |
| `src/test/` | テスト（[5章](#5-テストsrctest)） |
| `uploads/` | **利用者が上げた画像の実体**（プロフィール画像・素材）。Docker と共有。作業やテストで消さない・上書きしない |
| `build/`・`bin/`・`Servers/`・`HELP.md` | ビルドの結果、Eclipse の設定、Spring の作成時のひな形（コードではない） |

---

## 3. 本体（`src/main/java/com/example/demo/`）

`ActorStoryJavaApplication.java` がアプリの**入口**（ここから Spring Boot が起動し、下のフォルダの部品を自動で見つけてつなぐ）。

### 3.1 `config/` — 全体の設定

| ファイル | 役目 |
|---|---|
| `SecurityConfig.java` | **門番**。合言葉なしで使える入口（ログイン・登録・画像の配信・起動の確認・`/error`）だけを並べ、それ以外はすべて合言葉を必須にする。パスワードのハッシュ化（BCrypt）、CORS（どの画面の住所から呼べるか）もここ1か所 |
| `JwtConfig.java` | 合言葉の署名と確認に使う鍵。鍵は環境変数 `JWT_SECRET` から受け取る（無いと起動しない） |
| `WebConfig.java` | 上げた画像（`uploads/`）を `/uploads/**` の住所で配る |

### 3.2 `controller/` — 受付

住所（URL）と処理をつなぐ。受け取った値を確かめ（`@Valid`）、Service を呼び、返事を返すだけ。

| ファイル | 住所 | 中身 |
|---|---|---|
| `AuthController.java` | `/api/auth/login`・`/api/auth/register` | ログインと登録（合言葉が要らない入口）。登録には招待コード（環境変数 `INVITE_CODE`）が要る |
| `UserController.java` | `/api/users/me` | 自分の情報、プロフィール画像の変更 |
| `MemoController.java` | `/api/memos` | アイデア帳（API の名前は昔の「メモ」のまま）。消す前に、並べている白紙ボードを調べる |
| `StoryController.java` | `/api/stories` | ストーリー（一覧・作成・置き換え・消す前に使っている漫画と並べている白紙ボードを調べる・削除） |
| `MemoThemeController.java` | `/api/memo-themes` | アイデア帳のテーマ（決まった7つと、自分で足したもの）の一覧・足す・直す・消す |
| `GenreController.java` | `/api/genres/suggestions` | 入力中のジャンルの候補 |
| `DialogueController.java` | `/api/stories/{storyId}/dialogues` | セリフ（一覧・追加・まとめて置き換え。ストーリーの子なので、ストーリーの下の住所） |
| `FolderController.java` | `/api/folders`、`/api/folders/{id}/materials` | 素材フォルダ（作る・アイコンの絵・中の素材ごと消す）と、フォルダの中の素材（一覧・アップロード） |
| `MaterialController.java` | `/api/materials/{id}` | 素材を消す・消す前に使っている漫画の数を数える・別のフォルダへ移す（フォルダを通さない操作） |
| `MangaController.java` | `/api/mangas` | 漫画（一覧・作成・開く・名前の変更・削除） |
| `BoardController.java` | `/api/boards` | 白紙ボード（一覧・中身・名前と構想の変更・並べた物のまとめての置き換え）。ボードは漫画を作るときにできるので、ここでは作らない |
| `MangaSpreadController.java` | `/api/manga-episodes/…`、`/api/manga-spreads/…` | 見開き（追加・並べ替え・配置の保存・削除） |
| `ActorStoryJavaController.java` | `/` | 起動の確認（自動デプロイが、起動したかをここで確かめる） |

### 3.3 `service/` — 仕事

| ファイル | 役目 |
|---|---|
| `MemoService`・`StoryService` | アイデア帳・ストーリーの操作。本人の物だけを扱う。`StoryService` は、ジャンルの付け替えと候補、漫画で使われているストーリーを消させない判定（F3 の例外）も受け持つ |
| `MemoThemeService` | アイデア帳のテーマ。自分のテーマだけを足す・直す・消す（20文字・30個まで、同じ名前は 409）。消すと、付けていたアイデア帳は「なし」に戻す |
| `GenreNames` | ジャンル名の表記ゆれ（全角・半角、ひらがな・カタカナ、大文字・小文字、空白）をまとめる |
| `DialogueService` | セリフの操作。先に親のストーリーが本人の物かを確かめる（B4） |
| `FolderService`・`MaterialService` | フォルダと素材の操作。素材はフォルダとは別に持ち主を持つ。画像の実体はディスクに保存する。フォルダを消すのは、画像のファイルも消すため `MaterialService` が受け持つ |
| `ImageValidator` | 上げられたファイルが本当に画像（PNG・JPEG・WebP）かを、**ファイルの先頭の数バイト**で確かめる（名前や申告は書き換えられるので使わない。L1〜L3） |
| `UserService` | 登録（パスワードをハッシュ化して保存）、プロフィール画像の変更 |
| `SampleDataService`・`SampleData` | 新しく登録した人に、見本データ（アイデア帳・ストーリー・白紙ボード。REQ-010）の写しを入れる。`SampleData` は見本のファイルの形。全部入れるか、何も入れないか。入れられなくても登録は成功させる（`AuthController` が受け止めてログに残す） |
| `TokenService` | 合言葉（JWT）を発行する |
| `LoginAttemptService` | ログインの失敗の回数を数え、5回続けて失敗したら15分止める（A5。回数はサーバーのメモリに覚える） |
| `MangaService` | 漫画の操作。作るときに、話・最初の見開きも一緒に作る。ストーリーから作るときは白紙ボードも作り、今あるボードから作るときは、ストーリーが入っているかを確かめる |
| `BoardService` | 白紙ボードの操作。並べたストーリー・アイデア帳を、通しの番号で1つの並びにする（M15）。漫画が使うボードのストーリーを全部外させない（M14） |
| `MangaSpreadService` | 見開きの操作。持ち主は「見開き → 話 → 漫画」とたどって判定する。同じ話への操作は1つずつ順に行う（鍵をかける） |
| `MangaTreeBuilder` | DB の平らな行（話・ページ・配置）を、API で返す入れ子の形（話 → 見開き → ページ → 配置）に組み立てる |

### 3.4 `repository/` — 書庫係

DB の表と1対1。Spring Data JPA が、**メソッドの名前から SQL を作る**（例：`findByIdAndUserId` → 「この ID で、この持ち主の行」）。名前から作れない物（並べ替えの名前の読み違いなど）は、`@Query` で直接書いている。

`MemoRepository`・`MemoThemeRepository`・`StoryRepository`・`FolderRepository`・`MaterialRepository`・`DialogueRepository`・`UserRepository`・`MangaRepository`・`MangaEpisodeRepository`・`MangaSpreadRepository`・`MangaPageRepository`・`MangaItemRepository`・`BoardRepository`・`BoardStoryRepository`・`BoardMemoRepository`・`GenreRepository`・`StoryGenreRepository`

### 3.5 `entity/` — 表の1行

DB の表の1行を、Java の物として表す。列の名前・型は、Flyway で作った表と合っていないと起動しない（`ddl-auto=validate`）。

| ファイル | 表 | 中身 |
|---|---|---|
| `User` | `users` | 利用者（パスワードはハッシュ。外へ返さない） |
| `Memo` | `memos` | アイデア帳 |
| `MemoTheme` | `memo_themes` | アイデア帳のテーマ（決まった7つは持ち主が空で `code` を持つ） |
| `Story`・`Dialogue` | `stories`・`dialogues` | ストーリー（吹き出しの最初の書き方を持つ）とセリフ |
| `Genre`・`StoryGenre` | `genres`・`story_genres` | ジャンル（全員で1つの表）と、ストーリーとのつなぎ（3つまで） |
| `Folder`・`Material` | `folders`・`materials` | 素材フォルダと素材 |
| `Manga` | `mangas` | 漫画。白紙ボードを必ず1つ使う |
| `MangaEpisode` | `manga_episodes` | 話（今の画面は1話だけ使う） |
| `MangaSpread` | `manga_spreads` | 見開きの組（「この2ページで1つ」） |
| `MangaPage` | `manga_pages` | ページ（順番だけを保存し、ページ番号は保存しない） |
| `MangaItem` | `manga_items` | ページに置いた物（素材・コマ枠・吹き出し）。コマ枠の中の物は、枠の ID を持つ |
| `Board`・`BoardStory`・`BoardMemo` | `boards`・`board_stories`・`board_memos` | 白紙ボードと、ボードに並べたストーリー・アイデア帳 |

漫画の表のつながり：**漫画 → 話 → 見開きの組 → ページ → 置いた物**。詳しくは テーブル定義。

### 3.6 `dto/` — 受け取る形・返す形

画面とやりとりするデータの形。Entity をそのまま返さないのは、**返してはいけない列（パスワード・持ち主の ID など）を誤って返さない**ため、そして表の形を変えても API の形を守れるため（H4）。

- `〜Request`：受け取る形。持ち主（userId）は受け取らない（合言葉から決めるため）。長さなどの決まりを `@NotBlank`・`@Size` で書く
- `〜Response`：返す形。Entity から詰め替える
- `ItemsResponse`：一覧は配列をそのまま返さず `{ "items": [...] }` にする（後から「ページ分け」の項目を足せるように。H6）

### 3.7 `exception/` — エラー

| ファイル | 役目 |
|---|---|
| `GlobalExceptionHandler.java` | エラーの返し方を1か所にまとめる。形は標準の Problem Details に、エラーの種類の名前（`code`）を足したもの。画面は `code` を辞書で文章にする |
| `NotFoundException.java` | 「無い」（404）。他人の物も、これで「無い」にする（B3） |
| `ApiException.java` | それ以外の、利用者に伝えるエラー（409・400 など）。番号と `code` だけを持つ |

### 3.8 `security/`

| ファイル | 役目 |
|---|---|
| `CurrentUser.java` | 合言葉から、ログインしている本人の ID を取り出す。Controller はここから本人を決める（B1） |

---

## 4. 設定と DB の構造（`src/main/resources/`）

| ファイル・フォルダ | 役目 |
|---|---|
| `application.properties` | 設定。DB の接続先、画像の保存先と大きさの上限、合言葉の有効期限、CORS で許す画面の住所、漫画の上限（見開き・置く物の数）など。鍵や招待コードは書かず、環境変数から受け取る |
| `sample-data/sample-data.json` | 新しく登録した人に入れる見本データ（`SampleDataService` が読む）。見本用のアカウントから書き出して作る（[作り直し方](../../08-getting-started/sample-data.md)） |
| `db/migration/V1〜V12__〜.sql` | **Flyway** の DB の構造の変更。起動のたびに、まだ当てていない番号のファイルだけを順に当てる。V1 は本番の表の形をそのまま写した物（2026-10-27）。**本番に出したファイルは書き換えず**、変えるときは次の番号のファイルを足す |

| 番号 | 内容 |
|---|---|
| V1 | 出発点（その時の本番の形） |
| V2〜V5 | メモ・ストーリー・セリフ・フォルダ・素材に、持ち主・見せる範囲・日時・外部キーを足す（段階1） |
| V6 | 漫画（漫画・話・見開きの組・ページ）と白紙ボードの表 |
| V7 | 漫画の配置（素材・コマ枠・吹き出し）の表 |
| V8 | 古い漫画作成画面の配置の表（`manga_panels`）を消す |
| V9 | フォルダのアイコンにする絵 |
| V10 | ジャンルの表とストーリーとのつなぎ、ストーリーの縦書き・横書き |
| V11 | 白紙ボードに並べたアイデア帳の表 |
| V12 | アイデア帳のテーマの表（決まった7つを入れる）と、アイデア帳のテーマの列 |

`static/`・`templates/` は空（画面は React が作るので、サーバーは画面を返さない）。

---

## 5. テスト（`src/test/`）

`src/test/java/com/example/demo/` に、API ごとにテストのファイルを置いている。**本物の MySQL に接続し**、MockMvc で API を呼んで確かめる（DB を偽物にしないのは、SQL・外部キー・Flyway の誤りも見つけるため）。

| 種類 | ファイル |
|---|---|
| API ごと | `AuthApiTest`・`UserApiTest`・`MemoApiTest`・`MemoThemeApiTest`・`StoryApiTest`・`DialogueApiTest`・`FolderApiTest`・`MangaApiTest`・`MangaSpreadApiTest`・`BoardApiTest` |
| 門番・設定 | `PublicPathsTest`（合言葉なしで使える入口）・`CorsTest`・`UploadsCorsTest`・`JwtConfigTest`・`RegistrationClosedTest`（招待コードが無いと登録できない）・`ErrorPathTest` |
| 画像 | `UploadLimitTest`（大きさの上限）・`UploadsServingTest`（配信） |
| 見本データ | `SampleDataTest`（登録で見本が入る・持ち主・ほかの人に入らない・書き出すと元に戻る）・`SampleDataFailureTest`（ファイルが壊れている・無い・中のつながりが正しくないときも、登録は成功し、見本は入らない）。使うファイルは `src/test/resources/sample-data-test/` |
| その他 | `LoginAttemptServiceTest`、`ActorStoryJavaApplicationTests`（起動できるか） |

各 API のテストでは、**別の利用者の物を読む・変える・消すと断られる**ことも確かめている（設計ルール C1）。`src/test/resources/config/application.properties` は、テストのときだけ使う設定（テスト用の招待コードなど）。

`tools/SampleDataExporter` はテストではなく、見本データを手元の DB から書き出す道具（`./gradlew exportSampleData`）。テストのフォルダに置くのは、本番に配る jar に入れないため。

手元でのテストの動かし方は、ルートの `CLAUDE.md` の「バックエンド」を見る（普段の開発用の DB とは別の、使い捨ての MySQL に接続する）。

---

## 6. 古い物と今後

| 物 | 状態 |
|---|---|
| 古い漫画作成画面の配置（`MangaPanel` 一式と表 `manga_panels`） | 新しい画面（#79）で使わなくなったので、2026-11-25 に消した（V8） |
| 画像の保存先 | 今は EC2 のディスク（`uploads/`）。S3 へ移す予定（ロードマップ段階4） |

---

## 作成情報

| 項目 | 内容 |
|------|------|
| 作成日 | 2026-11-24 |
| 最終更新日 | 2026-12-15 |
| 更新者 | Ren Nakamoto |
