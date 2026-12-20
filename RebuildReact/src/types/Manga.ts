import type { StoryWritingDirection } from "./Story";

// 漫画の API の形（docs/05-api/specifications/manga.md）。座標は仮の原稿用紙（1ページ 幅1000 × 高さ1414）の上の値

export type MangaItemType = "IMAGE" | "FRAME" | "BALLOON";

export type MangaItem = {
  id: number;
  type: MangaItemType;
  materialId?: number;
  text?: string;
  writingDirection?: "VERTICAL" | "HORIZONTAL";
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  children?: MangaItem[];
};

export type MangaPage = {
  id: number;
  items: MangaItem[];
};

export type MangaSpread = {
  id: number;
  pages: MangaPage[];
};

export type MangaEpisode = {
  id: number;
  spreads: MangaSpread[];
};

export type MangaStoryRef = {
  id: number;
  title: string;
  // 吹き出しを足すときの最初の書き方（ボードの最初のストーリーのものを使う）。古いバックエンドは返さない
  writingDirection?: StoryWritingDirection;
};

export type MangaDetail = {
  id: number;
  title: string;
  updatedAt: string;
  board: { id: number; title: string; stories: MangaStoryRef[] };
  episodes: MangaEpisode[];
};

export type MangaSummary = {
  id: number;
  title: string;
  boardId: number;
  updatedAt: string;
};

// 保存（PUT /api/manga-spreads/{id}/items）で送る配置。ID は送らない（保存のたびに作り直される）
export type MangaItemInput = Omit<MangaItem, "id" | "children"> & {
  children?: MangaItemInput[];
};

export type MangaSpreadItemsInput = {
  pages: { pageId: number; items: MangaItemInput[] }[];
};
