// 文字を入力している吹き出しの、文字を置く四角（画面の上の px。Stage の左上から）。
// キャンバスの上に入力欄を重ねる位置を決める（SpreadCanvas が300行を超えないよう分けた。P7）

import type { EditorItem, EditorSpread } from "./canvasConvert";
import { balloonTextBox } from "./balloonText";
import { locate, spreadPositionOf } from "./frameEdits";

export type EditingBalloonBox = { item: EditorItem; left: number; top: number; width: number; height: number };

export function editingBalloonBox(spread: EditorSpread, key: string, scale: number): EditingBalloonBox | null {
  const found = locate(spread, key);
  if (!found || found.item.type !== "BALLOON") return null;
  const origin = spreadPositionOf(found);
  const box = balloonTextBox(found.item.width, found.item.height);
  return {
    item: found.item,
    left: (origin.x + box.x) * scale,
    top: (origin.y + box.y) * scale,
    width: box.width * scale,
    height: box.height * scale,
  };
}
