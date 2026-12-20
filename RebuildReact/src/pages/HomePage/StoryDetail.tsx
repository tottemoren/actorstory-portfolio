import { useEffect, useState } from "react"

import { listDialogues } from "../../api/stories"
import Notice from "../../components/Notice/Notice"
import type { Dialogue } from "../../types/Dialogue"
import type { Story } from "../../types/Story"
import { messageFor } from "../../utils/messages"

type Lines = { storyId: number; items: Dialogue[] | null; failed: boolean }

// ストーリーの全文：あらすじ・ジャンル・人物名とセリフ。セリフはストーリーの書き方（縦書き・横書き）で出す
function StoryDetail({ story }: { story: Story }) {
  const [lines, setLines] = useState<Lines>({ storyId: story.id, items: null, failed: false })

  useEffect(() => {
    let active = true
    listDialogues(story.id)
      .then((items) => active && setLines({ storyId: story.id, items, failed: false }))
      .catch(() => active && setLines({ storyId: story.id, items: null, failed: true }))
    return () => {
      active = false
    }
  }, [story.id])

  const current = lines.storyId === story.id ? lines : { items: null, failed: false }
  const direction = story.writingDirection === "HORIZONTAL" ? "horizontal" : "vertical"

  return (
    <div className="home-detail-story">
      <section className="home-detail-section">
        <h2 className="home-detail-heading">{messageFor("HOME_STORY_SUMMARY")}</h2>
        <p className="home-detail-text home-detail-text-horizontal">
          {story.summary || messageFor("HOME_STORY_NO_SUMMARY")}
        </p>
      </section>

      {story.genres.length > 0 && (
        <section className="home-detail-section">
          <h2 className="home-detail-heading">{messageFor("HOME_STORY_GENRES")}</h2>
          <ul className="home-detail-genres">
            {story.genres.map((genre) => (
              <li key={genre} className="home-detail-genre">{genre}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="home-detail-section">
        <h2 className="home-detail-heading">{messageFor("HOME_STORY_LINES")}</h2>
        {current.failed && <Notice kind="error">{messageFor("HOME_STORY_LINES_FAILED")}</Notice>}
        {!current.failed && current.items === null && <p className="home-detail-note">{messageFor("LOADING")}</p>}
        {current.items?.length === 0 && <p className="home-detail-note">{messageFor("HOME_STORY_NO_LINES")}</p>}
        {current.items && current.items.length > 0 && (
          <ol className={`home-detail-lines home-detail-text-${direction}`}>
            {current.items.map((line) => (
              <li key={line.id} className="home-detail-line">
                {line.talkerName && <span className="home-detail-talker">{line.talkerName}</span>}
                <span>{line.line}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}

export default StoryDetail
