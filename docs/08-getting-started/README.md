# 開発の始め方

> 途中から入るエンジニアが、**最初に読む手順書**。
> 目安は「**初日に手元で動かし、小さな変更を1つ PR に出せる**」こと。
> コードの中身の説明は [コードガイド](../07-code-guide/README.md) にあるので、ここでは「動かす・確かめる・出す」までを扱う。

---

## 1. 全体の流れ

1. 道具を入れる（[2章](#2-必要な道具)）
2. リポジトリを取ってきて、`.env` を作る（[3章](#3-env-を作る)）
3. Docker でまとめて起動し、ブラウザで開く（[4章](#4-動かす)）
4. テストと lint を通す（[5章](#5-テストと-lint)）
5. ブランチを切って小さな変更をし、PR を出す（[7章](#7-ブランチと-pr)）

つまずいたら [6章](#6-よくあるつまずき) を見る。

---

## 2. 必要な道具

| 道具 | 版 | 何に使うか | 版の根拠 |
|---|---|---|---|
| Git | 新しめのもの | コードの取得・コミット | |
| Docker Desktop（Docker Compose 付き） | 新しめのもの | フロント・バックエンド・MySQL をまとめて動かす | compose.yml |
| Node.js | **24**（npm 付き） | 手元でフロントのテスト・lint を動かす | CI（`.github/workflows/frontend-ci.yml`）が 24。コンテナの中は `RebuildReact/Dockerfile` の 22 |
| Java（JDK） | **21** | 手元でバックエンドのテストを動かす | `RebuildJava/build.gradle` の toolchain が 21。CI は Temurin 21 |

- 画面を動かすだけなら Docker だけでよい（Node と Java はコンテナの中にある）。**テストを手元で動かすには** Node と Java も要る
- Gradle は入れなくてよい（`RebuildJava/gradlew` が自動で取ってくる）
- 主な技術：React 19 + TypeScript + Vite（フロント）、Spring Boot 4 + Spring Data JPA + Spring Security（バックエンド）、MySQL 8.4（DB）。詳しくは [技術スタック](../03-system-design/tech-stack.md)

---

## 3. `.env` を作る

バックエンドの秘密の設定は、`compose.yml` と同じ場所（リポジトリの一番上）の `.env` に書く。`.env` は **Git の管理外**で、コミットしない。値を人に見せない・チャットに貼らない。

| 変数 | 意味 | 無いとどうなるか |
|---|---|---|
| `JWT_SECRET` | ログインで発行する合言葉（JWT）の署名の鍵。**32文字以上** | バックエンドが起動しない |
| `INVITE_CODE` | 新規登録の招待コード。自分で決めた文字列 | 新規登録を受け付けない（手元で登録するなら必要） |

`JWT_SECRET` は、値を画面に出さずに `.env` へ書き込む：

```bash
echo "JWT_SECRET=$(openssl rand -base64 48)" >> .env
```

`INVITE_CODE` は、エディタで `.env` を開いて `INVITE_CODE=（自分で決めた文字列）` の1行を足す。

- フロントが呼ぶ API の住所は、`RebuildReact/.env.development` で決まっている（Git の管理下。手元では変えなくてよい）
- 本番だけで使う変数（`ORIGIN_DOMAIN` など）は、手元では要らない

---

## 4. 動かす

リポジトリの一番上で：

```bash
docker compose up -d
```

初回はイメージを作るので数分かかる。状態は次で確かめる（`frontend`・`backend`・`mysql` の3つが `Up` になればよい。`caddy` は本番だけで動くので出てこない）：

```bash
docker compose ps
```

| 住所 | 何か |
|---|---|
| http://localhost:5173 | 画面（Vite の開発サーバー）。最初はログイン画面 |
| http://localhost:8080 | API（Spring Boot）。直接開く必要はない |
| 3307番 | 開発用の MySQL（データはこのパソコンの Docker の中に残る） |

最初のアカウントは、ログイン画面から登録画面（`/register`）へ進み、`.env` に書いた招待コードで作る。

### 変更を反映する

| 変えた物 | 反映のしかた |
|---|---|
| フロント（`RebuildReact/src`） | 保存すれば自動で反映（手元のフォルダをコンテナがそのまま読む） |
| バックエンド（`RebuildJava`） | `docker compose up -d --build backend`（イメージの作り直しが要る） |
| フロントのライブラリ（`package.json`） | `docker compose exec frontend npm ci` → `docker compose restart frontend` |

止めるときは `docker compose down`、ログは `docker compose logs -f`。

### 気をつけること

- **開発用の DB（3307番）と `RebuildJava/uploads/`（上げた画像の実物）は、手で消さない**。`docker compose down -v` は DB のデータごと消えるので使わない
- DB の表の形は、バックエンドの起動時に Flyway が `RebuildJava/src/main/resources/db/migration` のファイルから作る（[表と Flyway の解説](../07-code-guide/basics/06-database.md)）

---

## 5. テストと lint

PR の CI（GitHub Actions）でも同じものが動き、失敗するとマージできない。出す前に手元で通しておく。

### フロント

```bash
cd RebuildReact
npm ci
npm run lint
npm run test
```

`npm ci` は最初の1回と、ライブラリが変わったときだけでよい（`package-lock.json` を書き換えない。`npm install` は書き換えることがある）。

### バックエンド

テストは実際の MySQL に接続する。設定の接続先（`mysql:3306`）は Docker の中でしか通じないので、**使い捨ての MySQL を別のポート（3308番）で起動し、環境変数で接続先を上書きする**。開発用の DB（3307番）にはつながない。

ユーザー名・パスワードなどの値は、CI の設定 `.github/workflows/backend-ci.yml` の `services.mysql.env` と、「テストを実行」の `env` に書いてあるものと同じにする（下の `<…>` を、その値に置き換える）。

1. 使い捨ての MySQL を起動する（`--rm` なので、止めると消える）

   ```bash
   docker run -d --rm --name rebuild-test-mysql -p 3308:3306 -e MYSQL_ROOT_PASSWORD=<root のパスワード> -e MYSQL_DATABASE=<DB名> -e MYSQL_USER=<ユーザー名> -e MYSQL_PASSWORD=<パスワード> mysql:8.4
   ```

2. 起動を待つ（20〜30秒。`mysqld is alive` が出ればよい）

   ```bash
   docker exec rebuild-test-mysql mysqladmin ping -h 127.0.0.1 -uroot -p<root のパスワード>
   ```

3. 接続先を上書きしてテストを動かす

   ```bash
   cd RebuildJava
   SPRING_DATASOURCE_URL=jdbc:mysql://127.0.0.1:3308/<DB名> SPRING_DATASOURCE_USERNAME=<ユーザー名> SPRING_DATASOURCE_PASSWORD=<パスワード> ./gradlew test
   ```

4. 終わったら止める（消える）

   ```bash
   docker stop rebuild-test-mysql
   ```

失敗したときの詳しい結果は `RebuildJava/build/reports/tests/test/index.html` をブラウザで開く。

---

## 6. よくあるつまずき

詳しい経緯は [学習ノート 08. つまずき](../Study/08-troubleshooting.md) にある。

| 症状 | 原因 | 直し方 |
|---|---|---|
| フロントを直したのに画面が変わらない。Vite が `ENOENT` で止まる | Docker のファイルの監視が、手元との同期のタイミングで変化を見落とす・不整合を起こすことがある | `docker compose restart frontend` |
| バックエンドを直したのに動きが変わらない。画面とバックエンドの話がかみ合わない | バックエンドのイメージが古い（フロントは手元のコードを読むので新しい） | `docker compose up -d --build backend` |
| 一部の画面だけ「（ライブラリ）を読み込めない」と出る | ライブラリが増えたのに、コンテナの中の `node_modules` に入っていない | `docker compose exec frontend npm ci` → `docker compose restart frontend` |
| バックエンドが起動しない | `.env` に `JWT_SECRET` が無い・32文字未満 | [3章](#3-env-を作る) の手順で足す |
| `./gradlew test` が `contextLoads` で失敗する | テスト用の MySQL が無い・接続先を上書きしていない | [5章](#バックエンド) の手順で動かす |
| Flyway が「同じ番号（V1）の変更が2つある」と止まる | `build/` の中に、Mac の複製でできた「〜 2」という名前のファイルがある | `cd RebuildJava && ./gradlew clean` |
| Flyway・Hibernate の確認で起動が止まる（列が無いなど） | 開発用の DB の形が、migration のファイルとずれている | 自分で DB を直す前に相談する（データを失わないよう、先に控えを取る） |
| 別のポート（5174 など）で開くと通信エラー | バックエンドが許可している画面の住所は 5173 番だけ | 5173 番で開く（すでに使われていたら、使っている物を止める） |
| 登録できない | `.env` に `INVITE_CODE` が無い、または入力した招待コードが違う | `.env` に足して `docker compose up -d backend` |

---

## 7. ブランチと PR

- **main に直接コミット・push しない**。作業は `feature/内容` のブランチで行う（例：`feature/fix-login-message`）
- 1つのブランチ・PR は1つの目的に絞る
- コミットメッセージは日本語で、簡潔な要約
- コミットには、その作業のファイルだけを指定して入れる（`git add -A` / `git add .` を使わない。関係ない変更や `.env` を巻き込まないため）
- PR は main に向けて出す。**Frontend CI・Backend CI が通らないとマージできない**
- main にマージすると、本番に自動で反映される（`RebuildReact/` はフロント、`RebuildJava/`・`compose.yml` はバックエンド）。PR の本文に、本番への影響を書く
- ファイルを足す・分ける・消す PR では、[コードガイドの地図](../07-code-guide/map/) も同じ PR で直す
- 画面を変えたら、ブラウザで実際に動かして確かめる

最初の PR は、画面の文言やスタイルの小さな修正など、1ファイルで済むものがよい。

---

## 8. コードを読む順番

1. [README](../../README.md)：何のアプリか
2. ロードマップ：今どの段階で、次に何を作るか
3. [コードガイド](../07-code-guide/README.md)：コードの地図（フロント・バックエンド）→ 基本の処理 → このアプリならではの処理
4. 見本データ（新しく登録した人に入る物）を作り直すとき：[見本データの作り直し方](sample-data.md)
5. 必要に応じて：[要件定義](../01-requirements/README.md)、[画面設計](../02-screen-design/README.md)、[設計ルール](../03-system-design/design-rules.md)、[API 設計](../05-api/README.md)

---

## 作成情報

| 項目 | 内容 |
|------|------|
| 作成日 | 2026-11-30 |
| 最終更新日 | 2026-12-15 |
| 更新者 | Ren Nakamoto |
