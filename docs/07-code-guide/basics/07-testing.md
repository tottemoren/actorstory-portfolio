# 7. 自動のテスト

## たとえ

**料理の味見の手順書**。「塩を入れたら、しょっぱくなっているはず」を、毎回人が確かめる代わりに、機械が何百回でも同じ手順で確かめる。手順書があれば、作り方を変えても、味が変わっていないことをすぐ確かめられる。

このアプリでは、PR を出すたびに CI（GitHub Actions）が全部のテストを動かし、1つでも失敗したらマージできない。

## テストの形

どのテストも、同じ3つの段でできている。

```
準備（Arrange）  →  動かす（Act）  →  確かめる（Assert）
```

## 画面のテスト（Vitest + Testing Library）

**利用者と同じ見方**で確かめる：画面に何が見えるか、押したらどうなるか（設計ルール P8）。

[`pages/MangaListPage/MangaListPage.test.tsx`](../../../RebuildReact/src/pages/MangaListPage/MangaListPage.test.tsx)（抜粋）

```tsx
vi.mock('../../api/mangas')                                   // API の関数を偽物にする

test('読み込めなかったときは、知らせを出す', async () => {
  vi.mocked(mangaApi.listMangas).mockRejectedValue(new Error('x'))   // 準備：読み込みが失敗する
  renderPage()                                                       // 動かす：画面を描く
  expect(await screen.findByRole('alert'))                           // 確かめる：エラーの知らせが出る
    .toHaveTextContent('漫画の一覧を読み込めませんでした。')
})
```

- `render(<部品 />)` は、テストの中の仮の画面に部品を描く（JSX をそのまま書ける）
- **偽物**（モック）：本物のサーバーを呼ぶ代わりに、決めた返事を返す関数に差し替える。「サーバーが失敗したとき」のような、本物では起こしにくい場面も作れる
- `screen.findByRole('alert')` は、画面の読み上げソフトと同じ見方で要素を探す。見た目の細かい変更でテストが壊れにくい

## API のテスト（JUnit + MockMvc）

本物の MySQL につないで、API に手紙を送り、返事と DB の中身を確かめる。

`MemoApiTest.java`（抜粋）

```java
@Test
@DisplayName("他人のメモを更新しようとすると 404 を返し、中身は変わらない")
void update_otherUsersMemo_returns404() throws Exception {
    Memo memo = saveMemo(other, "他人のメモ");                       // 準備：他人のメモ

    mockMvc.perform(as(ownerToken, put("/api/memos/" + memo.getId()))   // 動かす：自分の合言葉で書き換えを頼む
            .contentType(MediaType.APPLICATION_JSON)
            .content(json("書き換え", "書き換え", "horizontal")))
            .andExpect(status().isNotFound());                        // 確かめる：404

    assertThat(memoRepository.findById(memo.getId())).get()          // 確かめる：DB の中身は変わっていない
            .extracting(Memo::getTitle).isEqualTo("他人のメモ");
}
```

- `MockMvc`：サーバーを本当に立ち上げずに、API に手紙を送れる道具
- テストのクラスに `@Transactional` を付けているので、テストが終わると DB の変更は取り消される（テストどうしが影響しない）
- **うまくいく場合だけでなく、断られるべき場合も確かめる**（他人のデータ・合言葉なし）。安全の決まりは、壊れても気づきにくいため

## どこまでテストするか

| 確かめやすい | 確かめにくい |
|---|---|
| 計算（位置・重ね順・ファイル名）、API の返事、画面の文字やボタン | キャンバスの中の見た目、ドラッグの手触り |

確かめにくい所は、計算を React やキャンバスに頼らない関数に分けてテストし（`editor/` のファイル）、残りはブラウザで実際に動かして確かめる。

## 覚えておくこと

- テストは「準備 → 動かす → 確かめる」
- 画面のテストは利用者の見方で。サーバーは偽物にする
- API のテストは本物の DB で。断られるべき場合も確かめる
- テストを消したり弱めたりして通さない（`CLAUDE.md` の決まり）
