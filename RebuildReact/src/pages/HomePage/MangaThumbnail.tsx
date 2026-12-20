import { fromApiSpread } from "../CreateMangaPage/editor/canvasConvert"
import SpreadThumbnail from "../CreateMangaPage/layout/SpreadThumbnail"
import { type MangaCache, useManga } from "./useManga"

type MangaThumbnailProps = {
  mangaId: number
  materialUrls: Record<number, string>
  cache: MangaCache
}

// 漫画のカードに出す、1話目の1枚目の見開きの縮小画像。
// 保存した配置から、漫画作成画面の見開き一覧と同じ部品（SVG）で描く（サーバーに画像は置かない）。
// 読み込み中・見開きが無い・読み込めないときは、灰色の地だけを出す
function MangaThumbnail({ mangaId, materialUrls, cache }: MangaThumbnailProps) {
  const { manga } = useManga(mangaId, cache)
  const first = manga?.episodes[0]?.spreads[0]

  return (
    <div className="home-card-visual home-card-manga">
      {first && <SpreadThumbnail spread={fromApiSpread(first)} materialUrls={materialUrls} />}
    </div>
  )
}

export default MangaThumbnail
