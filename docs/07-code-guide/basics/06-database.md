# 6. データベース（表・鍵・Entity・Flyway）

## たとえ

**表計算ソフトのシート**。1つの表（テーブル）が1枚のシートで、1行が1件、列が項目。シートどうしは「この行は、あのシートの何番の行のもの」という**番号**でつながる。

## 表と鍵

アイデア帳の表 `memos`（抜粋）：

| id | user_id | title | content | created_at |
|---|---|---|---|---|
| 1 | 3 | 世界観メモ | … | 2026-11-01 … |
| 2 | 3 | セリフ案 | … | 2026-11-02 … |

| 言葉 | 意味 | この表では |
|---|---|---|
| **主キー** | 1行を決める番号。重ならない | `id` |
| **外部キー** | ほかの表の行を指す番号。**指す先が無い値は入れられない** | `user_id` → `users.id` |
| `NOT NULL` | 空にできない | `user_id`・`title` など |

外部キーに `ON DELETE CASCADE` を付けると、指す先（利用者）を消したとき、その行（その人のアイデア帳）も一緒に消える。

## Entity：表の1行を Java で表す

`entity/Memo.java`（抜粋）

```java
@Entity
@Table(name = "memos")
public class Memo {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)   // id は DB が 1, 2, 3… と振る
    private Long id;

    @Column(nullable = false)
    private Long userId;                                  // 列 user_id
    …
}
```

JPA（Hibernate）が、この Java の物と表の行を行き来させる（**ORM**）。SQL を書かずに `memoRepository.save(memo)` で保存できる。

このアプリは起動のとき、Entity と表の形が合っているかを**確かめるだけ**にしている（`ddl-auto=validate`）。合っていなければ起動しない。表を勝手に変えさせないため。

## Flyway：表の形の変更を、番号付きの手順書で

表の形を変えるときは、DB を直接いじらず、**番号付きの SQL のファイル**を足す。起動のたびに、まだ当てていない番号だけが順に当たる。

`db/migration/V2__memo_owner.sql`（抜粋）

```sql
RENAME TABLE memo TO memos;

ALTER TABLE memos
  ADD COLUMN user_id BIGINT NULL, …;

UPDATE memos SET user_id = …;          -- 今ある行に持ち主を入れてから

ALTER TABLE memos
  MODIFY user_id BIGINT NOT NULL,      -- 必須にする
  ADD CONSTRAINT fk_memos_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE;
```

- 手元・テスト・本番のどの DB も、**同じ手順で同じ形**になる
- **本番に出したファイルは書き換えない**（本番はもう当て済みなので、書き換えても本番には届かず、形がずれる）。変えるときは次の番号を足す
- 本番に出す前に、DB のバックアップを取る（Actions の「DB Backup」）

## トランザクション：全部やるか、全部やらないか

`@Transactional` を付けた処理は、途中で失敗すると、それまでの変更を**全部取り消す**。例えば漫画を作るとき（`MangaService.create`）は、ボード・漫画・話・見開き・ページを作るが、途中で失敗しても「漫画だけあって話が無い」状態は残らない。

## 覚えておくこと

- 表は主キーで1行を決め、外部キーでほかの表とつながる
- Entity は表の1行。形が表と合わないと起動しない
- 表の形の変更は Flyway の新しい番号のファイルで。本番に出したファイルは書き換えない
