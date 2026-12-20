// 1つの漫画の中身（見開きの配置）を読む。カードのサムネイルと、詳しく見る画面で使う

import { useEffect, useState } from "react"

import { getManga } from "../../api/mangas"
import type { MangaDetail } from "../../types/Manga"

type Loaded = { id: number; manga: MangaDetail | null; failed: boolean }

// 読んだ漫画を、ホームを開いている間だけ覚える。詳しく見る画面から一覧に戻るたび・種類を切り替えるたびに、
// 漫画の数だけ読み直さないため。ホームを開き直すと（漫画作成画面で直した後など）、読み直す
export type MangaCache = Map<number, MangaDetail>

export function useManga(mangaId: number, cache: MangaCache): { manga: MangaDetail | null; failed: boolean } {
  const [loaded, setLoaded] = useState<Loaded>(() => ({ id: mangaId, manga: cache.get(mangaId) ?? null, failed: false }))

  useEffect(() => {
    if (cache.has(mangaId)) return
    let active = true
    getManga(mangaId)
      .then((manga) => {
        cache.set(mangaId, manga)
        if (active) setLoaded({ id: mangaId, manga, failed: false })
      })
      .catch(() => active && setLoaded({ id: mangaId, manga: null, failed: true }))
    return () => {
      active = false
    }
  }, [mangaId, cache])

  if (loaded.id === mangaId) return loaded
  // 覚えている漫画は、読み込み中を挟まずに出す
  const cached = cache.get(mangaId)
  return { manga: cached ?? null, failed: false }
}
