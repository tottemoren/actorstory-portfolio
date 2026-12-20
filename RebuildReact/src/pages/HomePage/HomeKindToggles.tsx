import { messageFor } from "../../utils/messages"
import { HOME_ITEM_KINDS, type HomeItemKind, KIND_BUTTON_KEYS } from "./homeItem"
import { hasAllKinds } from "./homeKinds"

type HomeKindTogglesProps = {
  kinds: HomeItemKind[]
  onToggle: (kind: HomeItemKind) => void
  onToggleAll: () => void
}

// ヘッダーの2段目に置く、表示する種類の切り替え（ホームの整理 ⑤）。複数を同時に選べる。
// 選んだボタンは種類の色で塗る。「すべて」は、全部を選ぶ・外す操作のボタンなので、枠だけの形にして見分ける
function HomeKindToggles({ kinds, onToggle, onToggleAll }: HomeKindTogglesProps) {
  const allSelected = hasAllKinds(kinds)

  return (
    <div className="header-toggle home-kind-toggles" role="group" aria-label={messageFor("HOME_KINDS_LABEL")}>
      <button
        type="button"
        className="home-kind-all"
        title={messageFor(allSelected ? "HOME_KIND_ALL_CLEAR" : "HOME_KIND_ALL_SELECT")}
        onClick={onToggleAll}
      >
        {messageFor("HOME_KIND_ALL")}
      </button>
      {HOME_ITEM_KINDS.map((kind) => {
        const selected = kinds.includes(kind)
        return (
          <button
            key={kind}
            type="button"
            className={`home-kind-toggle home-kind-${kind}` + (selected ? " is-selected" : "")}
            aria-pressed={selected}
            onClick={() => onToggle(kind)}
          >
            {!selected && <span className="home-kind-dot" aria-hidden="true" />}
            {messageFor(KIND_BUTTON_KEYS[kind])}
          </button>
        )
      })}
    </div>
  )
}

export default HomeKindToggles
