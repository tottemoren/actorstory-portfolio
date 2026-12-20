// 左の入力欄で作っている・直しているストーリー（保存する前の形）
import type { StoryInput } from "../../api/stories";
import type { Dialogue } from "../../types/Dialogue";
import type { Story } from "../../types/Story";

export type DraftLine = { talkerName: string; line: string };

export type StoryDraft = StoryInput & {
  // null は新しく作っているとき
  id: number | null;
  lines: DraftLine[];
};

export const EMPTY_DRAFT: StoryDraft = {
  id: null,
  title: "",
  summary: "",
  genres: [],
  writingDirection: "VERTICAL",
  lines: [],
};

export function draftOf(story: Story, dialogues: Dialogue[]): StoryDraft {
  return {
    id: story.id,
    title: story.title,
    summary: story.summary ?? "",
    genres: story.genres,
    writingDirection: story.writingDirection,
    lines: dialogues.map((dialogue) => ({ talkerName: dialogue.talkerName ?? "", line: dialogue.line ?? "" })),
  };
}

// 保存したときと見比べて、変えた所があるか（別のストーリーを開く前に、確かめるため）
export function isSameDraft(a: StoryDraft, b: StoryDraft): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

// 話す人もセリフも空の行は保存されないので、比べるときも除く
export function savedLinesOf(lines: DraftLine[]): DraftLine[] {
  return lines.filter((line) => line.talkerName.trim() !== "" || line.line.trim() !== "");
}
