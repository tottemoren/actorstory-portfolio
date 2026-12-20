import type { MouseEvent, ReactNode } from "react"

import { messageFor } from "../../utils/messages"
import { relativeTime } from "../../utils/relativeTime"
import type { CardSize } from "./cardSize"
import { type HomeItemKind, KIND_LABEL_KEYS } from "./homeItem"

type HomeCardProps = {
  kind: HomeItemKind
  title: string
  size: CardSize
  // 文で見せる種類の中身。visual があれば、そちらを出す
  body?: string | null
  // 絵で見せる種類（漫画のサムネイル・イラストのアイコンの絵）
  visual?: ReactNode
  updatedAt?: string
  // アイデア帳のテーマなど、種類の名札の右に灰色で出す名札。無ければ出さない
  label?: string
  // 押すと、その物を詳しく見る画面に切り替える
  onOpen: () => void
}

// ドラッグで文字を選んだ後の「押す」は、選ぶ操作として扱い、画面を切り替えない
function hasSelectionIn(element: HTMLElement): boolean {
  const selection = window.getSelection()
  return !!selection && !selection.isCollapsed && selection.toString() !== "" && element.contains(selection.anchorNode)
}

// ホームの一覧の1枚。上の帯と名札を種類の色（theme.css の --color-kind-*）にする。
// 中身の量で大きさが変わり、入りきらない文は下を薄くして省く。
// カードのどこを押しても詳しく見る画面になる。キーボードと読み上げでは、タイトルのボタンで開く。
// ホームには削除のボタンを置かない（消すのは、それぞれの画面で行う）
function HomeCard({ kind, title, size, body, visual, updatedAt, label, onOpen }: HomeCardProps) {
  const updated = updatedAt ? relativeTime(updatedAt) : ""
  const name = title || messageFor("UNTITLED")

  const handleClick = (event: MouseEvent<HTMLLIElement>) => {
    if (hasSelectionIn(event.currentTarget)) return
    onOpen()
  }

  return (
    <li className={`home-page-card home-page-card-${size} home-kind-${kind}`} onClick={handleClick}>
      <button
        type="button"
        className="home-page-card-title"
        aria-label={messageFor("HOME_OPEN_LABEL", { title: name })}
        onClick={(event) => {
          event.stopPropagation()
          onOpen()
        }}
      >
        {name}
      </button>
      {visual ?? (
        <div className="home-page-card-preview">
          {body}
        </div>
      )}
      <div className="home-page-card-foot">
        <span className="home-kind-label">{messageFor(KIND_LABEL_KEYS[kind])}</span>
        {label && <span className="home-label">{label}</span>}
        {updated && (
          <time className="home-page-card-updated" dateTime={updatedAt}>
            {messageFor("HOME_UPDATED", { time: updated })}
          </time>
        )}
      </div>
    </li>
  )
}

export default HomeCard
