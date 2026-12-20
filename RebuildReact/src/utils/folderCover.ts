// フォルダのアイコンにする絵の住所を決める（REQ-009）。
// 選んだ絵があればそれ、無ければ（または、もうフォルダに無ければ）最初の素材。素材が無ければ null

import type { Folder } from "../types/Folder";
import type { Material } from "../types/Material";

export function folderCoverUrl(folder: Folder, materials: Material[]): string | null {
  const chosen = materials.find((material) => material.id === folder.iconMaterialId);
  return (chosen ?? materials[0])?.url ?? null;
}

// フォルダID → アイコンの住所（素材が無いフォルダは含めない）
export function folderCoverUrls(folders: Folder[], materialsByFolder: Record<number, Material[]>): Record<number, string> {
  const covers: Record<number, string> = {};
  for (const folder of folders) {
    const url = folderCoverUrl(folder, materialsByFolder[folder.id] ?? []);
    if (url) covers[folder.id] = url;
  }
  return covers;
}
