// 見開き一覧（CreateManga.md 3章 No.4、4.2）。原稿の下に、小さなサムネイルで横に並べる。押して切り替え、ドラッグで並べ替え、末尾で追加する。
// 削除は「…」のメニューの中に置き、押し間違えで確認の画面まで進まないようにする

import "./SpreadList.css";

import { useState } from "react";

import MoreMenu from "../../../components/MoreMenu/MoreMenu";
import { messageFor } from "../../../utils/messages";
import type { EditorSpread } from "../editor/canvasConvert";
import { spreadName } from "../editor/spreadName";
import SpreadThumbnail from "./SpreadThumbnail";

type SpreadListProps = {
  spreads: EditorSpread[];
  materialUrls: Record<number, string>;
  currentSpreadId: number | null;
  unsavedSpreadIds: number[];
  onShow: (spreadId: number) => void;
  onAdd: () => void;
  onDelete: (spreadId: number) => void;
  onReorder: (spreadIds: number[]) => void;
};

function SpreadList({ spreads, materialUrls, currentSpreadId, unsavedSpreadIds, onShow, onAdd, onDelete, onReorder }: SpreadListProps) {
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const spreadIds = spreads.map((spread) => spread.id);

  const dropOn = (targetId: number) => {
    if (draggingId === null || draggingId === targetId) return;
    const rest = spreadIds.filter((id) => id !== draggingId);
    rest.splice(rest.indexOf(targetId), 0, draggingId);
    onReorder(rest);
  };

  return (
    <nav className="SpreadList" aria-label={messageFor("EDITOR_SPREADS_LABEL")}>
      <ol className="SpreadList-items">
        {spreads.map((spread, index) => {
          const spreadId = spread.id;
          const isCurrent = spreadId === currentSpreadId;
          return (
            <li
              key={spreadId}
              className={"SpreadList-item" + (isCurrent ? " is-current" : "")}
              draggable
              onDragStart={() => setDraggingId(spreadId)}
              onDragEnd={() => setDraggingId(null)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => dropOn(spreadId)}
            >
              <button
                type="button"
                className="SpreadList-show"
                aria-current={isCurrent ? "true" : undefined}
                onClick={() => onShow(spreadId)}
              >
                <SpreadThumbnail spread={spread} materialUrls={materialUrls} />
                <span className="SpreadList-name">
                  {spreadName(index)}
                  {unsavedSpreadIds.includes(spreadId) && (
                    <span className="SpreadList-unsaved" title={messageFor("EDITOR_UNSAVED")}>
                      ●
                    </span>
                  )}
                </span>
              </button>
              <MoreMenu
                className="SpreadList-more"
                label={messageFor("EDITOR_SPREAD_MORE", { name: spreadName(index) })}
                items={[
                  {
                    label: messageFor("EDITOR_SPREAD_DELETE"),
                    danger: true,
                    disabled: spreads.length <= 1,
                    title: spreads.length <= 1 ? messageFor("EDITOR_SPREAD_LAST") : undefined,
                    onSelect: () => onDelete(spreadId),
                  },
                ]}
              />
            </li>
          );
        })}
      </ol>
      <button type="button" className="SpreadList-add" onClick={onAdd}>
        ＋ {messageFor("EDITOR_SPREAD_ADD")}
      </button>
    </nav>
  );
}

export default SpreadList;
