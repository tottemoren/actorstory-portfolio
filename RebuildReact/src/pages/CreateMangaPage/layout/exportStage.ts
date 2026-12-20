// 編集キャンバスを、画面だけの印（選んだ物の持ち手・ページの境目の点線など）を隠して、PNG に撮る。
// 撮る一瞬だけ隠して、すぐ元に戻す（画面には出ない）

import type Konva from "konva";

import { PAGE_HEIGHT, SPREAD_WIDTH } from "../editor/canvasConvert";
import { EXPORT_PIXELS_PER_UNIT } from "../editor/exportFile";

// 画面だけに出す物の目印。書き出しには入れない
export const UI_ONLY = "ui-only";
// 絵をまだ読み込んでいる素材の目印（灰色の四角）
export const IMAGE_LOADING = "image-loading";

// Konva は画像の大きさを切り捨てで決めるので、倍率の計算の誤差で 4000 が 3999 になることがある。
// 少しだけ（仮の原稿用紙の 0.25 = 書き出しの 0.5px）広く撮って、切り捨てても決まった大きさになるようにする
const ROUNDING_SLACK = 0.25;

export type ExportErrorCode = "EDITOR_EXPORT_NOT_READY" | "EDITOR_EXPORT_FAILED";

export class ExportError extends Error {
  readonly code: ExportErrorCode;
  constructor(code: ExportErrorCode) {
    super(code);
    this.code = code;
  }
}

// scale は、画面に描いている倍率（仮の原稿用紙の 1 が、画面の何 px か）
export async function exportStage(stage: Konva.Stage, scale: number): Promise<Blob> {
  // 灰色の四角のまま書き出すと、出来上がりを見るまで気づかないので、撮らずに知らせる（読み込み中、または読み込めなかった絵）
  if (stage.find(`.${IMAGE_LOADING}`).length > 0) throw new ExportError("EDITOR_EXPORT_NOT_READY");

  // 印を隠すのは、絵を写し取る（同期の）間だけ。PNG にする（非同期の）間は、画面に印を戻しておく
  const hidden = stage.find(`.${UI_ONLY}`).filter((node) => node.visible());
  hidden.forEach((node) => node.hide());
  let canvas: HTMLCanvasElement;
  try {
    canvas = stage.toCanvas({
      x: 0,
      y: 0,
      width: (SPREAD_WIDTH + ROUNDING_SLACK) * scale,
      height: (PAGE_HEIGHT + ROUNDING_SLACK) * scale,
      pixelRatio: EXPORT_PIXELS_PER_UNIT / scale,
    });
  } catch {
    throw new ExportError("EDITOR_EXPORT_FAILED");
  } finally {
    hidden.forEach((node) => node.show());
  }

  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new ExportError("EDITOR_EXPORT_FAILED"))), "image/png");
    } catch {
      // 別の住所から、読み込みの許可なしに来た絵が混ざっていると、ブラウザが書き出しを断る（SecurityError）
      reject(new ExportError("EDITOR_EXPORT_FAILED"));
    }
  });
}
