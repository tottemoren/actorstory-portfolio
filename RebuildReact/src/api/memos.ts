import type { Memo, WritingDirection } from "../types/Memo";
import { getItems, getJson, sendDelete, sendJson } from "./http";

// アイデア帳を作る・置き換えるときに送る形（docs/05-api/specifications/memos.md）
export type MemoInput = {
  title: string;
  content: string;
  writingDirection: WritingDirection;
  // テーマの id。null は「なし」（送らないと「なし」になるので、いつも送る）
  themeId: number | null;
};

export function listMemos(): Promise<Memo[]> {
  return getItems<Memo>("/api/memos");
}

export function createMemo(input: MemoInput): Promise<Memo> {
  return sendJson<Memo>("POST", "/api/memos", input);
}

export function updateMemo(id: number, input: MemoInput): Promise<Memo> {
  return sendJson<Memo>("PUT", `/api/memos/${id}`, input);
}

export function deleteMemo(id: number): Promise<void> {
  return sendDelete(`/api/memos/${id}`);
}

// 消す前の確認に出す「このアイデア帳を並べている白紙ボード」（消すと、ボードから外れる）
export function getMemoUsage(id: number): Promise<{ boards: { id: number; title: string }[] }> {
  return getJson(`/api/memos/${id}/usage`);
}
