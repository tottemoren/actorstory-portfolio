# 2. hook：部品に働きを足す道具

## たとえ

部品（[1章](01-react-components.md)）は、そのままだと「渡された物を見せる」だけ。**hook** は、部品に付ける**道具箱**。「覚えておく（メモ帳）」「表示したら一度だけ何かする（目覚まし）」などの働きを足せる。名前は必ず `use` で始まる。

## よく使う hook

| hook | 働き | このアプリの例 |
|---|---|---|
| `useState` | 値を**覚える**。変えると描き直す | 漫画一覧の「読み込み中か」 |
| `useEffect` | 描いた**後に**何かする（サーバーから読む、イベントを付けるなど） | 漫画一覧を開いたら一覧を読む |
| `useRef` | 描き直しても消えない入れ物。変えても描き直さない | キャンバスの部品を指す |
| `useCallback` | 関数を毎回作り直さない（子の部品に渡すとき） | 漫画を消す関数 |
| `useReducer` | たくさんの値と、その変え方を1か所にまとめる | 漫画作成画面の作品全体 |

## 自分で作る hook（カスタム hook）

いくつかの hook をまとめて、名前を付けたもの。画面から「データの読み込み」を外に出し、画面は**並べるだけ**にできる（設計ルール P2）。

このアプリの例：[`pages/MangaListPage/useMangaList.ts`](../../../RebuildReact/src/pages/MangaListPage/useMangaList.ts)

```ts
export function useMangaList() {
  const [mangas, setMangas] = useState<MangaSummary[]>([]);   // 一覧を覚える
  const [isLoading, setIsLoading] = useState(true);            // 読み込み中か

  useEffect(() => {                                            // 開いたら一度だけ読む
    let active = true;
    listMangas()
      .then((items) => active && setMangas(items))
      .finally(() => active && setIsLoading(false));
    return () => { active = false; };                          // 画面を離れたら、届いた返事を使わない
  }, []);                                                      // [] =「最初の1回だけ」

  return { mangas, isLoading };
}
```

画面の側は `const { mangas, isLoading } = useMangaList();` と書くだけで、一覧と「読み込み中か」を受け取れる。

- `useEffect` の最後の `[]` は「いつ動かし直すか」の一覧。空なら最初の1回だけ
- `return () => { active = false }` は**後片付け**。返事が届く前に画面を離れたとき、もう無い画面の state を変えないようにする

## useReducer：変更を1か所に集める

値が多く、変え方も多いときに使う。「何をしたか」（**action**）を `dispatch` で送ると、**reducer** という関数が新しい値を返す。

```ts
const [state, dispatch] = useReducer(mangaEditorReducer, initialEditorState);
dispatch({ type: "loaded", manga });   // 「漫画を読み込んだ」と知らせる
```

漫画作成画面では、作品のすべての変更がこの reducer（[`mangaEditorReducer.ts`](../../../RebuildReact/src/pages/CreateMangaPage/editor/mangaEditorReducer.ts)）を通るので、「元に戻す」や「保存していない変更」を1か所で正しく作れる（設計ルール P3）。

## 覚えておくこと

- hook は部品の**一番上**で、毎回同じ順番で呼ぶ（`if` の中で呼ばない。React の決まり）
- サーバーからの読み込みは `useEffect` で、画面ごとのカスタム hook にまとめる
- 値が多く変え方も多いなら `useReducer`
