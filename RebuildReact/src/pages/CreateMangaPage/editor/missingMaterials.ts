// 素材画面で消された素材を、開いている漫画から外す（設計ルール M5）。
// 保存してある配置はサーバーで一緒に消えるが、この端末に退避した書きかけ（draftStore）には残るため。
// 外すのは素材の配置だけで、コマ枠・吹き出し・ほかの素材は動かさない。React にもキャンバスにも頼らない（P4）

import type { EditorItem, EditorSpread } from "./canvasConvert";

function isMissing(item: EditorItem, known: ReadonlySet<number>): boolean {
  return item.type === "IMAGE" && item.materialId != null && !known.has(item.materialId);
}

function pruneItems(items: EditorItem[], known: ReadonlySet<number>): EditorItem[] {
  let changed = false;
  const kept: EditorItem[] = [];
  for (const item of items) {
    if (isMissing(item, known)) {
      changed = true;
      continue;
    }
    if (item.children) {
      const children = pruneItems(item.children, known);
      if (children !== item.children) {
        changed = true;
        kept.push({ ...item, children });
        continue;
      }
    }
    kept.push(item);
  }
  return changed ? kept : items;
}

// 消された素材が無ければ、同じ見開きをそのまま返す
export function withoutMissingMaterials(spread: EditorSpread, known: ReadonlySet<number>): EditorSpread {
  let changed = false;
  const pages = spread.pages.map((page) => {
    const items = pruneItems(page.items, known);
    if (items === page.items) return page;
    changed = true;
    return { ...page, items };
  });
  return changed ? { ...spread, pages } : spread;
}
