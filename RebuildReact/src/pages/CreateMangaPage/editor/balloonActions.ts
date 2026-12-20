// 吹き出しの操作（置く・文字を入れる・書き方を変える）。mangaEditorReducer から呼ぶ（ファイルが長くなりすぎないよう分けた。P7）

import type { EditorSpread } from "./canvasConvert";
import { DEFAULT_WRITING_DIRECTION } from "./balloonText";
import { type Drop, locate, placeItem, updateItem } from "./frameEdits";
import type { EditorState } from "./mangaEditorReducer";

export type BalloonAction =
  // 吹き出しを置いて、文字の入力を始める。drop の扱いは素材と同じ（M17）。
  // text があるとき（白紙ボードから選んだ文を貼った）は、その文を入れて、入力は始めない
  | { type: "balloonAdded"; spreadX: number; spreadY: number; width: number; height: number; drop?: Drop; text?: string }
  // 白紙ボードから選んだ文を、吹き出しに貼る。文があれば、消さずに改行して後ろに足す
  | { type: "balloonTextPasted"; key: string; text: string }
  | { type: "balloonEditStarted"; key: string }
  // 文字の入力を終えた。文字が変わっていなければ、履歴に積まない
  | { type: "balloonTextChanged"; key: string; text: string }
  | { type: "balloonDirectionToggled"; key: string };

// 表示中の見開きを変え、履歴と版を進める（reducer の editCurrentSpread）
type EditCurrentSpread = (state: EditorState, edit: (spread: EditorSpread) => EditorSpread) => EditorState;

export function reduceBalloon(state: EditorState, action: BalloonAction, editCurrentSpread: EditCurrentSpread): EditorState {
  switch (action.type) {
    case "balloonAdded": {
      const key = `new-${state.nextKey}`;
      const { spreadX, spreadY, width, height } = action;
      const balloon = {
        key,
        type: "BALLOON" as const,
        text: action.text ?? "",
        // 最初の書き方は、ボードの最初のストーリー（漫画を作ったときに選んだもの）の設定に合わせる
        writingDirection: state.stories[0]?.writingDirection ?? DEFAULT_WRITING_DIRECTION,
        x: 0,
        y: 0,
        width,
        height,
        zIndex: 0,
      };
      const placed = editCurrentSpread(state, (spread) =>
        placeItem(spread, balloon, { spreadX, spreadY, width, height }, action.drop)
      );
      if (placed === state) return state;
      return { ...placed, nextKey: state.nextKey + 1, selectedKey: key, editingKey: action.text === undefined ? key : null };
    }

    case "balloonEditStarted":
      return { ...state, selectedKey: action.key, editingKey: action.key };

    case "balloonTextChanged": {
      const edited = editCurrentSpread(state, (spread) =>
        locate(spread, action.key)?.item.text === action.text ? spread : updateItem(spread, action.key, { text: action.text })
      );
      return { ...edited, editingKey: null };
    }

    case "balloonTextPasted": {
      const edited = editCurrentSpread(state, (spread) => {
        const item = locate(spread, action.key)?.item;
        if (item?.type !== "BALLOON") return spread;
        return updateItem(spread, action.key, { text: pastedText(item.text ?? "", action.text) });
      });
      return edited === state ? state : { ...edited, selectedKey: action.key, editingKey: null };
    }

    case "balloonDirectionToggled":
      return editCurrentSpread(state, (spread) => {
        const item = locate(spread, action.key)?.item;
        if (item?.type !== "BALLOON") return spread;
        return updateItem(spread, action.key, {
          writingDirection: item.writingDirection === "HORIZONTAL" ? "VERTICAL" : "HORIZONTAL",
        });
      });
  }
}

// 貼る文を、吹き出しの今の文の後ろに足す。空なら、そのまま入れる
export function pastedText(current: string, added: string): string {
  return current === "" ? added : `${current}\n${added}`;
}
