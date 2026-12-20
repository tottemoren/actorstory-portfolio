// 見開きの中の配置を、コマ枠を考えて動かす関数（設計ルール M3・M16〜M18）。React に頼らない（P4）。
// - コマ枠の中の素材・吹き出しは、枠の children に入れ、座標は枠の左上から持つ
// - 素材・吹き出しを枠に入れるかは、手を離した位置（drop）がどの枠の上かで決める。Option（Alt）を押していれば入れない
// 位置（rect）は、すべて「見開きの左上から」の値で受け取る

import {
  BASE_FRAME,
  type EditorItem,
  type EditorSpread,
  frameAt,
  pageOffsetX,
  toPagePosition,
} from "./canvasConvert";

export type SpreadRect = { spreadX: number; spreadY: number; width: number; height: number };
// 手を離した位置（見開きの左上から）と、Option（Alt）を押していたか
export type Drop = { x: number; y: number; outsideFrames: boolean };

type Located = { pageIndex: number; item: EditorItem; frame: EditorItem | null };

function maxZIndex(items: EditorItem[]): number {
  return items.reduce((max, item) => Math.max(max, item.zIndex), 0);
}

export function locate(spread: EditorSpread, key: string): Located | null {
  for (const [pageIndex, page] of spread.pages.entries()) {
    for (const item of page.items) {
      if (item.key === key) return { pageIndex, item, frame: null };
      const child = item.children?.find((c) => c.key === key);
      if (child) return { pageIndex, item: child, frame: item };
    }
  }
  return null;
}

// 見開きの上の位置（左上）。枠の中の素材は、枠の位置を足す
export function spreadPositionOf(located: Located): { x: number; y: number } {
  const offset = pageOffsetX(located.pageIndex);
  if (located.frame) {
    return { x: offset + located.frame.x + located.item.x, y: located.frame.y + located.item.y };
  }
  return { x: offset + located.item.x, y: located.item.y };
}

function removeItem(spread: EditorSpread, key: string): EditorSpread {
  return {
    ...spread,
    pages: spread.pages.map((page) => ({
      ...page,
      items: page.items
        .filter((item) => item.key !== key)
        .map((item) =>
          item.children?.some((c) => c.key === key)
            ? { ...item, children: item.children.filter((c) => c.key !== key) }
            : item
        ),
    })),
  };
}

// ページに直接置く。中心があるページに所属させる（M8）。同じページのままなら重なり順を保ち、変わればいちばん上にする
function addToPage(
  spread: EditorSpread,
  item: EditorItem,
  rect: SpreadRect,
  keep?: { pageIndex: number; zIndex: number }
): EditorSpread {
  const { pageIndex, x, y } = toPagePosition(rect.spreadX, rect.spreadY, rect.width);
  return {
    ...spread,
    pages: spread.pages.map((page, i) => {
      if (i !== pageIndex) return page;
      const zIndex = keep && keep.pageIndex === pageIndex ? keep.zIndex : maxZIndex(page.items) + 1;
      return { ...page, items: [...page.items, { ...item, x, y, width: rect.width, height: rect.height, zIndex }] };
    }),
  };
}

// コマ枠の中に入れる。座標は枠の左上からにする（M3）
function addToFrame(
  spread: EditorSpread,
  frameKey: string,
  item: EditorItem,
  rect: SpreadRect,
  keepZIndex?: number
): EditorSpread {
  return {
    ...spread,
    pages: spread.pages.map((page, pageIndex) => ({
      ...page,
      items: page.items.map((frame) => {
        if (frame.key !== frameKey) return frame;
        const children = frame.children ?? [];
        const child: EditorItem = {
          ...item,
          x: rect.spreadX - (pageOffsetX(pageIndex) + frame.x),
          y: rect.spreadY - frame.y,
          width: rect.width,
          height: rect.height,
          zIndex: keepZIndex ?? maxZIndex(children) + 1,
        };
        return { ...frame, children: [...children, child] };
      }),
    })),
  };
}

// 素材・吹き出しを新しく置く。手を離した位置が枠の上なら、その枠に入れる
export function placeItem(spread: EditorSpread, item: EditorItem, rect: SpreadRect, drop?: Drop): EditorSpread {
  const frame = drop && !drop.outsideFrames ? frameAt(spread, drop.x, drop.y) : null;
  return frame ? addToFrame(spread, frame.key, item, rect) : addToPage(spread, item, rect);
}

// 動かした・大きさを変えた物を、新しい位置に置き直す。
// drop があるのは動かし終えたとき（入る枠を決め直す）。無いのは大きさを変えたとき（入っている枠のまま）
export function moveItem(spread: EditorSpread, key: string, rect: SpreadRect, drop?: Drop): EditorSpread {
  const found = locate(spread, key);
  if (!found) return spread;
  if (found.item.type === "FRAME") return moveFrame(spread, found, rect);

  const currentFrameKey = found.frame?.key ?? null;
  let targetFrameKey: string | null = currentFrameKey;
  if (drop) {
    targetFrameKey = drop.outsideFrames ? null : (frameAt(spread, drop.x, drop.y)?.key ?? null);
  }

  const without = removeItem(spread, key);
  if (targetFrameKey) {
    const keepZIndex = targetFrameKey === currentFrameKey ? found.item.zIndex : undefined;
    return addToFrame(without, targetFrameKey, found.item, rect, keepZIndex);
  }
  const keep = currentFrameKey === null ? { pageIndex: found.pageIndex, zIndex: found.item.zIndex } : undefined;
  return addToPage(without, found.item, rect, keep);
}

// コマ枠を動かすと、中の素材も一緒に動く（中の座標は枠の左上からなので、そのまま）。
// 大きさを変えたときは、中の素材の紙の上の位置と大きさを変えず、見える範囲だけを変える（M18）
function moveFrame(spread: EditorSpread, found: Located, rect: SpreadRect): EditorSpread {
  const frame = found.item;
  const resized = rect.width !== frame.width || rect.height !== frame.height;
  const before = spreadPositionOf(found);
  const children = resized
    ? frame.children?.map((c) => ({ ...c, x: c.x + before.x - rect.spreadX, y: c.y + before.y - rect.spreadY }))
    : frame.children;
  const moved: EditorItem = { ...frame, ...(children ? { children } : {}) };
  return addToPage(removeItem(spread, frame.key), moved, rect, { pageIndex: found.pageIndex, zIndex: frame.zIndex });
}

// 枠の中の素材を、紙の上の位置はそのままで枠から出し、ページのいちばん上に重ねる（はみ出す演出のため）
export function releaseFromFrame(spread: EditorSpread, key: string): EditorSpread {
  const found = locate(spread, key);
  if (!found?.frame) return spread;
  const { x, y } = spreadPositionOf(found);
  return addToPage(removeItem(spread, key), found.item, {
    spreadX: x,
    spreadY: y,
    width: found.item.width,
    height: found.item.height,
  });
}

// 位置は変えずに、中身（吹き出しの文字・書き方など）だけを変える。枠の中の物も変えられる
export function updateItem(
  spread: EditorSpread,
  key: string,
  patch: Partial<Pick<EditorItem, "text" | "writingDirection">>
): EditorSpread {
  const found = locate(spread, key);
  if (!found) return spread;
  const update = (item: EditorItem): EditorItem => (item.key === key ? { ...item, ...patch } : item);
  return {
    ...spread,
    pages: spread.pages.map((page) => ({
      ...page,
      items: page.items.map((item) => {
        const updated = update(item);
        return item.children?.some((c) => c.key === key) ? { ...updated, children: item.children.map(update) } : updated;
      }),
    })),
  };
}

export function deleteItem(spread: EditorSpread, key: string): EditorSpread {
  return locate(spread, key) ? removeItem(spread, key) : spread;
}

// コマ枠が1つも無いページに、基本枠を置く。今ある物を隠さないよう、いちばん下に重ねる
export function placeBaseFrames(spread: EditorSpread, newKey: () => string): EditorSpread {
  let changed = false;
  const pages = spread.pages.map((page) => {
    if (page.items.some((item) => item.type === "FRAME")) return page;
    changed = true;
    const lowest = page.items.reduce((min, item) => Math.min(min, item.zIndex), Infinity);
    const zIndex = page.items.length === 0 ? 1 : lowest - 1;
    return { ...page, items: [{ key: newKey(), type: "FRAME" as const, ...BASE_FRAME, zIndex }, ...page.items] };
  });
  return changed ? { ...spread, pages } : spread;
}

export function needsBaseFrames(spread: EditorSpread): boolean {
  return spread.pages.some((page) => !page.items.some((item) => item.type === "FRAME"));
}

// ---------- 区切る（設計ルール M16）----------

// 区切る隙間の太さ（仮の原稿用紙の上の値）。左右の隙間は縦の線で、上下の隙間は横の線で区切ったときに空ける
export type FrameGaps = { horizontal: number; vertical: number };
// 漫画では、上下の隙間を左右より広くするのが一般的
export const DEFAULT_FRAME_GAPS: FrameGaps = { horizontal: 16, vertical: 32 };
// 区切った後の枠が、これより細くなるときは区切らない
export const MIN_FRAME_SIZE = 40;
// これより短い線は区切らない（区切るモードの間に、ただクリックしただけで区切れてしまわないように）
export const MIN_SPLIT_LINE = 20;

export type Point = { x: number; y: number };
// どの枠を、どちらの向きに、どこで区切るか。at は見開きの左上からの位置（横に区切るなら y、縦なら x）
export type SplitPlan = { frameKey: string; direction: "horizontal" | "vertical"; at: number };

// 引いた線から、区切り方を決める。横に近い線なら上下に、縦に近い線なら左右に分ける。
// 枠の外から引き始めてもよいよう、線の真ん中がある枠を区切る
export function planSplit(spread: EditorSpread, start: Point, end: Point, gaps: FrameGaps): SplitPlan | null {
  if (Math.hypot(end.x - start.x, end.y - start.y) < MIN_SPLIT_LINE) return null;
  const middle = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
  const frame = frameAt(spread, middle.x, middle.y);
  if (!frame) return null;
  const horizontal = Math.abs(end.x - start.x) >= Math.abs(end.y - start.y);
  const at = horizontal ? middle.y : middle.x;
  const [low, high, gap] = horizontal
    ? [frame.y, frame.y + frame.height, gaps.vertical]
    : [frame.spreadX, frame.spreadX + frame.width, gaps.horizontal];
  if (at - gap / 2 - low < MIN_FRAME_SIZE || high - (at + gap / 2) < MIN_FRAME_SIZE) return null;
  return { frameKey: frame.key, direction: horizontal ? "horizontal" : "vertical", at };
}

// 枠を2つに分ける。中の素材は、中心がある方の枠へ移す（座標はその枠の左上からに直す）
export function splitFrame(spread: EditorSpread, plan: SplitPlan, gaps: FrameGaps, newKey: () => string): EditorSpread {
  const found = locate(spread, plan.frameKey);
  if (!found || found.item.type !== "FRAME") return spread;
  const frame = found.item;
  const origin = spreadPositionOf(found);
  const horizontal = plan.direction === "horizontal";
  const gap = horizontal ? gaps.vertical : gaps.horizontal;

  const first: SpreadRect = horizontal
    ? { spreadX: origin.x, spreadY: origin.y, width: frame.width, height: plan.at - gap / 2 - origin.y }
    : { spreadX: origin.x, spreadY: origin.y, width: plan.at - gap / 2 - origin.x, height: frame.height };
  const second: SpreadRect = horizontal
    ? { spreadX: origin.x, spreadY: plan.at + gap / 2, width: frame.width, height: origin.y + frame.height - (plan.at + gap / 2) }
    : { spreadX: plan.at + gap / 2, spreadY: origin.y, width: origin.x + frame.width - (plan.at + gap / 2), height: frame.height };

  // 中の素材を、見開きの上の位置で振り分け、入る枠の左上からの位置に直す
  const toPiece = (piece: SpreadRect, inFirst: boolean) =>
    (frame.children ?? [])
      .filter((child) => {
        const center = horizontal ? origin.y + child.y + child.height / 2 : origin.x + child.x + child.width / 2;
        return center < plan.at === inFirst;
      })
      .map((child) => ({
        ...child,
        x: origin.x + child.x - piece.spreadX,
        y: origin.y + child.y - piece.spreadY,
      }));

  const keep = { pageIndex: found.pageIndex, zIndex: frame.zIndex };
  let result = removeItem(spread, frame.key);
  result = addToPage(result, { ...frame, children: toPiece(first, true) }, first, keep);
  result = addToPage(result, { ...frame, key: newKey(), children: toPiece(second, false) }, second, keep);
  return result;
}

// 線で区切ったときにできる隙間を、見開きの左上からの四角で返す（区切る前に、枠の上に帯で見せるため）。
// 隙間が 0 でも見えるよう、少なくとも 2 の太さにする
export function splitBand(spread: EditorSpread, start: Point, end: Point, gaps: FrameGaps): { x: number; y: number; width: number; height: number } | null {
  const plan = planSplit(spread, start, end, gaps);
  const found = plan ? locate(spread, plan.frameKey) : null;
  if (!plan || !found) return null;
  const origin = spreadPositionOf(found);
  const horizontal = plan.direction === "horizontal";
  const gap = Math.max(horizontal ? gaps.vertical : gaps.horizontal, 2);
  return horizontal
    ? { x: origin.x, y: plan.at - gap / 2, width: found.item.width, height: gap }
    : { x: plan.at - gap / 2, y: origin.y, width: gap, height: found.item.height };
}
