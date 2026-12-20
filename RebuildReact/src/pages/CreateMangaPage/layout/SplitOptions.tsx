// 区切るモードの間だけ、原稿の下に出す欄。区切るときの隙間の太さを決める（設計ルール M16）

import "./SplitOptions.css";

import type { FrameGaps } from "../editor/frameEdits";
import { messageFor } from "../../../utils/messages";

type SplitOptionsProps = {
  gaps: FrameGaps;
  onChange: (gaps: FrameGaps) => void;
};

const MAX_GAP = 200;

function clampGap(value: string): number {
  const parsed = Math.round(Number(value));
  return Number.isFinite(parsed) ? Math.min(MAX_GAP, Math.max(0, parsed)) : 0;
}

function SplitOptions({ gaps, onChange }: SplitOptionsProps) {
  return (
    <div className="SplitOptions">
      <p className="SplitOptions-hint">{messageFor("EDITOR_SPLIT_HINT")}</p>
      <div className="SplitOptions-fields">
        <label className="SplitOptions-field">
          {messageFor("EDITOR_SPLIT_GAP_HORIZONTAL")}
          <input
            type="number"
            min={0}
            max={MAX_GAP}
            value={gaps.horizontal}
            onChange={(event) => onChange({ ...gaps, horizontal: clampGap(event.target.value) })}
          />
        </label>
        <label className="SplitOptions-field">
          {messageFor("EDITOR_SPLIT_GAP_VERTICAL")}
          <input
            type="number"
            min={0}
            max={MAX_GAP}
            value={gaps.vertical}
            onChange={(event) => onChange({ ...gaps, vertical: clampGap(event.target.value) })}
          />
        </label>
      </div>
    </div>
  );
}

export default SplitOptions;
