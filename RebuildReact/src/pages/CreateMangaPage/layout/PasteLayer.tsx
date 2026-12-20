// 貼るモード（白紙ボードの文を選んでいる間）に、紙の上を覆う透明な板。押した所を受け取り、下の物は動かさない。
// 押した所の一番手前の吹き出しを伝え、吹き出しが無ければ押した点を伝える

import { Rect } from "react-konva";

import { type EditorSpread, PAGE_HEIGHT, SPREAD_WIDTH } from "../editor/canvasConvert";
import type { Point } from "../editor/frameEdits";
import { balloonAt } from "../editor/itemsAt";
import { UI_ONLY } from "./exportStage";

export type PasteTarget = { balloonKey: string } | { point: Point };

type PasteLayerProps = {
  spread: EditorSpread;
  // 指（マウス）の位置を、見開きの左上からの値で返す
  pointer: () => Point | null;
  onPaste: (target: PasteTarget) => void;
};

function PasteLayer({ spread, pointer, onPaste }: PasteLayerProps) {
  return (
    <Rect
      name={UI_ONLY}
      width={SPREAD_WIDTH}
      height={PAGE_HEIGHT}
      fill="transparent"
      onClick={() => {
        const point = pointer();
        if (!point) return;
        const balloon = balloonAt(spread, point);
        onPaste(balloon ? { balloonKey: balloon.key } : { point });
      }}
    />
  );
}

export default PasteLayer;
