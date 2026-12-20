// 漫画作成画面の素材フォルダと素材。画像の追加は、ここでも素材画面でもできる（右の列の「＋ 追加」）。
// フォルダを作る・素材やフォルダを消すのは、素材画面（左のメニューの「イラスト」。Material.md）で行う
// （素材を消すと、置いたすべての漫画から配置も消えるため、作業中に押せる場所には置かない）

import { useCallback, useEffect, useRef, useState } from "react";

import * as folderApi from "../../../api/folders";
import type { Folder } from "../../../types/Folder";
import type { Material } from "../../../types/Material";
import { uploadMaterials } from "../../../utils/uploadMaterials";

export function useMaterialLibrary() {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [materialsByFolder, setMaterialsByFolder] = useState<Record<number, Material[]>>({});
  const [selectedFolderId, setSelectedFolderId] = useState<number | null>(null);
  // 全フォルダの素材を読み終えたか。読み終えるまでは「無い素材」を判定しない（置いた素材を誤って外さないため）
  const [isLoaded, setIsLoaded] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  // 上げている間に読み直しが返ってくると、上げたばかりの素材が一覧から消えることがあるので、その読み直しは捨てる
  const uploadingRef = useRef(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  // フォルダ帯の表紙に1枚目の素材を使い、置いた素材の絵も出すため、全フォルダの素材をまとめて読む。
  // 別のタブの素材画面で素材を消すことがあるので、このタブに戻ってきたときにも読み直す
  // （読み直した一覧で、消された素材を書きかけから外す。外さないと保存が 404 で失敗し続ける）
  useEffect(() => {
    let active = true;
    let request = 0;
    const load = () => {
      const current = ++request;
      folderApi
        .listFolders()
        .then(async (list) => {
          const entries = await Promise.all(
            list.map(async (folder) => [folder.id, await folderApi.listMaterials(folder.id)] as const)
          );
          if (!active || current !== request || uploadingRef.current) return;
          setFolders(list);
          setMaterialsByFolder(Object.fromEntries(entries));
          setSelectedFolderId((selected) =>
            selected !== null && list.some((folder) => folder.id === selected) ? selected : list[0]?.id ?? null
          );
          setIsLoaded(true);
        })
        .catch(() => active && current === request && setErrorCode("FOLDER_LOAD_FAILED"));
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const upload = useCallback(
    async (files: File[]) => {
      if (selectedFolderId === null) return;
      const folderId = selectedFolderId;
      setErrorCode(null);
      setIsUploading(true);
      uploadingRef.current = true;
      try {
        await uploadMaterials(folderId, files, {
          onUploaded: (material) =>
            setMaterialsByFolder((current) => ({ ...current, [folderId]: [...(current[folderId] ?? []), material] })),
          onProblem: setErrorCode,
        });
      } finally {
        uploadingRef.current = false;
        setIsUploading(false);
      }
    },
    [selectedFolderId]
  );

  return {
    folders,
    materialsByFolder,
    selectedFolderId,
    selectFolder: setSelectedFolderId,
    isLoaded,
    isUploading,
    upload,
    errorCode,
    clearError: () => setErrorCode(null),
  };
}
