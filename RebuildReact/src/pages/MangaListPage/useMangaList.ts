// 漫画一覧画面のデータ（設計ルール P2：画面ごとに読み込む）

import { useCallback, useEffect, useState } from "react";

import { deleteManga, listMangas } from "../../api/mangas";
import type { MangaSummary } from "../../types/Manga";

export function useMangaList() {
  const [mangas, setMangas] = useState<MangaSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let active = true;
    listMangas()
      .then((items) => active && setMangas(items))
      .catch(() => active && setLoadFailed(true))
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, []);

  // 消せたら一覧から外す。失敗したら投げ直し、一覧はそのまま残す
  const remove = useCallback(async (id: number) => {
    await deleteManga(id);
    setMangas((current) => current.filter((manga) => manga.id !== id));
  }, []);

  return { mangas, isLoading, loadFailed, remove };
}
