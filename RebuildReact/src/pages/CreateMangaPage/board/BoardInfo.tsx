// ボードの名前と構想。その場で直し、欄から離れたら保存する（変わっていなければ送らない）。
// ほかのタブで直された名前・構想や、保存の結果は、変わった欄だけ下書きに映す（もう一方の欄の書きかけを消さないため）

import { useState } from "react";

import { isComposing } from "../../../utils/isComposing";
import { messageFor } from "../../../utils/messages";

type BoardInfoProps = {
  title: string;
  concept: string | null;
  onSave: (title: string, concept: string | null) => void;
};

function BoardInfo({ title, concept, onSave }: BoardInfoProps) {
  const [titleDraft, setTitleDraft] = useState(title);
  const [conceptDraft, setConceptDraft] = useState(concept ?? "");
  const [seen, setSeen] = useState({ title, concept });
  if (seen.title !== title || seen.concept !== concept) {
    setSeen({ title, concept });
    if (seen.title !== title) setTitleDraft(title);
    if (seen.concept !== concept) setConceptDraft(concept ?? "");
  }

  const commit = () => {
    const nextTitle = titleDraft.trim();
    // 名前は空にできないので、空なら元に戻す
    if (!nextTitle) {
      setTitleDraft(title);
      return;
    }
    const nextConcept = conceptDraft.trim() ? conceptDraft : null;
    if (nextTitle !== title || nextConcept !== concept) {
      onSave(nextTitle, nextConcept);
    }
  };

  return (
    <div className="BoardInfo">
      <input
        className="BoardInfo-title"
        aria-label={messageFor("BOARD_TITLE_LABEL")}
        value={titleDraft}
        maxLength={255}
        onChange={(event) => setTitleDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !isComposing(event)) event.currentTarget.blur();
        }}
      />
      <textarea
        className="BoardInfo-concept"
        aria-label={messageFor("BOARD_CONCEPT_LABEL")}
        placeholder={messageFor("BOARD_CONCEPT_PLACEHOLDER")}
        value={conceptDraft}
        maxLength={16000}
        rows={2}
        onChange={(event) => setConceptDraft(event.target.value)}
        onBlur={commit}
      />
    </div>
  );
}

export default BoardInfo;
