# 基本の解説

> どのWebアプリにもある基本の考え方を、**このアプリの今のコードを例に**説明する。
> 漫画作成画面のキャンバスなど、このアプリならではの物は [this-app/](../this-app/README.md) で扱う。

## 読む順番

画面の側から、サーバー・DB の側へ進む。上から順に読むと、1つのリクエストの旅をたどれる。

| # | ファイル | 何が分かるか | 例に使うコード |
|---|---|---|---|
| 1 | [01-react-components.md](01-react-components.md) | 画面を「部品」で組み立てる。部品に渡す値（props）と、部品が覚える値（state） | `Notice.tsx` |
| 2 | [02-hooks.md](02-hooks.md) | hook：部品に「覚える」「読み込む」などの働きを足す道具 | `useMangaList.ts` |
| 3 | [03-http-and-api.md](03-http-and-api.md) | 画面とサーバーの会話（HTTP・API・JSON・状態の番号） | `api/mangas.ts`、`utils/api.ts` |
| 4 | [04-login-and-jwt.md](04-login-and-jwt.md) | ログインと合言葉（JWT）、パスワードのハッシュ | `TokenService.java`、`CurrentUser.java` |
| 5 | [05-spring-layers.md](05-spring-layers.md) | サーバーの3つの層（Controller・Service・Repository）と DTO | メモの API |
| 6 | [06-database.md](06-database.md) | DB の表・鍵・Entity と、表の形の変更（Flyway） | `Memo.java`、`V2__memo_owner.sql` |
| 7 | [07-testing.md](07-testing.md) | 自動のテスト（画面のテスト・API のテスト・偽物） | `MangaListPage.test.tsx`、`MemoApiTest.java` |

## 書き方の決まり

- 1つのページは1つの考え方。**たとえ → このアプリの例 → 覚えておくこと**の順に書く
- 例のコードは、今のコードから短く引用する（コードが変わったら例も直す。`CLAUDE.md` の決まり）
- 言葉の意味だけ知りたいときは、[用語集（Study/09）](../../Study/09-glossary.md)を見る
