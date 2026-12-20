// 左の入力欄：タイトル・あらすじ・ジャンル・吹き出しの書き方・セリフと、保存のボタン。
// 新しく作るときも、右の一覧から選んで直すときも、同じ欄を使う（見出しで、どちらかを示す）

import { useId } from "react";

import GenreInput from "../../components/GenreInput/GenreInput";
import Notice from "../../components/Notice/Notice";
import type { StoryWritingDirection } from "../../types/Story";
import { messageFor } from "../../utils/messages";
import type { DraftLine, StoryDraft } from "./storyDraft";

// サーバーが受け付ける長さ（docs/05-api/specifications/stories.md・dialogues）
const TITLE_MAX = 255;
const SUMMARY_MAX = 16000;
const TALKER_MAX = 255;
const LINE_MAX = 16000;

type StoryFormProps = {
  draft: StoryDraft;
  isDirty: boolean;
  isSaving: boolean;
  titleMissing: boolean;
  errorCode: string | null;
  savedNotice: boolean;
  onChange: (patch: Partial<StoryDraft>) => void;
  onSave: () => void;
  onStartNew: () => void;
  onClearError: () => void;
};

function StoryForm({
  draft,
  isDirty,
  isSaving,
  titleMissing,
  errorCode,
  savedNotice,
  onChange,
  onSave,
  onStartNew,
  onClearError,
}: StoryFormProps) {
  const titleId = useId();
  const titleErrorId = useId();
  const summaryId = useId();
  const isEditing = draft.id !== null;

  const changeLine = (index: number, patch: Partial<DraftLine>) =>
    onChange({ lines: draft.lines.map((line, i) => (i === index ? { ...line, ...patch } : line)) });

  const directions: StoryWritingDirection[] = ["VERTICAL", "HORIZONTAL"];

  return (
    <form
      className="StoryForm"
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      <div className="StoryForm-head">
        <h1 className="StoryForm-heading">
          {isEditing ? messageFor("STORY_EDITING", { title: draft.title || messageFor("STORY_UNTITLED") }) : messageFor("STORY_NEW_HEADING")}
        </h1>
        <div className="StoryForm-actions">
          {isDirty && <span className="StoryForm-dirty">{messageFor("STORY_UNSAVED")}</span>}
          {isEditing && (
            <button type="button" className="StoryForm-secondary" onClick={onStartNew}>
              {messageFor("STORY_NEW_BUTTON")}
            </button>
          )}
          <button type="submit" className="StoryForm-primary" disabled={isSaving}>
            {messageFor(isSaving ? "STORY_SAVING" : "STORY_SAVE")}
          </button>
        </div>
      </div>

      {errorCode && (
        <Notice kind="error" onClose={onClearError}>
          {messageFor(errorCode)}
        </Notice>
      )}
      {savedNotice && <Notice kind="info">{messageFor("STORY_SAVED")}</Notice>}

      <div className="StoryForm-panel">
        <div className="StoryForm-field">
          <label htmlFor={titleId}>{messageFor("STORY_TITLE")}</label>
          <div className="StoryForm-control">
            <input
              id={titleId}
              type="text"
              maxLength={TITLE_MAX}
              value={draft.title}
              aria-invalid={titleMissing}
              aria-describedby={titleMissing ? titleErrorId : undefined}
              onChange={(event) => onChange({ title: event.target.value })}
            />
            {titleMissing && (
              <p id={titleErrorId} className="StoryForm-field-error">
                {messageFor("STORY_TITLE_REQUIRED")}
              </p>
            )}
          </div>
        </div>

        <div className="StoryForm-field">
          <label htmlFor={summaryId}>{messageFor("STORY_SUMMARY")}</label>
          <textarea
            id={summaryId}
            rows={4}
            maxLength={SUMMARY_MAX}
            value={draft.summary}
            onChange={(event) => onChange({ summary: event.target.value })}
          />
        </div>

        <div className="StoryForm-field">
          <span className="StoryForm-label">{messageFor("GENRE_LABEL")}</span>
          <div className="StoryForm-control">
            <GenreInput value={draft.genres} onChange={(genres) => onChange({ genres })} />
          </div>
        </div>

        <fieldset className="StoryForm-field StoryForm-direction">
          <legend className="StoryForm-label">{messageFor("STORY_WRITING_DIRECTION")}</legend>
          <div className="StoryForm-control">
            <div className="StoryForm-direction-options">
              {directions.map((direction) => (
                <label key={direction} className="StoryForm-direction-option">
                  <input
                    type="radio"
                    name="writingDirection"
                    value={direction}
                    checked={draft.writingDirection === direction}
                    onChange={() => onChange({ writingDirection: direction })}
                  />
                  {messageFor(direction === "VERTICAL" ? "STORY_VERTICAL" : "STORY_HORIZONTAL")}
                </label>
              ))}
            </div>
            <p className="StoryForm-hint">{messageFor("STORY_WRITING_DIRECTION_HINT")}</p>
          </div>
        </fieldset>
      </div>

      <section
        className={"StoryForm-lines" + (draft.writingDirection === "HORIZONTAL" ? " is-horizontal" : "")}
        aria-label={messageFor("STORY_LINES")}
      >
        <h2>{messageFor("STORY_LINES")}</h2>
        {draft.lines.map((line, index) => (
          <div key={index} className="StoryForm-line">
            <input
              type="text"
              aria-label={messageFor("STORY_TALKER_OF", { no: index + 1 })}
              placeholder={messageFor("STORY_TALKER")}
              maxLength={TALKER_MAX}
              value={line.talkerName}
              onChange={(event) => changeLine(index, { talkerName: event.target.value })}
            />
            <input
              type="text"
              className="StoryForm-line-text"
              aria-label={messageFor("STORY_LINE_OF", { no: index + 1 })}
              placeholder={messageFor("STORY_LINE")}
              maxLength={LINE_MAX}
              value={line.line}
              onChange={(event) => changeLine(index, { line: event.target.value })}
            />
            <button
              type="button"
              className="StoryForm-line-delete"
              aria-label={messageFor("STORY_REMOVE_LINE", { no: index + 1 })}
              onClick={() => onChange({ lines: draft.lines.filter((_, i) => i !== index) })}
            >
              {messageFor("DELETE")}
            </button>
          </div>
        ))}
        <button
          type="button"
          className="StoryForm-secondary"
          onClick={() => onChange({ lines: [...draft.lines, { talkerName: "", line: "" }] })}
        >
          {messageFor("STORY_ADD_LINE")}
        </button>
      </section>

    </form>
  );
}

export default StoryForm;
