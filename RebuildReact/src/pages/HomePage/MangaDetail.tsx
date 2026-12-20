import Notice from "../../components/Notice/Notice"
import { messageFor } from "../../utils/messages"
import { fromApiSpread } from "../CreateMangaPage/editor/canvasConvert"
import SpreadThumbnail from "../CreateMangaPage/layout/SpreadThumbnail"
import { type MangaCache, useManga } from "./useManga"

// 漫画の中身：1話の見開きを、順にサムネイルで並べる（文字は小さくて読めないので描かない）
type MangaDetailProps = { mangaId: number; materialUrls: Record<number, string>; cache: MangaCache }

function MangaDetail({ mangaId, materialUrls, cache }: MangaDetailProps) {
  const { manga, failed } = useManga(mangaId, cache)
  const spreads = manga?.episodes[0]?.spreads ?? []

  if (failed) return <Notice kind="error">{messageFor("HOME_MANGA_FAILED")}</Notice>
  if (!manga) return <p className="home-detail-note">{messageFor("LOADING")}</p>

  return (
    <section className="home-detail-section">
      <h2 className="home-detail-heading">{messageFor("HOME_MANGA_SPREADS")}</h2>
      {spreads.length === 0 ? (
        <p className="home-detail-note">{messageFor("HOME_MANGA_NO_SPREADS")}</p>
      ) : (
        <ol className="home-detail-spreads">
          {spreads.map((spread) => (
            <li key={spread.id} className="home-detail-spread">
              <SpreadThumbnail spread={fromApiSpread(spread)} materialUrls={materialUrls} />
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

export default MangaDetail
