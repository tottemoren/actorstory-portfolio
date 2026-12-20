// ボードの向き（横長：カードが横に並ぶ／縦長：カードが縦に並ぶ）の切り替え。選んだ向きは、そのボードに保存する

import type { BoardOrientation } from "../../../types/Board";
import { messageFor } from "../../../utils/messages";

type BoardOrientationSwitchProps = {
  value: BoardOrientation;
  disabled: boolean;
  onChange: (orientation: BoardOrientation) => void;
};

const OPTIONS: { value: BoardOrientation; label: string }[] = [
  { value: "LANDSCAPE", label: "BOARD_LANDSCAPE" },
  { value: "PORTRAIT", label: "BOARD_PORTRAIT" },
];

function BoardOrientationSwitch({ value, disabled, onChange }: BoardOrientationSwitchProps) {
  return (
    <div className="BoardOrientationSwitch" role="group" aria-label={messageFor("BOARD_ORIENTATION")}>
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`BoardOrientationSwitch-option${value === option.value ? " is-active" : ""}`}
          aria-pressed={value === option.value}
          disabled={disabled}
          onClick={() => value !== option.value && onChange(option.value)}
        >
          {messageFor(option.label)}
        </button>
      ))}
    </div>
  );
}

export default BoardOrientationSwitch;
