// 「…」（その他）のボタンと、押すと開く小さなメニュー。
// 削除のように取り消せない操作を、普段は見せないために使う。押し間違えても、メニューが開くだけで、確認の画面までは進まない

import "./MoreMenu.css";

import { useEffect, useRef, useState } from "react";

export type MoreMenuItem = {
  label: string;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
  // 押せない理由など。マウスを乗せると出る
  title?: string;
};

type MoreMenuProps = {
  // ボタンの名前（画面の読み上げ用）。例：「1–2 ページのその他の操作」
  label: string;
  items: MoreMenuItem[];
  className?: string;
};

// メニューの高さの目安。ボタンの下に場所が無いときは、上に開く
const MENU_SPACE = 120;

function MoreMenu({ label, items, className }: MoreMenuProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  // 開いた位置（画面の左上から）。横にスクロールする一覧の中でも切れないよう、画面に固定して出す
  const [position, setPosition] = useState<{ left: number; top: number; openUp: boolean } | null>(null);

  const open = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const openUp = rect.bottom + MENU_SPACE > window.innerHeight;
    setPosition({ left: rect.right, top: openUp ? rect.top - 4 : rect.bottom + 4, openUp });
  };

  // 外を押す・スクロール・窓の大きさが変わったら閉じる（Esc はメニューの onKeyDown で）
  useEffect(() => {
    if (!position) return;
    menuRef.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
    const close = () => setPosition(null);
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) close();
    };
    document.addEventListener("pointerdown", closeOutside);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [position]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={"MoreMenu-button" + (className ? ` ${className}` : "")}
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={position !== null}
        onClick={() => (position ? setPosition(null) : open())}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="6" cy="12" r="1.6" />
          <circle cx="12" cy="12" r="1.6" />
          <circle cx="18" cy="12" r="1.6" />
        </svg>
      </button>
      {position && (
        <div
          ref={menuRef}
          className="MoreMenu"
          role="menu"
          aria-label={label}
          // メニューを開いている間のキー操作は、画面の近道（Delete で物を消すなど）に渡さない
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key === "Escape") {
              setPosition(null);
              buttonRef.current?.focus();
            }
          }}
          style={{ left: position.left, top: position.top, transform: `translate(-100%, ${position.openUp ? "-100%" : "0"})` }}
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className={"MoreMenu-item" + (item.danger ? " is-danger" : "")}
              disabled={item.disabled}
              title={item.title}
              onClick={() => {
                setPosition(null);
                item.onSelect();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export default MoreMenu;
