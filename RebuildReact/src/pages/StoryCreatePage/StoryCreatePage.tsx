// ストーリー画面（SCR-005。docs/02-screen-design/specifications/StoryCreate.md）。
// 左の入力欄で、新しく作る・右の一覧から選んで直す。右の列は、自分のストーリーの一覧と、自分のアイデア帳（読むだけ）

import "./StoryCreatePage.css";

import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import Dialog from "../../components/Dialog/Dialog";
import MainLayout from "../../components/layout/PageLayouts/MainLayout";
import type { Story } from "../../types/Story";
import { messageFor } from "../../utils/messages";
import StoryDeleteDialog from "./StoryDeleteDialog";
import StoryForm from "./StoryForm";
import StoryReference from "./StoryReference";
import { useStoryPage } from "./useStoryPage";

// ホームの「編集」から来たときの URL（/StoryCreatePage?storyId=…）から、開くストーリーの id を読む
const OPEN_PARAM = "storyId";

function StoryCreatePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [openOnLoad] = useState(() => Number(searchParams.get(OPEN_PARAM)) || null);
  const page = useStoryPage(openOnLoad);
  // 読んだら URL から外す（あとで読み込み直したときに、ほかのストーリーを直していても元のものが開かないように）
  useEffect(() => {
    if (searchParams.has(OPEN_PARAM)) setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);
  const [deleting, setDeleting] = useState<Story | null>(null);
  // 保存していない変更があるときに、別のストーリーを開く・新しく作る前に確かめる
  const [pending, setPending] = useState<(() => void) | null>(null);

  const guard = (action: () => void) => {
    if (page.isDirty) setPending(() => action);
    else action();
  };

  return (
    <MainLayout showAdvertisement={false}>
      <div className="StoryCreatePage">
        <div className="StoryCreatePage-main">
          {page.isLoading ? (
            <p className="StoryCreatePage-empty">{messageFor("LOADING")}</p>
          ) : (
            <StoryForm
              draft={page.draft}
              isDirty={page.isDirty}
              isSaving={page.isSaving}
              titleMissing={page.titleMissing}
              errorCode={page.errorCode}
              savedNotice={page.savedNotice}
              onChange={page.update}
              onSave={page.save}
              onStartNew={() => guard(page.startNew)}
              onClearError={page.clearError}
            />
          )}
        </div>

        <StoryReference
          stories={page.stories}
          memos={page.memos}
          selectedStoryId={page.draft.id}
          disabled={page.isOpening || page.isSaving}
          onOpen={(story) => {
            if (story.id !== page.draft.id) guard(() => page.open(story));
          }}
          onDelete={setDeleting}
        />
      </div>

      {deleting && <StoryDeleteDialog story={deleting} onDelete={page.remove} onClose={() => setDeleting(null)} />}

      {pending && (
        <Dialog
          title={messageFor("STORY_DISCARD_TITLE")}
          onClose={() => setPending(null)}
          actions={
            <>
              <button type="button" className="Dialog-button" onClick={() => setPending(null)}>
                {messageFor("CANCEL")}
              </button>
              <button
                type="button"
                className="Dialog-button is-danger"
                onClick={() => {
                  pending();
                  setPending(null);
                }}
              >
                {messageFor("STORY_DISCARD")}
              </button>
            </>
          }
        >
          <p>{messageFor("STORY_DISCARD_CONFIRM")}</p>
        </Dialog>
      )}
    </MainLayout>
  );
}

export default StoryCreatePage;
