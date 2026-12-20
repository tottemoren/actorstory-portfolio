import type { BoardSummary } from "../../types/Board"
import { messageFor } from "../../utils/messages"

// 白紙ボードの中身：構想と、並べたストーリーの題。
// 使う漫画が無いときは、「編集」の代わりに、漫画一覧から作れることを知らせる
function BoardDetail({ board, hasManga }: { board: BoardSummary; hasManga: boolean }) {
  return (
    <div className="home-detail-story">
      <section className="home-detail-section">
        <h2 className="home-detail-heading">{messageFor("HOME_BOARD_CONCEPT")}</h2>
        {board.concept ? (
          <p className="home-detail-text home-detail-text-horizontal">{board.concept}</p>
        ) : (
          <p className="home-detail-note">{messageFor("HOME_BOARD_NO_CONCEPT")}</p>
        )}
      </section>

      {board.stories.length > 0 && (
        <section className="home-detail-section">
          <h2 className="home-detail-heading">{messageFor("HOME_BOARD_STORIES")}</h2>
          <ul className="home-detail-genres">
            {board.stories.map((story) => (
              <li key={story.id} className="home-detail-genre">
                {story.title || messageFor("UNTITLED")}
              </li>
            ))}
          </ul>
        </section>
      )}

      {!hasManga && <p className="home-detail-note">{messageFor("HOME_BOARD_NO_MANGA")}</p>}
    </div>
  )
}

export default BoardDetail
