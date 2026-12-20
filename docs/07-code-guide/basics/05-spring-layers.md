# 5. サーバーの3つの層（Controller・Service・Repository）と DTO

## たとえ

役所の窓口。

| 層 | たとえ | 仕事 |
|---|---|---|
| **Controller** | 受付 | 住所と頼み方で手紙を受け取り、申請書（DTO）の書き方を確かめ、担当へ回す。返事を渡す |
| **Service** | 担当 | 本当の仕事をする。「この人の書類か」を確かめる |
| **Repository** | 書庫係 | 棚（DB の表）から書類（Entity）を出し入れする |

受付は仕事をせず、担当は棚の場所を知らない。役目を分けると、**「持ち主を確かめる」などの決まりを、担当（Service）の1か所で守れる**。

## このアプリの例：アイデア帳を置き換える（`PUT /api/memos/5`）

**受付** `controller/MemoController.java`

```java
@PutMapping("/{id}")
public MemoResponse update(
        @AuthenticationPrincipal Jwt jwt,              // 確かめ済みの合言葉
        @PathVariable Long id,                         // 住所の 5
        @Valid @RequestBody MemoRequest request) {     // 本文。@Valid で書き方を確かめる
    return memoService.update(CurrentUser.idOf(jwt), id, request);
}
```

**担当** `service/MemoService.java`

```java
public MemoResponse update(Long ownerId, Long id, MemoRequest request) {
    Memo memo = findOwned(ownerId, id);          // 本人の物でなければ 404
    apply(memo, request);
    return MemoResponse.of(memoRepository.saveAndFlush(memo));
}

private Memo findOwned(Long ownerId, Long id) {
    return memoRepository.findByIdAndUserId(id, ownerId)
            .orElseThrow(NotFoundException::new);
}
```

**書庫係** `repository/MemoRepository.java`

```java
public interface MemoRepository extends JpaRepository<Memo, Long> {
    Optional<Memo> findByIdAndUserId(Long id, Long userId);
}
```

中身を書いていないのに動くのは、Spring Data JPA が**メソッドの名前から SQL を作る**から（`findByIdAndUserId` → 「id がこれで、user_id がこれの行」）。最初から持ち主で絞るので、他人の物は「無い」になる（設計ルール B2・B3）。

## DTO：受け取る形・返す形

`MemoRequest`（受け取る形）と `MemoResponse`（返す形）は、**DTO**。表の1行（Entity）とは別に作る。

```java
public record MemoRequest(
        @NotBlank @Size(max = 255) String title,       // 空はだめ、255文字まで
        @NotNull @Size(max = 16000) String content,
        @NotNull @Pattern(regexp = "horizontal|vertical") String writingDirection) {
}
```

- 受け取る形に **`userId` が無い**：持ち主は合言葉から決めるので、受け取らない（送られても無視される）
- 返す形にも持ち主の ID やパスワードを入れない：Entity をそのまま返すと、返してはいけない列まで返してしまうため（H4）
- `@NotBlank` などの決まりを破ると、`@Valid` が 400 を返す

## 部品のつなぎ方（DI）

`MemoController` は `new MemoService()` と書かずに、作るとき（コンストラクタ）に受け取るだけ。部品を作ってつなぐのは Spring が行う（**DI**：依存の注入）。テストで部品を差し替えやすく、つなぎ方を1か所で変えられる。

## エラー

担当が `NotFoundException` を投げると、`exception/GlobalExceptionHandler.java` が受け取り、`404` と `{"code":"NOT_FOUND", …}` の形の返事にする。返し方が1か所なので、どの API も同じ形でエラーを返す。

## 覚えておくこと

- Controller は受付、Service は仕事、Repository は表の出し入れ
- 持ち主の確かめは Service で。取るときから持ち主で絞る
- 受け取る・返すのは DTO。Entity をそのまま返さない
