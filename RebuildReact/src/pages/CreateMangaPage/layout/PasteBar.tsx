// 白紙ボードの文を選んでいる間、画面の下にいつも出す帯（選んだ文と、やめるボタン）。
// 画面をスクロールして原稿へ戻っても、何を貼るのかが分かるようにする

import "./PasteBar.css";

import { messageFor } from "../../../utils/messages";
import { shortened } from "../board/pickedText";

type PasteBarProps = {
  text: string;
  onCancel: () => void;
};

function PasteBar({ text, onCancel }: PasteBarProps) {
  return (
    <div className="PasteBar" role="status" aria-label={messageFor("PASTE_BAR_LABEL")}>
      <div className="PasteBar-body">
        <p className="PasteBar-text">{messageFor("PASTE_BAR_PICKED", { text: shortened(text) })}</p>
        <p className="PasteBar-hint">{messageFor("PASTE_BAR_HINT")}</p>
      </div>
      <button type="button" className="PasteBar-cancel" onClick={onCancel}>
        × {messageFor("PASTE_BAR_CANCEL")}
      </button>
    </div>
  );
}

export default PasteBar;
