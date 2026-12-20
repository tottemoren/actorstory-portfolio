// 右クリックした場所にある物の一覧（CreateManga.md 4.3）。手前から順に並べ、押した物を選ぶ。
// 重ねたイラストや、枠いっぱいの素材の下にある物（枠そのものなど）を選ぶため

import "./ItemPickMenu.css";

import { useEffect, useRef } from "react";

import { resolveImageSrc } from "../../../utils/imageSrc";
import { messageFor } from "../../../utils/messages";
import type { EditorItem } from "../editor/canvasConvert";

type ItemPickMenuProps = {
  items: EditorItem[];
  materialUrls: Record<number, string>;
  // 編集キャンバスの左上からの位置（px）
  left: number;
  top: number;
  // 下に場所が無いときは、押した位置から上へ開く
  openUp: boolean;
  onPick: (key: string) => void;
  onClose: () => void;
};

const BALLOON_PREVIEW_LENGTH = 10;

function labelOf(item: EditorItem): string {
  if (item.type === "FRAME") return messageFor("EDITOR_PICK_FRAME");
  if (item.type === "IMAGE") return messageFor("EDITOR_PICK_IMAGE");
  const text = Array.from((item.text ?? "").replace(/\s+/g, " ").trim());
  if (text.length === 0) return messageFor("EDITOR_PICK_BALLOON_EMPTY");
  const preview = text.slice(0, BALLOON_PREVIEW_LENGTH).join("") + (text.length > BALLOON_PREVIEW_LENGTH ? "…" : "");
  return messageFor("EDITOR_PICK_BALLOON", { text: preview });
}

function ItemPickMenu({ items, materialUrls, left, top, openUp, onPick, onClose }: ItemPickMenuProps) {
  const menuRef = useRef<HTMLDivElement | null>(null);

  // 開いたら最初の項目に合わせる。外を押す・Esc で閉じる
  useEffect(() => {
    menuRef.current?.querySelector("button")?.focus();
    const closeOutside = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) onClose();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      className="ItemPickMenu"
      role="menu"
      aria-label={messageFor("EDITOR_PICK_LABEL")}
      style={{ left, top, transform: openUp ? "translateY(-100%)" : undefined }}
    >
      <p className="ItemPickMenu-title">{messageFor("EDITOR_PICK_LABEL")}</p>
      {items.map((item) => {
        const url = item.type === "IMAGE" && item.materialId !== undefined ? materialUrls[item.materialId] : undefined;
        return (
          <button key={item.key} type="button" role="menuitem" className="ItemPickMenu-item" onClick={() => onPick(item.key)}>
            <span className={`ItemPickMenu-mark is-${item.type.toLowerCase()}`} aria-hidden="true">
              {url && <img src={resolveImageSrc(url)} alt="" />}
            </span>
            {labelOf(item)}
          </button>
        );
      })}
    </div>
  );
}

export default ItemPickMenu;
