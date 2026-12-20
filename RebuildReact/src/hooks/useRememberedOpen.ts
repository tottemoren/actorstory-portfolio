import { useState } from "react";

// 左のメニュー・右の枠を開いているかを、この端末（localStorage）に、storageKey の名前で覚える。
// 読めない・書けない（プライベートブラウズなど）ときは、いつも開いた状態にする。
function readOpen(storageKey: string): boolean {
  try {
    return localStorage.getItem(storageKey) !== "false";
  } catch {
    return true;
  }
}

function writeOpen(storageKey: string, open: boolean) {
  try {
    localStorage.setItem(storageKey, String(open));
  } catch {
    // 覚えられなくても、今の画面の開け閉めはできるので何もしない
  }
}

export default function useRememberedOpen(storageKey: string) {
  const [isOpen, setIsOpen] = useState(() => readOpen(storageKey));

  const toggle = () => {
    const next = !isOpen;
    writeOpen(storageKey, next);
    setIsOpen(next);
  };

  return { isOpen, toggle };
}
