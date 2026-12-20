// 画面の中に出すメッセージの共通の部品（設計ルール P6・I6）。alert() の代わりに使う。
// error は読み上げソフトがすぐ読む（role="alert"）。info は区切りの良いときに読む（role="status"）

import "./Notice.css";

import { messageFor } from "../../utils/messages";

type NoticeProps = {
  kind: "error" | "info";
  children: React.ReactNode;
  onClose?: () => void;
  action?: { label: string; onClick: () => void };
};

function Notice({ kind, children, onClose, action }: NoticeProps) {
  return (
    <div className={`Notice Notice-${kind}`} role={kind === "error" ? "alert" : "status"}>
      <span className="Notice-text">{children}</span>
      {action && (
        <button type="button" className="Notice-action" onClick={action.onClick}>
          {action.label}
        </button>
      )}
      {onClose && (
        <button type="button" className="Notice-close" aria-label={messageFor("CLOSE")} onClick={onClose}>
          ×
        </button>
      )}
    </div>
  );
}

export default Notice;
