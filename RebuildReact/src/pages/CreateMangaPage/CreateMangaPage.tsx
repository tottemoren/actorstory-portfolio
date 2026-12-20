// 漫画作成画面（CreateManga.md）。漫画を1つ開き、見開きに素材を置いて保存する。
// 作品の中身は reducer（mangaEditorReducer）、サーバーとのやりとりは hook にまとめ、この画面は並べるだけにする（設計ルール P2・P3）

import "./CreateMangaPage.css";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import Dialog from "../../components/Dialog/Dialog";
import MainLayout from "../../components/layout/PageLayouts/MainLayout";
import Notice from "../../components/Notice/Notice";
import useLoginUser from "../../hooks/useLoginUser";
import type { BoardItemRef } from "../../types/Board";
import type { MangaStoryRef } from "../../types/Manga";
import { folderCoverUrls } from "../../utils/folderCover";
import { messageFor } from "../../utils/messages";
import { NEW_BALLOON_SIZE } from "./editor/balloonText";
import { PAGE_HEIGHT, PAGE_WIDTH } from "./editor/canvasConvert";
import { spreadName } from "./editor/spreadName";
import { type StackMove, canMove } from "./editor/stacking";
import { DEFAULT_FRAME_GAPS, type FrameGaps, locate, needsBaseFrames } from "./editor/frameEdits";
import { dirtySpreads } from "./editor/mangaEditorReducer";
import { withoutMissingMaterials } from "./editor/missingMaterials";
import { useMangaEditor } from "./editor/useMangaEditor";
import { useMaterialLibrary } from "./editor/useMaterialLibrary";
import { useSpreadExport } from "./editor/useSpreadExport";
import BoardSection from "./board/BoardSection";
import { usePasteFromBoard } from "./board/usePasteFromBoard";
import { boardCardId } from "./board/boardItems";
import { useBoard } from "./board/useBoard";
import EditorHeader from "./layout/EditorHeader";
import FolderStrip from "./layout/FolderStrip";
import MaterialPalette from "./layout/MaterialPalette";
import PasteBar from "./layout/PasteBar";
import SpreadCanvas from "./layout/SpreadCanvas";
import SpreadList from "./layout/SpreadList";
import SplitOptions from "./layout/SplitOptions";
import {
  BackIcon,
  BackwardIcon,
  BalloonIcon,
  BaseFrameIcon,
  DeleteIcon,
  ForwardIcon,
  FrontIcon,
  ReleaseIcon,
  SplitIcon,
  UndoIcon,
  WritingDirectionIcon,
} from "./layout/ToolIcons";
import ToolRail from "./layout/ToolRail";

type Confirm = { title: string; body: string; onConfirm: () => void };

// 編集アイコンの列の幅（ToolRail.css の .ToolRail の width と同じ）。紙の左右にこれより広い余白を取り、列にかぶらないようにする
const TOOL_RAIL_WIDTH = 44;

function numberParam(value: string | null): number | null {
  const parsed = value ? Number(value) : NaN;
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

// 入力欄で文字を打っているときと、窓（白紙ボードの窓など）を開いているときは、Delete や ⌘Z を画面の操作にしない
function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) ||
      target.closest('[role="dialog"]') !== null)
  );
}

export default function CreateMangaPage() {
  const [searchParams] = useSearchParams();
  const mangaId = numberParam(searchParams.get("mangaId"));
  const storyId = numberParam(searchParams.get("storyId"));
  const loginUser = useLoginUser();
  // 開いたときの利用者で固定する。ログインの期限が切れると利用者の情報が消えるが、その後に読み直したり、
  // 書きかけを「誰のものでもない」名前で退避したりしないように
  const [userId] = useState(loginUser.id);

  const editor = useMangaEditor(userId, mangaId, storyId);
  const library = useMaterialLibrary();
  const { state, dispatch } = editor;

  // ヘッダーのストーリー欄から跳んだ先のカード（少しの間、枠を光らせる）
  const [highlighted, setHighlighted] = useState<BoardItemRef | null>(null);
  const highlightTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(highlightTimer.current), []);

  const onBoardStoriesChanged = useCallback(
    (stories: MangaStoryRef[]) => dispatch({ type: "boardStoriesChanged", stories }),
    [dispatch]
  );
  const board = useBoard(state.boardId, onBoardStoriesChanged);

  const jumpToStory = (story: MangaStoryRef) => {
    const ref: BoardItemRef = { type: "STORY", id: story.id };
    document.getElementById(boardCardId(ref))?.scrollIntoView({ behavior: "smooth", block: "start", inline: "nearest" });
    setHighlighted(ref);
    window.clearTimeout(highlightTimer.current);
    highlightTimer.current = window.setTimeout(() => setHighlighted(null), 1500);
  };
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  // 区切るモードと、区切るときの隙間の太さ（設計ルール M16）
  const [splitMode, setSplitMode] = useState(false);
  const [gaps, setGaps] = useState<FrameGaps>(DEFAULT_FRAME_GAPS);
  // 白紙ボードから選んだ、吹き出しに貼る文。選んでいる間は、原稿を押すと貼る（貼るモード）。選んだら区切るモードはやめる
  const pasting = usePasteFromBoard(dispatch, () => setSplitMode(false));
  const { picked, cancel: cancelPaste } = pasting;

  const currentSpread = state.spreads.find((spread) => spread.id === state.currentSpreadId) ?? null;
  const exporter = useSpreadExport(state.title, state.spreads.findIndex((spread) => spread.id === state.currentSpreadId));
  const hasFrames = currentSpread?.pages.some((page) => page.items.some((item) => item.type === "FRAME")) ?? false;
  const selected = currentSpread && state.selectedKey ? locate(currentSpread, state.selectedKey) : null;
  const selectedInFrame = selected?.frame != null;
  const selectedBalloonKey = selected?.item.type === "BALLOON" ? selected.item.key : null;
  const unsavedSpreadIds = dirtySpreads(state).map((spread) => spread.id);
  const canRestack = (move: StackMove) => currentSpread !== null && canMove(currentSpread, state.selectedKey, move);

  // 置いた素材の絵を出すため、素材ID → 住所の表を作る
  const materialUrls = useMemo(() => {
    const urls: Record<number, string> = {};
    for (const materials of Object.values(library.materialsByFolder)) {
      for (const material of materials) urls[material.id] = material.url;
    }
    return urls;
  }, [library.materialsByFolder]);

  const coverUrls = useMemo(
    () => folderCoverUrls(library.folders, library.materialsByFolder),
    [library.folders, library.materialsByFolder]
  );

  const selectedFolder = library.folders.find((folder) => folder.id === library.selectedFolderId) ?? null;

  // 素材画面で消された素材が、この端末の書きかけに残っていたら外して知らせる（設計ルール M5）。
  // 素材を全部読み終えてから判定する（読み終える前に判定すると、置いた素材を誤って外すため）
  useEffect(() => {
    if (!library.isLoaded || editor.isLoading) return;
    const known = new Set(Object.keys(materialUrls).map(Number));
    if (state.spreads.some((spread) => withoutMissingMaterials(spread, known) !== spread)) {
      dispatch({ type: "missingMaterialsRemoved", knownMaterialIds: [...known] });
    }
  }, [library.isLoaded, editor.isLoading, materialUrls, state.spreads, dispatch]);

  // Delete・Backspace で選んだ物を消し、⌘Z（Ctrl+Z）で1つ前に戻す（CreateManga.md 4.3）
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isTyping(event.target) || confirm) return;
      if (event.key === "Escape" && picked) {
        cancelPaste();
        return;
      }
      if (event.key === "Escape" && splitMode) {
        setSplitMode(false);
        return;
      }
      if ((event.key === "Delete" || event.key === "Backspace") && state.selectedKey) {
        event.preventDefault();
        dispatch({ type: "itemDeleted", key: state.selectedKey });
      } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        dispatch({ type: "undone" });
      } else if ((event.metaKey || event.ctrlKey) && state.selectedKey && ["[", "]", "{", "}"].includes(event.key)) {
        // ⌘] 前面へ・⌘[ 背面へ。Shift を足すと最前面へ・最背面へ（Shift を押すと [ ] は { } になる）。
        // ⌘[ はブラウザの「戻る」でもあるので、止めておく
        event.preventDefault();
        const forward = event.key === "]" || event.key === "}";
        const move: StackMove = event.shiftKey ? (forward ? "front" : "back") : forward ? "forward" : "backward";
        dispatch({ type: "itemRestacked", key: state.selectedKey, move });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dispatch, state.selectedKey, confirm, splitMode, picked, cancelPaste]);


  const toggleSplitMode = () => {
    // 貼るモードと同時にはしない（1回の押す操作で、区切りと貼り付けが両方起きないように）
    cancelPaste();
    // 区切っている間は、物を選ばない（持ち手が線を引く邪魔にならないように）
    if (!splitMode) dispatch({ type: "selected", key: null });
    setSplitMode(!splitMode);
  };

  // 吹き出しは、右のページ（1ページ目）の真ん中に置く。そこに枠があれば、その枠に入る（M17）
  const addBalloon = () => {
    setSplitMode(false);
    cancelPaste();
    const center = { x: PAGE_WIDTH * 1.5, y: PAGE_HEIGHT / 2 };
    dispatch({
      type: "balloonAdded",
      spreadX: center.x - NEW_BALLOON_SIZE.width / 2,
      spreadY: center.y - NEW_BALLOON_SIZE.height / 2,
      ...NEW_BALLOON_SIZE,
      drop: { ...center, outsideFrames: false },
    });
  };

  const askDeleteSpread = (spreadId: number) => {
    const index = state.spreads.findIndex((spread) => spread.id === spreadId);
    setConfirm({
      title: messageFor("EDITOR_SPREAD_DELETE_TITLE"),
      body: messageFor("EDITOR_SPREAD_DELETE_CONFIRM", { name: spreadName(index) }),
      onConfirm: () => editor.removeSpread(spreadId),
    });
  };

  if (mangaId === null && storyId === null) {
    return (
      <MainLayout showAdvertisement={false}>
        <div className="CreateMangaPage-none">
          <p>{messageFor("EDITOR_NO_MANGA")}</p>
          <Link to="/MangaListPage">{messageFor("EDITOR_BACK_TO_LIST")}</Link>
        </div>
      </MainLayout>
    );
  }

  // 原稿の下の白紙ボード。画面を下へスクロールすると、左のメニューの列も含めた横幅いっぱいで見える
  const boardArea = (
    <>
      {/* 原稿の下の白紙ボード。画面を下へスクロールすると見える */}
      {/* 最初の読み込みに失敗したときは、ボードの場所に知らせだけを出す */}
      {!board.board && board.errorCode && (
        <Notice kind="error" onClose={board.clearError}>
          {messageFor(board.errorCode)}
        </Notice>
      )}
      {board.board && (
        <div className={`CreateMangaPage-board${board.board.orientation === "PORTRAIT" ? " is-portrait" : ""}`}>
          <BoardSection
            board={board.board}
            errorCode={board.errorCode}
            isBusy={board.isBusy}
            highlighted={highlighted}
            onSaveSettings={board.saveSettings}
            onReplace={board.replaceItems}
            onClearError={board.clearError}
            picked={pasting.picked}
            onPick={pasting.pick}
          />
        </div>
      )}
    </>
  );

  return (
    <MainLayout
      showAdvertisement={false}
      scrollWholePage
      belowContent={boardArea}
      headerContent={
        <div className="CreateMangaPage-top">
          <EditorHeader
            title={state.title}
            stories={state.stories}
            hasUnsaved={editor.hasUnsaved}
            isSaving={editor.isSaving}
            onRename={editor.rename}
            onOpenStory={jumpToStory}
            onSave={editor.save}
            onExport={currentSpread ? exporter.exportSpread : undefined}
            isExporting={exporter.isExporting}
          />
          <FolderStrip
            folders={library.folders}
            coverUrls={coverUrls}
            selectedFolderId={library.selectedFolderId}
            onSelect={library.selectFolder}
          />
        </div>
      }
    >
      <div className={`CreateMangaPage-body${picked ? " is-pasting" : ""}`}>
        {/* 一番上の画面：原稿と素材の列（見えている高さいっぱい）。白紙ボードは、その下に横幅いっぱいで続く（MainLayout の belowContent） */}
        <div className="CreateMangaPage-workspace">
        <div className="CreateMangaPage-main">
          {/* 原稿の場所（画面の高さいっぱい）。その下に白紙ボードが続く */}
          <div className="CreateMangaPage-sheet">
          <div className="CreateMangaPage-notices">
            {editor.message && (
              <Notice
                kind={editor.message.kind}
                onClose={editor.clearMessage}
                action={
                  editor.message.draftRestored
                    ? { label: messageFor("EDITOR_DRAFT_DISCARD"), onClick: editor.discardDraft }
                    : undefined
                }
              >
                {messageFor(editor.message.code)}
              </Notice>
            )}
            {exporter.errorCode && (
              <Notice kind="error" onClose={exporter.clearError}>
                {messageFor(exporter.errorCode)}
              </Notice>
            )}
            {library.errorCode && (
              <Notice kind="error" onClose={library.clearError}>
                {messageFor(library.errorCode)}
              </Notice>
            )}
            {state.missingMaterialsNotice && (
              <Notice kind="info" onClose={() => dispatch({ type: "missingMaterialsNoticeClosed" })}>
                {messageFor("EDITOR_MISSING_MATERIALS_REMOVED")}
              </Notice>
            )}
          </div>

          {editor.isLoading && <p className="CreateMangaPage-loading">{messageFor("LOADING")}</p>}

          {currentSpread && (
            <div className="CreateMangaPage-desk">
              <ToolRail
                label={messageFor("EDITOR_TOOLS_LABEL")}
                tools={[
                  {
                    key: "baseFrames",
                    label: messageFor("EDITOR_BASE_FRAMES"),
                    icon: <BaseFrameIcon />,
                    disabled: !needsBaseFrames(currentSpread),
                    onClick: () => dispatch({ type: "baseFramesPlaced" }),
                  },
                  {
                    key: "split",
                    label: messageFor("EDITOR_SPLIT"),
                    icon: <SplitIcon />,
                    disabled: !hasFrames && !splitMode,
                    pressed: splitMode,
                    onClick: toggleSplitMode,
                  },
                  {
                    key: "balloon",
                    label: messageFor("EDITOR_ADD_BALLOON"),
                    icon: <BalloonIcon />,
                    onClick: addBalloon,
                  },
                  {
                    key: "writingDirection",
                    label: messageFor("EDITOR_TOGGLE_WRITING_DIRECTION"),
                    icon: <WritingDirectionIcon />,
                    disabled: !selectedBalloonKey,
                    onClick: () =>
                      selectedBalloonKey && dispatch({ type: "balloonDirectionToggled", key: selectedBalloonKey }),
                  },
                  {
                    key: "release",
                    label: messageFor("EDITOR_RELEASE_FROM_FRAME"),
                    icon: <ReleaseIcon />,
                    disabled: !selectedInFrame,
                    onClick: () => state.selectedKey && dispatch({ type: "itemReleased", key: state.selectedKey }),
                  },
                  ...(
                    [
                      ["front", "EDITOR_BRING_TO_FRONT", <FrontIcon key="icon" />],
                      ["forward", "EDITOR_BRING_FORWARD", <ForwardIcon key="icon" />],
                      ["backward", "EDITOR_SEND_BACKWARD", <BackwardIcon key="icon" />],
                      ["back", "EDITOR_SEND_TO_BACK", <BackIcon key="icon" />],
                    ] as const
                  ).map(([move, label, icon]) => ({
                    key: move,
                    label: messageFor(label),
                    icon,
                    disabled: !canRestack(move),
                    onClick: () => state.selectedKey && dispatch({ type: "itemRestacked", key: state.selectedKey, move }),
                  })),
                  {
                    key: "undo",
                    label: messageFor("EDITOR_UNDO"),
                    icon: <UndoIcon />,
                    disabled: state.history.length === 0,
                    onClick: () => dispatch({ type: "undone" }),
                  },
                  {
                    key: "delete",
                    label: messageFor("EDITOR_ITEM_DELETE"),
                    icon: <DeleteIcon />,
                    disabled: !state.selectedKey,
                    onClick: () => state.selectedKey && dispatch({ type: "itemDeleted", key: state.selectedKey }),
                  },
                ]}
              />
              <SpreadCanvas
                spread={currentSpread}
                materialUrls={materialUrls}
                selectedKey={state.selectedKey}
                onSelect={(key) => dispatch({ type: "selected", key })}
                onChange={(key, rect, drop) => dispatch({ type: "itemTransformed", key, ...rect, drop })}
                onDropMaterial={(materialId, rect, drop) => dispatch({ type: "imagePlaced", materialId, ...rect, drop })}
                minSideSpace={TOOL_RAIL_WIDTH + 8}
                splitMode={splitMode}
                gaps={gaps}
                onSplit={(start, end) => dispatch({ type: "frameSplit", start, end, gaps })}
                editingKey={state.editingKey}
                onEditBalloon={(key) => dispatch({ type: "balloonEditStarted", key })}
                onBalloonTextDone={(key, text) => dispatch({ type: "balloonTextChanged", key, text })}
                exporterRef={exporter.exporterRef}
                pasting={pasting.picked !== null}
                onPaste={pasting.paste}
              />
            </div>
          )}

          {state.spreads.length > 0 && (
            <div className="CreateMangaPage-under">
              <SpreadList
                spreads={state.spreads}
                materialUrls={materialUrls}
                currentSpreadId={state.currentSpreadId}
                unsavedSpreadIds={unsavedSpreadIds}
                onShow={(spreadId) => dispatch({ type: "spreadShown", spreadId })}
                onAdd={editor.addSpread}
                onDelete={askDeleteSpread}
                onReorder={editor.reorderSpreads}
              />
              {splitMode && <SplitOptions gaps={gaps} onChange={setGaps} />}
            </div>
          )}
          </div>
        </div>

        <MaterialPalette
          folder={selectedFolder}
          materials={selectedFolder ? (library.materialsByFolder[selectedFolder.id] ?? []) : []}
          isUploading={library.isUploading}
          onUpload={library.upload}
        />
        </div>

      </div>

      {confirm && (
        <Dialog
          title={confirm.title}
          onClose={() => setConfirm(null)}
          actions={
            <>
              <button type="button" className="Dialog-button" onClick={() => setConfirm(null)}>
                {messageFor("CANCEL")}
              </button>
              <button
                type="button"
                className="Dialog-button is-danger"
                onClick={() => {
                  confirm.onConfirm();
                  setConfirm(null);
                }}
              >
                {messageFor("DELETE")}
              </button>
            </>
          }
        >
          <p>{confirm.body}</p>
        </Dialog>
      )}

      {pasting.picked && <PasteBar text={pasting.picked.text} onCancel={pasting.cancel} />}
    </MainLayout>
  );
}
