// 見開きの上の1点にある物を、手前から順に並べる（右クリックの「この場所にある物」。CreateManga.md 4.3）。
// 重ねたイラストや、枠を覆う素材の下にある物を選べるようにするため。React にもキャンバスにも頼らない（P4）

import { type EditorItem, type EditorSpread, toCanvasItems } from "./canvasConvert";
import type { Point } from "./frameEdits";

function contains(point: Point, x: number, y: number, width: number, height: number): boolean {
  return point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;
}

// 枠の中の物は、枠の外では見えない（M3）ので、点が枠の中にあるときだけ数える。枠そのものは、中の物の後（奥）に並べる
export function itemsAt(spread: EditorSpread, point: Point): EditorItem[] {
  const found: EditorItem[] = [];
  for (const item of toCanvasItems(spread).reverse()) {
    if (!contains(point, item.spreadX, item.y, item.width, item.height)) continue;
    if (item.type === "FRAME") {
      const children = [...(item.children ?? [])].sort((a, b) => b.zIndex - a.zIndex);
      for (const child of children) {
        if (contains(point, item.spreadX + child.x, item.y + child.y, child.width, child.height)) found.push(child);
      }
    }
    found.push(item);
  }
  return found;
}

// 白紙ボードの文を貼るときに、押した所にある一番手前の吹き出し（無ければ null）
export function balloonAt(spread: EditorSpread, point: Point): EditorItem | null {
  return itemsAt(spread, point).find((item) => item.type === "BALLOON") ?? null;
}
