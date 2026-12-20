# このアプリならではの物

> ActorStory のために考えて作った仕組みを、**なぜその形にしたか**と一緒に説明する。
> 一般的な考え方（部品・hook・API・DB など）は [basics/](../basics/README.md) を先に読む。

## 一覧

| # | ファイル | 何が分かるか | 主なコード |
|---|---|---|---|
| 1 | [01-canvas-and-coordinates.md](01-canvas-and-coordinates.md) | 漫画作成画面のキャンバスと、仮の原稿用紙の座標 | `canvasConvert.ts`、`SpreadCanvas.tsx` |
| 2 | [02-frames.md](02-frames.md) | コマ枠：中の物の持ち方、切り取り、区切り | `frameEdits.ts`、`CanvasNodes.tsx` |
| 3 | [03-stacking-and-picking.md](03-stacking-and-picking.md) | 重ね順と、下にある物を選ぶ | `stacking.ts`、`itemsAt.ts` |
| 4 | [04-undo-and-drafts.md](04-undo-and-drafts.md) | 元に戻す・保存していない変更・書きかけの退避 | `mangaEditorReducer.ts`、`draftStore.ts` |
| 5 | [05-save-and-export.md](05-save-and-export.md) | 見開きの保存（まるごと置き換え）と PNG の書き出し | `MangaSpreadService.java`、`exportStage.ts` |
| 6 | [06-ownership.md](06-ownership.md) | 持ち主をたどって確かめる・同時の操作を順番にする | `MangaSpreadService.java` |
| 7 | [07-images.md](07-images.md) | 画像を安全に受け取り、配る | `ImageValidator.java`、`MaterialService.java` |

1〜4 は画面（`RebuildReact`）、5 は画面とサーバーの両方、6・7 はサーバー（`RebuildJava`）の話。

決まりの全文は[設計ルール](../../03-system-design/design-rules.md)（M で始まる番号が漫画のデータ）、画面の動きは[漫画作成画面の仕様書](../../02-screen-design/specifications/CreateManga.md)を見る。
