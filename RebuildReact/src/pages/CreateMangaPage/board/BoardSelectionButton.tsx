// 白紙ボードの文字をなぞって選んだとき、そのそばに出す「吹き出しに使う」ボタン。
// あらすじ・アイデア帳など、どこの文でも、選んだ文字だけを吹き出しに使えるようにする

import { type RefObject, useEffect, useState } from "react";

import { messageFor } from "../../../utils/messages";

type Selected = { text: string; left: number; top: number };

type BoardSelectionButtonProps = {
  // ボードの外（原稿やヘッダー）で選んだ文字には出さない
  areaRef: RefObject<HTMLElement | null>;
  onUse: (text: string) => void;
};

// ボードの中で選んだ文字と、その下の位置（画面の左上から）。入力欄の中の文字は数えない
function selectedIn(area: HTMLElement): Selected | null {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  const text = selection.toString().trim();
  const range = selection.getRangeAt(0);
  if (!text || !area.contains(range.commonAncestorContainer)) return null;
  const rect = range.getBoundingClientRect();
  return { text, left: rect.left, top: rect.bottom + 6 };
}

function BoardSelectionButton({ areaRef, onUse }: BoardSelectionButtonProps) {
  const [selected, setSelected] = useState<Selected | null>(null);

  useEffect(() => {
    // なぞり終えたとき（マウスを離した・Shift と矢印で選んだ）に調べる。選んだ文字が無くなったら、すぐ消す
    const check = () => setSelected(areaRef.current ? selectedIn(areaRef.current) : null);
    const clearIfEmpty = () => {
      if (window.getSelection()?.isCollapsed ?? true) setSelected(null);
    };
    // 画面を動かすと位置がずれるので、いったん消す
    const hide = () => setSelected(null);
    document.addEventListener("mouseup", check);
    document.addEventListener("keyup", check);
    document.addEventListener("selectionchange", clearIfEmpty);
    window.addEventListener("scroll", hide, true);
    return () => {
      document.removeEventListener("mouseup", check);
      document.removeEventListener("keyup", check);
      document.removeEventListener("selectionchange", clearIfEmpty);
      window.removeEventListener("scroll", hide, true);
    };
  }, [areaRef]);

  if (!selected) return null;
  return (
    <button
      type="button"
      className="BoardSelectionButton"
      style={{ left: selected.left, top: selected.top }}
      // 押したときに、選んだ文字が外れないようにする
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => {
        onUse(selected.text);
        window.getSelection()?.removeAllRanges();
        setSelected(null);
      }}
    >
      {messageFor("BOARD_USE_SELECTION")}
    </button>
  );
}

export default BoardSelectionButton;
