// フォルダのアイコンにする絵を選ぶ窓（Material.md 3章 No.6）。押した絵をアイコンにして閉じる

import { useState } from "react";

import Dialog from "../../components/Dialog/Dialog";
import Notice from "../../components/Notice/Notice";
import type { Folder } from "../../types/Folder";
import type { Material } from "../../types/Material";
import { folderCoverUrl } from "../../utils/folderCover";
import { resolveImageSrc } from "../../utils/imageSrc";
import { messageFor } from "../../utils/messages";

type FolderIconDialogProps = {
  folder: Folder;
  materials: Material[];
  // 選べたら解決し、失敗したら投げる
  onPick: (materialId: number) => Promise<void>;
  onClose: () => void;
};

function FolderIconDialog({ folder, materials, onPick, onClose }: FolderIconDialogProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const currentUrl = folderCoverUrl(folder, materials);

  const pick = async (materialId: number) => {
    setIsSaving(true);
    setFailed(false);
    try {
      await onPick(materialId);
      onClose();
    } catch {
      setFailed(true);
      setIsSaving(false);
    }
  };

  return (
    <Dialog title={messageFor("FOLDER_ICON_TITLE", { name: folder.name })} onClose={onClose}>
      <p>{messageFor("FOLDER_ICON_HINT")}</p>
      {failed && <Notice kind="error">{messageFor("FOLDER_ICON_FAILED")}</Notice>}
      <ul className="FolderIconDialog-grid">
        {materials.map((material) => {
          const isCurrent = material.url === currentUrl;
          return (
            <li key={material.id}>
              <button
                type="button"
                className={"FolderIconDialog-option" + (isCurrent ? " is-current" : "")}
                aria-pressed={isCurrent}
                disabled={isSaving}
                onClick={() => pick(material.id)}
              >
                <img src={resolveImageSrc(material.url)} alt={material.fileName} />
              </button>
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}

export default FolderIconDialog;
