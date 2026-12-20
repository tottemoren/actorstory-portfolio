// 中央の流れの1行（ストーリーの題・あらすじ・セリフ1つ）。題の行は帯にして、「…」からストーリーを動かす・外す・編集画面で開く

import MoreMenu from "../../../components/MoreMenu/MoreMenu";
import { messageFor } from "../../../utils/messages";
import type { BoardRow } from "./boardItems";
import { boardCardId } from "./boardItems";

type BoardFlowCellProps = {
  row: BoardRow;
  isPortrait: boolean;
  isFirstStory: boolean;
  isLastStory: boolean;
  canRemove: boolean;
  disabled: boolean;
  highlighted: boolean;
  onOpenEditor: () => void;
  onMove: (step: -1 | 1) => void;
  onRemove: () => void;
  // セリフの行を押したとき（行ごと吹き出しに使う文として選ぶ）と、その行を選んでいるか
  picked: boolean;
  onPick: () => void;
};

function BoardFlowCell({
  row,
  isPortrait,
  isFirstStory,
  isLastStory,
  canRemove,
  disabled,
  highlighted,
  onOpenEditor,
  onMove,
  onRemove,
  picked,
  onPick,
}: BoardFlowCellProps) {
  const story = row.story!;
  const title = story.title || messageFor("UNTITLED");

  if (row.kind === "title") {
    return (
      <div
        id={boardCardId({ type: "STORY", id: story.id })}
        className={`BoardFlow-title${isFirstStory ? " is-first" : ""}${highlighted ? " is-highlighted" : ""}`}
      >
        <div className="BoardFlow-titleText">
          <span className="BoardFlow-kind">{messageFor("BOARD_KIND_STORY")}</span>
          <h3 className="BoardFlow-storyTitle">{title}</h3>
        </div>
        <MoreMenu
          label={messageFor("BOARD_ITEM_MORE", { title })}
          items={[
            { label: messageFor("BOARD_OPEN_EDITOR"), onSelect: onOpenEditor },
            {
              // 流れの前へ：縦長は上、横長（右から左へ流れる）は右
              label: messageFor(isPortrait ? "BOARD_MOVE_UP" : "BOARD_MOVE_RIGHT"),
              onSelect: () => onMove(-1),
              disabled: disabled || isFirstStory,
            },
            {
              label: messageFor(isPortrait ? "BOARD_MOVE_DOWN" : "BOARD_MOVE_LEFT"),
              onSelect: () => onMove(1),
              disabled: disabled || isLastStory,
            },
            {
              label: messageFor("BOARD_REMOVE"),
              onSelect: onRemove,
              disabled: disabled || !canRemove,
              title: canRemove ? undefined : messageFor("BOARD_REMOVE_LAST_STORY"),
            },
          ]}
        />
      </div>
    );
  }

  if (row.kind === "summary") {
    return (
      <p className={`BoardFlow-summary${story.summary ? "" : " is-empty"}`}>
        <span className="BoardFlow-label">{messageFor("BOARD_SUMMARY")}</span>
        {story.summary || messageFor("BOARD_NO_SUMMARY")}
      </p>
    );
  }

  const text = row.line?.line ?? "";
  // 文の無い行は選べない
  if (!text) {
    return (
      <p className="BoardFlow-line">
        <span className="BoardFlow-talker">{row.line?.talkerName}</span>
      </p>
    );
  }
  return (
    <p
      className={`BoardFlow-line is-pickable${picked ? " is-picked" : ""}`}
      role="button"
      tabIndex={0}
      aria-pressed={picked}
      aria-label={messageFor("BOARD_PICK_LINE", { text })}
      onClick={() => {
        // 文字をなぞって選んだときは、行ごとではなく、なぞった文字を使う（そばに出るボタンから）
        if (!(window.getSelection()?.isCollapsed ?? true)) return;
        onPick();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onPick();
      }}
    >
      <span className="BoardFlow-talker">{row.line?.talkerName}</span>
      <span className="BoardFlow-text">{row.line?.line}</span>
    </p>
  );
}

export default BoardFlowCell;
