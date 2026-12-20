// 右の列：自分のストーリーの一覧（押すと左で直せる。ジャンルで絞り込める・「…」から削除）と、自分のアイデア帳（読むだけ）。
// どちらを出すかの切り替えは、列の上に置く

import { useMemo, useState } from "react";

import MoreMenu from "../../components/MoreMenu/MoreMenu";
import type { Memo } from "../../types/Memo";
import type { Story } from "../../types/Story";
import { messageFor } from "../../utils/messages";

type ReferenceView = "story" | "memo";

type StoryReferenceProps = {
  stories: Story[];
  memos: Memo[];
  selectedStoryId: number | null;
  disabled: boolean;
  onOpen: (story: Story) => void;
  onDelete: (story: Story) => void;
};

function StoryReference({ stories, memos, selectedStoryId, disabled, onOpen, onDelete }: StoryReferenceProps) {
  const [view, setView] = useState<ReferenceView>("story");
  const [genre, setGenre] = useState("");

  // 絞り込みの選択肢は、自分のストーリーに付いているジャンル（サーバーが表記ゆれをまとめた名前なので、そのまま比べられる）
  const genres = useMemo(
    () => [...new Set(stories.flatMap((story) => story.genres))].sort((a, b) => a.localeCompare(b, "ja")),
    [stories]
  );
  // 絞り込んでいたジャンルを持つストーリーが無くなったら、すべてに戻す
  const activeGenre = genres.includes(genre) ? genre : "";
  const shown = activeGenre === "" ? stories : stories.filter((story) => story.genres.includes(activeGenre));

  return (
    <aside className="StoryReference">
      <div className="StoryReference-tabs" role="group" aria-label={messageFor("STORY_REFERENCE_SWITCH")}>
        {(["story", "memo"] as const).map((item) => (
          <button
            key={item}
            type="button"
            className={"StoryReference-tab" + (view === item ? " is-active" : "")}
            aria-pressed={view === item}
            onClick={() => setView(item)}
          >
            {messageFor(item === "story" ? "STORY_REFERENCE_STORIES" : "STORY_REFERENCE_MEMOS")}
          </button>
        ))}
      </div>

      {view === "story" ? (
        <>
          <p className="StoryReference-hint">{messageFor("STORY_LIST_HINT")}</p>
          {genres.length > 0 && (
            <select
              className="StoryReference-filter"
              aria-label={messageFor("STORY_FILTER_LABEL")}
              value={activeGenre}
              onChange={(event) => setGenre(event.target.value)}
            >
              <option value="">{messageFor("STORY_FILTER_ALL")}</option>
              {genres.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          )}
          {stories.length === 0 && <p className="StoryReference-empty">{messageFor("STORY_LIST_EMPTY")}</p>}
          <ul className="StoryReference-list">
            {shown.map((story) => (
              <li
                key={story.id}
                className={"StoryReference-card" + (story.id === selectedStoryId ? " is-selected" : "")}
              >
                <button
                  type="button"
                  className="StoryReference-open"
                  disabled={disabled}
                  aria-current={story.id === selectedStoryId ? "true" : undefined}
                  onClick={() => onOpen(story)}
                >
                  <span className="StoryReference-title">{story.title}</span>
                  {story.summary && <span className="StoryReference-summary">{story.summary}</span>}
                  {story.genres.length > 0 && (
                    <span className="StoryReference-genres">
                      {story.genres.map((name) => (
                        <span key={name} className="StoryReference-genre">
                          {name}
                        </span>
                      ))}
                    </span>
                  )}
                </button>
                <MoreMenu
                  label={messageFor("STORY_MORE", { title: story.title })}
                  className="StoryReference-more"
                  items={[{ label: messageFor("DELETE"), danger: true, onSelect: () => onDelete(story) }]}
                />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          {memos.length === 0 && <p className="StoryReference-empty">{messageFor("STORY_MEMO_EMPTY")}</p>}
          <ul className="StoryReference-list">
            {memos.map((memo) => (
              <li key={memo.id} className="StoryReference-card StoryReference-memo">
                <span className="StoryReference-title">{memo.title || messageFor("STORY_UNTITLED")}</span>
                <span className="StoryReference-memo-text">{memo.content}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </aside>
  );
}

export default StoryReference;
