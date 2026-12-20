// 右の列：自分のアイデア帳の一覧（新しく作った順）。
// カードを真ん中へドラッグするか、押すと開く。「…」から削除できる

import "./MemoList.css";

import MoreMenu from "../../components/MoreMenu/MoreMenu";
import type { Memo } from "../../types/Memo";
import { messageFor } from "../../utils/messages";
import { MEMO_DRAG_TYPE } from "./memoSlot";

type MemoListProps = {
  memos: Memo[];
  openIds: Set<number>;
  onOpen: (memo: Memo) => void;
  onDelete: (memo: Memo) => void;
};

function MemoList({ memos, openIds, onOpen, onDelete }: MemoListProps) {
  return (
    <aside className="MemoList" aria-labelledby="MemoList-heading">
      <h2 id="MemoList-heading" className="MemoList-heading">
        {messageFor("MEMO_LIST_HEADING")}
      </h2>
      <p className="MemoList-hint">{messageFor("MEMO_LIST_HINT")}</p>
      {memos.length === 0 && <p className="MemoList-empty">{messageFor("MEMO_LIST_EMPTY")}</p>}
      <ul className="MemoList-list">
        {memos.map((memo) => {
          const isOpen = openIds.has(memo.id);
          return (
            <li key={memo.id} className={"MemoList-card" + (isOpen ? " is-open" : "")}>
              <button
                type="button"
                className="MemoList-open"
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.setData(MEMO_DRAG_TYPE, String(memo.id));
                  event.dataTransfer.effectAllowed = "move";
                }}
                onClick={() => onOpen(memo)}
              >
                <span className="MemoList-title">{memo.title}</span>
                <span className="MemoList-text">{memo.content}</span>
                {isOpen && <span className="MemoList-opened">{messageFor("MEMO_OPENED")}</span>}
              </button>
              <MoreMenu
                label={messageFor("MEMO_MORE", { title: memo.title })}
                className="MemoList-more"
                items={[{ label: messageFor("DELETE"), danger: true, onSelect: () => onDelete(memo) }]}
              />
            </li>
          );
        })}
      </ul>
    </aside>
  );
}

export default MemoList;
