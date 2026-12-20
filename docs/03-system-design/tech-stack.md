# 技術スタック

開発環境（現状の実装）と、本番リリースを見据えた目標構成の両方を記載する。

---

## 1. フロントエンド

| 項目 | 採用技術 | 備考 |
|---|---|---|
| フレームワーク | React 19 | |
| 言語 | TypeScript | |
| ビルドツール | Vite 8 | |
| ルーティング | react-router-dom 7 | |
| Lint | ESLint | |
| キャンバス | Konva・react-konva | 漫画作成画面の配置・拡大縮小・重ね順・切り取り・書き出し（設計ルール 10章） |
| テスト | Vitest・Testing Library、Playwright（E2E） | E2E は最初の1本の流れを確かめる（[06-test](../06-test/README.md)） |

---

## 2. バックエンド

| 項目 | 採用技術 | 備考 |
|---|---|---|
| 言語 | Java 21 | |
| フレームワーク | Spring Boot 4 | |
| データアクセス | Spring Data JPA (Hibernate) | |
| 認証・認可 | Spring Security + JWT | パスワードはBCryptでハッシュ化。JWT の発行・検証は Spring Security の OAuth2 Resource Server で行う（[system-design.md 2章](system-design.md)） |
| DB の構造の変更 | Flyway | `RebuildJava/src/main/resources/db/migration` の番号付きの SQL（V1〜V12） |
| テスト | JUnit・MockMvc | 実際の MySQL に接続して確かめる |
| ボイラープレート削減 | Lombok | |
| ビルドツール | Gradle | |

---

## 3. データベース

| 項目 | 採用技術 | 備考 |
|---|---|---|
| RDBMS | MySQL 8.4 | 開発環境・今の本番とも Docker コンテナ（本番は EC2 の中）。v1 は EC2 のまま（ECS・RDS は v1 の後の構想） |

---

## 4. ストレージ（画像・ファイル）

| 用途 | 開発環境・今の本番 | 本番目標環境 |
|---|---|---|
| プロフィール画像 | ローカルディスク保存（`uploads/profile-images/`、実装済み） | S3 へ移すかは、段階4のイラスト素材の移行と一緒に決める |
| イラスト素材（漫画のコマ画像等） | ローカルディスク保存（`uploads/materials/`。バックエンドが受け取って保存し、`/uploads/**` で配信。PNG・JPEG・WebP のみ、中身も確かめる） | Amazon S3（presigned URLを用いた直接アップロード。段階4） |

---

## 5. インフラ・実行環境

### 5.1 開発環境（現状）

| 項目 | 採用技術 | 備考 |
|---|---|---|
| コンテナ化 | Docker / Docker Compose | `compose.yml`でfrontend/backend/mysqlの3コンテナ構成 |
| フロントエンド配信 | Vite Dev Server（コンテナ内） | ポート5173 |
| バックエンドAPI | Spring Boot 組み込みTomcat | ポート8080 |
| DB | MySQLコンテナ | ホスト側ポート3307（コンテナ内3306） |

### 5.2 本番目標環境（AWS）

> v1 は採らない（2026-12-16。v1 は 5.3 の EC2 の構成のまま）。v1 の後の構想として残す。

実際のサービスとして通用するレベルを目標に、以下のAWS構成を想定する。詳細は[system-architecture.md](system-architecture/system-architecture.md)を参照。

| 項目 | 採用予定技術 | 用途 |
|---|---|---|
| DNS | Route 53 | 独自ドメインの名前解決 |
| CDN配信 | CloudFront | フロントエンド静的ファイル・イラスト素材の配信高速化 |
| フロントエンドホスティング | S3（静的ウェブサイトホスティング） | Reactのビルド成果物を配置 |
| ロードバランサ | ALB（Application Load Balancer） | バックエンドAPIへのリクエスト振り分け |
| バックエンド実行環境 | ECS（Fargate） | Dockerイメージをそのままコンテナ実行。ECRでイメージ管理 |
| データベース | RDS for MySQL | Multi-AZ等の可用性オプションは別途検討 |
| ファイルストレージ | S3（イラスト素材・将来的にはプロフィール画像も） | |
| シークレット管理 | Secrets Manager | DB接続情報・JWT署名鍵等 |
| CI/CD | GitHub Actions（導入済み。今は EC2 と S3 へデプロイしている） | mainブランチへのマージを起点に「ビルド → テスト → Dockerイメージのビルド/ECRへのpush → ECSサービス更新」と「フロントエンドのビルド成果物のS3デプロイ → CloudFrontキャッシュ無効化」を自動化する想定 |

### 5.3 今の本番環境（2026-12-16）

いま公開している構成。v1 はこのまま（費用を月5,000円以内に収めるため。2026-12-16）。5.2 は v1 の後の構想。図は [system-architecture.md 4章](system-architecture/system-architecture.md)。

| 項目 | 使っている技術 | 備考 |
|---|---|---|
| フロントエンド | S3 + CloudFront | Route 53 の独自ドメイン、ACM の証明書 |
| API の入口 | CloudFront（API用）+ WAF | EC2 までの間も HTTPS |
| バックエンド・DB | EC2（1台）の Docker Compose | Caddy（HTTPS の受け口。Let's Encrypt の証明書）→ Spring Boot → MySQL |
| 画像 | EC2 のディスク | S3 への移行は段階4 |
| デプロイ | GitHub Actions → OIDC → S3／Systems Manager → EC2 | 期限のないアクセスキーは使わない |
| 秘密の値 | EC2 の `.env`（Git の管理外） | `JWT_SECRET`・`INVITE_CODE` など |

---

## 6. 選定の状況

| 項目 | 状況 |
|---|---|
| JWTライブラリ | 決定：Spring Security の OAuth2 Resource Server（中で Nimbus JOSE + JWT） |
| CI/CDパイプライン | 決定：GitHub Actions（Frontend CI / Backend CI。main で CI が通った後に Deploy Frontend / Deploy Backend が呼ばれる。手で押す DB Backup） |
| 監視・ログ収集（CloudWatch等） | 未着手（段階4） |
| IaC（Terraform等でのインフラ管理） | 未着手（v1 は EC2 のままなので、今は考えない） |

---

## 作成情報

| 項目 | 内容 |
|------|------|
| 工程名 | システム設計 |
| 最終更新日 | 2026-12-16 |
| 更新者 | Ren Nakamoto |
