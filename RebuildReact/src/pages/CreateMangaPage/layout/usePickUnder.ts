// 下にある物を選ぶ（CreateManga.md 4.3）：右クリックした場所にある物を一覧で見せ、押した物を選ぶ。
// 一覧から選んだ物は、ほかの物の下にあっても運べるよう、持ち手の枠の中全体でつかめるようにする（Konva の shouldOverdrawWholeArea）

import { useCallback, useState } from "react";

import { type EditorItem, type EditorSpread, PAGE_HEIGHT, SPREAD_WIDTH } from "../editor/canvasConvert";
import type { Point } from "../editor/frameEdits";
import { itemsAt } from "../editor/itemsAt";

// 一覧の幅（画面の右からはみ出さないように寄せる）
const PICK_MENU_WIDTH = 260;

type PickMenu = { items: EditorItem[]; left: number; top: number; openUp: boolean };
// 開いた後に見開きが変わったら（Delete・⌘Z など）、一覧の中身が古くなるので閉じる
type OpenMenu = PickMenu & { openedOn: EditorSpread };

type PickUnderOptions = {
  spread: EditorSpread;
  selectedKey: string | null;
  onSelect: (key: string | null) => void;
  scale: number;
  // 指（マウス）の位置。見開きの左上から
  pointer: () => Point | null;
  // 区切るモード・文字の入力中は、一覧を出さない
  disabled: boolean;
};

export function usePickUnder({ spread, selectedKey, onSelect, scale, pointer, disabled }: PickUnderOptions) {
  const [menu, setMenu] = useState<OpenMenu | null>(null);
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);

  // ふつうに選び直したら、一覧から選んだ状態は終わる
  const select = (key: string | null) => {
    setPickedKey(null);
    onSelect(key);
  };

  const openMenu = () => {
    const at = pointer();
    const found = at && !disabled ? itemsAt(spread, at) : [];
    if (!at || found.length === 0) return;
    setMenu({
      items: found,
      left: Math.max(0, Math.min(at.x * scale, SPREAD_WIDTH * scale - PICK_MENU_WIDTH)),
      top: at.y * scale,
      openUp: at.y > PAGE_HEIGHT / 2,
      openedOn: spread,
    });
  };

  const pick = (key: string) => {
    setMenu(null);
    setPickedKey(key);
    onSelect(key);
  };

  const draggingPicked = pickedKey !== null && pickedKey === selectedKey;

  // 一覧から選んだ物の上で、動かさずに押したときは、ふつうのクリックと同じく、いちばん手前の物を選ぶ
  const clickThrough = () => {
    const at = pointer();
    select((at && itemsAt(spread, at)[0]?.key) ?? null);
  };

  let visibleMenu: PickMenu | null = null;
  if (menu && menu.openedOn === spread) {
    const { items, left, top, openUp } = menu;
    visibleMenu = { items, left, top, openUp };
  }

  return { menu: visibleMenu, closeMenu, openMenu, pick, select, draggingPicked, clickThrough };
}
