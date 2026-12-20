// 漫画を作るときと見開きを足すときに、新しい見開きへ基本枠を置いて保存しておく（設計ルール M19）。
// 漫画を作る入口が2つ（漫画一覧の始め方の窓と、漫画作成画面を ?storyId= で開いたとき）あるので、ここにまとめる

import * as mangaApi from "../../../api/mangas";
import type { MangaDetail, MangaSpread } from "../../../types/Manga";
import { fromApiSpread, toSpreadItemsInput } from "./canvasConvert";
import { placeBaseFrames } from "./frameEdits";

// 置けなくても見開きは使え、「基本枠を置く」で後から置けるので、失敗しても元の見開きを返す
export async function withBaseFrames(spread: MangaSpread): Promise<MangaSpread> {
  let count = 0;
  const framed = placeBaseFrames(fromApiSpread(spread), () => `base-${count++}`);
  try {
    return await mangaApi.saveSpreadItems(spread.id, toSpreadItemsInput(framed));
  } catch {
    return spread;
  }
}

export async function createMangaWithBaseFrames(source: mangaApi.MangaSource): Promise<MangaDetail> {
  const manga = await mangaApi.createManga(source);
  await Promise.all((manga.episodes[0]?.spreads ?? []).map(withBaseFrames));
  return manga;
}
