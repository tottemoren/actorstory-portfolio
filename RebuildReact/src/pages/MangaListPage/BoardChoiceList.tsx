// 始め方の窓の「今あるボードから」：自分の白紙ボードを並べ、選んだボードで漫画を作る（設計ルール M14）

import { useEffect, useState } from "react";

import { listBoards } from "../../api/boards";
import Notice from "../../components/Notice/Notice";
import type { BoardSummary } from "../../types/Board";
import { messageFor } from "../../utils/messages";

type BoardChoiceListProps = {
  disabled: boolean;
  onChoose: (boardId: number) => void;
};

function BoardChoiceList({ disabled, onChoose }: BoardChoiceListProps) {
  const [boards, setBoards] = useState<BoardSummary[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let active = true;
    listBoards()
      // ストーリーの無いボードからは作れない（漫画を消して使われなくなったボードで、ストーリーを全部外した場合）
      .then((items) => active && setBoards(items.filter((board) => board.stories.length > 0)))
      .catch(() => active && setLoadFailed(true));
    return () => {
      active = false;
    };
  }, []);

  if (loadFailed) return <Notice kind="error">{messageFor("MANGA_START_BOARD_LOAD_FAILED")}</Notice>;
  if (boards === null) return <p>{messageFor("LOADING")}</p>;
  if (boards.length === 0) return <p className="StartMangaDialog-hint">{messageFor("MANGA_START_NO_BOARD")}</p>;

  return (
    <>
      <p className="StartMangaDialog-hint">{messageFor("MANGA_START_BOARD_HINT")}</p>
      <ul className="StartMangaDialog-list">
        {boards.map((board) => (
          <li key={board.id}>
            <button
              type="button"
              className="StartMangaDialog-story"
              disabled={disabled}
              onClick={() => onChoose(board.id)}
            >
              <span className="StartMangaDialog-story-title">{board.title}</span>
              <span className="StartMangaDialog-story-summary">
                {messageFor("MANGA_START_BOARD_STORIES", {
                  titles: board.stories.map((story) => story.title || messageFor("UNTITLED")).join("・"),
                })}
                {" ／ "}
                {messageFor("MANGA_START_BOARD_MANGAS", { count: board.mangaCount })}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export default BoardChoiceList;
