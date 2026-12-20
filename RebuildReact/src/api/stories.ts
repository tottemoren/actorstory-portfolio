import type { Dialogue } from "../types/Dialogue";
import type { Story, StoryWritingDirection } from "../types/Story";
import { getItems, getJson, sendDelete, sendJson } from "./http";

// ストーリーを作る・置き換えるときに送る形（docs/05-api/specifications/stories.md）
export type StoryInput = {
  title: string;
  summary: string;
  genres: string[];
  writingDirection: StoryWritingDirection;
};

export function listStories(): Promise<Story[]> {
  return getItems<Story>("/api/stories");
}

export function createStory(input: StoryInput): Promise<Story> {
  return sendJson<Story>("POST", "/api/stories", input);
}

export function updateStory(id: number, input: StoryInput): Promise<Story> {
  return sendJson<Story>("PUT", `/api/stories/${id}`, input);
}

// 消す前の確認に出す「このストーリーを使っている漫画」
// mangas は使っている漫画（あれば消せない）、boards は並べている白紙ボード（消すと外れる）。古いバックエンドは boards を返さない
export function getStoryUsage(
  id: number,
): Promise<{ mangas: { id: number; title: string }[]; boards?: { id: number; title: string }[] }> {
  return getJson(`/api/stories/${id}/usage`);
}

// 漫画で使っているストーリーは消せない（409 STORY_IN_USE）
export function deleteStory(id: number): Promise<void> {
  return sendDelete(`/api/stories/${id}`);
}

// 入力中のジャンルの候補（3人以上が使っている名前と、自分が使った名前）
export async function suggestGenres(query: string): Promise<string[]> {
  const result = await getJson<{ names: string[] }>(`/api/genres/suggestions?q=${encodeURIComponent(query)}`);
  return result.names;
}

export function listDialogues(storyId: number): Promise<Dialogue[]> {
  return getItems<Dialogue>(`/api/stories/${storyId}/dialogues`);
}

// セリフを、送った並びで丸ごと置き換える（両方が空の行は保存されない）
export function replaceDialogues(
  storyId: number,
  items: { talkerName: string; line: string }[]
): Promise<Dialogue[]> {
  return sendJson<{ items: Dialogue[] }>("PUT", `/api/stories/${storyId}/dialogues`, { items }).then(
    (result) => result.items
  );
}
