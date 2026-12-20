# 1. キャンバスと、仮の原稿用紙の座標

## たとえ

**方眼紙**。画面が大きくても小さくても、原稿は「縦横の目盛りが決まった方眼紙」の上で考える。画面に出すときだけ、方眼紙を拡大・縮小して見せる。保存するのは、いつも方眼紙の目盛り。

## 仮の原稿用紙

1ページを **幅 1000 × 高さ 1414** の目盛りの紙と決めている（B4 の比率。1000 = 257mm。設計ルール M7）。素材・コマ枠・吹き出しの位置と大きさは、すべてこの目盛りで保存する。

[`editor/canvasConvert.ts`](../../../RebuildReact/src/pages/CreateMangaPage/editor/canvasConvert.ts)

```ts
export const PAGE_WIDTH = 1000;
export const PAGE_HEIGHT = 1414;
export const SPREAD_WIDTH = PAGE_WIDTH * 2;   // 見開き（2ページ）
```

**なぜ px で保存しないか**：画面の大きさは人によって違う。px で保存すると、大きい画面で置いた物が、小さい画面ではみ出す。目盛りで保存し、画面に出すときに倍率（[`layout/useFitScale.ts`](../../../RebuildReact/src/pages/CreateMangaPage/layout/useFitScale.ts)）を掛ける。書き出し（[5章](05-save-and-export.md)）も、同じ目盛りから好きな大きさで作れる。

## 見開きと「右から読む」

画面では2ページを横に並べるが、日本の漫画は右から読むので、**1ページ目（`pages[0]`）が右**、2ページ目が左。

```ts
// 見開きの中で、そのページが左端から何番目の位置にあるか
export function pageOffsetX(pageIndex: number): number {
  return pageIndex === 0 ? PAGE_WIDTH : 0;   // 1ページ目は右（x 1000〜2000）
}
```

## 2つの座標

| 座標 | 原点 | 使う所 |
|---|---|---|
| **ページの座標** | そのページの左上 | **保存の形**（API・DB） |
| **見開きの座標** | 見開き（左のページ）の左上 | **画面の中**（キャンバス・ドラッグの計算） |

変換は `canvasConvert.ts` の1か所で行う（設計ルール P4・M12）。物を動かしてページをまたいだら、**物の中心があるページ**に所属させる（`toPagePosition`）。

## key と id

保存した物はサーバーの `id` を持つが、画面では別に **`key`**（画面の中だけの名前）を付けている。見開きの保存は「まるごと置き換え」（[5章](05-save-and-export.md)）なので、保存のたびに `id` が変わるため。

## キャンバスのライブラリ（Konva）

位置・大きさ・重ね順・切り取り・書き出しを手作りせず、**Konva**（`react-konva`）で描いている（設計ルール 10章）。

- [`layout/SpreadCanvas.tsx`](../../../RebuildReact/src/pages/CreateMangaPage/layout/SpreadCanvas.tsx)：表示中の見開きを描き、操作（選ぶ・動かす・大きさを変える）を、見開きの座標にして親へ伝える
- [`layout/CanvasNodes.tsx`](../../../RebuildReact/src/pages/CreateMangaPage/layout/CanvasNodes.tsx)：1つ1つの物の描き方
- **キャンバスの部品では位置の計算をしない**。計算は `editor/` の、React にもキャンバスにも頼らない関数で行い、テストで確かめる（キャンバスの中は自動のテストが難しいため。P8）

縦書きの吹き出しは、Konva が縦書きをできないので、1文字ずつ上から下へ置く位置を計算している（[`editor/balloonText.ts`](../../../RebuildReact/src/pages/CreateMangaPage/editor/balloonText.ts)）。

## 覚えておくこと

- 位置は「1ページ 1000×1414」の目盛りで保存する。画面では倍率を掛けて見せる
- 1ページ目は右。保存はページの座標、画面の中は見開きの座標。変換は `canvasConvert.ts`
- 計算は `editor/`、描くのは `layout/`
