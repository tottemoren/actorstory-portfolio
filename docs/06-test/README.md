# テスト

## 最初の1本の流れ（手で確かめる手順）

ロードマップ 段階2a の完了条件。登録済みの利用者が、ストーリーから見開きの PNG の書き出しまでを、迷わずに通せることを確かめる。同じ流れを、E2E テスト（`e2e/first-flow.spec.ts`）が自動で確かめる。

**準備**：アプリが動いていて、ログインできる利用者がいる（無ければ `/register` で招待コードを使って登録する）。素材にする画像（PNG・JPEG・WebP、5MB まで）を1枚用意する。

| No | 操作 | 期待する結果 |
|---|---|---|
| 1 | ログインする | ホーム（`/home`）が出る |
| 2 | 左のメニューの「ストーリー創作」を開き、タイトルとあらすじを入れて「保存」を押す | 「保存しました。」と出て、見出しが「編集中：（タイトル）」になる。右の「ストーリー」の一覧に増える |
| 3 | 左のメニューの「イラスト」（素材画面）を開き、「新しいフォルダを作る」→ 名前を入れて「作る」 | フォルダができ、右の列の見出しがそのフォルダの名前になる |
| 4 | 右の列の「＋ 追加」で画像を選ぶ | 右の列に、上げた画像が出る |
| 5 | 左のメニューの「漫画創作」を開き、「新規で漫画を作成する」を押す | 「どのストーリーから作りますか？」の窓が出て、2 で作ったストーリーが並ぶ |
| 6 | 2 のストーリーを押す | 漫画作成画面が開き、見開き（1–2 ページ）が1つある。ヘッダーにストーリーの名前が出る |
| 7 | 開いた見開きを見る | 左右のページに、ページの基本枠（コマ枠）が最初から付いている（左のアイコンの列の「基本枠を置く」は押せない） |
| 8 | 右の列の画像を、右のページの枠の中へドラッグして離す | 運んでいる間、入る先の枠が光る。離すと素材が置かれ、枠の外にはみ出た所は隠れる。ヘッダーに「保存していない変更があります」が出る |
| 9 | アイコンの列の「吹き出しを追加」を押し、文字を入れて Esc を押す | 右のページの真ん中に吹き出しが出て、入れた文字が（最初は縦書きで）表示される |
| 10 | 原稿の下の見開き一覧の「＋ 見開きを追加」を押す | 「3–4 ページ」の見開きが増え、そちらが表示される |
| 11 | ヘッダーの「保存」を押す | 「保存しました」と出て、「保存していない変更があります」が消える |
| 12 | 画面を読み込み直す | 見開きが2つあり、1–2 ページに素材と吹き出しが残っている |
| 13 | 見開き一覧で「1–2 ページ」を押し、ヘッダーの「見開きを書き出す（PNG）」を押す | `（漫画のタイトル）_1-2.png` がダウンロードされる。画像の大きさは **4000×2828**（B4 の見開きを約200dpi）で、選んだ印（持ち手・ページの境目の点線）は写っていない |

## E2E テストの動かし方

E2E テストは、ブラウザ（Chromium）を自動で動かし、利用者と同じ操作で画面の流れを確かめる。道具は [Playwright](https://playwright.dev/)。テストは `RebuildReact/e2e/`、設定は `RebuildReact/playwright.config.ts`。

### 必要な物

- 手元のアプリが動いていること（`docker compose up -d`。画面は http://localhost:5173、バックエンドは 8080）
- Playwright のブラウザ（最初の1回だけ：`cd RebuildReact && npx playwright install chromium`）

### コマンド

```bash
cd RebuildReact
npm run test:e2e
```

`npm run test` は今までどおり Vitest だけを動かす（`e2e/` は読まない）。結果の画面は `npx playwright show-report` で開ける。

### 環境変数

| 名前 | 内容 | 無いとき |
|---|---|---|
| `E2E_BASE_URL` | テストする画面の住所 | `http://localhost:5173` |
| `E2E_INVITE_CODE` | 新規登録の招待コード（バックエンドの `INVITE_CODE` と同じ値） | 登録が要るテストを飛ばす（skip） |

招待コードは、画面・ログ・ファイルに出さない。手元では、`.env` の値を表示せずに渡す（`RebuildReact` の中で実行する。`../.env` はリポジトリの一番上の `.env`。worktree で作業しているときは、元のリポジトリの `.env` を指すように直す）：

```bash
E2E_INVITE_CODE="$(grep '^INVITE_CODE=' ../.env | cut -d= -f2-)" npm run test:e2e
```

Claude Code からは、このコマンドは Hooks（`.env` の中身の表示を止める）で止まるので、登録が要るテストは利用者が実行する。

### 今あるテスト

| ファイル | テスト | 確かめること |
|---|---|---|
| `e2e/smoke.spec.ts` | ログイン画面が出る | `/` に、ユーザー名・パスワードの入力欄とログインのボタンがある |
| `e2e/smoke.spec.ts` | 新しい利用者を登録してログインすると、漫画一覧が出る | 毎回違う利用者名で登録 → ログイン → `/MangaListPage` の見出しが出る |
| `e2e/first-flow.spec.ts` | 最初の1本の流れ | 上の「最初の1本の流れ」の 1〜13 を、新しく登録した利用者で通す。キャンバスの中は画面の部品として読めないので、置いた結果は「保存のときにサーバーが返した中身」（素材がコマ枠の中にある・吹き出しに文字がある）と、読み込み直したときの中身で確かめる。書き出しは、ダウンロードされた PNG の大きさ（4000×2828）を確かめる。手の確認だけで見るもの：8 の「入る先の枠が光る」と、13 の「選んだ印が写っていない」（画像の中身は自動では比べない） |
| `e2e/guest-mode.spec.ts` | お試しモード | ログイン画面の「登録せずに試す」→ 漫画一覧から見本の漫画を開く → 見本の素材をドラッグして置く → 保存 → 見開きの PNG（4000×2828）の書き出し。お試し中はサーバーを呼ばないので、招待コードが無くても飛ばさない（サーバーへ1回も送っていないことも確かめる） |

`e2e/support/account.ts` は、登録してログインするまでの共通の手順（2つのファイルで使う）。テスト用の画像は、テストの中でブラウザのキャンバスに図形を描いて作る（リポジトリに画像を置かない）。

登録が要るテストは、作った利用者・ストーリー・漫画・素材が、相手の DB とアップロードのフォルダに残る。手元の開発用の DB を汚したくないときは、下の「使い捨ての環境で動かす」を使う。

### 使い捨ての環境で動かす

手元の Docker の DB（3307）と `.env` に触れずに通すときの手順。ポートの番号は、ほかの作業と重ならなければ何でもよい（例：DB 3312・バックエンド 8094・画面 5194）。招待コードと JWT の鍵は、その場で作った使い捨ての値を使う（下の例では `openssl rand` で作り、画面には出さない）。

```bash
# 1. 使い捨ての MySQL（終わったら docker rm -f e2e-mysql で消す）
docker run -d --name e2e-mysql -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=RebuildDB_CloudCode -e MYSQL_USER=RebuildDB_CloudCode -e MYSQL_PASSWORD=RebuildDB_CloudCode -p 3312:3306 mysql:8.4
```

```bash
# 2. 使い捨ての招待コードと JWT の鍵を、一時ファイルに作る（値は画面に出さない）
printf 'export E2E_INVITE_CODE=e2e-%s\nexport JWT_SECRET=%s\n' "$(openssl rand -hex 8)" "$(openssl rand -base64 48)" > /tmp/e2e.env
```

```bash
# 3. バックエンド（リポジトリの一番上で実行。上げた画像は一時フォルダに保存し、uploads/ には書かない）
source /tmp/e2e.env && cd RebuildJava && INVITE_CODE="$E2E_INVITE_CODE" SPRING_DATASOURCE_URL=jdbc:mysql://127.0.0.1:3312/RebuildDB_CloudCode SPRING_DATASOURCE_USERNAME=RebuildDB_CloudCode SPRING_DATASOURCE_PASSWORD=RebuildDB_CloudCode APP_CORS_ALLOWED_ORIGINS=http://localhost:5194 ./gradlew bootRun --args="--server.port=8094 --file.upload-dir=/tmp/e2e-uploads/profile-images --file.materials-upload-dir=/tmp/e2e-uploads/materials"
```

```bash
# 4. 画面（別のターミナルで、RebuildReact で実行）
VITE_API_BASE_URL=http://localhost:8094 npx vite --port 5194 --strictPort
```

```bash
# 5. テスト（もう1つ別のターミナルで、RebuildReact で実行）
source /tmp/e2e.env && E2E_BASE_URL=http://localhost:5194 npm run test:e2e
```

終わったら、3・4 を止め、`docker rm -f e2e-mysql` と `rm -rf /tmp/e2e.env /tmp/e2e-uploads` で片付ける。
