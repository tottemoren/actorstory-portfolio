// ボードに足す物を選ぶ窓：ストーリー（流れにつなげる）か、アイデア帳（選んだ枠に置く）の一方を、更新が新しい順に出す

import { useEffect, useState } from "react";

import { listMemos } from "../../../api/memos";
import { listStories } from "../../../api/stories";
import Dialog from "../../../components/Dialog/Dialog";
import Notice from "../../../components/Notice/Notice";
import type { BoardItemType } from "../../../types/Board";
import { messageFor } from "../../../utils/messages";

type Candidate = { id: number; title: string; updatedAt?: string };

type BoardAddDialogProps = {
  type: BoardItemType;
  // すでにボードにある物の ID（選べないようにする）
  placedIds: number[];
  disabled: boolean;
  onAdd: (id: number) => void;
  onClose: () => void;
};

function newestFirst(items: Candidate[]): Candidate[] {
  return [...items].sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
}

function BoardAddDialog({ type, placedIds, disabled, onAdd, onClose }: BoardAddDialogProps) {
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const load: Promise<Candidate[]> = type === "STORY" ? listStories() : listMemos();
    load
      .then((items) => active && setCandidates(newestFirst(items)))
      .catch(() => active && setLoadFailed(true));
    return () => {
      active = false;
    };
  }, [type]);

  const isStory = type === "STORY";
  return (
    <Dialog title={messageFor(isStory ? "BOARD_CONNECT_STORY" : "BOARD_PLACE_MEMO")} onClose={onClose}>
      {loadFailed && <Notice kind="error">{messageFor("BOARD_ADD_LOAD_FAILED")}</Notice>}
      {candidates === null && !loadFailed && <p>{messageFor("LOADING")}</p>}
      {candidates !== null && candidates.length === 0 && (
        <p className="BoardAddDialog-empty">{messageFor(isStory ? "BOARD_ADD_NO_STORY" : "BOARD_ADD_NO_MEMO")}</p>
      )}

      <ul className="BoardAddDialog-list">
        {(candidates ?? []).map((candidate) => (
          <li key={candidate.id} className="BoardAddDialog-row">
            <span className="BoardAddDialog-name">{candidate.title || messageFor("UNTITLED")}</span>
            {placedIds.includes(candidate.id) ? (
              <span className="BoardAddDialog-added">✓ {messageFor("BOARD_ADDED")}</span>
            ) : (
              <button type="button" className="Dialog-button" disabled={disabled} onClick={() => onAdd(candidate.id)}>
                {messageFor(isStory ? "BOARD_CONNECT_STORY" : "BOARD_PLACE_HERE")}
              </button>
            )}
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

export default BoardAddDialog;
