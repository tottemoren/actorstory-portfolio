import type { MemoTheme } from "../types/MemoTheme";
import { getItems, sendDelete, sendJson } from "./http";

// アイデア帳のテーマ（docs/05-api/specifications/memo-themes.md）。決まった7つ → 自分のテーマの順で返る
export function listMemoThemes(): Promise<MemoTheme[]> {
  return getItems<MemoTheme>("/api/memo-themes");
}

export function createMemoTheme(name: string): Promise<MemoTheme> {
  return sendJson<MemoTheme>("POST", "/api/memo-themes", { name });
}

export function renameMemoTheme(id: number, name: string): Promise<MemoTheme> {
  return sendJson<MemoTheme>("PUT", `/api/memo-themes/${id}`, { name });
}

// 消すと、そのテーマのアイデア帳は「なし」に戻る（アイデア帳は消えない）
export function deleteMemoTheme(id: number): Promise<void> {
  return sendDelete(`/api/memo-themes/${id}`);
}
