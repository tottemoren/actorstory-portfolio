// ヘッダーの素材フォルダ帯（CreateManga.md 3章 No.3）。フォルダを作るのは素材画面（左のメニューの「イラスト」）で行う

import "./FolderStrip.css";

import type { Folder } from "../../../types/Folder";
import { resolveImageSrc } from "../../../utils/imageSrc";
import { messageFor } from "../../../utils/messages";

type FolderStripProps = {
  folders: Folder[];
  // フォルダID → 表紙にする素材の住所（素材が無いフォルダは含まれない）
  coverUrls: Record<number, string>;
  selectedFolderId: number | null;
  onSelect: (folderId: number) => void;
};

function FolderStrip({ folders, coverUrls, selectedFolderId, onSelect }: FolderStripProps) {
  return (
    <div className="FolderStrip-row">
      {folders.length === 0 && <p className="FolderStrip-empty">{messageFor("FOLDER_NONE")}</p>}

      <ul className="FolderStrip" aria-label={messageFor("FOLDER_LABEL")}>
        {folders.map((folder) => {
          const isSelected = folder.id === selectedFolderId;
          const coverUrl = coverUrls[folder.id];

          return (
            <li key={folder.id}>
              <button
                type="button"
                className={"FolderStrip-item" + (isSelected ? " is-active" : "")}
                aria-pressed={isSelected}
                onClick={() => onSelect(folder.id)}
              >
                <span className="FolderStrip-cover">
                  {coverUrl ? (
                    <img src={resolveImageSrc(coverUrl)} alt="" />
                  ) : (
                    <svg className="FolderStrip-cover-icon" viewBox="0 0 24 24" aria-hidden="true" data-testid="folder-cover-icon">
                      <path d="M3.5 6.5h6l2 2h9v10h-17z" />
                    </svg>
                  )}
                </span>
                <span className="FolderStrip-name">{folder.name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default FolderStrip;
