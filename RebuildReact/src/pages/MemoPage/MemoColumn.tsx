// 真ん中の欄1つ：タイトル・書き方（横／縦）・閉じる・テーマ・本文・保存。
// 右の一覧のカードをこの欄に落とすと、この欄と入れ替える

import "./MemoColumn.css";

import { useState } from "react";

import type { MemoThemeRef, WritingDirection } from "../../types/Memo";
import type { MemoTheme } from "../../types/MemoTheme";
import { messageFor } from "../../utils/messages";
import { isDirty, MEMO_DRAG_TYPE, type MemoFields, type MemoSlot } from "./memoSlot";
import MemoThemeSelect from "./MemoThemeSelect";

type MemoColumnProps = {
  slot: MemoSlot;
  themes: MemoTheme[];
  // 保存済みのテーマ（一覧のアイデア帳から。テーマの一覧を読めなかったときに名前を出す）
  savedTheme?: MemoThemeRef | null;
  isFlashing: boolean;
  onChange: (fields: Partial<MemoFields>) => void;
  onSave: () => void;
  onClose: () => void;
  onDropMemo: (memoId: number) => void;
  onManageThemes: () => void;
};

function statusOf(slot: MemoSlot): { text: string; isError: boolean } | null {
  if (slot.isSaving) return { text: messageFor("MEMO_SAVING"), isError: false };
  if (slot.errorCode) return { text: messageFor(slot.errorCode), isError: true };
  if (isDirty(slot)) return { text: messageFor("MEMO_UNSAVED"), isError: false };
  if (slot.savedNotice) return { text: messageFor("MEMO_SAVED"), isError: false };
  return null;
}

function MemoColumn({
  slot,
  themes,
  savedTheme,
  isFlashing,
  onChange,
  onSave,
  onClose,
  onDropMemo,
  onManageThemes,
}: MemoColumnProps) {
  const [isOver, setIsOver] = useState(false);
  const name = slot.title.trim() || messageFor("MEMO_UNTITLED");
  const status = statusOf(slot);

  return (
    <section
      className={"MemoColumn" + (isFlashing ? " is-flashing" : "") + (isOver ? " is-over" : "")}
      aria-label={name}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes(MEMO_DRAG_TYPE)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setIsOver(true);
      }}
      onDragLeave={(event) => {
        // 欄の中の入力欄へ移っただけのときは、光を消さない
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsOver(false);
      }}
      onDrop={(event) => {
        setIsOver(false);
        const id = Number(event.dataTransfer.getData(MEMO_DRAG_TYPE));
        if (!Number.isFinite(id) || id <= 0) return;
        event.preventDefault();
        onDropMemo(id);
      }}
    >
      <div className="MemoColumn-head">
        <input
          type="text"
          className="MemoColumn-title"
          placeholder={messageFor("MEMO_TITLE")}
          aria-label={messageFor("MEMO_TITLE_OF", { name })}
          maxLength={255}
          value={slot.title}
          onChange={(event) => onChange({ title: event.target.value })}
        />
        <div className="MemoColumn-direction" role="group" aria-label={messageFor("MEMO_DIRECTION")}>
          {(["horizontal", "vertical"] as WritingDirection[]).map((direction) => (
            <button
              key={direction}
              type="button"
              className={"MemoColumn-direction-button" + (slot.writingDirection === direction ? " is-active" : "")}
              aria-pressed={slot.writingDirection === direction}
              aria-label={messageFor(direction === "horizontal" ? "MEMO_HORIZONTAL_LABEL" : "MEMO_VERTICAL_LABEL")}
              onClick={() => onChange({ writingDirection: direction })}
            >
              {messageFor(direction === "horizontal" ? "MEMO_HORIZONTAL" : "MEMO_VERTICAL")}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="MemoColumn-close"
          aria-label={messageFor("MEMO_CLOSE", { name })}
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <MemoThemeSelect
        themeId={slot.themeId}
        themes={themes}
        current={savedTheme}
        label={messageFor("MEMO_THEME_OF", { name })}
        onChange={(themeId) => onChange({ themeId })}
        onManage={onManageThemes}
      />

      <textarea
        className={"MemoColumn-text is-" + slot.writingDirection}
        placeholder={messageFor("MEMO_CONTENT_PLACEHOLDER")}
        aria-label={messageFor("MEMO_CONTENT_OF", { name })}
        maxLength={16000}
        value={slot.content}
        onChange={(event) => onChange({ content: event.target.value })}
      />

      <div className="MemoColumn-foot">
        {status && (
          <span
            className={"MemoColumn-status" + (status.isError ? " is-error" : "")}
            role={status.isError ? "alert" : "status"}
          >
            {status.text}
          </span>
        )}
        <button type="button" className="MemoColumn-save" disabled={slot.isSaving} onClick={onSave}>
          {messageFor("MEMO_SAVE")}
        </button>
      </div>
    </section>
  );
}

export default MemoColumn;
