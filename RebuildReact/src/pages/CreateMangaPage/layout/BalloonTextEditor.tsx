// 吹き出しの文字を入力する欄。キャンバスの上には文字を打ち込めないので、入力する間だけ、吹き出しの上に普通の入力欄を重ねる。
// 欄から離れる（ほかの所を押す）か、Esc・⌘Enter（Ctrl+Enter）で入力を終え、文字を伝える

import "./BalloonTextEditor.css";

import { useEffect, useRef, useState } from "react";

import { isComposing } from "../../../utils/isComposing";
import { messageFor } from "../../../utils/messages";

type BalloonTextEditorProps = {
  text: string;
  vertical: boolean;
  // 画面の上の位置と大きさ（px）
  left: number;
  top: number;
  width: number;
  height: number;
  fontSize: number;
  fontFamily: string;
  onDone: (text: string) => void;
};

function BalloonTextEditor({ text, vertical, left, top, width, height, fontSize, fontFamily, onDone }: BalloonTextEditorProps) {
  const [value, setValue] = useState(text);
  const ref = useRef<HTMLTextAreaElement | null>(null);
  // Esc で終えた直後に、欄が消えることで起きる blur で、もう一度伝えないように
  const done = useRef(false);

  useEffect(() => {
    const area = ref.current;
    if (!area) return;
    area.focus();
    area.setSelectionRange(area.value.length, area.value.length);
  }, []);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone(value);
  };

  return (
    <textarea
      ref={ref}
      className={vertical ? "BalloonTextEditor is-vertical" : "BalloonTextEditor"}
      aria-label={messageFor("EDITOR_BALLOON_TEXT_LABEL")}
      value={value}
      maxLength={1000}
      style={{ left, top, width, height, fontSize, fontFamily }}
      onChange={(event) => setValue(event.target.value)}
      onBlur={finish}
      onKeyDown={(event) => {
        if (isComposing(event)) return;
        if (event.key === "Escape" || (event.key === "Enter" && (event.metaKey || event.ctrlKey))) {
          event.preventDefault();
          finish();
        }
      }}
    />
  );
}

export default BalloonTextEditor;
