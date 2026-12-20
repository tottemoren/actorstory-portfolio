// 素材画面（SCR-009。docs/02-screen-design/specifications/Material.md）。左のメニューの「イラスト」から開く。
// 漫画作成画面と同じ構図：原稿の欄にあたる場所にフォルダのカード、右に漫画作成画面と同じ素材の列（MaterialPalette）。
// 素材の削除・フォルダの間の移動、フォルダの作成・削除・アイコンの絵を選ぶのは、ここで行う

import "./MaterialPage.css";

import { useMemo, useState } from "react";

import * as folderApi from "../../api/folders";
import Dialog from "../../components/Dialog/Dialog";
import MainLayout from "../../components/layout/PageLayouts/MainLayout";
import Notice from "../../components/Notice/Notice";
import type { Folder } from "../../types/Folder";
import type { Material } from "../../types/Material";
import { folderCoverUrls } from "../../utils/folderCover";
import { messageFor } from "../../utils/messages";
import MaterialPalette from "../CreateMangaPage/layout/MaterialPalette";
import CreateFolderDialog from "./CreateFolderDialog";
import FolderGrid from "./FolderGrid";
import FolderIconDialog from "./FolderIconDialog";
import { matchesName } from "./materialSearch";
import { useMaterialPage } from "./useMaterialPage";

// 消す前に数える「この素材を置いている漫画の数」。null は数えている途中、"failed" は数えられなかった
type Usage = number | null | "failed";
// フォルダを消す前に数える「中の素材の数」と「それらを置いている漫画の数」
type FolderUsage = { materialCount: number; mangaCount: number } | null | "failed";

function MaterialPage() {
  const page = useMaterialPage();
  const [query, setQuery] = useState("");
  const [deletingMaterial, setDeletingMaterial] = useState<{ material: Material; usage: Usage } | null>(null);
  const [deletingFolder, setDeletingFolder] = useState<{ folder: Folder; usage: FolderUsage } | null>(null);
  const [iconFolder, setIconFolder] = useState<Folder | null>(null);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState<string | null>(null);

  const selectedFolder = page.folders.find((folder) => folder.id === page.selectedFolderId) ?? null;

  const counts = useMemo(() => {
    const result: Record<number, number> = {};
    for (const [folderId, materials] of Object.entries(page.materialsByFolder)) result[Number(folderId)] = materials.length;
    return result;
  }, [page.materialsByFolder]);

  const coverUrls = useMemo(
    () => folderCoverUrls(page.folders, page.materialsByFolder),
    [page.folders, page.materialsByFolder]
  );

  const folderNames = useMemo(
    () => Object.fromEntries(page.folders.map((folder) => [folder.id, folder.name])),
    [page.folders]
  );

  const allMaterials = useMemo(() => Object.values(page.materialsByFolder).flat(), [page.materialsByFolder]);

  const shownMaterials = useMemo(() => {
    if (query.trim() === "") {
      return selectedFolder ? page.materialsByFolder[selectedFolder.id] ?? [] : [];
    }
    return page.folders.flatMap((folder) =>
      (page.materialsByFolder[folder.id] ?? []).filter((material) => matchesName(material.fileName, query))
    );
  }, [query, selectedFolder, page.folders, page.materialsByFolder]);

  const startDeleteMaterial = (material: Material) => {
    setDeleteFailed(null);
    setDeletingMaterial({ material, usage: null });
    folderApi
      .getMaterialUsage(material.id)
      .then(({ mangaCount }) =>
        setDeletingMaterial((current) => (current?.material.id === material.id ? { material, usage: mangaCount } : current))
      )
      .catch(() =>
        setDeletingMaterial((current) => (current?.material.id === material.id ? { material, usage: "failed" } : current))
      );
  };

  const startDeleteFolder = (folder: Folder) => {
    setDeleteFailed(null);
    setDeletingFolder({ folder, usage: null });
    folderApi
      .getFolderUsage(folder.id)
      .then((usage) => setDeletingFolder((current) => (current?.folder.id === folder.id ? { folder, usage } : current)))
      .catch(() =>
        setDeletingFolder((current) => (current?.folder.id === folder.id ? { folder, usage: "failed" } : current))
      );
  };

  const runDelete = async (remove: () => Promise<void>, close: () => void, failedCode: string) => {
    setIsDeleting(true);
    setDeleteFailed(null);
    try {
      await remove();
      close();
    } catch {
      setDeleteFailed(failedCode);
    } finally {
      setIsDeleting(false);
    }
  };

  const materialUsageText = (usage: Usage): string => {
    if (usage === null) return messageFor("MATERIAL_DELETE_COUNTING");
    if (usage === "failed") return messageFor("MATERIAL_DELETE_USAGE_UNKNOWN");
    if (usage === 0) return messageFor("MATERIAL_DELETE_UNUSED");
    return messageFor("MATERIAL_DELETE_USED", { count: usage });
  };

  const folderUsageText = (usage: FolderUsage): string => {
    if (usage === null) return messageFor("FOLDER_DELETE_COUNTING");
    if (usage === "failed") return messageFor("FOLDER_DELETE_USAGE_UNKNOWN");
    if (usage.materialCount === 0) return messageFor("FOLDER_DELETE_EMPTY");
    return messageFor("FOLDER_DELETE_WITH_MATERIALS", usage);
  };

  return (
    <MainLayout showAdvertisement={false}>
      <div className="MaterialPage">
        <div className="MaterialPage-main">
          <h1 className="MaterialPage-title">{messageFor("MATERIAL_PAGE_TITLE")}</h1>

          {page.errorCode && (
            <Notice kind="error" onClose={page.clearError}>
              {messageFor(page.errorCode)}
            </Notice>
          )}

          {page.isLoading ? (
            <p className="MaterialPage-empty">{messageFor("LOADING")}</p>
          ) : (
            <FolderGrid
              folders={page.folders}
              coverUrls={coverUrls}
              counts={counts}
              selectedFolderId={page.selectedFolderId}
              onSelect={(folderId) => {
                page.selectFolder(folderId);
                setQuery("");
              }}
              onCreate={() => setIsCreatingFolder(true)}
              onPickIcon={setIconFolder}
              onDelete={startDeleteFolder}
              onDropMaterial={(materialId, folderId) => {
                const material = allMaterials.find((m) => m.id === materialId);
                if (material) page.moveMaterial(material, folderId);
              }}
            />
          )}
        </div>

        {!page.isLoading && (
          <MaterialPalette
            folder={selectedFolder}
            materials={shownMaterials}
            isUploading={page.isUploading}
            onUpload={(files) => {
              // 探している間に上げると、上げた絵が検索結果に出ず、消えたように見えるため、探す欄を空に戻す
              setQuery("");
              page.upload(files);
            }}
            search={{ query, onQueryChange: setQuery, folderNames }}
            menuOf={(material) => [
              { label: messageFor("DELETE"), danger: true, onSelect: () => startDeleteMaterial(material) },
            ]}
            hint={messageFor("MATERIAL_PAGE_DRAG_HINT")}
            pickFolderText={messageFor("MATERIAL_PAGE_PICK_FOLDER")}
          />
        )}
      </div>

      {deletingMaterial && (
        <Dialog
          title={messageFor("MATERIAL_DELETE_TITLE")}
          onClose={() => setDeletingMaterial(null)}
          actions={
            <>
              <button type="button" className="Dialog-button" onClick={() => setDeletingMaterial(null)}>
                {messageFor("CANCEL")}
              </button>
              <button
                type="button"
                className="Dialog-button is-danger"
                disabled={isDeleting || deletingMaterial.usage === null}
                onClick={() =>
                  runDelete(
                    () => page.removeMaterial(deletingMaterial.material),
                    () => setDeletingMaterial(null),
                    "MATERIAL_DELETE_FAILED"
                  )
                }
              >
                {messageFor("DELETE")}
              </button>
            </>
          }
        >
          <p>{messageFor("MATERIAL_DELETE_CONFIRM", { name: deletingMaterial.material.fileName })}</p>
          <p>{materialUsageText(deletingMaterial.usage)}</p>
          {deleteFailed && <Notice kind="error">{messageFor(deleteFailed)}</Notice>}
        </Dialog>
      )}

      {isCreatingFolder && (
        <CreateFolderDialog onCreate={page.createFolder} onClose={() => setIsCreatingFolder(false)} />
      )}

      {iconFolder && (
        <FolderIconDialog
          folder={page.folders.find((folder) => folder.id === iconFolder.id) ?? iconFolder}
          materials={page.materialsByFolder[iconFolder.id] ?? []}
          onPick={(materialId) => page.setIcon(iconFolder.id, materialId)}
          onClose={() => setIconFolder(null)}
        />
      )}

      {deletingFolder && (
        <Dialog
          title={messageFor("FOLDER_DELETE_TITLE")}
          onClose={() => setDeletingFolder(null)}
          actions={
            <>
              <button type="button" className="Dialog-button" onClick={() => setDeletingFolder(null)}>
                {messageFor("CANCEL")}
              </button>
              <button
                type="button"
                className="Dialog-button is-danger"
                disabled={isDeleting || deletingFolder.usage === null}
                onClick={() =>
                  runDelete(
                    () => page.removeFolder(deletingFolder.folder.id),
                    () => setDeletingFolder(null),
                    "FOLDER_DELETE_FAILED"
                  )
                }
              >
                {messageFor("DELETE")}
              </button>
            </>
          }
        >
          <p>{messageFor("FOLDER_DELETE_CONFIRM", { name: deletingFolder.folder.name })}</p>
          <p>{folderUsageText(deletingFolder.usage)}</p>
          {deleteFailed && <Notice kind="error">{messageFor(deleteFailed)}</Notice>}
        </Dialog>
      )}
    </MainLayout>
  );
}

export default MaterialPage;
