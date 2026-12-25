// お試しモードの「ブラウザの中のサーバー」。src/api の呼び出し（http.ts）を、お試し中はここが受ける。
// サーバー（RebuildJava）の API と同じ住所・同じ形の返事を、メモリの中のデータで返す（docs/05-api/specifications）。
// データはメモリにだけあるので、ページを閉じる・再読み込みすると消える（どこにも送らない・残さない）

import type { BoardDetail, BoardSummary } from "../types/Board";
import type { MangaItem, MangaItemInput } from "../types/Manga";
import type { Memo } from "../types/Memo";
import type { Story } from "../types/Story";
import { displayGenre, normalizeGenre } from "../utils/genreNames";
import {
  createGuestSeed,
  type GuestBoard,
  type GuestData,
  type GuestManga,
  type GuestMemo,
  type GuestSpread,
  type GuestStory,
} from "./guestSeed";

// サーバーの決まりに合わせた上限
const MAX_SPREADS = 100;
const MAX_ITEMS = 200;
const MAX_THEMES = 30;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const DEFAULT_MANGA_TITLE = "無題の漫画";

class GuestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

const notFound = () => new GuestError(404, "NOT_FOUND");
const invalid = (code = "VALIDATION_FAILED") => new GuestError(400, code);

let counter = 1000;
const nextId = () => ++counter;
const now = () => new Date().toISOString();

let data: GuestData = createGuestSeed(now(), nextId);
// 上げた画像の object URL（やり直すときに解放する）
let objectUrls: string[] = [];

export function resetGuestStore(): void {
  objectUrls.forEach((url) => URL.revokeObjectURL(url));
  objectUrls = [];
  counter = 1000;
  data = createGuestSeed(now(), nextId);
}

function find<T extends { id: number }>(list: T[], id: number): T {
  const found = list.find((entry) => entry.id === id);
  if (!found) throw notFound();
  return found;
}

function requireTitle(value: unknown, max = 255): string {
  if (typeof value !== "string" || !value.trim()) throw invalid();
  if (value.length > max) throw invalid();
  return value;
}

const byUpdatedDesc = <T extends { id: number; updatedAt: string }>(a: T, b: T) =>
  b.updatedAt.localeCompare(a.updatedAt) || b.id - a.id;

// ---- アイデア帳とテーマ ----

function themeRef(themeId: number | null) {
  if (themeId === null) return null;
  const theme = data.themes.find((entry) => entry.id === themeId);
  return theme ? { id: theme.id, code: theme.code, name: theme.name } : null;
}

function memoView(memo: GuestMemo): Memo {
  return {
    id: memo.id,
    title: memo.title,
    content: memo.content,
    writingDirection: memo.writingDirection,
    theme: themeRef(memo.themeId),
    createdAt: memo.createdAt,
    updatedAt: memo.updatedAt,
  };
}

function memoFields(body: Record<string, unknown>) {
  const title = requireTitle(body.title);
  if (body.writingDirection !== "horizontal" && body.writingDirection !== "vertical") throw invalid();
  const themeId = body.themeId == null ? null : Number(body.themeId);
  if (themeId !== null) find(data.themes, themeId);
  return { title, content: String(body.content ?? ""), writingDirection: body.writingDirection, themeId } as const;
}

function themeView(theme: GuestData["themes"][number]) {
  return { ...theme, memoCount: data.memos.filter((memo) => memo.themeId === theme.id).length };
}

function themeName(body: Record<string, unknown>, selfId: number | null): string {
  const name = displayGenre(String(body.name ?? ""));
  if (!name || name.length > 20) throw invalid();
  const key = normalizeGenre(name);
  if (data.themes.some((theme) => theme.id !== selfId && normalizeGenre(theme.name) === key)) {
    throw new GuestError(409, "THEME_NAME_TAKEN");
  }
  return name;
}

function customTheme(id: number) {
  const theme = find(data.themes, id);
  if (theme.code !== null) throw notFound();
  return theme;
}

// ---- ストーリー ----

function storyView(story: GuestStory): Story {
  const { id, title, summary, genres, writingDirection, createdAt, updatedAt } = story;
  return { id, title, summary, genres, writingDirection, createdAt, updatedAt };
}

function storyFields(body: Record<string, unknown>) {
  const title = requireTitle(body.title);
  const genres: string[] = [];
  for (const raw of Array.isArray(body.genres) ? body.genres : []) {
    const name = displayGenre(String(raw));
    if (!name || name.length > 50) throw invalid();
    if (!genres.some((genre) => normalizeGenre(genre) === normalizeGenre(name))) genres.push(name);
  }
  if (genres.length > 3) throw invalid();
  const writingDirection = body.writingDirection ?? "VERTICAL";
  if (writingDirection !== "VERTICAL" && writingDirection !== "HORIZONTAL") throw invalid();
  return { title, summary: body.summary == null ? null : String(body.summary), genres, writingDirection } as const;
}

function dialogueViews(story: GuestStory) {
  return story.dialogues.map((dialogue, index) => ({ ...dialogue, storyId: story.id, orderNo: index + 1 }));
}

const mangasUsingBoard = (boardId: number) => data.mangas.filter((manga) => manga.boardId === boardId);

function storyUsage(storyId: number) {
  const boards = data.boards.filter((board) => board.stories.includes(storyId));
  const mangas = data.mangas.filter((manga) => boards.some((board) => board.id === manga.boardId));
  return {
    mangas: mangas.map(({ id, title }) => ({ id, title })),
    boards: boards.map(({ id, title }) => ({ id, title })),
  };
}

// ---- 素材 ----

function folderView(folder: GuestData["folders"][number]) {
  return { ...folder };
}

function walkItems(items: MangaItem[]): MangaItem[] {
  return items.flatMap((item) => [item, ...walkItems(item.children ?? [])]);
}

function mangaUsesAny(manga: GuestManga, materialIds: Set<number>): boolean {
  return manga.episodes.some((episode) =>
    episode.spreads.some((spread) =>
      spread.pages.some((page) =>
        walkItems(page.items).some((item) => item.materialId !== undefined && materialIds.has(item.materialId))
      )
    )
  );
}

// 素材を消すと、置いた漫画からはその配置だけが消える（設計ルール M5）
function removeMaterials(materialIds: Set<number>): void {
  const strip = (items: MangaItem[]): MangaItem[] =>
    items
      .filter((item) => item.materialId === undefined || !materialIds.has(item.materialId))
      .map((item) => (item.children ? { ...item, children: strip(item.children) } : item));
  for (const manga of data.mangas) {
    for (const episode of manga.episodes) {
      for (const spread of episode.spreads) {
        for (const page of spread.pages) page.items = strip(page.items);
      }
    }
  }
  for (const folder of data.folders) {
    if (folder.iconMaterialId !== null && materialIds.has(folder.iconMaterialId)) folder.iconMaterialId = null;
  }
  data.materials = data.materials.filter((material) => !materialIds.has(material.id));
}

function uploadMaterial(folderId: number, form: FormData) {
  find(data.folders, folderId);
  const file = form.get("file");
  if (!(file instanceof Blob) || file.size === 0) throw invalid("FILE_REQUIRED");
  if (!IMAGE_TYPES.has(file.type)) throw invalid("UNSUPPORTED_IMAGE_TYPE");
  if (file.size > MAX_IMAGE_BYTES) throw new GuestError(413, "FILE_TOO_LARGE");
  const url = URL.createObjectURL(file);
  objectUrls.push(url);
  const material = {
    id: nextId(),
    folderId,
    fileName: file instanceof File ? file.name : "image",
    url,
    createdAt: now(),
  };
  data.materials.push(material);
  return material;
}

// ---- 白紙ボード ----

function boardDetail(board: GuestBoard): BoardDetail {
  return {
    id: board.id,
    title: board.title,
    concept: board.concept,
    orientation: board.orientation,
    mangaCount: mangasUsingBoard(board.id).length,
    updatedAt: board.updatedAt,
    stories: board.stories.map((storyId) => {
      const story = find(data.stories, storyId);
      return {
        id: story.id,
        title: story.title,
        summary: story.summary,
        writingDirection: story.writingDirection,
        dialogues: story.dialogues.map(({ id, talkerName, line }) => ({ id, talkerName, line })),
      };
    }),
    memos: board.memos.map((placed) => {
      const memo = find(data.memos, placed.id);
      return { ...placed, title: memo.title, content: memo.content, writingDirection: memo.writingDirection };
    }),
  };
}

function boardSummary(board: GuestBoard): BoardSummary {
  return {
    id: board.id,
    title: board.title,
    concept: board.concept,
    stories: board.stories.map((storyId) => ({ id: storyId, title: find(data.stories, storyId).title })),
    mangaCount: mangasUsingBoard(board.id).length,
    updatedAt: board.updatedAt,
  };
}

function replaceBoardItems(board: GuestBoard, body: Record<string, unknown>) {
  const stories = (Array.isArray(body.stories) ? body.stories : []).map(Number);
  const memos = (Array.isArray(body.memos) ? body.memos : []) as GuestBoard["memos"];
  stories.forEach((id) => find(data.stories, id));
  memos.forEach((memo) => find(data.memos, memo.id));
  if (new Set(stories).size !== stories.length || new Set(memos.map((memo) => memo.id)).size !== memos.length) {
    throw invalid("BOARD_ITEM_DUPLICATED");
  }
  if (memos.some((memo) => (memo.side !== "A" && memo.side !== "B") || !(memo.lineNo >= 0 && memo.lineNo <= 9999))) {
    throw invalid();
  }
  if (new Set(memos.map((memo) => `${memo.side}:${memo.storyId}:${memo.lineNo}`)).size !== memos.length) {
    throw invalid("BOARD_FRAME_DUPLICATED");
  }
  if (memos.some((memo) => memo.storyId !== null && !stories.includes(memo.storyId))) {
    throw invalid("BOARD_MEMO_STORY_NOT_ON_BOARD");
  }
  if (stories.length === 0 && mangasUsingBoard(board.id).length > 0) throw new GuestError(409, "BOARD_NEEDS_STORY");
  board.stories = stories;
  board.memos = memos.map(({ id, side, storyId, lineNo }) => ({ id, side, storyId, lineNo }));
  board.updatedAt = now();
}

// ---- 漫画 ----

function emptySpread(): GuestSpread {
  return { id: nextId(), pages: [{ id: nextId(), items: [] }, { id: nextId(), items: [] }] };
}

function mangaDetail(manga: GuestManga) {
  const board = find(data.boards, manga.boardId);
  return {
    id: manga.id,
    title: manga.title,
    updatedAt: manga.updatedAt,
    board: {
      id: board.id,
      title: board.title,
      stories: board.stories.map((storyId) => {
        const story = find(data.stories, storyId);
        return { id: story.id, title: story.title, writingDirection: story.writingDirection };
      }),
    },
    episodes: manga.episodes,
  };
}

function mangaSummary(manga: GuestManga) {
  return { id: manga.id, title: manga.title, boardId: manga.boardId, updatedAt: manga.updatedAt };
}

function findEpisode(episodeId: number) {
  for (const manga of data.mangas) {
    const episode = manga.episodes.find((entry) => entry.id === episodeId);
    if (episode) return { manga, episode };
  }
  throw notFound();
}

function findSpread(spreadId: number) {
  for (const manga of data.mangas) {
    for (const episode of manga.episodes) {
      const spread = episode.spreads.find((entry) => entry.id === spreadId);
      if (spread) return { manga, episode, spread };
    }
  }
  throw notFound();
}

// 配置は、保存のたびに ID を振り直して丸ごと置き換える
function toItems(inputs: MangaItemInput[], inFrame: boolean): MangaItem[] {
  return inputs.map((input) => {
    if (!(input.width > 0) || !(input.height > 0)) throw invalid();
    if (input.type === "FRAME" && inFrame) throw invalid("NESTED_FRAME");
    if (input.type === "IMAGE") find(data.materials, Number(input.materialId));
    if (input.type === "BALLOON" && (input.text ?? "").length > 1000) throw invalid();
    const item: MangaItem = {
      id: nextId(),
      type: input.type,
      x: input.x,
      y: input.y,
      width: input.width,
      height: input.height,
      zIndex: input.zIndex,
    };
    if (input.type === "IMAGE") item.materialId = input.materialId;
    if (input.type === "BALLOON") {
      item.text = input.text ?? "";
      item.writingDirection = input.writingDirection;
    }
    if (input.type === "FRAME") item.children = toItems(input.children ?? [], true);
    return item;
  });
}

// ---- 住所ごとの受け持ち ----

type Reply = { status: number; body?: unknown };
type Handler = (params: number[], body: unknown, query: URLSearchParams) => Reply;

const ok = (body: unknown): Reply => ({ status: 200, body });
const created = (body: unknown): Reply => ({ status: 201, body });
const noContent = (): Reply => ({ status: 204 });
const items = (list: unknown[]): Reply => ok({ items: list });
const fields = (body: unknown) => (body ?? {}) as Record<string, unknown>;

const routes: [string, RegExp, Handler][] = [
  // アイデア帳
  ["GET", /^\/api\/memos$/, () => items([...data.memos].sort(byUpdatedDesc).map(memoView))],
  [
    "POST",
    /^\/api\/memos$/,
    (_, body) => {
      const memo: GuestMemo = { id: nextId(), ...memoFields(fields(body)), createdAt: now(), updatedAt: now() };
      data.memos.push(memo);
      return created(memoView(memo));
    },
  ],
  [
    "PUT",
    /^\/api\/memos\/(\d+)$/,
    ([id], body) => {
      const memo = find(data.memos, id);
      Object.assign(memo, memoFields(fields(body)), { updatedAt: now() });
      return ok(memoView(memo));
    },
  ],
  [
    "GET",
    /^\/api\/memos\/(\d+)\/usage$/,
    ([id]) => {
      find(data.memos, id);
      const boards = data.boards.filter((board) => board.memos.some((memo) => memo.id === id));
      return ok({ boards: boards.map(({ id: boardId, title }) => ({ id: boardId, title })) });
    },
  ],
  [
    "DELETE",
    /^\/api\/memos\/(\d+)$/,
    ([id]) => {
      find(data.memos, id);
      data.memos = data.memos.filter((memo) => memo.id !== id);
      data.boards.forEach((board) => (board.memos = board.memos.filter((memo) => memo.id !== id)));
      return noContent();
    },
  ],
  ["GET", /^\/api\/memo-themes$/, () => items(data.themes.map(themeView))],
  [
    "POST",
    /^\/api\/memo-themes$/,
    (_, body) => {
      const name = themeName(fields(body), null);
      if (data.themes.filter((theme) => theme.code === null).length >= MAX_THEMES) throw invalid("THEME_LIMIT_EXCEEDED");
      const theme = { id: nextId(), code: null, name };
      data.themes.push(theme);
      return created(themeView(theme));
    },
  ],
  [
    "PUT",
    /^\/api\/memo-themes\/(\d+)$/,
    ([id], body) => {
      const theme = customTheme(id);
      theme.name = themeName(fields(body), id);
      return ok(themeView(theme));
    },
  ],
  [
    "DELETE",
    /^\/api\/memo-themes\/(\d+)$/,
    ([id]) => {
      customTheme(id);
      data.themes = data.themes.filter((theme) => theme.id !== id);
      data.memos.forEach((memo) => memo.themeId === id && (memo.themeId = null));
      return noContent();
    },
  ],

  // ストーリーとセリフ
  ["GET", /^\/api\/stories$/, () => items([...data.stories].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id).map(storyView))],
  [
    "POST",
    /^\/api\/stories$/,
    (_, body) => {
      const story: GuestStory = { id: nextId(), ...storyFields(fields(body)), dialogues: [], createdAt: now(), updatedAt: now() };
      data.stories.push(story);
      return created(storyView(story));
    },
  ],
  [
    "PUT",
    /^\/api\/stories\/(\d+)$/,
    ([id], body) => {
      const story = find(data.stories, id);
      Object.assign(story, storyFields(fields(body)), { updatedAt: now() });
      return ok(storyView(story));
    },
  ],
  [
    "GET",
    /^\/api\/stories\/(\d+)\/usage$/,
    ([id]) => {
      find(data.stories, id);
      return ok(storyUsage(id));
    },
  ],
  [
    "DELETE",
    /^\/api\/stories\/(\d+)$/,
    ([id]) => {
      find(data.stories, id);
      if (storyUsage(id).mangas.length > 0) throw new GuestError(409, "STORY_IN_USE");
      data.stories = data.stories.filter((story) => story.id !== id);
      // ボードからは、ストーリーと、その横に置いたアイデア帳のつながりが外れる
      data.boards.forEach((board) => {
        board.stories = board.stories.filter((storyId) => storyId !== id);
        board.memos = board.memos.filter((memo) => memo.storyId !== id);
      });
      return noContent();
    },
  ],
  [
    "GET",
    /^\/api\/genres\/suggestions$/,
    (_, __, query) => {
      const key = normalizeGenre(query.get("q") ?? "");
      const names = [...new Set(data.stories.flatMap((story) => story.genres))];
      return ok({ names: names.filter((name) => normalizeGenre(name).includes(key)).slice(0, 10) });
    },
  ],
  ["GET", /^\/api\/stories\/(\d+)\/dialogues$/, ([id]) => items(dialogueViews(find(data.stories, id)))],
  [
    "PUT",
    /^\/api\/stories\/(\d+)\/dialogues$/,
    ([id], body) => {
      const story = find(data.stories, id);
      const rows = fields(body).items;
      if (!Array.isArray(rows)) throw invalid();
      story.dialogues = rows
        .map((row) => ({ talkerName: String(row?.talkerName ?? ""), line: String(row?.line ?? "") }))
        .filter((row) => row.talkerName.trim() || row.line.trim())
        .map((row) => ({ id: nextId(), ...row }));
      story.updatedAt = now();
      return items(dialogueViews(story));
    },
  ],

  // 素材フォルダと素材
  ["GET", /^\/api\/folders$/, () => items(data.folders.map(folderView))],
  [
    "POST",
    /^\/api\/folders$/,
    (_, body) => {
      const folder = { id: nextId(), name: requireTitle(fields(body).name), iconMaterialId: null, createdAt: now(), updatedAt: now() };
      data.folders.push(folder);
      return created(folderView(folder));
    },
  ],
  [
    "PUT",
    /^\/api\/folders\/(\d+)\/icon$/,
    ([id], body) => {
      const folder = find(data.folders, id);
      const material = find(data.materials, Number(fields(body).materialId));
      if (material.folderId !== id) throw invalid("MATERIAL_NOT_IN_FOLDER");
      Object.assign(folder, { iconMaterialId: material.id, updatedAt: now() });
      return ok(folderView(folder));
    },
  ],
  [
    "GET",
    /^\/api\/folders\/(\d+)\/usage$/,
    ([id]) => {
      find(data.folders, id);
      const ids = new Set(data.materials.filter((material) => material.folderId === id).map((material) => material.id));
      return ok({ materialCount: ids.size, mangaCount: data.mangas.filter((manga) => mangaUsesAny(manga, ids)).length });
    },
  ],
  [
    "DELETE",
    /^\/api\/folders\/(\d+)$/,
    ([id]) => {
      find(data.folders, id);
      removeMaterials(new Set(data.materials.filter((material) => material.folderId === id).map((material) => material.id)));
      data.folders = data.folders.filter((folder) => folder.id !== id);
      return noContent();
    },
  ],
  [
    "GET",
    /^\/api\/folders\/(\d+)\/materials$/,
    ([id]) => {
      find(data.folders, id);
      return items(data.materials.filter((material) => material.folderId === id).map((material) => ({ ...material })));
    },
  ],
  ["POST", /^\/api\/folders\/(\d+)\/materials$/, ([id], body) => created({ ...uploadMaterial(id, body as FormData) })],
  [
    "PUT",
    /^\/api\/materials\/(\d+)\/folder$/,
    ([id], body) => {
      const material = find(data.materials, id);
      const target = find(data.folders, Number(fields(body).folderId));
      if (target.id !== material.folderId) {
        const source = data.folders.find((folder) => folder.id === material.folderId);
        if (source?.iconMaterialId === material.id) source.iconMaterialId = null;
        material.folderId = target.id;
      }
      return ok({ ...material });
    },
  ],
  [
    "GET",
    /^\/api\/materials\/(\d+)\/usage$/,
    ([id]) => {
      find(data.materials, id);
      return ok({ mangaCount: data.mangas.filter((manga) => mangaUsesAny(manga, new Set([id]))).length });
    },
  ],
  [
    "DELETE",
    /^\/api\/materials\/(\d+)$/,
    ([id]) => {
      find(data.materials, id);
      removeMaterials(new Set([id]));
      return noContent();
    },
  ],

  // 白紙ボード
  ["GET", /^\/api\/boards$/, () => items([...data.boards].sort(byUpdatedDesc).map(boardSummary))],
  ["GET", /^\/api\/boards\/(\d+)$/, ([id]) => ok(boardDetail(find(data.boards, id)))],
  [
    "PUT",
    /^\/api\/boards\/(\d+)$/,
    ([id], body) => {
      const board = find(data.boards, id);
      const input = fields(body);
      if (input.orientation !== "LANDSCAPE" && input.orientation !== "PORTRAIT") throw invalid();
      const concept = typeof input.concept === "string" && input.concept.trim() ? input.concept : null;
      Object.assign(board, { title: requireTitle(input.title), concept, orientation: input.orientation, updatedAt: now() });
      return ok(boardDetail(board));
    },
  ],
  [
    "PUT",
    /^\/api\/boards\/(\d+)\/items$/,
    ([id], body) => {
      const board = find(data.boards, id);
      replaceBoardItems(board, fields(body));
      return ok(boardDetail(board));
    },
  ],

  // 漫画
  ["GET", /^\/api\/mangas$/, () => items([...data.mangas].sort(byUpdatedDesc).map(mangaSummary))],
  [
    "POST",
    /^\/api\/mangas$/,
    (_, body) => {
      const input = fields(body);
      let board: GuestBoard;
      if (input.boardId != null) {
        board = find(data.boards, Number(input.boardId));
        if (board.stories.length === 0) throw new GuestError(409, "BOARD_NEEDS_STORY");
      } else {
        const story = find(data.stories, Number(input.storyId));
        board = {
          id: nextId(),
          title: story.title,
          concept: null,
          // 縦書きのストーリーなら右から左へ流れる横長、横書きなら上から下へ流れる縦長
          orientation: story.writingDirection === "HORIZONTAL" ? "PORTRAIT" : "LANDSCAPE",
          stories: [story.id],
          memos: [],
          updatedAt: now(),
        };
        data.boards.push(board);
      }
      const title = typeof input.title === "string" && input.title.trim() ? input.title : DEFAULT_MANGA_TITLE;
      const manga: GuestManga = {
        id: nextId(),
        title,
        boardId: board.id,
        episodes: [{ id: nextId(), spreads: [emptySpread()] }],
        updatedAt: now(),
      };
      data.mangas.push(manga);
      return created(mangaDetail(manga));
    },
  ],
  ["GET", /^\/api\/mangas\/(\d+)$/, ([id]) => ok(mangaDetail(find(data.mangas, id)))],
  [
    "PUT",
    /^\/api\/mangas\/(\d+)$/,
    ([id], body) => {
      const manga = find(data.mangas, id);
      Object.assign(manga, { title: requireTitle(fields(body).title), updatedAt: now() });
      return ok(mangaSummary(manga));
    },
  ],
  [
    "DELETE",
    /^\/api\/mangas\/(\d+)$/,
    ([id]) => {
      find(data.mangas, id);
      data.mangas = data.mangas.filter((manga) => manga.id !== id);
      return noContent();
    },
  ],
  [
    "POST",
    /^\/api\/manga-episodes\/(\d+)\/spreads$/,
    ([id]) => {
      const { manga, episode } = findEpisode(id);
      if (episode.spreads.length >= MAX_SPREADS) throw invalid("SPREAD_LIMIT_EXCEEDED");
      const spread = emptySpread();
      episode.spreads.push(spread);
      manga.updatedAt = now();
      return created(spread);
    },
  ],
  [
    "PUT",
    /^\/api\/manga-episodes\/(\d+)\/spread-order$/,
    ([id], body) => {
      const { manga, episode } = findEpisode(id);
      const order = (fields(body).spreadIds as number[] | undefined) ?? [];
      const current = episode.spreads.map((spread) => spread.id);
      if (order.length !== current.length || [...order].sort((a, b) => a - b).join() !== [...current].sort((a, b) => a - b).join()) {
        throw invalid("SPREAD_ORDER_MISMATCH");
      }
      episode.spreads = order.map((spreadId) => episode.spreads.find((spread) => spread.id === spreadId)!);
      manga.updatedAt = now();
      return ok(episode);
    },
  ],
  [
    "PUT",
    /^\/api\/manga-spreads\/(\d+)\/items$/,
    ([id], body) => {
      const { manga, spread } = findSpread(id);
      const pages = (fields(body).pages as { pageId: number; items: MangaItemInput[] }[] | undefined) ?? [];
      const pageIds = spread.pages.map((page) => page.id);
      if (pages.length !== pageIds.length || pages.some((page) => !pageIds.includes(page.pageId))) throw invalid("PAGE_MISMATCH");
      const replaced = pages.map((page) => ({ id: page.pageId, items: toItems(page.items ?? [], false) }));
      if (replaced.reduce((sum, page) => sum + walkItems(page.items).length, 0) > MAX_ITEMS) throw invalid("ITEM_LIMIT_EXCEEDED");
      spread.pages = spread.pages.map((page) => replaced.find((entry) => entry.id === page.id)!);
      manga.updatedAt = now();
      return ok(spread);
    },
  ],
  [
    "DELETE",
    /^\/api\/manga-spreads\/(\d+)$/,
    ([id]) => {
      const { manga, episode } = findSpread(id);
      if (episode.spreads.length <= 1) throw invalid("LAST_SPREAD");
      episode.spreads = episode.spreads.filter((spread) => spread.id !== id);
      manga.updatedAt = now();
      return noContent();
    },
  ],
];

// お試し中は使えない（サーバーにしか無い）物。プロフィール画像の変更など
export const GUEST_UNAVAILABLE = "GUEST_UNAVAILABLE";

export function handleGuestRequest(method: string, url: string, body?: unknown): Reply {
  const [path, search = ""] = url.split("?");
  for (const [routeMethod, pattern, handler] of routes) {
    const match = routeMethod === method ? pattern.exec(path) : null;
    if (match) {
      try {
        // 返事は JSON の写しにする（画面が受け取った物を書き換えても、ここのデータが変わらないように）
        const reply = handler(match.slice(1).map(Number), body, new URLSearchParams(search));
        return reply.body === undefined ? reply : { status: reply.status, body: JSON.parse(JSON.stringify(reply.body)) };
      } catch (error) {
        if (error instanceof GuestError) return { status: error.status, body: { code: error.code } };
        throw error;
      }
    }
  }
  return { status: 403, body: { code: GUEST_UNAVAILABLE } };
}

// http.ts から呼ぶ。サーバーの返事と同じ Response の形にする
export async function guestFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method ?? "GET").toUpperCase();
  const body =
    init.body instanceof FormData ? init.body : typeof init.body === "string" ? JSON.parse(init.body) : undefined;
  const reply = handleGuestRequest(method, path, body);
  if (reply.body === undefined) return new Response(null, { status: reply.status });
  return new Response(JSON.stringify(reply.body), {
    status: reply.status,
    headers: { "Content-Type": "application/json" },
  });
}
