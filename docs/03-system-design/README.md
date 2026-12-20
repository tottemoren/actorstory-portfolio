# システム設計

> 01-requirements（要件定義）・02-screen-design（画面設計）の内容を、実際にどう作るか（アーキテクチャ・認証方式・データ保存方式・実行環境）に落とし込む工程。
> ここでの成果物は、04-database（DB設計）・05-api（API設計）のインプットとなる。

---

## 1. フォルダ構成

| パス | 内容 |
|---|---|
| [README.md](README.md) | このファイル。03フォルダ全体の概要 |
| [design-rules.md](design-rules.md) | 設計ルール。設計の原則と、分野ごとの決まり（認証・認可、DB、API など。決まった分野から書き足す）。コードを書く前に確認する |
| [system-design.md](system-design.md) | システム設計書。アーキテクチャ方針・認証設計・素材保存設計・招待コードの扱い・環境構成などの意思決定をまとめたもの |
| [system-architecture/](system-architecture/) | システム構成図（開発環境・本番目標環境・アップロード処理のシーケンス） |
| [tech-stack.md](tech-stack.md) | 技術スタック一覧（フロントエンド・バックエンド・DB・インフラ） |

---

## 2. サマリー

現在の実装（`RebuildJava` / `RebuildReact`）を調査したうえで、実務レベルのシステムとして不足していた以下の点をユーザーと合意し設計した。

| 論点 | 設計した当時（2026-08） | 方針 | 今（2026-12-16） |
|---|---|---|---|
| 認証 | `localStorage`保存のみ、バックエンドは全API無条件許可 | JWTトークン認証を導入する | 済み。ログイン・登録・画像の配信など以外は、合言葉（JWT）が必須 |
| イラスト素材の保存 | 未実装（静的ファイル参照のみ） | Amazon S3（署名付きURLによる直接アップロード） | 今はバックエンド経由で EC2 のディスクに保存。S3 への移行は段階4 |
| 招待コード | バックエンドにハードコードされた文字列1つ | 開発段階限定の暫定措置。正式リリース時に廃止 | 環境変数（`INVITE_CODE`）に移した。廃止は段階5 |
| 本番環境 | 未構築（開発はDocker Composeのみ） | AWS（S3 + CloudFront + ALB + ECS + RDS）を目標構成とする | フロントは S3 + CloudFront、バックエンドは EC2 の Docker Compose で公開中。v1 はこのまま（ECS は v1 の後の構想） |
| CI/CD | なし（本番未構築・手動デプロイ前提） | 最終的に導入する方針で決定 | GitHub Actions で導入済み（Frontend CI / Backend CI が通った後に、それぞれのデプロイが呼ばれる） |

詳細は[system-design.md](system-design.md)、構成図は[system-architecture.md](system-architecture/system-architecture.md)、技術要素の一覧は[tech-stack.md](tech-stack.md)を参照。

---

## 3. 申し送り事項

- 招待コードは開発段階限定の仕組みであるため、正式リリース時には[01-requirements](../01-requirements/README.md)（REQ-002）と[02-screen-design](../02-screen-design)（ユーザー登録画面）の記述も更新が必要になる。現時点では未対応（[system-design.md 4章](system-design.md#4-招待コードユーザー登録制限について)参照）。
- 04-database のイラスト素材フォルダ・素材の表は、作った（`folders`・`materials`）。
- JWT 認証は実装済み（2026-10-16 に発行、2026-11-06 に必須化）。S3 へのアップロードは設計だけで、段階4で行う。

---

## 作成情報

| 項目 | 内容 |
|------|------|
| 工程名 | システム設計 |
| 最終更新日 | 2026-12-16 |
| 更新者 | Ren Nakamoto |
