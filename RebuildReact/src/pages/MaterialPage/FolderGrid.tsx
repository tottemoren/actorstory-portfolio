// 素材画面の左の欄：フォルダのカードの一覧（Material.md 3章 No.2）。漫画作成画面の原稿の欄にあたる場所。
// 左上の「新しいフォルダを作る」の枠と、フォルダのカード（漫画一覧のカードの並べ方）。
// カードを押すと右の列の素材が切り替わり、右の列の素材をカードへドラッグすると、そのフォルダへ移す

import { useState } from "react";

import MoreMenu from "../../components/MoreMenu/MoreMenu";
import type { Folder } from "../../types/Folder";
import { resolveImageSrc } from "../../utils/imageSrc";
import { messageFor } from "../../utils/messages";
import { MATERIAL_DRAG_TYPE, type MaterialDragData } from "../CreateMangaPage/layout/useMaterialDrop";

type FolderGridProps = {
  folders: Folder[];
  // フォルダID → アイコンにする絵の住所（素材が無いフォルダは含まれない）
  coverUrls: Record<number, string>;
  counts: Record<number, number>;
  selectedFolderId: number | null;
  onSelect: (folderId: number) => void;
  onCreate: () => void;
  onPickIcon: (folder: Folder) => void;
  onDelete: (folder: Folder) => void;
  onDropMaterial: (materialId: number, folderId: number) => void;
};

function FolderGrid({
  folders,
  coverUrls,
  counts,
  selectedFolderId,
  onSelect,
  onCreate,
  onPickIcon,
  onDelete,
  onDropMaterial,
}: FolderGridProps) {
  // 素材を運んでいる間、その下にあるカード（移す先）を光らせる
  const [dropTargetId, setDropTargetId] = useState<number | null>(null);

  const handleDragOver = (event: React.DragEvent, folderId: number) => {
    if (!event.dataTransfer.types.includes(MATERIAL_DRAG_TYPE)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setDropTargetId(folderId);
  };

  const handleDrop = (event: React.DragEvent, folderId: number) => {
    setDropTargetId(null);
    const raw = event.dataTransfer.getData(MATERIAL_DRAG_TYPE);
    if (!raw) return;
    event.preventDefault();
    try {
      const data = JSON.parse(raw) as MaterialDragData;
      onDropMaterial(data.materialId, folderId);
    } catch {
      // 別のアプリから運ばれた、読めないデータは無視する
    }
  };

  return (
    <section className="MaterialPage-folders" aria-label={messageFor("FOLDER_LABEL")}>
      <ul className="MaterialPage-folder-grid">
        <li>
          <button type="button" className="MaterialPage-folder-card MaterialPage-new" onClick={onCreate}>
            <span className="MaterialPage-new-plus" aria-hidden="true">＋</span>
            <span>{messageFor("FOLDER_NEW")}</span>
          </button>
        </li>

        {folders.map((folder) => {
          const isSelected = folder.id === selectedFolderId;
          const coverUrl = coverUrls[folder.id];
          const count = counts[folder.id] ?? 0;
          const className =
            "MaterialPage-folder-item" +
            (isSelected ? " is-active" : "") +
            (dropTargetId === folder.id ? " is-drop-target" : "");
          return (
            <li
              key={folder.id}
              className={className}
              onDragOver={(event) => handleDragOver(event, folder.id)}
              onDragLeave={(event) => {
                // カードの中の絵やボタンへ移っただけのときも dragleave が来るので、外へ出たときだけ光を消す
                if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
                setDropTargetId((current) => (current === folder.id ? null : current));
              }}
              onDrop={(event) => handleDrop(event, folder.id)}
              data-testid={`folder-card-${folder.id}`}
            >
              <button
                type="button"
                className="MaterialPage-folder-card"
                aria-pressed={isSelected}
                onClick={() => onSelect(folder.id)}
              >
                <span className="MaterialPage-folder-cover">
                  {coverUrl ? (
                    <img src={resolveImageSrc(coverUrl)} alt="" />
                  ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true" data-testid="folder-cover-icon">
                      <path d="M3.5 6.5h6l2 2h9v10h-17z" />
                    </svg>
                  )}
                </span>
                <span className="MaterialPage-folder-name">{folder.name}</span>
                <span className="MaterialPage-folder-count">{messageFor("MATERIAL_COUNT", { count })}</span>
              </button>
              <MoreMenu
                className="MaterialPage-more"
                label={messageFor("FOLDER_MORE", { name: folder.name })}
                items={[
                  {
                    label: messageFor("FOLDER_PICK_ICON"),
                    onSelect: () => onPickIcon(folder),
                    disabled: count === 0,
                    title: count === 0 ? messageFor("FOLDER_PICK_ICON_EMPTY") : undefined,
                  },
                  { label: messageFor("DELETE"), danger: true, onSelect: () => onDelete(folder) },
                ]}
              />
            </li>
          );
        })}
      </ul>

      {folders.length === 0 && <p className="MaterialPage-empty">{messageFor("MATERIAL_PAGE_NO_FOLDER")}</p>}
    </section>
  );
}

export default FolderGrid;
