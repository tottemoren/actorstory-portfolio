// ヘッダーの漫画の情報：タイトル（変更できる）、使っているストーリー、保存していない変更の表示、書き出し、保存（CreateManga.md 3章 No.1・2）

import "./EditorHeader.css";

import { useState } from "react";

import type { MangaStoryRef } from "../../../types/Manga";
import { isComposing } from "../../../utils/isComposing";
import { messageFor } from "../../../utils/messages";

type EditorHeaderProps = {
  title: string;
  stories: MangaStoryRef[];
  hasUnsaved: boolean;
  isSaving: boolean;
  onRename: (title: string) => void;
  onOpenStory: (story: MangaStoryRef) => void;
  onSave: () => void;
  // 書き出せる見開きが無いときは undefined（ボタンを押せなくする）
  onExport?: () => void;
  isExporting: boolean;
};

function EditorHeader({
  title,
  stories,
  hasUnsaved,
  isSaving,
  onRename,
  onOpenStory,
  onSave,
  onExport,
  isExporting,
}: EditorHeaderProps) {
  // 入力中の文字。null のときは、漫画のタイトルをそのまま出す
  const [draftTitle, setDraftTitle] = useState<string | null>(null);

  const commit = () => {
    const next = draftTitle?.trim();
    setDraftTitle(null);
    if (next && next !== title) onRename(next);
  };

  return (
    // ヘッダーの高さ（theme.css の --header-height）に収まるよう、2段にする：上にタイトルと未保存の知らせ、下にストーリーとボタン
    <div className="EditorHeader">
      <div className="EditorHeader-row">
        <input
          className="EditorHeader-title"
          aria-label={messageFor("EDITOR_TITLE_LABEL")}
          value={draftTitle ?? title}
          maxLength={255}
          onChange={(event) => setDraftTitle(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !isComposing(event)) event.currentTarget.blur();
          }}
        />
        {hasUnsaved && <span className="EditorHeader-unsaved">{messageFor("EDITOR_UNSAVED")}</span>}
      </div>

      <div className="EditorHeader-row">
        <ul className="EditorHeader-stories" aria-label={messageFor("EDITOR_STORIES_LABEL")}>
          {stories.map((story) => (
            <li key={story.id}>
              <button type="button" className="EditorHeader-story" onClick={() => onOpenStory(story)}>
                {story.title || messageFor("UNTITLED")}
              </button>
            </li>
          ))}
        </ul>

        <div className="EditorHeader-save">
          <button
            type="button"
            className="EditorHeader-export-button"
            disabled={isExporting || !onExport}
            onClick={onExport}
          >
            {isExporting ? messageFor("EDITOR_EXPORTING") : messageFor("EDITOR_EXPORT")}
          </button>
          <button type="button" className="EditorHeader-save-button" disabled={isSaving || !hasUnsaved} onClick={onSave}>
            {isSaving ? messageFor("EDITOR_SAVING") : messageFor("EDITOR_SAVE")}
          </button>
        </div>
      </div>
    </div>
  );
}

export default EditorHeader;
