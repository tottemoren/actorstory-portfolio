// 漫画作成画面の白紙ボードのデータ。ボードはほかの漫画とも共有するので、原稿の「保存」とは別に、変えたらすぐ保存する。
// 元のストーリー・アイデア帳は別のタブで直すので、この画面に戻ったら（窓が前に来たら）読み直す

import { useCallback, useEffect, useRef, useState } from "react";

import * as boardApi from "../../../api/boards";
import { ApiError } from "../../../api/http";
import type { BoardDetail, BoardItemsInput, BoardSettings } from "../../../types/Board";
import type { MangaStoryRef } from "../../../types/Manga";
import type { StoryWritingDirection } from "../../../types/Story";

function storiesOf(board: BoardDetail): MangaStoryRef[] {
  return board.stories.map((story) => ({
    id: story.id,
    title: story.title ?? "",
    writingDirection: (story.writingDirection ?? undefined) as StoryWritingDirection | undefined,
  }));
}

const KNOWN_ERRORS = [
  "BOARD_NEEDS_STORY",
  "BOARD_ITEM_LIMIT_EXCEEDED",
  "BOARD_MEMO_STORY_NOT_ON_BOARD",
  "BOARD_FRAME_DUPLICATED",
];

function codeOf(error: unknown): string {
  return error instanceof ApiError && error.code && KNOWN_ERRORS.includes(error.code) ? error.code : "BOARD_SAVE_FAILED";
}

export function useBoard(boardId: number | null, onStoriesChanged: (stories: MangaStoryRef[]) => void) {
  const [board, setBoard] = useState<BoardDetail | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const onStoriesChangedRef = useRef(onStoriesChanged);
  useEffect(() => {
    onStoriesChangedRef.current = onStoriesChanged;
  }, [onStoriesChanged]);

  // 読み直しと保存が行き違ったとき、古い返事で新しい中身を上書きしないよう、最後に出した問い合わせの返事だけを映す
  const requestSeq = useRef(0);
  const show = useCallback((next: BoardDetail, seq: number) => {
    if (seq !== requestSeq.current) return;
    setBoard(next);
    onStoriesChangedRef.current(storiesOf(next));
  }, []);

  // ボードの ID が決まったときと、窓が前に来たときに読む
  useEffect(() => {
    if (boardId === null) return;
    let active = true;
    const reload = () => {
      const seq = ++requestSeq.current;
      boardApi
        .getBoard(boardId)
        .then((next) => active && show(next, seq))
        .catch(() => active && setErrorCode("BOARD_LOAD_FAILED"));
    };
    reload();
    window.addEventListener("focus", reload);
    return () => {
      active = false;
      window.removeEventListener("focus", reload);
    };
  }, [boardId, show]);

  // 名前・構想・向き
  const saveSettings = useCallback(
    async (settings: BoardSettings) => {
      if (boardId === null) return;
      setErrorCode(null);
      const seq = ++requestSeq.current;
      try {
        show(await boardApi.updateBoard(boardId, settings), seq);
      } catch (error) {
        setErrorCode(codeOf(error));
      }
    },
    [boardId, show],
  );

  // ストーリーをつなげる・アイデア帳を置く・外す・並び替え。押している間は、次の操作を受け付けない
  const replaceItems = useCallback(
    async (input: BoardItemsInput) => {
      if (boardId === null) return;
      setErrorCode(null);
      setIsBusy(true);
      const seq = ++requestSeq.current;
      try {
        show(await boardApi.replaceBoardItems(boardId, input), seq);
      } catch (error) {
        setErrorCode(codeOf(error));
      } finally {
        setIsBusy(false);
      }
    },
    [boardId, show],
  );

  return { board, errorCode, isBusy, saveSettings, replaceItems, clearError: () => setErrorCode(null) };
}
