// アイデア帳を消す前の確認（仕様書 Memo.md 7章・A3）。白紙ボードに並べていれば、消すとボードから外れることも伝える（設計ルール F3）

import { useEffect, useState } from "react";

import { getMemoUsage } from "../../api/memos";
import Dialog from "../../components/Dialog/Dialog";
import Notice from "../../components/Notice/Notice";
import type { Memo } from "../../types/Memo";
import { messageFor } from "../../utils/messages";

type MemoDeleteDialogProps = {
  memo: Memo;
  onDelete: (memo: Memo) => Promise<void>;
  onClose: () => void;
};

function MemoDeleteDialog({ memo, onDelete, onClose }: MemoDeleteDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [boards, setBoards] = useState<string[]>([]);

  // 調べられなくても、消すことはできる（知らせを出さないだけ）
  useEffect(() => {
    let active = true;
    getMemoUsage(memo.id)
      .then((usage) => active && setBoards(usage.boards.map((board) => board.title)))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [memo.id]);

  const remove = async () => {
    setIsDeleting(true);
    setFailed(false);
    try {
      await onDelete(memo);
      onClose();
    } catch {
      setFailed(true);
      setIsDeleting(false);
    }
  };

  return (
    <Dialog
      title={messageFor("MEMO_DELETE_TITLE")}
      onClose={onClose}
      actions={
        <>
          <button type="button" className="Dialog-button" onClick={onClose}>
            {messageFor("CANCEL")}
          </button>
          <button type="button" className="Dialog-button is-danger" disabled={isDeleting} onClick={remove}>
            {messageFor("DELETE")}
          </button>
        </>
      }
    >
      <p>{messageFor("MEMO_DELETE_CONFIRM", { title: memo.title })}</p>
      {boards.length > 0 && <p>{messageFor("MEMO_ON_BOARDS", { boards: boards.join("』『") })}</p>}
      {failed && <Notice kind="error">{messageFor("MEMO_DELETE_FAILED")}</Notice>}
    </Dialog>
  );
}

export default MemoDeleteDialog;
