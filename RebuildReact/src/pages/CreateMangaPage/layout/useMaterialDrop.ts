// 素材一覧から編集キャンバスへ、素材をドラッグして落とす（CreateManga.md 4.3）。
// 運んでいる間は入る先のコマ枠を光らせ、落とした位置が素材の真ん中になるように置く

import type Konva from "konva";
import type { DragEvent, RefObject } from "react";

import { initialImageSize } from "../editor/canvasConvert";
import type { Drop, Point, SpreadRect } from "../editor/frameEdits";

// 素材一覧からドラッグするときに渡すデータの種類
export const MATERIAL_DRAG_TYPE = "application/x-actorstory-material";

export type MaterialDragData = { materialId: number; naturalWidth: number; naturalHeight: number };

type MaterialDropOptions = {
  stageRef: RefObject<Konva.Stage | null>;
  // 指（マウス）の位置。見開きの左上から
  pointer: () => Point | null;
  // 入る先の枠を光らせる・消す。altKey は Option（Alt）を押しているか
  showTarget: (altKey: boolean) => void;
  clearTarget: () => void;
  onDropMaterial: (materialId: number, rect: SpreadRect, drop: Drop) => void;
};

export function useMaterialDrop({ stageRef, pointer, showTarget, clearTarget, onDropMaterial }: MaterialDropOptions) {
  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!event.dataTransfer.types.includes(MATERIAL_DRAG_TYPE)) return;
    // 素材一覧は「置く」と「移す」（素材画面）の両方を許すので、原稿では「置く」と示す
    event.dataTransfer.dropEffect = "copy";
    stageRef.current?.setPointersPositions(event.nativeEvent);
    showTarget(event.altKey);
  };

  const onDragLeave = (event: DragEvent<HTMLDivElement>) => {
    // 中の要素（キャンバス）へ移っただけのときも dragleave が来るので、外へ出たときだけ光を消す
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) clearTarget();
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    clearTarget();
    const raw = event.dataTransfer.getData(MATERIAL_DRAG_TYPE);
    const stage = stageRef.current;
    if (!raw || !stage) return;
    const data = JSON.parse(raw) as MaterialDragData;
    stage.setPointersPositions(event.nativeEvent);
    const at = pointer();
    if (!at) return;
    const { width, height } = initialImageSize(data.naturalWidth, data.naturalHeight);
    // 落とした位置が、素材の真ん中になるように置く
    onDropMaterial(
      data.materialId,
      { spreadX: at.x - width / 2, spreadY: at.y - height / 2, width, height },
      { ...at, outsideFrames: event.altKey }
    );
  };

  return { onDragOver, onDragLeave, onDrop };
}
