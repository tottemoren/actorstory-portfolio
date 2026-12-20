// 流れの1行の横にある、アイデア帳を置く枠。空いていれば点線の枠と「＋ ここに置く」を出す。
// ふつうは1つだけ置く。ストーリー画面でセリフが減り、行を寄せて重なったときだけ、枠の中に積んで出す

import type { BoardMemo } from "../../../types/Board";
import { messageFor } from "../../../utils/messages";
import BoardMemoCard from "./BoardMemoCard";

type BoardFrameProps = {
  memos: BoardMemo[];
  label: string;
  disabled: boolean;
  onPlace: () => void;
  onOpenEditor: (memo: BoardMemo) => void;
  onRemove: (memo: BoardMemo) => void;
};

function BoardFrame({ memos, label, disabled, onPlace, onOpenEditor, onRemove }: BoardFrameProps) {
  if (memos.length === 0) {
    return (
      <button type="button" className="BoardFrame is-empty" aria-label={label} disabled={disabled} onClick={onPlace}>
        <span aria-hidden="true">＋ {messageFor("BOARD_PLACE_HERE")}</span>
      </button>
    );
  }
  return (
    <div className="BoardFrame">
      {memos.map((memo) => (
        <BoardMemoCard
          key={memo.id}
          memo={memo}
          disabled={disabled}
          onOpenEditor={() => onOpenEditor(memo)}
          onRemove={() => onRemove(memo)}
        />
      ))}
    </div>
  );
}

export default BoardFrame;
