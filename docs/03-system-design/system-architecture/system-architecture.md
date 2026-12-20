# システム構成図

02-screen-designの画面遷移図が`.drawio`形式であるのに対し、本ファイルはMermaid記法で構成図を記述している（この環境ではdrawioの編集アプリを直接操作できないため）。GitHubやVS Code（Mermaidプラグイン導入時）ではそのまま図として表示される。drawio形式への統一が必要であれば、本ファイルの内容をベースに作成できる。

---

## 1. 開発環境構成（現状）

`compose.yml`で定義されている、現在ローカルで動かしている構成。

```mermaid
graph TB
    subgraph Client["開発者のブラウザ"]
        Browser
    end

    subgraph Docker["Docker Compose ネットワーク"]
        FE["frontend コンテナ<br/>Vite Dev Server<br/>:5173"]
        BE["backend コンテナ<br/>Spring Boot (Tomcat)<br/>:8080"]
        DB[("mysql コンテナ<br/>MySQL 8.4<br/>:3306 (外部公開:3307)")]
        Vol[("mysql_data<br/>Docker Volume")]
    end

    Browser -->|"HTTP :5173"| FE
    FE -->|"fetch (CORS)<br/>HTTP :8080/api/**"| BE
    BE -->|"JDBC"| DB
    DB --- Vol
    BE -.->|"静的配信<br/>/uploads/**"| Browser
```

- フロントエンドとバックエンドは別コンテナ・別オリジンで動作し、CORS の許可で通信している（Cookieは使用しない）。許可する配信元は `application.properties` の `app.cors.allowed-origins`、許可の中身は `SecurityConfig` の1か所で決める。
- プロフィール画像はバックエンドコンテナのローカルファイルシステム（`uploads/`）に保存され、`/uploads/**`として配信される。
- DBの永続化はDocker Volume（`mysql_data`）で行っている。

---

## 2. 本番目標構成（AWS）

> v1 は採らない（2026-12-16。v1 は 4章の EC2 の構成のまま）。v1 の後の構想として残す。

「実際のWebアプリと遜色ないレベル」を目標に想定する構成。ユーザーからの要望に基づき、S3 + CloudFront + ALB + ECS + RDSを中心に設計する。

```mermaid
graph TB
    User["ユーザー"]
    GHA["GitHub Actions<br/>(CI/CD)"]

    subgraph AWS["AWS"]
        R53["Route 53<br/>(DNS)"]
        CF["CloudFront<br/>(CDN)"]

        subgraph StaticHosting["静的ホスティング"]
            S3Front["S3<br/>フロントエンド静的ファイル<br/>(Reactビルド成果物)"]
        end

        ALB["ALB<br/>(Application Load Balancer)"]

        subgraph VPC["VPC"]
            subgraph Private["プライベートサブネット"]
                ECS["ECS (Fargate)<br/>Spring Boot コンテナ"]
                RDS[("RDS for MySQL")]
            end
        end

        ECR["ECR<br/>(バックエンドDockerイメージ)"]
        S3Asset["S3<br/>イラスト素材バケット"]
        SM["Secrets Manager<br/>(DB認証情報・JWT署名鍵)"]
    end

    User -->|"HTTPS"| R53
    R53 --> CF
    CF -->|"/ (静的ファイル)"| S3Front
    CF -->|"/api/** をオリジンに転送"| ALB
    ALB --> ECS
    ECS -->|"JDBC"| RDS
    ECS -.->|"イメージ取得"| ECR
    ECS -->|"署名付きURL発行/検証"| S3Asset
    User -->|"署名付きURLで直接アップロード/取得"| S3Asset
    ECS -.->|"シークレット取得"| SM
    GHA -.->|"Dockerイメージ build/push"| ECR
    GHA -.->|"フロントビルド成果物 deploy"| S3Front
```

### 構成のポイント

| 項目 | 内容 |
|---|---|
| フロントエンド配信 | CloudFront経由でS3の静的ファイルを配信し、CDNキャッシュで高速化する |
| API通信 | CloudFrontで`/api/**`パスをALBにルーティングし、単一ドメイン配下でフロント・APIを配信する（CORS設定を簡素化できる） |
| バックエンド実行 | ECS（Fargate）でSpring Bootコンテナを実行。ECRに登録したDockerイメージ（現状の`RebuildJava/Dockerfile`）をそのまま利用できる |
| データベース | RDS for MySQL。可用性（Multi-AZ）やバックアップ方針は04-database以降で詳細化する |
| イラスト素材アップロード | バックエンドが発行するS3署名付きURL（presigned URL）を使い、ブラウザからS3へ直接アップロードする方式を想定（バックエンドを経由しないため大容量ファイルでもサーバー負荷が小さい） |
| ネットワーク | ECS・RDSはプライベートサブネットに配置し、インターネットからの直接アクセスを避ける（ALB経由のみ） |
| シークレット管理 | DB接続情報・JWT署名鍵はSecrets Managerで管理し、環境変数や設定ファイルへの平文記載を避ける |
| CI/CD | 最終的に導入する方針で決定済み。GitHub連携済みのため GitHub Actions を有力候補とし、mainマージを起点にビルド・テスト・ECRへのイメージpush・ECS更新・フロントのS3デプロイ・CloudFrontキャッシュ無効化を自動化する想定（ツールの最終選定・パイプライン構成は本番構築時に確定） |

---

## 3. イラスト素材アップロードのシーケンス（本番目標構成における想定）

S3への直接アップロード方式（presigned URL方式）の処理の流れ。詳細なAPI仕様は05-apiで定義する。

```mermaid
sequenceDiagram
    participant U as ブラウザ
    participant BE as バックエンド(ECS)
    participant S3 as S3(イラスト素材バケット)
    participant DB as RDS

    U->>BE: アップロード許可をリクエスト（ファイル名・種別等）
    BE->>BE: JWTを検証し、アップロード可否を判定
    BE->>S3: 署名付きURL(PUT用)を発行
    BE-->>U: 署名付きURLを返却
    U->>S3: 署名付きURLへ直接ファイルをPUT
    U->>BE: アップロード完了を通知（保存先キー等）
    BE->>DB: 素材メタデータ（保存先キー・フォルダ等）を登録
    BE-->>U: 登録結果を返却
```

---

## 4. 今の本番構成（2026-12-16）

いま公開している構成。v1 はこの EC2 の構成のまま一般公開する（費用を月5,000円以内に収めるため。2026-12-16 に利用者が決めた）。2章の ECS は、v1 の後の構想（ロードマップ 4章）。

```mermaid
graph TB
    User["利用者のブラウザ"]
    GHA["GitHub Actions<br/>(CI → デプロイ)"]

    subgraph AWS["AWS"]
        CFFront["CloudFront<br/>(フロント用)"]
        S3Front["S3<br/>Reactのビルド成果物"]
        CFApi["CloudFront<br/>(API用・WAF)"]
        SSM["Systems Manager"]

        subgraph EC2["EC2（1台）の Docker Compose"]
            Caddy["caddy<br/>:443（HTTPS・証明書は自動）"]
            BE["backend<br/>Spring Boot :8080"]
            DB[("mysql<br/>MySQL 8.4")]
            Up[("uploads/<br/>アップロードした画像")]
        end
    end

    User -->|"HTTPS"| CFFront --> S3Front
    User -->|"HTTPS /api/**・/uploads/**"| CFApi
    CFApi -->|"HTTPS（CloudFront からだけ受ける）"| Caddy --> BE
    BE --> DB
    BE --- Up
    GHA -->|"OIDC でログイン"| S3Front
    GHA -->|"OIDC でログイン → 命令"| SSM -->|"git pull → backend を作り直す"| BE
```

- フロントとバックエンドは、それぞれの CI が main で通った後に、自動でデプロイする（[system-design.md 6.1](../system-design.md)）。
- EC2 の 443番は、CloudFront からの通信だけを受け付ける。`backend` は EC2 の中だけに開き、`mysql` は外から入れない。
- アップロードした画像は、今は EC2 のディスク（`uploads/`）にある。3章の S3 への直接アップロードは段階4で行う。
- 本番の DB のバックアップは、GitHub Actions の手で押すボタン（DB Backup）で EC2 の中に取る。DB の構造を変える PR を本番に出す前に取る（設計ルール 4章）。

---

## 作成情報

| 項目 | 内容 |
|------|------|
| 工程名 | システム設計 |
| 最終更新日 | 2026-12-16 |
| 更新者 | Ren Nakamoto |
