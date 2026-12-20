// 白紙ボードの文を、原稿の吹き出しに貼る（CreateManga.md の「白紙ボードの文を吹き出しに貼る」）。
// 文を選ぶと貼るモードになり、原稿の吹き出しを押すと改行して後ろに足し、何も無い所を押すとそこに新しい吹き出しを作る。
// 貼ったら貼るモードは終わる。貼った物は、ほかの編集と同じく原稿の「保存」で保存し、元に戻せる

import { type Dispatch, useCallback, useState } from "react";

import { NEW_BALLOON_SIZE } from "../editor/balloonText";
import type { EditorAction } from "../editor/mangaEditorReducer";
import type { PasteTarget } from "../layout/PasteLayer";
import type { PickedText } from "./pickedText";

export function usePasteFromBoard(dispatch: Dispatch<EditorAction>, onStart: () => void) {
  const [picked, setPicked] = useState<PickedText | null>(null);

  const pick = (next: PickedText) => {
    onStart();
    // 選んでいる物を外す（持ち手が貼る邪魔にならないように）
    dispatch({ type: "selected", key: null });
    setPicked(next);
  };

  const paste = (target: PasteTarget) => {
    if (!picked) return;
    if ("balloonKey" in target) {
      dispatch({ type: "balloonTextPasted", key: target.balloonKey, text: picked.text });
    } else {
      // 押した所を真ん中にする。枠の上なら枠に入る（M17）
      const { x, y } = target.point;
      dispatch({
        type: "balloonAdded",
        spreadX: x - NEW_BALLOON_SIZE.width / 2,
        spreadY: y - NEW_BALLOON_SIZE.height / 2,
        ...NEW_BALLOON_SIZE,
        drop: { x, y, outsideFrames: false },
        text: picked.text,
      });
    }
    setPicked(null);
  };

  const cancel = useCallback(() => setPicked(null), []);

  return { picked, pick, paste, cancel };
}
