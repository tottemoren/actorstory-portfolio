// 漫画一覧画面（SCR-008。docs/02-screen-design/specifications/MangaList.md）。
// ストーリー選択画面（/TopicChoice）を作り替えた。ストーリーを選ぶのは、始め方の窓で行う

import "./MangaListPage.css";

import { useState } from "react";
import { useNavigate } from "react-router-dom";

import Dialog from "../../components/Dialog/Dialog";
import MoreMenu from "../../components/MoreMenu/MoreMenu";
import MainLayout from "../../components/layout/PageLayouts/MainLayout";
import Notice from "../../components/Notice/Notice";
import type { MangaSummary } from "../../types/Manga";
import { formatDate } from "../../utils/formatDate";
import { messageFor } from "../../utils/messages";
import StartMangaDialog from "./StartMangaDialog";
import { useMangaList } from "./useMangaList";

function MangaListPage() {
  const navigate = useNavigate();
  const { mangas, isLoading, loadFailed, remove } = useMangaList();
  const [isStarting, setIsStarting] = useState(false);
  const [deleting, setDeleting] = useState<MangaSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);

  const confirmDelete = async () => {
    if (!deleting) {
      return;
    }
    setIsDeleting(true);
    setDeleteFailed(false);
    try {
      await remove(deleting.id);
      setDeleting(null);
    } catch {
      setDeleteFailed(true);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <MainLayout showAdvertisement={false}>
      <div className="MangaListPage">
        <h1 className="MangaListPage-title">{messageFor("MANGA_LIST_TITLE")}</h1>

        {loadFailed && <Notice kind="error">{messageFor("MANGA_LIST_LOAD_FAILED")}</Notice>}
        {deleteFailed && (
          <Notice kind="error" onClose={() => setDeleteFailed(false)}>
            {messageFor("MANGA_LIST_DELETE_FAILED")}
          </Notice>
        )}

        <ul className="MangaListPage-grid">
          <li>
            <button type="button" className="MangaListPage-card MangaListPage-new" onClick={() => setIsStarting(true)}>
              <span className="MangaListPage-new-plus" aria-hidden="true">＋</span>
              <span>{messageFor("MANGA_LIST_NEW")}</span>
            </button>
          </li>

          {mangas.map((manga) => (
            <li key={manga.id} className="MangaListPage-item">
              <button
                type="button"
                className="MangaListPage-card"
                onClick={() => navigate(`/CreateMangaPage?mangaId=${manga.id}`)}
              >
                <span className="MangaListPage-card-title">{manga.title}</span>
                <span className="MangaListPage-card-date">
                  {messageFor("MANGA_LIST_UPDATED")} {formatDate(manga.updatedAt)}
                </span>
              </button>
              {/* 削除は「…」のメニューの中に置き、押し間違えで確認の画面まで進まないようにする。
                  漫画を開くボタンの外に置く（押しても漫画は開かない） */}
              <MoreMenu
                className="MangaListPage-more"
                label={messageFor("MANGA_LIST_MORE", { title: manga.title })}
                items={[{ label: messageFor("DELETE"), danger: true, onSelect: () => setDeleting(manga) }]}
              />
            </li>
          ))}
        </ul>

        {isLoading && <p className="MangaListPage-loading">{messageFor("LOADING")}</p>}
      </div>

      {isStarting && <StartMangaDialog onClose={() => setIsStarting(false)} />}

      {deleting && (
        <Dialog
          title={messageFor("MANGA_LIST_DELETE_TITLE")}
          onClose={() => setDeleting(null)}
          actions={
            <>
              <button type="button" className="Dialog-button" onClick={() => setDeleting(null)}>
                {messageFor("CANCEL")}
              </button>
              <button type="button" className="Dialog-button is-danger" disabled={isDeleting} onClick={confirmDelete}>
                {messageFor("DELETE")}
              </button>
            </>
          }
        >
          <p>{messageFor("MANGA_LIST_DELETE_CONFIRM", { title: deleting.title })}</p>
        </Dialog>
      )}
    </MainLayout>
  );
}

export default MangaListPage;
