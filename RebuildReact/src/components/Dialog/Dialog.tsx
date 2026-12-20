// 確認や選ぶための小さな窓の共通の部品（設計ルール P6）。confirm() の代わりに使う。
// 開いている間は後ろを操作できず、Esc キーか外側のクリックで閉じる

import "./Dialog.css";

import { useEffect, useId, useRef } from "react";

import { isComposing } from "../../utils/isComposing";
import { messageFor } from "../../utils/messages";

type DialogProps = {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  // 窓の下に並べるボタン。無ければ「閉じる」だけを出す
  actions?: React.ReactNode;
};

function Dialog({ title, children, onClose, actions }: DialogProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  // 親が毎回新しい関数を渡しても、開いたときの1回だけ準備する（毎回準備し直すと、操作中の場所が窓に戻ってしまう）
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      // 欄の中で変換をやめる Escape では閉じない
      if (event.key === "Escape" && !isComposing(event)) {
        onCloseRef.current();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      // 閉じたら、開く前に操作していた所に戻る
      previous?.focus();
    };
  }, []);

  return (
    <div className="Dialog-backdrop" onClick={onClose}>
      <div
        ref={panelRef}
        className="Dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id={titleId} className="Dialog-title">{title}</h2>
        <div className="Dialog-body">{children}</div>
        <div className="Dialog-actions">
          {actions ?? (
            <button type="button" className="Dialog-button" onClick={onClose}>
              {messageFor("CLOSE")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dialog;
