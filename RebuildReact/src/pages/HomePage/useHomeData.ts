// ホームに並べる物を、種類ごとに読み込む（設計ルール P2：画面ごとに読み込む）。
// 読み込みが終わるまでは null（「0件」「ありません」を先に出さないため）。
// 読み込めなかった種類は空にして、failed で知らせる（ほかの種類は出す）

import { useEffect, useState } from "react"

import { listBoards } from "../../api/boards"
import { listFolders, listMaterials } from "../../api/folders"
import { listMangas } from "../../api/mangas"
import { listMemos } from "../../api/memos"
import { listStories } from "../../api/stories"
import type { BoardSummary } from "../../types/Board"
import type { Folder } from "../../types/Folder"
import type { MangaSummary } from "../../types/Manga"
import type { Material } from "../../types/Material"
import type { Memo } from "../../types/Memo"
import type { Story } from "../../types/Story"

export type HomeData = {
  memos: Memo[] | null
  stories: Story[] | null
  mangas: MangaSummary[] | null
  boards: BoardSummary[] | null
  folders: Folder[] | null
  // フォルダID → 中の素材（フォルダのアイコンと、漫画のサムネイルの絵に使う）
  materialsByFolder: Record<number, Material[]>
  failed: boolean
}

// 素材を読めないフォルダがあっても、ほかのフォルダは出す（そのフォルダは素材が無い形で出し、failed で知らせる）
async function loadFolders(): Promise<{ folders: Folder[]; materialsByFolder: Record<number, Material[]>; failed: boolean }> {
  const folders = await listFolders()
  let failed = false
  const entries = await Promise.all(
    folders.map(async (folder) => {
      try {
        return [folder.id, await listMaterials(folder.id)] as const
      } catch {
        failed = true
        return [folder.id, [] as Material[]] as const
      }
    })
  )
  return { folders, materialsByFolder: Object.fromEntries(entries), failed }
}

export function useHomeData(): HomeData {
  const [data, setData] = useState<HomeData>({
    memos: null,
    stories: null,
    mangas: null,
    boards: null,
    folders: null,
    materialsByFolder: {},
    failed: false,
  })

  useEffect(() => {
    let active = true
    const settle = <T,>(request: Promise<T>, apply: (value: T) => Partial<HomeData>, empty: Partial<HomeData>) => {
      request
        .then((value) => active && setData((current) => ({ ...current, ...apply(value) })))
        .catch(() => active && setData((current) => ({ ...current, ...empty, failed: true })))
    }
    settle(listMemos(), (memos) => ({ memos }), { memos: [] })
    settle(listStories(), (stories) => ({ stories }), { stories: [] })
    settle(listMangas(), (mangas) => ({ mangas }), { mangas: [] })
    settle(listBoards(), (boards) => ({ boards }), { boards: [] })
    settle(
      loadFolders(),
      ({ folders, materialsByFolder, failed }) => (failed ? { folders, materialsByFolder, failed } : { folders, materialsByFolder }),
      { folders: [] }
    )
    return () => {
      active = false
    }
  }, [])

  return data
}
