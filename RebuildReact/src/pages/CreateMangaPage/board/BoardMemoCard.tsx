// 両側の枠に置いたアイデア帳。直すときは「…」から元の編集画面を別のタブで開く（ボードの上では直さない）

import MoreMenu from "../../../components/MoreMenu/MoreMenu";
import type { BoardMemo } from "../../../types/Board";
import { messageFor } from "../../../utils/messages";
import { boardCardId } from "./boardItems";

type BoardMemoCardProps = {
  memo: BoardMemo;
  disabled: boolean;
  onOpenEditor: () => void;
  onRemove: () => void;
};

function BoardMemoCard({ memo, disabled, onOpenEditor, onRemove }: BoardMemoCardProps) {
  const title = memo.title || messageFor("UNTITLED");
  return (
    <article id={boardCardId({ type: "MEMO", id: memo.id })} className="BoardMemoCard" aria-label={title}>
      <div className="BoardMemoCard-head">
        <div className="BoardMemoCard-heading">
          <span className="BoardMemoCard-kind">{messageFor("BOARD_KIND_MEMO")}</span>
          <h4 className="BoardMemoCard-title">{title}</h4>
        </div>
        <MoreMenu
          label={messageFor("BOARD_ITEM_MORE", { title })}
          items={[
            { label: messageFor("BOARD_OPEN_EDITOR"), onSelect: onOpenEditor },
            { label: messageFor("BOARD_REMOVE"), onSelect: onRemove, disabled },
          ]}
        />
      </div>
      {memo.content && <p className="BoardMemoCard-content">{memo.content}</p>}
    </article>
  );
}

export default BoardMemoCard;
