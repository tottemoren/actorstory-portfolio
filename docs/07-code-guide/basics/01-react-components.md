# 1. 画面を部品で組み立てる（React の部品・props・state）

## たとえ

画面は**レゴ**で作る。「ボタン」「メッセージ」「一覧の1件」のような小さなブロック（**部品**＝コンポーネント）を作り、それを組み合わせて画面にする。同じブロックは、何度でも、どの画面でも使える。

## 部品は「値を受け取って、見た目を返す関数」

React の部品は、ただの関数。受け取った値（**props**）から、画面に出す物（**JSX**。HTML に似た書き方）を返す。

このアプリの例：画面の中に出すメッセージの部品 [`components/Notice/Notice.tsx`](../../../RebuildReact/src/components/Notice/Notice.tsx)

```tsx
function Notice({ kind, children, onClose }: NoticeProps) {
  return (
    <div className={`Notice Notice-${kind}`} role={kind === "error" ? "alert" : "status"}>
      <span className="Notice-text">{children}</span>
      {onClose && <button onClick={onClose}>×</button>}
    </div>
  );
}
```

- `kind`（エラーかお知らせか）、`children`（中に出す文章）、`onClose`（閉じるときに呼ぶ関数）が **props**
- `{onClose && <button…>}` は「`onClose` を渡されたときだけ、閉じるボタンを出す」
- 使う側は、HTML のタグのように書く：`<Notice kind="error">読み込めませんでした。</Notice>`（漫画一覧画面）

## props と state の違い

| | props | state |
|---|---|---|
| 誰が決める | **親**（使う側）が渡す | **部品自身**が覚える |
| 変えられるか | 部品の中では変えない | `set〜` の関数で変える |
| 例 | `Notice` の `kind` | 漫画一覧の「読み込み中か」（[2. hook](02-hooks.md) の `useState`） |

**state が変わると、React がその部品を描き直す。** 画面を直接書き換えるのではなく、「state を変える → 描き直される」の順に考えるのが React の基本。

## 型（TypeScript）

`type NoticeProps = { kind: "error" | "info"; … }` は、**受け取れる値の形**の約束。`kind` に `"warning"` を渡すと、動かす前に間違いが分かる（`npm run build` や VS Code が教えてくれる）。

## 覚えておくこと

- 部品は「props を受け取り、見た目を返す関数」
- 画面を変えたいときは、state を変える（描き直しは React に任せる）
- 2つ以上の画面で使う部品は `components/`、1つの画面だけなら、その画面のフォルダに置く（[地図](../map/frontend.md)）
