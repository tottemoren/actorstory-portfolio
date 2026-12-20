// 始め方の窓：ストーリーを1つ選ぶか、今ある白紙ボードを選んで、漫画を作る（MangaList.md 3章 No.4）

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import type { MangaSource } from "../../api/mangas";
import { listStories } from "../../api/stories";
import Dialog from "../../components/Dialog/Dialog";
import Notice from "../../components/Notice/Notice";
import type { Story } from "../../types/Story";
import { messageFor } from "../../utils/messages";
import { createMangaWithBaseFrames } from "../CreateMangaPage/editor/createMangaWithBaseFrames";
import BoardChoiceList from "./BoardChoiceList";

type StartTab = "story" | "board";

type StartMangaDialogProps = {
  onClose: () => void;
};

// 更新が新しい順。更新日時の無い古いデータは後ろに回す
function newestFirst(stories: Story[]): Story[] {
  return [...stories].sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
}

function StartMangaDialog({ onClose }: StartMangaDialogProps) {
  const navigate = useNavigate();
  const [stories, setStories] = useState<Story[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createFailed, setCreateFailed] = useState(false);
  const [tab, setTab] = useState<StartTab>("story");

  useEffect(() => {
    let active = true;
    listStories()
      .then((items) => active && setStories(newestFirst(items)))
      .catch(() => active && setLoadFailed(true));
    return () => {
      active = false;
    };
  }, []);

  const start = async (source: MangaSource) => {
    // 作成の途中は、もう一度押せないようにする（連続で押して、いくつも作らないように）
    if (isCreating) {
      return;
    }
    setIsCreating(true);
    setCreateFailed(false);
    try {
      // 最初の見開きにも基本枠を置いてから開く（漫画作成画面を ?storyId= で開いたときと同じ）
      const manga = await createMangaWithBaseFrames(source);
      navigate(`/CreateMangaPage?mangaId=${manga.id}`);
    } catch {
      setCreateFailed(true);
      setIsCreating(false);
    }
  };

  return (
    <Dialog title={messageFor("MANGA_START_TITLE")} onClose={onClose}>
      {tab === "story" && loadFailed && <Notice kind="error">{messageFor("MANGA_START_LOAD_FAILED")}</Notice>}
      {createFailed && <Notice kind="error">{messageFor("MANGA_START_CREATE_FAILED")}</Notice>}

      <div className="StartMangaDialog-tabs" role="tablist" aria-label={messageFor("MANGA_START_TABS")}>
        {(["story", "board"] as const).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`StartMangaDialog-tab${tab === key ? " is-active" : ""}`}
            onClick={() => setTab(key)}
          >
            {messageFor(key === "story" ? "MANGA_START_FROM_STORY" : "MANGA_START_FROM_BOARD")}
          </button>
        ))}
      </div>

      {tab === "board" && <BoardChoiceList disabled={isCreating} onChoose={(boardId) => start({ boardId })} />}

      {tab === "story" && stories === null && !loadFailed && <p>{messageFor("LOADING")}</p>}

      {tab === "story" && stories !== null && stories.length === 0 && (
        <div className="StartMangaDialog-empty">
          <p>{messageFor("MANGA_START_NO_STORY")}</p>
          <button
            type="button"
            className="Dialog-button is-primary"
            onClick={() => navigate("/StoryCreatePage")}
          >
            {messageFor("MANGA_START_GO_STORY")}
          </button>
        </div>
      )}

      {tab === "story" && stories !== null && stories.length > 0 && (
        <>
          <p className="StartMangaDialog-hint">{messageFor("MANGA_START_HINT")}</p>
          <ul className="StartMangaDialog-list">
            {stories.map((story) => (
              <li key={story.id}>
                <button
                  type="button"
                  className="StartMangaDialog-story"
                  disabled={isCreating}
                  onClick={() => start({ storyId: story.id })}
                >
                  <span className="StartMangaDialog-story-title">{story.title || messageFor("UNTITLED")}</span>
                  {story.summary && <span className="StartMangaDialog-story-summary">{story.summary}</span>}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Dialog>
  );
}

export default StartMangaDialog;
