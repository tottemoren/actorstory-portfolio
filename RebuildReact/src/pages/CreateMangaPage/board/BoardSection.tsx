// 原稿の下の白紙ボード（CreateManga.md の No.11、設計ルール M14・M15）。
// 中央＝ストーリーの流れ（題・あらすじ・セリフを1行ずつ）、両側＝アイデア帳を置く枠の列。
// 縦長は上から下へ流れて中は横書き、横長は右から左へ流れて中は縦書き。見た目を変えやすいよう、部品は分けてある

import "./Board.css";

import { Fragment, useRef, useState } from "react";

import Dialog from "../../../components/Dialog/Dialog";
import Notice from "../../../components/Notice/Notice";
import type { BoardDetail, BoardFrame as Frame, BoardItemRef, BoardItemsInput, BoardSettings, BoardSide } from "../../../types/Board";
import { messageFor } from "../../../utils/messages";
import BoardAddDialog from "./BoardAddDialog";
import BoardFlowCell from "./BoardFlowCell";
import BoardFrame from "./BoardFrame";
import BoardInfo from "./BoardInfo";
import BoardOrientationSwitch from "./BoardOrientationSwitch";
import BoardSelectionButton from "./BoardSelectionButton";
import { type PickedText, SELECTION_KEY } from "./pickedText";
import type { BoardRow } from "./boardItems";
import {
  canRemoveStory,
  editPathOf,
  memosBeside,
  rowsOf,
  SIDES,
  withMemoPlaced,
  withMemoRemoved,
  withStoryAdded,
  withStoryMoved,
  withStoryRemoved,
} from "./boardItems";

// 1つのボードに置ける数（サーバーの app.board.max-stories・max-memos と同じ。変えるときは両方を直す）。超えたときの知らせに使う
const MAX_STORIES = 10;
const MAX_MEMOS = 30;

type BoardSectionProps = {
  board: BoardDetail;
  errorCode: string | null;
  isBusy: boolean;
  highlighted: BoardItemRef | null;
  onSaveSettings: (settings: BoardSettings) => void;
  onReplace: (input: BoardItemsInput) => void;
  onClearError: () => void;
  // 吹き出しに貼る文として選んだもの。セリフの行を押す・文字をなぞってボタンを押すと onPick で伝える
  picked: PickedText | null;
  onPick: (picked: PickedText) => void;
};

// 足す物を選ぶ窓：ストーリーを流れにつなげるか、アイデア帳を選んだ枠に置くか
type Adding = { type: "STORY" } | { type: "MEMO"; frame: Frame };

function openEditor(ref: BoardItemRef) {
  window.open(editPathOf(ref), "_blank", "noopener");
}

function sideWord(side: BoardSide, isPortrait: boolean): string {
  if (isPortrait) return messageFor(side === "A" ? "BOARD_SIDE_LEFT" : "BOARD_SIDE_RIGHT");
  return messageFor(side === "A" ? "BOARD_SIDE_TOP" : "BOARD_SIDE_BOTTOM");
}

function whereOf(row: BoardRow): string {
  const title = row.story?.title || messageFor("UNTITLED");
  if (row.kind === "title") return messageFor("BOARD_WHERE_TITLE", { title });
  if (row.kind === "summary") return messageFor("BOARD_WHERE_SUMMARY", { title });
  if (row.kind === "line") return messageFor("BOARD_WHERE_LINE", { title, n: row.lineNo - 1 });
  return messageFor("BOARD_WHERE_TAIL", { n: row.lineNo + 1 });
}

function BoardSection({
  board,
  errorCode,
  isBusy,
  highlighted,
  onSaveSettings,
  onReplace,
  onClearError,
  picked,
  onPick,
}: BoardSectionProps) {
  const flowRef = useRef<HTMLDivElement | null>(null);
  const [adding, setAdding] = useState<Adding | null>(null);
  const [removing, setRemoving] = useState<{ id: number; title: string; count: number } | null>(null);
  const isPortrait = board.orientation === "PORTRAIT";
  const rows = rowsOf(board);
  const settings: BoardSettings = { title: board.title, concept: board.concept, orientation: board.orientation };
  const canRemove = canRemoveStory(board);
  const firstStoryId = board.stories[0]?.id;
  const lastStoryId = board.stories[board.stories.length - 1]?.id;

  const removeStory = (id: number, title: string) => {
    const count = memosBeside(board, id);
    // 横にアイデア帳があるときだけ確かめる（元の作品は消えないので、無ければすぐ外す）
    if (count > 0) setRemoving({ id, title, count });
    else onReplace(withStoryRemoved(board, id));
  };

  const centerOf = (row: BoardRow) => {
    if (row.kind === "tail") {
      return row.lineNo === 0 ? (
        <button
          type="button"
          className="BoardFlow-connect"
          disabled={isBusy}
          onClick={() => setAdding({ type: "STORY" })}
        >
          ＋ {messageFor("BOARD_CONNECT_STORY")}
        </button>
      ) : (
        <div className="BoardFlow-rest" aria-hidden="true" />
      );
    }
    const story = row.story!;
    return (
      <BoardFlowCell
        row={row}
        isPortrait={isPortrait}
        isFirstStory={story.id === firstStoryId}
        isLastStory={story.id === lastStoryId}
        canRemove={canRemove}
        disabled={isBusy}
        highlighted={highlighted?.type === "STORY" && highlighted.id === story.id}
        onOpenEditor={() => openEditor({ type: "STORY", id: story.id })}
        onMove={(step) => onReplace(withStoryMoved(board, story.id, step))}
        onRemove={() => removeStory(story.id, story.title || messageFor("UNTITLED"))}
        picked={picked?.key === row.key}
        onPick={() => row.line?.line && onPick({ text: row.line.line, key: row.key })}
      />
    );
  };

  const frameOf = (row: BoardRow, side: BoardSide) => (
    <BoardFrame
      memos={row.memos[side]}
      label={messageFor("BOARD_FRAME_LABEL", { where: whereOf(row), side: sideWord(side, isPortrait) })}
      disabled={isBusy}
      onPlace={() => setAdding({ type: "MEMO", frame: { side, storyId: row.storyId, lineNo: row.lineNo } })}
      onOpenEditor={(memo) => openEditor({ type: "MEMO", id: memo.id })}
      onRemove={(memo) => onReplace(withMemoRemoved(board, memo.id))}
    />
  );

  return (
    <section
      className={`BoardSection ${isPortrait ? "is-portrait" : "is-landscape"}`}
      aria-label={messageFor("BOARD_LABEL")}
    >
      <div className="BoardSection-head">
        <BoardInfo
          key={board.id}
          title={board.title}
          concept={board.concept}
          onSave={(title, concept) => onSaveSettings({ ...settings, title, concept })}
        />
        <div className="BoardSection-side">
          {board.mangaCount >= 2 && (
            <span className="BoardSection-shared">{messageFor("BOARD_SHARED", { count: board.mangaCount })}</span>
          )}
          <BoardOrientationSwitch
            value={board.orientation}
            disabled={isBusy}
            onChange={(orientation) => onSaveSettings({ ...settings, orientation })}
          />
        </div>
      </div>

      {errorCode && (
        <Notice kind="error" onClose={onClearError}>
          {messageFor(errorCode, { stories: MAX_STORIES, memos: MAX_MEMOS })}
        </Notice>
      )}

      <div className="BoardSection-scroll" ref={flowRef}>
        <div className="BoardFlow">
          {rows.map((row) => (
            <Fragment key={row.key}>
              {frameOf(row, SIDES[0])}
              <div className={`BoardFlow-center is-${row.kind}`}>{centerOf(row)}</div>
              {frameOf(row, SIDES[1])}
            </Fragment>
          ))}
        </div>
      </div>

      <BoardSelectionButton areaRef={flowRef} onUse={(text) => onPick({ text, key: SELECTION_KEY })} />

      {adding && (
        <BoardAddDialog
          type={adding.type}
          placedIds={adding.type === "STORY" ? board.stories.map((s) => s.id) : board.memos.map((m) => m.id)}
          disabled={isBusy}
          onAdd={(id) => {
            onReplace(adding.type === "STORY" ? withStoryAdded(board, id) : withMemoPlaced(board, id, adding.frame));
            setAdding(null);
          }}
          onClose={() => setAdding(null)}
        />
      )}

      {removing && (
        <Dialog
          title={messageFor("BOARD_REMOVE_STORY_TITLE")}
          onClose={() => setRemoving(null)}
          actions={
            <>
              <button type="button" className="Dialog-button" onClick={() => setRemoving(null)}>
                {messageFor("CANCEL")}
              </button>
              <button
                type="button"
                className="Dialog-button is-danger"
                onClick={() => {
                  onReplace(withStoryRemoved(board, removing.id));
                  setRemoving(null);
                }}
              >
                {messageFor("BOARD_REMOVE")}
              </button>
            </>
          }
        >
          <p>{messageFor("BOARD_REMOVE_STORY_CONFIRM", { title: removing.title, count: removing.count })}</p>
        </Dialog>
      )}
    </section>
  );
}

export default BoardSection;
