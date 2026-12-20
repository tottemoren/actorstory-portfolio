import type { Material } from "../../types/Material"
import { resolveImageSrc } from "../../utils/imageSrc"
import { messageFor } from "../../utils/messages"

// イラスト（素材のフォルダ）の中身：フォルダの中の素材を並べる
function IllustrationDetail({ materials }: { materials: Material[] }) {
  return (
    <section className="home-detail-section">
      <h2 className="home-detail-heading">{messageFor("HOME_ILLUSTRATION_MATERIALS")}</h2>
      {materials.length === 0 ? (
        <p className="home-detail-note">{messageFor("HOME_ILLUSTRATION_EMPTY")}</p>
      ) : (
        <ul className="home-detail-materials">
          {materials.map((material) => (
            <li key={material.id} className="home-detail-material">
              <img src={resolveImageSrc(material.url)} alt={material.fileName} loading="lazy" />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default IllustrationDetail
