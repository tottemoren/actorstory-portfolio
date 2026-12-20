// アイデア帳の画面（SCR-004。docs/02-screen-design/specifications/Memo.md）。
// 右の一覧から真ん中へドラッグ（または押す）して開き、同時に3つまで並べて書ける。欄ごとに書き方（横／縦）と保存がある

import "./MemoPage.css";

import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import Dialog from "../../components/Dialog/Dialog";
import MainLayout from "../../components/layout/PageLayouts/MainLayout";
import Notice from "../../components/Notice/Notice";
import type { Memo } from "../../types/Memo";
import { messageFor } from "../../utils/messages";
import MemoColumn from "./MemoColumn";
import MemoDeleteDialog from "./MemoDeleteDialog";
import MemoList from "./MemoList";
import MemoThemeDialog from "./MemoThemeDialog";
import { isDirty, MEMO_DRAG_TYPE, type MemoSlot } from "./memoSlot";
import { useMemoPage } from "./useMemoPage";

// 保存していない変更がある欄を、閉じる・入れ替える前に確かめる
type PendingDiscard = { kind: "close" | "replace"; slot: MemoSlot; run: () => void };

// ホームの「編集」から来たときの URL（/MemoPage?memoId=…）から、開くアイデア帳の id を読む
const OPEN_PARAM = "memoId";

function MemoPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [openOnLoad] = useState(() => Number(searchParams.get(OPEN_PARAM)) || null);
  const page = useMemoPage(openOnLoad);
  // 読んだら URL から外す（あとで読み込み直したときに、閉じた欄がまた開かないように）
  useEffect(() => {
    if (searchParams.has(OPEN_PARAM)) setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);
  const [pending, setPending] = useState<PendingDiscard | null>(null);
  const [deleting, setDeleting] = useState<Memo | null>(null);
  const [isOverEmpty, setIsOverEmpty] = useState(false);
  const [managingThemes, setManagingThemes] = useState(false);

  const openIds = new Set(page.slots.flatMap((slot) => (slot.id === null ? [] : [slot.id])));
  const freeColumns = Math.max(page.maxSlots - page.slots.length, 0);
  const memoOf = (id: number) => page.memos.find((memo) => memo.id === id);
  const nameOf = (slot: MemoSlot) => slot.title.trim() || messageFor("MEMO_UNTITLED");

  const guard = (kind: PendingDiscard["kind"], slot: MemoSlot, run: () => void) => {
    if (isDirty(slot)) setPending({ kind, slot, run });
    else run();
  };

  const dropOnColumn = (slot: MemoSlot, memoId: number) => {
    const memo = memoOf(memoId);
    if (!memo) return;
    // すでに開いているものは、2つ目を開かずにその欄を光らせる
    if (openIds.has(memo.id)) page.open(memo);
    else guard("replace", slot, () => page.open(memo, slot.key));
  };

  return (
    <MainLayout showAdvertisement={false}>
      <div className="MemoPage">
        <div className="MemoPage-main">
          <div className="MemoPage-head">
            <h1 className="MemoPage-heading">{messageFor("MEMO_HEADING")}</h1>
            <span className="MemoPage-limit">{messageFor("MEMO_LIMIT_HINT", { count: page.maxSlots })}</span>
          </div>
          {page.loadFailed && <Notice kind="error">{messageFor("MEMO_LOAD_FAILED")}</Notice>}
          {page.openFailed && (
            <Notice kind="error" onClose={page.clearOpenFailed}>
              {messageFor("NOT_FOUND")}
            </Notice>
          )}
          {page.isFull && (
            <Notice kind="info" onClose={page.clearFull}>
              {messageFor("MEMO_FULL", { count: page.maxSlots })}
            </Notice>
          )}

          <div className="MemoPage-columns" style={{ gridTemplateColumns: `repeat(${page.maxSlots}, minmax(0, 1fr))` }}>
            {page.slots.map((slot) => (
              <MemoColumn
                key={slot.key}
                slot={slot}
                themes={page.themes}
                savedTheme={slot.id === null ? null : memoOf(slot.id)?.theme}
                isFlashing={page.flashKey === slot.key}
                onChange={(fields) => page.update(slot.key, fields)}
                onSave={() => page.save(slot.key)}
                onClose={() => guard("close", slot, () => page.close(slot.key))}
                onDropMemo={(memoId) => dropOnColumn(slot, memoId)}
                onManageThemes={() => setManagingThemes(true)}
              />
            ))}
            {freeColumns > 0 && (
              <div
                className={"MemoPage-empty" + (isOverEmpty ? " is-over" : "")}
                style={{ gridColumn: `span ${freeColumns}` }}
                onDragOver={(event) => {
                  if (!event.dataTransfer.types.includes(MEMO_DRAG_TYPE)) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  setIsOverEmpty(true);
                }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsOverEmpty(false);
                }}
                onDrop={(event) => {
                  setIsOverEmpty(false);
                  const memo = memoOf(Number(event.dataTransfer.getData(MEMO_DRAG_TYPE)));
                  if (!memo) return;
                  event.preventDefault();
                  page.open(memo);
                }}
              >
                <button type="button" className="MemoPage-new" onClick={page.addNew}>
                  {messageFor("MEMO_NEW")}
                </button>
                <p className="MemoPage-drop-hint">{messageFor("MEMO_DROP_HINT")}</p>
              </div>
            )}
          </div>
        </div>

        {!page.isLoading && (
          <MemoList memos={page.memos} openIds={openIds} onOpen={(memo) => page.open(memo)} onDelete={setDeleting} />
        )}
      </div>

      {deleting && <MemoDeleteDialog memo={deleting} onDelete={page.remove} onClose={() => setDeleting(null)} />}

      {managingThemes && (
        <MemoThemeDialog
          onChange={page.applyThemes}
          onRemoved={page.themeRemoved}
          onClose={() => setManagingThemes(false)}
        />
      )}

      {pending && (
        <Dialog
          title={messageFor("MEMO_CLOSE_TITLE")}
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
                  pending.run();
                  setPending(null);
                }}
              >
                {messageFor(pending.kind === "close" ? "MEMO_CLOSE_DISCARD" : "MEMO_REPLACE_DISCARD")}
              </button>
            </>
          }
        >
          <p>
            {messageFor(pending.kind === "close" ? "MEMO_CLOSE_CONFIRM" : "MEMO_REPLACE_CONFIRM", {
              title: nameOf(pending.slot),
            })}
          </p>
        </Dialog>
      )}
    </MainLayout>
  );
}

export default MemoPage;
