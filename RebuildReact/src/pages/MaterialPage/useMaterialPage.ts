// 素材画面のデータ（設計ルール P2：画面ごとに読み込む）。
// フォルダの一覧と、全フォルダの素材をまとめて読む（フォルダのアイコンの絵と、全フォルダから名前で探すため）

import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError } from "../../api/http";
import * as folderApi from "../../api/folders";
import type { Folder } from "../../types/Folder";
import type { Material } from "../../types/Material";
import { uploadMaterials } from "../../utils/uploadMaterials";

function codeOf(error: unknown, fallback: string): string {
  return error instanceof ApiError && error.code !== "REQUEST_FAILED" ? error.code : fallback;
}

export function useMaterialPage() {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [materialsByFolder, setMaterialsByFolder] = useState<Record<number, Material[]>>({});
  const [selectedFolderId, setSelectedFolderId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    folderApi
      .listFolders()
      .then(async (list) => {
        const entries = await Promise.all(
          list.map(async (folder) => [folder.id, await folderApi.listMaterials(folder.id)] as const)
        );
        if (!active) return;
        setFolders(list);
        setMaterialsByFolder(Object.fromEntries(entries));
        setSelectedFolderId((current) => current ?? list[0]?.id ?? null);
      })
      .catch(() => active && setErrorCode("FOLDER_LOAD_FAILED"))
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, []);

  // 作れたら null、作れなければ理由のコードを返す（作る窓の中に出すため）
  const createFolder = useCallback(async (name: string): Promise<string | null> => {
    try {
      const folder = await folderApi.createFolder(name);
      setFolders((current) => [...current, folder]);
      setMaterialsByFolder((current) => ({ ...current, [folder.id]: [] }));
      setSelectedFolderId(folder.id);
      return null;
    } catch (error) {
      return codeOf(error, "FOLDER_CREATE_FAILED");
    }
  }, []);

  // 何枚かまとめて選べる。1枚ずつ順に上げ、だめな物があれば、その理由を知らせて残りは続ける
  const upload = useCallback(
    async (files: File[]) => {
      if (selectedFolderId === null || files.length === 0) return;
      const folderId = selectedFolderId;
      setErrorCode(null);
      setIsUploading(true);
      try {
        await uploadMaterials(folderId, files, {
          // 上げている間にフォルダが消されたら、画面に戻さない
          onUploaded: (material) =>
            setMaterialsByFolder((current) =>
              folderId in current ? { ...current, [folderId]: [...current[folderId], material] } : current
            ),
          onProblem: setErrorCode,
        });
      } finally {
        setIsUploading(false);
      }
    },
    [selectedFolderId]
  );

  // 素材を別のフォルダへ移す（フォルダのカードへドラッグ）。移した先では ID の順に並べる（読み込んだときと同じ順）。
  // 元のフォルダのアイコンだったら、元のフォルダのアイコンは空に戻る（サーバーと同じ）
  // 移している途中の素材（続けて別のフォルダへ落とされても、2つ目は受け付けない。画面で2つのフォルダに出ないように）
  const movingIds = useRef(new Set<number>());
  const moveMaterial = useCallback(async (material: Material, folderId: number) => {
    if (material.folderId === folderId || movingIds.current.has(material.id)) return;
    movingIds.current.add(material.id);
    setErrorCode(null);
    try {
      const moved = await folderApi.moveMaterial(material.id, folderId);
      setMaterialsByFolder((current) => ({
        ...current,
        [material.folderId]: (current[material.folderId] ?? []).filter((m) => m.id !== material.id),
        [folderId]: [...(current[folderId] ?? []), moved].sort((a, b) => a.id - b.id),
      }));
      setFolders((current) =>
        current.map((folder) =>
          folder.id === material.folderId && folder.iconMaterialId === material.id ? { ...folder, iconMaterialId: null } : folder
        )
      );
    } catch (error) {
      setErrorCode(codeOf(error, "MATERIAL_MOVE_FAILED"));
    } finally {
      movingIds.current.delete(material.id);
    }
  }, []);

  // 消せたら画面から外す。失敗したら投げ直す（確認の窓に知らせを出すため）
  const removeMaterial = useCallback(async (material: Material) => {
    await folderApi.deleteMaterial(material.id);
    setMaterialsByFolder((current) => ({
      ...current,
      [material.folderId]: (current[material.folderId] ?? []).filter((m) => m.id !== material.id),
    }));
  }, []);

  // 選べたらフォルダを置き換える。失敗したら投げ直す（窓に知らせを出すため）
  const setIcon = useCallback(async (folderId: number, materialId: number) => {
    const updated = await folderApi.setFolderIcon(folderId, materialId);
    setFolders((current) => current.map((folder) => (folder.id === folderId ? updated : folder)));
  }, []);

  const removeFolder = useCallback(async (folderId: number) => {
    await folderApi.deleteFolder(folderId);
    const rest = folders.filter((folder) => folder.id !== folderId);
    setFolders(rest);
    setSelectedFolderId((selected) => (selected === folderId ? rest[0]?.id ?? null : selected));
    setMaterialsByFolder((current) => {
      const next = { ...current };
      delete next[folderId];
      return next;
    });
  }, [folders]);

  return {
    folders,
    materialsByFolder,
    selectedFolderId,
    selectFolder: setSelectedFolderId,
    isLoading,
    isUploading,
    errorCode,
    clearError: () => setErrorCode(null),
    createFolder,
    upload,
    removeMaterial,
    moveMaterial,
    removeFolder,
    setIcon,
  };
}
