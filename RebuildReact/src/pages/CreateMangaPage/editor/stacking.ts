// 重ね順（前面へ・背面へ・最前面へ・最背面へ。CreateManga.md 4.3）。React に頼らない（P4）。
// - 紙の上に直接ある物は、見開き全体で順番を比べる（表の決まり：重なり順は見開きの中の通し番号）
// - コマ枠の中の物は、その枠の中だけで比べる
// 動かした後は、同じ入れ物の中の番号を 1, 2, 3… と振り直す（左右のページで番号が重なっていても、順番が確実に変わるように）

import { type EditorItem, type EditorSpread, toCanvasItems } from "./canvasConvert";
import { locate } from "./frameEdits";

export type StackMove = "forward" | "backward" | "front" | "back";

// 同じ入れ物の中の物の key を、下から順に並べる（画面に描く順と同じ）
function siblingKeys(spread: EditorSpread, key: string): string[] | null {
  const found = locate(spread, key);
  if (!found) return null;
  if (found.frame) {
    return [...(found.frame.children ?? [])].sort((a, b) => a.zIndex - b.zIndex).map((child) => child.key);
  }
  return toCanvasItems(spread).map((item) => item.key);
}

// 下から何番目か（0 から）と、入れ物の中の数
export function stackPosition(spread: EditorSpread, key: string): { index: number; count: number } | null {
  const keys = siblingKeys(spread, key);
  return keys ? { index: keys.indexOf(key), count: keys.length } : null;
}

export function canMove(spread: EditorSpread, key: string | null, move: StackMove): boolean {
  const position = key ? stackPosition(spread, key) : null;
  if (!position) return false;
  const top = position.index === position.count - 1;
  const bottom = position.index === 0;
  return move === "forward" || move === "front" ? !top : !bottom;
}

export function restack(spread: EditorSpread, key: string, move: StackMove): EditorSpread {
  const keys = siblingKeys(spread, key);
  if (!keys || !canMove(spread, key, move)) return spread;

  const from = keys.indexOf(key);
  const to = { forward: from + 1, backward: from - 1, front: keys.length - 1, back: 0 }[move];
  const ordered = keys.filter((k) => k !== key);
  ordered.splice(to, 0, key);
  const zIndexOf = new Map(ordered.map((k, i) => [k, i + 1]));
  const renumber = (item: EditorItem): EditorItem => {
    const zIndex = zIndexOf.get(item.key);
    return zIndex === undefined ? item : { ...item, zIndex };
  };

  return {
    ...spread,
    pages: spread.pages.map((page) => ({
      ...page,
      items: page.items.map((item) => {
        const renumbered = renumber(item);
        return item.children ? { ...renumbered, children: item.children.map(renumber) } : renumbered;
      }),
    })),
  };
}
