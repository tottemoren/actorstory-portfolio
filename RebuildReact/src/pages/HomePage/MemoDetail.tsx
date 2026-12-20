import type { Memo } from "../../types/Memo"

// アイデア帳の全文。保存した書き方（縦書き・横書き）のまま出す
function MemoDetail({ memo }: { memo: Memo }) {
  return (
    <div className={`home-detail-text home-detail-text-${memo.writingDirection}`}>
      {memo.content}
    </div>
  )
}

export default MemoDetail
