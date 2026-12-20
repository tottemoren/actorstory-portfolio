import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { useLocation, useNavigate, useSearchParams } from "react-router-dom"
import "./HomePage.css"
import MainLayout from "../../components/layout/PageLayouts/MainLayout"
import Notice from "../../components/Notice/Notice"
import { resolveImageSrc } from "../../utils/imageSrc"
import { themeName } from "../../utils/memoTheme"
import { messageFor } from "../../utils/messages"
import BoardDetail from "./BoardDetail"
import HomeCard from "./HomeCard"
import HomeDetail from "./HomeDetail"
import { type HomeEntry, homeEntries, isLoaded, materialUrlsOf, newestMangaOfBoard } from "./homeEntries"
import { editPathOf, formatItemRef, type HomeItemKind, type HomeItemRef, mangaEditPath, OPEN_PARAM, parseItemRef } from "./homeItem"
import { loadHomeKinds, saveHomeKinds, toggleAllKinds, toggleKind } from "./homeKinds"
import HomeKindToggles from "./HomeKindToggles"
import IllustrationDetail from "./IllustrationDetail"
import MangaDetail from "./MangaDetail"
import MangaThumbnail from "./MangaThumbnail"
import MemoDetail from "./MemoDetail"
import StoryDetail from "./StoryDetail"
import { useHomeData } from "./useHomeData"
import type { MangaCache } from "./useManga"

// 一覧から開いたことの印（戻るときに、ブラウザの「戻る」と同じ動きにするため）
type HomeLocationState = { fromList?: boolean } | null

function HomePage() {

  const [kinds, setKinds] = useState<HomeItemKind[]>(() => loadHomeKinds())
  const data = useHomeData()
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const opened = parseItemRef(searchParams.get(OPEN_PARAM))
  const openedKey = opened ? formatItemRef(opened) : null

  // 中央の枠のスクロール。詳しく見る画面から一覧に戻ったときに、元の位置へ戻す
  const contentRef = useRef<HTMLDivElement>(null)
  const listScroll = useRef(0)

  useEffect(() => {
    saveHomeKinds(kinds)
  }, [kinds])

  useLayoutEffect(() => {
    const content = contentRef.current
    if (!content) return
    content.scrollTop = openedKey ? 0 : listScroll.current
  }, [openedKey])

  const { materialsByFolder } = data
  const materialUrls = useMemo(() => materialUrlsOf(materialsByFolder), [materialsByFolder])
  // 読んだ漫画の中身（カードの縮小画像と、詳しく見る画面で共有する）
  const [mangaCache] = useState<MangaCache>(() => new Map())
  const entries = homeEntries(data, kinds)
  const loaded = isLoaded(data, kinds)

  const openItem = (ref: HomeItemRef) => {
    listScroll.current = contentRef.current?.scrollTop ?? 0
    setSearchParams({ [OPEN_PARAM]: formatItemRef(ref) }, { state: { fromList: true } })
  }

  const backToList = () => {
    if ((location.state as HomeLocationState)?.fromList) navigate(-1)
    else setSearchParams({}, { replace: true })
  }

  // 種類を切り替えたら、詳しく見ている画面から一覧に戻す
  const changeKinds = (next: HomeItemKind[]) => {
    setKinds(next)
    if (opened) setSearchParams({}, { replace: true })
  }

  const visualOf = (entry: HomeEntry) => {
    if (entry.kind === "manga") return <MangaThumbnail mangaId={entry.id} materialUrls={materialUrls} cache={mangaCache} />
    if (entry.kind === "illustration") {
      return (
        <div className="home-card-visual home-card-illustration">
          {entry.coverUrl && <img src={resolveImageSrc(entry.coverUrl)} alt="" loading="lazy" />}
        </div>
      )
    }
    return undefined
  }

  const renderDetail = (ref: HomeItemRef) => {
    const back = () => backToList()
    const common = { kind: ref.kind, onBack: back }
    switch (ref.kind) {
      case "memo": {
        if (data.memos === null) break
        const memo = data.memos.find((item) => item.id === ref.id)
        return (
          <HomeDetail {...common}
            title={memo ? memo.title : null}
            updatedAt={memo?.updatedAt}
            label={memo?.theme ? themeName(memo.theme) : undefined}
            editTo={memo ? editPathOf(ref) : null}>
            {memo && <MemoDetail memo={memo} />}
          </HomeDetail>
        )
      }
      case "story": {
        if (data.stories === null) break
        const story = data.stories.find((item) => item.id === ref.id)
        return (
          <HomeDetail {...common} title={story ? story.title : null} updatedAt={story?.updatedAt} editTo={story ? editPathOf(ref) : null}>
            {story && <StoryDetail story={story} />}
          </HomeDetail>
        )
      }
      case "manga": {
        if (data.mangas === null) break
        const manga = data.mangas.find((item) => item.id === ref.id)
        return (
          <HomeDetail {...common} title={manga ? manga.title : null} updatedAt={manga?.updatedAt} editTo={manga ? editPathOf(ref) : null}>
            {manga && <MangaDetail mangaId={manga.id} materialUrls={materialUrls} cache={mangaCache} />}
          </HomeDetail>
        )
      }
      case "illustration": {
        if (data.folders === null) break
        const folder = data.folders.find((item) => item.id === ref.id)
        return (
          <HomeDetail {...common} title={folder ? folder.name : null} updatedAt={folder?.updatedAt} editTo={folder ? editPathOf(ref) : null}>
            {folder && <IllustrationDetail materials={data.materialsByFolder[folder.id] ?? []} />}
          </HomeDetail>
        )
      }
      case "board": {
        // 「編集」の行き先を決めるため、漫画の一覧も読み終わるのを待つ
        if (data.boards === null || data.mangas === null) break
        const board = data.boards.find((item) => item.id === ref.id)
        const manga = board ? newestMangaOfBoard(data.mangas, board.id) : null
        return (
          <HomeDetail {...common} title={board ? board.title : null} updatedAt={board?.updatedAt} editTo={manga ? mangaEditPath(manga.id) : null}>
            {board && <BoardDetail board={board} hasManga={manga !== null} />}
          </HomeDetail>
        )
      }
    }
    return <p className="home-detail-note">{messageFor("LOADING")}</p>
  }

  return (

    <MainLayout
      headerSecondaryContent={
        <HomeKindToggles
          kinds={kinds}
          onToggle={(kind) => changeKinds(toggleKind(kinds, kind))}
          onToggleAll={() => changeKinds(toggleAllKinds(kinds))}
        />
      }
    >

      <div className="home-page-content" ref={contentRef}>

        {data.failed && <Notice kind="error">{messageFor("HOME_LOAD_FAILED")}</Notice>}

        {opened ? renderDetail(opened) : kinds.length === 0 ? (
          <p className="home-page-no-kind">{messageFor("HOME_NO_KIND")}</p>
        ) : (
          // 種類ごとに届いた順に足すと、並びが読み込み中に入れ替わるので、選んだ種類がそろってから出す
          !loaded ? (
            <p className="home-detail-note">{messageFor("LOADING")}</p>
          ) : (
            <>
              <p className="home-page-count">
                {messageFor("HOME_COUNT", { count: entries.length })}
              </p>

              <ul className="home-page-card-list">
                {entries.length === 0 && (
                  <li className="home-page-empty">{messageFor("HOME_EMPTY")}</li>
                )}

                {entries.map((entry) => (
                  <HomeCard
                    key={formatItemRef(entry)}
                    kind={entry.kind}
                    title={entry.title}
                    size={entry.size}
                    body={entry.body}
                    visual={visualOf(entry)}
                    updatedAt={entry.updatedAt}
                    label={entry.label}
                    onOpen={() => openItem({ kind: entry.kind, id: entry.id })}
                  />
                ))}
              </ul>
            </>
          )
        )}

      </div>

    </MainLayout>

  )
}

export default HomePage
