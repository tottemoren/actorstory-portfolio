# ActorStory

一度用意したイラストを組み合わせ直すだけで、新しい漫画を何度でも作れる Web アプリケーションです。
絵が描けなくても、物語をネーム（漫画の下書き）の形にできることを目指しています。

企画・設計・開発・運用を、AI（Claude Code）を使いながら一人で行っています（個人開発・継続中）。

- 公開中のサイト：https://mangarebuild.com/ （招待コード制のため、登録には招待コードが必要です）
- このリポジトリは、**フロントエンドのコードと、設計書・学習ノート**を公開用に写したものです。バックエンド（Spring Boot）と本番の設定は非公開のリポジトリにあります。バックエンドの設計は [DB 設計](docs/04-database/README.md)・[API 設計](docs/05-api/README.md)・[システム設計](docs/03-system-design/README.md) にまとめています

---

## 見てほしい所

| 所 | 内容 |
|---|---|
| 漫画作成画面 | キャンバスのライブラリ（Konva）で、素材の配置・拡大縮小・重ね順、コマ枠による切り取り、縦書き・横書きの吹き出し、見開きの高画質書き出し（4000×2828）を作った。コードの解説は [コードガイド：このアプリならではの物](docs/07-code-guide/README.md) |
| 設計のルール | 作る前に「設計の原則」と分野ごとのルール（認証・DB・API・画像・漫画のデータなど）を決め、それに沿って作った（[設計ルール](docs/03-system-design/design-rules.md)） |
| 安全に公開するための作り | すべての API で合言葉（JWT）を必須にし、データの持ち主をサーバーで判定する。画像は拡張子だけでなく中身も確かめる（[システム設計](docs/03-system-design/system-design.md)） |
| テスト | 単体テスト（Vitest・Testing Library）と、登録から書き出しまでの流れをブラウザで自動で確かめる E2E（Playwright）（[テスト](docs/06-test/README.md)） |
| AI との開発の進め方 | AI が作業ブランチで作って PR を出し、人がレビューしてマージする。危ない操作を機械で止め、CI が通らないとマージできない形にした（[学習ノート 07](docs/Study/07-working-with-ai.md)） |
| 判断の記録 | 設計の判断の理由・ほかの選択肢・うまくいかなかったことを、テーマごとに残している（[学習ノート](docs/Study/README.md)） |

---

## 主な機能

- **ホーム**：漫画・イラスト・白紙ボード・ストーリー・アイデア帳を、更新が新しい順にカードで並べる。中身の量でカードの大きさが変わり、隙間なく並ぶ
- **アイデア帳・ストーリー**：縦書き・横書きで書く。ジャンル（表記ゆれをまとめ、入力中に候補を出す）とテーマを付けられる
- **イラスト素材**：フォルダごとに画像（PNG・JPEG・WebP）を管理する
- **漫画作成**：見開き単位の原稿に、素材・コマ枠・吹き出しを置き、PNG で書き出す。原稿の下の白紙ボードにストーリーとアイデア帳を並べ、文を吹き出しに貼れる
- **認証**：招待コード制の登録、ログイン（パスワードのハッシュ化、試行回数の制限）

---

## 使用技術

| 分類 | 技術 |
|---|---|
| フロントエンド | React 19 / TypeScript / Vite / React Router / Konva / CSS |
| テスト | Vitest / Testing Library / Playwright |
| バックエンド（非公開） | Java 21 / Spring Boot 4 / Spring Security（JWT） / Spring Data JPA / Flyway / MySQL 8.4 |
| インフラ | AWS（S3 / CloudFront / EC2 / Route 53）、Docker / Docker Compose |
| CI/CD | GitHub Actions（テストが通った後の自動デプロイ） |
| 開発 | Claude Code / VS Code / Git / GitHub |

---

## ディレクトリ構成

```
├── RebuildReact/   # フロントエンド（React + TypeScript）
└── docs/           # 要件定義・画面設計・システム設計・DB 設計・API 設計・テスト・コードガイド・学習ノート
```

フロントエンドのフォルダとファイルの役目は [コードガイドの地図](docs/07-code-guide/map/frontend.md) にあります。

---

## 資料

| 資料 | 内容 |
|---|---|
| [要件定義](docs/01-requirements/README.md) | 目的、利用者、機能要件 |
| [画面設計](docs/02-screen-design/README.md) | 画面一覧、画面遷移図、画面仕様書 |
| [システム設計](docs/03-system-design/README.md) | 構成、認証・画像保存の方針、設計ルール |
| [DB 設計](docs/04-database/README.md) | テーブル定義、ER 図 |
| [API 設計](docs/05-api/README.md) | API 一覧、API 詳細 |
| [テスト](docs/06-test/README.md) | 最初の1本の流れの確認手順と E2E |
| [コードガイド](docs/07-code-guide/README.md) | コードの地図と、処理の解説 |
| [学習ノート](docs/Study/README.md) | 開発の歩み、設計判断、テスト、AI との開発、つまずき |

資料の中の、バックエンドのファイルや非公開の資料への言及は、リンクを外して名前だけを残しています。

---

## 開発者

Ren Nakamoto（個人開発）
