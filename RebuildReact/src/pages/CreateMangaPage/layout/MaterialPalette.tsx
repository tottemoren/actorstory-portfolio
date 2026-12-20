// 右の列：選んでいるフォルダの素材の一覧（CreateManga.md 3章 No.10、Material.md 3章 No.3）。
// 漫画作成画面と素材画面で同じ部品を使う。漫画作成画面では素材を原稿へ、素材画面ではフォルダのカードへドラッグする。
// 素材を消す「…」と名前で探す欄は、素材画面だけで出す（素材を消すと、置いたすべての漫画から配置も消えるため）

import "./MaterialPalette.css";

import { useRef } from "react";

import MoreMenu, { type MoreMenuItem } from "../../../components/MoreMenu/MoreMenu";
import type { Folder } from "../../../types/Folder";
import type { Material } from "../../../types/Material";
import { resolveImageSrc } from "../../../utils/imageSrc";
import { ACCEPTED_IMAGE_TYPES } from "../../../utils/imageUpload";
import { messageFor } from "../../../utils/messages";
import { MATERIAL_DRAG_TYPE, type MaterialDragData } from "./useMaterialDrop";

type MaterialPaletteProps = {
  folder: Folder | null;
  materials: Material[];
  isUploading: boolean;
  onUpload: (files: File[]) => void;
  // 素材画面だけ：名前で探す欄
  search?: {
    query: string;
    onQueryChange: (query: string) => void;
    // 探しているときに、素材がどのフォルダの物かを出すため
    folderNames: Record<number, string>;
  };
  // 素材画面だけ：素材ごとの「…」の中身
  menuOf?: (material: Material) => MoreMenuItem[];
  // 素材の一覧の上の説明（無ければ「原稿へドラッグ」）
  hint?: string;
  // フォルダを選んでいないときの説明（無ければ「上のフォルダを選ぶ」）
  pickFolderText?: string;
};

function MaterialPalette({ folder, materials, isUploading, onUpload, search, menuOf, hint, pickFolderText }: MaterialPaletteProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const query = search?.query.trim() ?? "";
  const isSearching = query !== "";

  const handleFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length > 0) onUpload(files);
  };

  const handleDragStart = (event: React.DragEvent<HTMLImageElement>, material: Material) => {
    const data: MaterialDragData = {
      materialId: material.id,
      naturalWidth: event.currentTarget.naturalWidth,
      naturalHeight: event.currentTarget.naturalHeight,
    };
    event.dataTransfer.setData(MATERIAL_DRAG_TYPE, JSON.stringify(data));
    // 原稿へは「置く」（コピー）、素材画面のフォルダへは「移す」
    event.dataTransfer.effectAllowed = "copyMove";
  };

  const title = isSearching ? messageFor("MATERIAL_SEARCH_RESULT", { query }) : folder?.name ?? messageFor("MATERIAL_TITLE");

  let empty: string | null = null;
  if (isSearching && materials.length === 0) empty = messageFor("MATERIAL_SEARCH_NONE");
  else if (!isSearching && folder === null) empty = pickFolderText ?? messageFor("MATERIAL_PICK_FOLDER");
  else if (!isSearching && materials.length === 0) empty = messageFor("MATERIAL_EMPTY");

  return (
    <aside className="MaterialPalette" aria-label={messageFor("MATERIAL_TITLE")}>
      {search && (
        <input
          type="search"
          className="MaterialPalette-search"
          aria-label={messageFor("MATERIAL_SEARCH")}
          placeholder={messageFor("MATERIAL_SEARCH")}
          value={search.query}
          onChange={(event) => search.onQueryChange(event.target.value)}
        />
      )}

      <div className="MaterialPalette-head">
        <h2 className="MaterialPalette-title">{title}</h2>
        {(isSearching || folder) && (
          <span className="MaterialPalette-count">{messageFor("MATERIAL_COUNT", { count: materials.length })}</span>
        )}
      </div>

      {folder !== null && (
        <div className="MaterialPalette-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES}
            multiple
            hidden
            data-testid="material-file-input"
            onChange={handleFiles}
          />
          <button
            type="button"
            className="MaterialPalette-upload"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
          >
            {isUploading ? messageFor("MATERIAL_UPLOADING") : messageFor("MATERIAL_UPLOAD")}
          </button>
        </div>
      )}

      {empty ? (
        <p className="MaterialPalette-empty">{empty}</p>
      ) : (
        <>
          <p className="MaterialPalette-hint">{hint ?? messageFor("MATERIAL_DRAG_HINT")}</p>
          <ul className="MaterialPalette-list">
            {materials.map((material) => (
              <li key={material.id} className="MaterialPalette-item">
                <img
                  className="MaterialPalette-image"
                  src={resolveImageSrc(material.url)}
                  alt={material.fileName}
                  title={material.fileName}
                  draggable="true"
                  onDragStart={(event) => handleDragStart(event, material)}
                />
                {search && (
                  <span className="MaterialPalette-name" title={material.fileName}>
                    {material.fileName}
                  </span>
                )}
                {isSearching && search && (
                  <span className="MaterialPalette-folder">{search.folderNames[material.folderId]}</span>
                )}
                {menuOf && (
                  <MoreMenu
                    className="MaterialPalette-more"
                    label={messageFor("MATERIAL_MORE", { name: material.fileName })}
                    items={menuOf(material)}
                  />
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </aside>
  );
}

export default MaterialPalette;
