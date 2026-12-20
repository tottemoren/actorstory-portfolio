// 保存の形（API）と、画面（キャンバス）の形の変換を、ここ1か所で行う（設計ルール P4・M12）。
// React にもキャンバスのライブラリにも頼らない関数だけを置く。
//
// 座標の決まり（M7・M8）
// - 保存するのは「ページの左上から」の位置。1ページは仮の原稿用紙 幅1000 × 高さ1414
// - 画面では見開き（2ページ）を横に並べる。日本の漫画は右から読むので、1ページ目（pages[0]）が右、2ページ目が左
// - 見開きをまたいだ物は、中心があるページに所属させる

import type { MangaItem, MangaItemInput, MangaSpread, MangaSpreadItemsInput } from "../../../types/Manga";

export const PAGE_WIDTH = 1000;
export const PAGE_HEIGHT = 1414;
export const SPREAD_WIDTH = PAGE_WIDTH * 2;

// 画面の中で持つ配置。key は画面の中だけの名前（保存のたびにサーバーの ID が変わるため、ID とは別に持つ）
export type EditorItem = Omit<MangaItemInput, "children"> & {
  key: string;
  children?: EditorItem[];
};

export type EditorPage = { id: number; items: EditorItem[] };

export type EditorSpread = { id: number; pages: EditorPage[] };

// 見開きの中で、そのページが左端から何番目の位置にあるか
export function pageOffsetX(pageIndex: number): number {
  return pageIndex === 0 ? PAGE_WIDTH : 0;
}

// 見開きの上の位置（左上）と大きさから、所属するページと、そのページの上の位置を決める
export function toPagePosition(spreadX: number, spreadY: number, width: number): {
  pageIndex: number;
  x: number;
  y: number;
} {
  const centerX = spreadX + width / 2;
  const pageIndex = centerX >= PAGE_WIDTH ? 0 : 1;
  return { pageIndex, x: spreadX - pageOffsetX(pageIndex), y: spreadY };
}

function fromApiItem(item: MangaItem): EditorItem {
  const { id, children, ...rest } = item;
  return {
    ...rest,
    key: `id-${id}`,
    ...(children ? { children: children.map(fromApiItem) } : {}),
  };
}

export function fromApiSpread(spread: MangaSpread): EditorSpread {
  return {
    id: spread.id,
    pages: spread.pages.map((page) => ({ id: page.id, items: page.items.map(fromApiItem) })),
  };
}

function toInput(item: EditorItem): MangaItemInput {
  const { key: _key, children, ...rest } = item;
  void _key;
  return children ? { ...rest, children: children.map(toInput) } : rest;
}

export function toSpreadItemsInput(spread: EditorSpread): MangaSpreadItemsInput {
  return {
    pages: spread.pages.map((page) => ({ pageId: page.id, items: page.items.map(toInput) })),
  };
}

// 退避した配置（保存の形）を、画面の形に戻す。新しく置いた物と同じく、画面の中だけの名前を付け直す
export function fromItemInputs(items: MangaItemInput[], newKey: () => string): EditorItem[] {
  return items.map((item) => {
    const { children, ...rest } = item;
    return {
      ...rest,
      key: newKey(),
      ...(children ? { children: fromItemInputs(children, newKey) } : {}),
    };
  });
}

// キャンバスに描く1つの物。位置は見開きの左上から
export type CanvasItem = EditorItem & { pageIndex: number; spreadX: number };

// 重なり順に並べる（下にある物から）。ページをまたいで比べるときは、番号が同じならページの順にする
export function toCanvasItems(spread: EditorSpread): CanvasItem[] {
  return spread.pages
    .flatMap((page, pageIndex) =>
      page.items.map((item) => ({ ...item, pageIndex, spreadX: item.x + pageOffsetX(pageIndex) }))
    )
    .sort((a, b) => a.zIndex - b.zIndex || a.pageIndex - b.pageIndex);
}

// 基本枠：ページの内側に余白を取った長方形。コマ枠は、これを区切って作る（設計ルール M16）
export const BASE_FRAME = { x: 90, y: 110, width: 820, height: 1194 };

// 見開きの上の点（左上から）にある、いちばん手前のコマ枠。無ければ null
export function frameAt(spread: EditorSpread, x: number, y: number): CanvasItem | null {
  const frames = toCanvasItems(spread).filter((item) => item.type === "FRAME");
  for (let i = frames.length - 1; i >= 0; i--) {
    const frame = frames[i];
    if (x >= frame.spreadX && x <= frame.spreadX + frame.width && y >= frame.y && y <= frame.y + frame.height) {
      return frame;
    }
  }
  return null;
}

// 素材をはじめて置くときの大きさ。長い方の辺を、ページの幅の4割にそろえる
export function initialImageSize(naturalWidth: number, naturalHeight: number): { width: number; height: number } {
  const longest = PAGE_WIDTH * 0.4;
  if (naturalWidth <= 0 || naturalHeight <= 0) {
    return { width: longest, height: longest };
  }
  const scale = longest / Math.max(naturalWidth, naturalHeight);
  return { width: naturalWidth * scale, height: naturalHeight * scale };
}
