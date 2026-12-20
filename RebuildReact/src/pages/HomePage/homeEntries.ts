// ホームの一覧に並べる1枚1枚を、種類を混ぜて作る（ホームの整理 ⑤）

import type { MangaSummary } from "../../types/Manga"
import { folderCoverUrl } from "../../utils/folderCover"
import { themeName } from "../../utils/memoTheme"
import { type CardSize, cardSize } from "./cardSize"
import type { HomeItemKind } from "./homeItem"
import type { HomeData } from "./useHomeData"

export type HomeEntry = {
  kind: HomeItemKind
  id: number
  title: string
  updatedAt?: string
  size: CardSize
  // 文で見せる種類（アイデア帳・ストーリー・白紙ボード）の中身
  body?: string | null
  // アイデア帳のテーマ
  label?: string
  // イラスト：フォルダのアイコンの絵（素材が無ければ null）
  coverUrl?: string | null
}

type Dated = { id: number; updatedAt?: string }

const timeOf = (item: Dated) => (item.updatedAt ? new Date(item.updatedAt).getTime() || 0 : 0)

// 更新が新しい順。更新日時が無い・同じときは、id の大きい（後で作った）方を先にする
export function newestFirst<T extends Dated>(items: T[]): T[] {
  return [...items].sort((a, b) => timeOf(b) - timeOf(a) || b.id - a.id)
}

// 選んだ種類の物を、まとめて新しい順に並べる。読み込み中の種類は、まだ入れない
export function homeEntries(data: HomeData, kinds: HomeItemKind[]): HomeEntry[] {
  const entries: HomeEntry[] = []
  const wants = (kind: HomeItemKind) => kinds.includes(kind)

  if (wants("manga")) {
    for (const manga of data.mangas ?? []) {
      // 見開きのサムネイルが横長なので、いつも大きい（2列の横長の）カードにする
      entries.push({ kind: "manga", id: manga.id, title: manga.title, updatedAt: manga.updatedAt, size: "large" })
    }
  }
  if (wants("illustration")) {
    for (const folder of data.folders ?? []) {
      entries.push({
        kind: "illustration",
        id: folder.id,
        title: folder.name,
        updatedAt: folder.updatedAt,
        size: "medium",
        coverUrl: folderCoverUrl(folder, data.materialsByFolder[folder.id] ?? []),
      })
    }
  }
  if (wants("board")) {
    for (const board of data.boards ?? []) {
      entries.push({
        kind: "board",
        id: board.id,
        title: board.title,
        updatedAt: board.updatedAt,
        size: cardSize(board.concept),
        body: board.concept,
      })
    }
  }
  if (wants("story")) {
    for (const story of data.stories ?? []) {
      entries.push({
        kind: "story",
        id: story.id,
        title: story.title,
        updatedAt: story.updatedAt,
        size: cardSize(story.summary),
        body: story.summary,
      })
    }
  }
  if (wants("memo")) {
    for (const memo of data.memos ?? []) {
      entries.push({
        kind: "memo",
        id: memo.id,
        title: memo.title,
        updatedAt: memo.updatedAt,
        size: cardSize(memo.content),
        body: memo.content,
        label: memo.theme ? themeName(memo.theme) : undefined,
      })
    }
  }
  return newestFirst(entries)
}

// 選んだ種類が、すべて読み終わったか（読み終わるまで件数を出さない）
export function isLoaded(data: HomeData, kinds: HomeItemKind[]): boolean {
  const lists: Record<HomeItemKind, unknown> = {
    manga: data.mangas,
    illustration: data.folders,
    board: data.boards,
    story: data.stories,
    memo: data.memos,
  }
  return kinds.every((kind) => lists[kind] !== null)
}

// 白紙ボードの「編集」の行き先：そのボードを使う漫画のうち、いちばん新しく更新した漫画（無ければ null）
export function newestMangaOfBoard(mangas: MangaSummary[] | null, boardId: number): MangaSummary | null {
  return newestFirst((mangas ?? []).filter((manga) => manga.boardId === boardId))[0] ?? null
}

// 素材ID → 画像の住所（漫画のサムネイルに置いた素材の絵を出すため）
export function materialUrlsOf(materialsByFolder: HomeData["materialsByFolder"]): Record<number, string> {
  const urls: Record<number, string> = {}
  for (const materials of Object.values(materialsByFolder)) {
    for (const material of materials) urls[material.id] = material.url
  }
  return urls
}
