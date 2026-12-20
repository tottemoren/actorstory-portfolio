import type { ReactNode } from "react"
import { Link } from "react-router-dom"

import Notice from "../../components/Notice/Notice"
import { messageFor } from "../../utils/messages"
import { relativeTime } from "../../utils/relativeTime"
import { type HomeItemKind, KIND_LABEL_KEYS } from "./homeItem"

type HomeDetailProps = {
  kind: HomeItemKind
  // 見つからない（消された・読み込みに失敗した）ときは null
  title: string | null
  updatedAt?: string
  // アイデア帳のテーマなど。タイトルの下に、カードと同じ名札で出す
  label?: string
  editTo: string | null
  onBack: () => void
  children?: ReactNode
}

// ホームの中央の枠を切り替えて、1つの物を全文で見る画面の外枠（どの種類でも同じ形）。
// 中身（全文の出し方）は、種類ごとの部品（MemoDetail・StoryDetail・MangaDetail・IllustrationDetail・BoardDetail）が受け持つ
function HomeDetail({ kind, title, updatedAt, label, editTo, onBack, children }: HomeDetailProps) {
  const updated = updatedAt ? relativeTime(updatedAt) : ""

  return (
    <article className={`home-detail home-kind-${kind}`} aria-label={title ?? undefined}>
      <div className="home-detail-bar">
        <button type="button" className="home-detail-back" onClick={onBack}>
          {messageFor("HOME_BACK_TO_LIST")}
        </button>
        {editTo && (
          <Link className="home-detail-edit" to={editTo}>
            {messageFor("HOME_EDIT")}
          </Link>
        )}
      </div>

      {title === null ? (
        <Notice kind="error">{messageFor("NOT_FOUND")}</Notice>
      ) : (
        <>
          <h1 className="home-detail-title">{title || messageFor("UNTITLED")}</h1>
          <div className="home-detail-meta">
            <span className="home-kind-label">{messageFor(KIND_LABEL_KEYS[kind])}</span>
            {label && <span className="home-label">{label}</span>}
            {updated && (
              <time className="home-detail-updated" dateTime={updatedAt}>
                {messageFor("HOME_UPDATED", { time: updated })}
              </time>
            )}
          </div>
          {children}
        </>
      )}
    </article>
  )
}

export default HomeDetail
