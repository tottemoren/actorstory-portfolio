# 2. コマ枠

## たとえ

**額縁**。額縁（コマ枠）に絵（素材）を入れると、額縁の外にはみ出した部分は見えない。額縁を動かすと、中の絵も一緒に動く。

## 中の物は「枠の子」として持つ

素材・吹き出しを枠に入れると、枠の **`children`** に入り、位置は**枠の左上から**の値で持つ（設計ルール M3）。DB では、中の物の行が枠の ID を持つ。

```
コマ枠（x 100, y 100）
 └ children
    └ 画像（x 0, y 0）  ← 枠の左上から。見開きの上では (100, 100)
```

**なぜ枠の左上からか**：枠を動かしたとき、中の物の値を1つも変えずに済む（[`editor/frameEdits.ts`](../../../RebuildReact/src/pages/CreateMangaPage/editor/frameEdits.ts) の `moveFrame`）。枠の大きさを変えたときも、中の物の位置と大きさは変えず、**見える範囲だけ**が変わる（M18）。

## どの枠に入るかは「手を離した位置」で決める

素材の大きさや形ではなく、**マウスを離した点**がどの枠の上かで決める（M17）。Option（Alt）を押していれば、どの枠にも入れない（枠をまたいで置く絵のため）。

```ts
export function placeItem(spread, item, rect, drop) {
  const frame = drop && !drop.outsideFrames ? frameAt(spread, drop.x, drop.y) : null;
  return frame ? addToFrame(spread, frame.key, item, rect) : addToPage(spread, item, rect);
}
```

運んでいる間は、入る先の枠を光らせる。枠の中の物を運ぶ間は、枠に切り取られて見えなくならないよう、枠の外に写し（ghost）を描く（`SpreadCanvas.tsx`）。

## 切り取り（clip）

[`layout/CanvasNodes.tsx`](../../../RebuildReact/src/pages/CreateMangaPage/layout/CanvasNodes.tsx) で、枠の中の物を、枠の大きさで切り取るグループに入れて描く。

```tsx
<Group clipX={0} clipY={0} clipWidth={item.width} clipHeight={item.height}>
  {/* 枠の中の物 */}
</Group>
```

**つまずき**：Konva は大きさを測るとき（`getClientRect`）、切り取りを数に入れない。そのため、枠からはみ出した絵があると、枠を選んだときの持ち手が、絵の分まで大きく出ていた。枠の大きさは**枠の紙（白い四角）で測る**ようにして直した（`measureByPaper`。#89）。

## 基本枠と区切り

新しい見開きには、ページの内側に余白を取った**基本枠**が自動で入る（`BASE_FRAME`）。コマ枠は、基本枠を縦・横の線で**区切って**作る（M16）。区切るときの隙間の太さは、区切るモードの欄で選ぶ（`planSplit`・`splitFrame`）。斜めの区切り・自由な形は段階2b。

## 覚えておくこと

- 枠の中の物は枠の `children`。位置は枠の左上から
- 入る枠は、手を離した位置で決める（Option で入れない）
- 枠の外は切り取って見せない。大きさを測るときは、枠の紙で測る
