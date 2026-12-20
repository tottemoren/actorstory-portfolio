import type { Folder } from "../types/Folder";
import type { Material } from "../types/Material";
import { ApiError, getItems, getJson, sendDelete, sendForm, sendJson } from "./http";

export function listFolders(): Promise<Folder[]> {
  return getItems<Folder>("/api/folders");
}

export function createFolder(name: string): Promise<Folder> {
  return sendJson<Folder>("POST", "/api/folders", { name });
}

// フォルダのアイコンにする絵を選ぶ（フォルダの中の素材だけ）
export function setFolderIcon(id: number, materialId: number): Promise<Folder> {
  return sendJson<Folder>("PUT", `/api/folders/${id}/icon`, { materialId });
}

// フォルダの中の素材の数と、それらを置いている漫画の数（消す前の確認に出す）
export function getFolderUsage(id: number): Promise<{ materialCount: number; mangaCount: number }> {
  return getJson<{ materialCount: number; mangaCount: number }>(`/api/folders/${id}/usage`);
}

// 中の素材ごと消す。素材を置いた漫画からは、その配置だけが消える
export function deleteFolder(id: number): Promise<void> {
  return sendDelete(`/api/folders/${id}`);
}

export function listMaterials(folderId: number): Promise<Material[]> {
  return getItems<Material>(`/api/folders/${folderId}/materials`);
}

export async function uploadMaterial(folderId: number, file: File): Promise<Material> {
  const form = new FormData();
  form.append("file", file);
  try {
    return await sendForm<Material>(`/api/folders/${folderId}/materials`, form);
  } catch (error) {
    // 理由の分からない失敗（CloudFront の HTML の返事・通信の失敗）は、画像の上げ直しを促す知らせにまとめる
    if (error instanceof ApiError && (error.code === "REQUEST_FAILED" || error.code === "NETWORK_ERROR")) {
      throw new ApiError("UPLOAD_FAILED", error.status);
    }
    throw error;
  }
}


// この素材を置いている漫画の数（消す前の確認に出す。設計ルール M5）
// 素材を本人の別のフォルダへ移す（画像の住所は変わらない。漫画に置いた配置もそのまま）
export function moveMaterial(id: number, folderId: number): Promise<Material> {
  return sendJson<Material>("PUT", `/api/materials/${id}/folder`, { folderId });
}

export function getMaterialUsage(id: number): Promise<{ mangaCount: number }> {
  return getJson<{ mangaCount: number }>(`/api/materials/${id}/usage`);
}

export function deleteMaterial(id: number): Promise<void> {
  return sendDelete(`/api/materials/${id}`);
}
