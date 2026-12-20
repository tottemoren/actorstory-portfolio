// ストーリーを消す前の確認。先に「このストーリーを使っている漫画」を調べ、
// 使われていれば消さずに漫画の題を伝える（設計ルール F3 の例外）。使われていなければ、セリフも消えることを伝えて確かめる。
// 白紙ボードに並べていれば、消すとボードから外れることも伝える（F3）

import { useEffect, useState } from "react";

import { ApiError } from "../../api/http";
import { getStoryUsage } from "../../api/stories";
import Dialog from "../../components/Dialog/Dialog";
import Notice from "../../components/Notice/Notice";
import type { Story } from "../../types/Story";
import { messageFor } from "../../utils/messages";

// null は調べている途中、"failed" は調べられなかった
type Usage = string[] | null | "failed";

type StoryDeleteDialogProps = {
  story: Story;
  onDelete: (storyId: number) => Promise<void>;
  onClose: () => void;
};

function StoryDeleteDialog({ story, onDelete, onClose }: StoryDeleteDialogProps) {
  const [usage, setUsage] = useState<Usage>(null);
  const [boards, setBoards] = useState<string[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [failedCode, setFailedCode] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getStoryUsage(story.id)
      .then(({ mangas, boards: onBoards }) => {
        if (!active) return;
        setUsage(mangas.map((manga) => manga.title));
        setBoards((onBoards ?? []).map((board) => board.title));
      })
      .catch(() => active && setUsage("failed"));
    return () => {
      active = false;
    };
  }, [story.id]);

  const inUse = Array.isArray(usage) && usage.length > 0;

  const remove = async () => {
    setIsDeleting(true);
    setFailedCode(null);
    try {
      await onDelete(story.id);
      onClose();
    } catch (error) {
      // 調べた後に漫画で使われた場合も、サーバーが 409 で止める
      if (error instanceof ApiError && error.code === "STORY_IN_USE") {
        // 漫画の題を調べ直して、消せない知らせに切り替える
        const { mangas } = await getStoryUsage(story.id).catch(() => ({ mangas: [] }));
        if (mangas.length > 0) setUsage(mangas.map((manga) => manga.title));
        else setFailedCode("STORY_DELETE_FAILED");
      } else {
        setFailedCode("STORY_DELETE_FAILED");
      }
    } finally {
      setIsDeleting(false);
    }
  };

  if (inUse) {
    return (
      <Dialog title={messageFor("STORY_IN_USE_TITLE")} onClose={onClose}>
        <p>{messageFor("STORY_IN_USE", { mangas: usage.join("』『") })}</p>
      </Dialog>
    );
  }

  return (
    <Dialog
      title={messageFor("STORY_DELETE_TITLE")}
      onClose={onClose}
      actions={
        <>
          <button type="button" className="Dialog-button" onClick={onClose}>
            {messageFor("CANCEL")}
          </button>
          <button
            type="button"
            className="Dialog-button is-danger"
            disabled={isDeleting || usage === null}
            onClick={remove}
          >
            {messageFor("DELETE")}
          </button>
        </>
      }
    >
      <p>{messageFor("STORY_DELETE_CONFIRM", { title: story.title })}</p>
      {boards.length > 0 && <p>{messageFor("STORY_ON_BOARDS", { boards: boards.join("』『") })}</p>}
      {usage === null && <p>{messageFor("STORY_DELETE_CHECKING")}</p>}
      {failedCode && <Notice kind="error">{messageFor(failedCode)}</Notice>}
    </Dialog>
  );
}

export default StoryDeleteDialog;
