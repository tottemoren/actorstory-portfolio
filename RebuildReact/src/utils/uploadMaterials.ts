// 素材の画像をまとめて上げる（素材画面と漫画作成画面の「＋ 追加」で共通）。
// 1枚ずつ順に上げ、だめな物があれば、その理由を知らせて残りは続ける

import { ApiError } from "../api/http";
import * as folderApi from "../api/folders";
import type { Material } from "../types/Material";
import { imageFileProblem } from "./imageUpload";

type UploadCallbacks = {
  onUploaded: (material: Material) => void;
  // 上げられなかった理由（messages.ts のコード）
  onProblem: (code: string) => void;
};

export async function uploadMaterials(folderId: number, files: File[], { onUploaded, onProblem }: UploadCallbacks) {
  for (const file of files) {
    const problem = imageFileProblem(file);
    if (problem) {
      onProblem(problem);
      continue;
    }
    try {
      onUploaded(await folderApi.uploadMaterial(folderId, file));
    } catch (error) {
      onProblem(error instanceof ApiError && error.code !== "REQUEST_FAILED" ? error.code : "UPLOAD_FAILED");
    }
  }
}
