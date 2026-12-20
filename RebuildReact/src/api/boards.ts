import type { BoardDetail, BoardItemsInput, BoardSettings, BoardSummary } from "../types/Board";
import { getItems, getJson, sendJson } from "./http";

export function listBoards(): Promise<BoardSummary[]> {
  return getItems<BoardSummary>("/api/boards");
}

export function getBoard(id: number): Promise<BoardDetail> {
  return getJson<BoardDetail>(`/api/boards/${id}`);
}

// 名前・構想・向きは、3つまとめて送る
export function updateBoard(id: number, input: BoardSettings): Promise<BoardDetail> {
  return sendJson<BoardDetail>("PUT", `/api/boards/${id}`, input);
}

// ストーリーをつなげる・アイデア帳を置く・外す・並び替えは、流れと置き場所をまるごと送って置き換える
export function replaceBoardItems(id: number, input: BoardItemsInput): Promise<BoardDetail> {
  return sendJson<BoardDetail>("PUT", `/api/boards/${id}/items`, input);
}
