import type {
  MangaDetail,
  MangaEpisode,
  MangaSpread,
  MangaSpreadItemsInput,
  MangaSummary,
} from "../types/Manga";
import { getItems, getJson, sendDelete, sendJson } from "./http";

export function listMangas(): Promise<MangaSummary[]> {
  return getItems<MangaSummary>("/api/mangas");
}

// 漫画は、ストーリー1つから（ボードも一緒にできる）か、今あるボードから作る
export type MangaSource = { storyId: number } | { boardId: number };

export function createManga(source: MangaSource): Promise<MangaDetail> {
  return sendJson<MangaDetail>("POST", "/api/mangas", source);
}

export function getManga(id: number): Promise<MangaDetail> {
  return getJson<MangaDetail>(`/api/mangas/${id}`);
}

export function renameManga(id: number, title: string): Promise<MangaSummary> {
  return sendJson<MangaSummary>("PUT", `/api/mangas/${id}`, { title });
}

export function deleteManga(id: number): Promise<void> {
  return sendDelete(`/api/mangas/${id}`);
}

export function addSpread(episodeId: number): Promise<MangaSpread> {
  return sendJson<MangaSpread>("POST", `/api/manga-episodes/${episodeId}/spreads`);
}

export function reorderSpreads(episodeId: number, spreadIds: number[]): Promise<MangaEpisode> {
  return sendJson<MangaEpisode>("PUT", `/api/manga-episodes/${episodeId}/spread-order`, { spreadIds });
}

export function saveSpreadItems(spreadId: number, body: MangaSpreadItemsInput): Promise<MangaSpread> {
  return sendJson<MangaSpread>("PUT", `/api/manga-spreads/${spreadId}/items`, body);
}

export function deleteSpread(spreadId: number): Promise<void> {
  return sendDelete(`/api/manga-spreads/${spreadId}`);
}
