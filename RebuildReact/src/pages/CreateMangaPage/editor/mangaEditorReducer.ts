// 漫画作成画面の、編集中の作品の持ち方（設計ルール P3）。変更はすべて、この reducer を通る。
// - 「元に戻す」の履歴はここで持つ（M13。DB には保存しない）。最大20回
// - 「保存していない変更」は、見開きごとの版の番号で判定する。保存の途中に編集されても、編集した分を取りこぼさない

import type { MangaDetail, MangaEpisode, MangaItemInput, MangaSpread, MangaStoryRef } from "../../../types/Manga";
import { type EditorSpread, fromApiSpread, fromItemInputs } from "./canvasConvert";
import {
  type Drop,
  type FrameGaps,
  type Point,
  deleteItem,
  moveItem,
  placeBaseFrames,
  placeItem,
  planSplit,
  releaseFromFrame,
  splitFrame,
} from "./frameEdits";
import { type BalloonAction, reduceBalloon } from "./balloonActions";
import { withoutMissingMaterials } from "./missingMaterials";
import { type StackMove, restack } from "./stacking";

export const MAX_HISTORY = 20;

export type EditorState = {
  mangaId: number | null;
  title: string;
  episodeId: number | null;
  // 漫画が使う白紙ボード（原稿の下に出す）
  boardId: number | null;
  stories: MangaStoryRef[];
  spreads: EditorSpread[];
  currentSpreadId: number | null;
  selectedKey: string | null;
  // 文字を入力している吹き出し
  editingKey: string | null;
  // 見開きの ID → 変更の版。保存した版と違えば「保存していない」
  revisions: Record<number, number>;
  savedRevisions: Record<number, number>;
  history: EditorSpread[][];
  nextKey: number;
  // 消された素材を外したことを、画面で知らせるか
  missingMaterialsNotice: boolean;
};

export type DraftSpread = { spreadId: number; pages: { pageId: number; items: MangaItemInput[] }[] };

export type EditorAction =
  | { type: "loaded"; manga: MangaDetail }
  | { type: "renamed"; title: string }
  // 白紙ボードで、並べたストーリーが変わった（ヘッダーのストーリー欄と、吹き出しの最初の書き方に使う）
  | { type: "boardStoriesChanged"; stories: MangaStoryRef[] }
  | { type: "spreadShown"; spreadId: number }
  | { type: "spreadAdded"; spread: MangaSpread }
  | { type: "spreadRemoved"; spreadId: number }
  | { type: "spreadsReordered"; episode: MangaEpisode }
  | { type: "selected"; key: string | null }
  // drop は手を離した位置。枠の上なら、その枠に入れる（設計ルール M17）
  | { type: "imagePlaced"; materialId: number; spreadX: number; spreadY: number; width: number; height: number; drop?: Drop }
  // drop があるのは動かし終えたとき。無いのは大きさを変えたとき（入っている枠は変えない）
  | { type: "itemTransformed"; key: string; spreadX: number; spreadY: number; width: number; height: number; drop?: Drop }
  | BalloonAction
  | { type: "itemDeleted"; key: string }
  | { type: "itemReleased"; key: string }
  // 重ね順を変える（前面へ・背面へ・最前面へ・最背面へ）
  | { type: "itemRestacked"; key: string; move: StackMove }
  | { type: "baseFramesPlaced" }
  // 区切るモードで引いた線（見開きの左上から）。線の真ん中がある枠を、線の向きで2つに分ける
  | { type: "frameSplit"; start: Point; end: Point; gaps: FrameGaps }
  | { type: "undone" }
  | { type: "spreadSaved"; spread: MangaSpread; revision: number }
  | { type: "draftRestored"; spreads: DraftSpread[] }
  // 素材画面で消された素材（knownMaterialIds に無い素材）の配置を外す
  | { type: "missingMaterialsRemoved"; knownMaterialIds: number[] }
  | { type: "missingMaterialsNoticeClosed" };

export const initialEditorState: EditorState = {
  mangaId: null,
  title: "",
  episodeId: null,
  boardId: null,
  stories: [],
  spreads: [],
  currentSpreadId: null,
  selectedKey: null,
  editingKey: null,
  revisions: {},
  savedRevisions: {},
  history: [],
  nextKey: 1,
  missingMaterialsNotice: false,
};

export function isDirty(state: EditorState, spreadId: number): boolean {
  return (state.revisions[spreadId] ?? 0) !== (state.savedRevisions[spreadId] ?? 0);
}

export function dirtySpreads(state: EditorState): EditorSpread[] {
  return state.spreads.filter((spread) => isDirty(state, spread.id));
}

function currentSpread(state: EditorState): EditorSpread | undefined {
  return state.spreads.find((spread) => spread.id === state.currentSpreadId);
}

// 表示中の見開きを変える。変える前の形を履歴に積み、版を1つ進める
function editCurrentSpread(state: EditorState, edit: (spread: EditorSpread) => EditorSpread): EditorState {
  const spread = currentSpread(state);
  if (!spread) {
    return state;
  }
  const edited = edit(spread);
  if (edited === spread) {
    return state;
  }
  return {
    ...state,
    spreads: state.spreads.map((s) => (s.id === spread.id ? edited : s)),
    revisions: { ...state.revisions, [spread.id]: (state.revisions[spread.id] ?? 0) + 1 },
    history: [...state.history, state.spreads].slice(-MAX_HISTORY),
  };
}

// 見開きの構造（数・順番）が変わったら、履歴は消す（消した見開きが「元に戻す」で生き返らないように）
function structureChanged(state: EditorState, spreads: EditorSpread[]): EditorState {
  return { ...state, spreads, history: [] };
}

export function mangaEditorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case "loaded": {
      const episode = action.manga.episodes[0];
      const spreads = (episode?.spreads ?? []).map(fromApiSpread);
      return {
        ...initialEditorState,
        mangaId: action.manga.id,
        title: action.manga.title,
        episodeId: episode?.id ?? null,
        boardId: action.manga.board.id,
        stories: action.manga.board.stories,
        spreads,
        currentSpreadId: spreads[0]?.id ?? null,
      };
    }

    case "renamed":
      return { ...state, title: action.title };

    case "boardStoriesChanged":
      return { ...state, stories: action.stories };

    case "spreadShown":
      return { ...state, currentSpreadId: action.spreadId, selectedKey: null, editingKey: null };

    case "spreadAdded":
      return {
        ...structureChanged(state, [...state.spreads, fromApiSpread(action.spread)]),
        currentSpreadId: action.spread.id,
        selectedKey: null,
      };

    case "spreadRemoved": {
      const index = state.spreads.findIndex((spread) => spread.id === action.spreadId);
      const spreads = state.spreads.filter((spread) => spread.id !== action.spreadId);
      const shown =
        state.currentSpreadId === action.spreadId
          ? (spreads[Math.min(index, spreads.length - 1)]?.id ?? null)
          : state.currentSpreadId;
      return { ...structureChanged(state, spreads), currentSpreadId: shown, selectedKey: null };
    }

    case "spreadsReordered": {
      const byId = new Map(state.spreads.map((spread) => [spread.id, spread]));
      const spreads = action.episode.spreads
        .map((spread) => byId.get(spread.id))
        .filter((spread): spread is EditorSpread => spread !== undefined);
      return structureChanged(state, spreads);
    }

    // 文字の入力は、ここでは終えない。入力欄から離れたとき（blur）に文字を伝えて終える（先に欄を消すと、打った文字が失われる）
    case "selected":
      return { ...state, selectedKey: action.key };

    case "imagePlaced": {
      const key = `new-${state.nextKey}`;
      const { spreadX, spreadY, width, height } = action;
      const placed = editCurrentSpread(state, (spread) =>
        placeItem(
          spread,
          { key, type: "IMAGE", materialId: action.materialId, x: 0, y: 0, width, height, zIndex: 0 },
          { spreadX, spreadY, width, height },
          action.drop
        )
      );
      return placed === state ? state : { ...placed, nextKey: state.nextKey + 1, selectedKey: key };
    }

    case "balloonAdded":
    case "balloonEditStarted":
    case "balloonTextChanged":
    case "balloonTextPasted":
    case "balloonDirectionToggled":
      return reduceBalloon(state, action, editCurrentSpread);

    case "itemTransformed": {
      const { key, spreadX, spreadY, width, height } = action;
      return editCurrentSpread(state, (spread) => moveItem(spread, key, { spreadX, spreadY, width, height }, action.drop));
    }

    case "itemReleased":
      return editCurrentSpread(state, (spread) => releaseFromFrame(spread, action.key));

    case "itemRestacked":
      return editCurrentSpread(state, (spread) => restack(spread, action.key, action.move));

    case "itemDeleted": {
      const deleted = editCurrentSpread(state, (spread) => deleteItem(spread, action.key));
      return deleted === state ? state : { ...deleted, selectedKey: null, editingKey: null };
    }

    case "frameSplit": {
      let nextKey = state.nextKey;
      const split = editCurrentSpread(state, (spread) => {
        const plan = planSplit(spread, action.start, action.end, action.gaps);
        return plan ? splitFrame(spread, plan, action.gaps, () => `new-${nextKey++}`) : spread;
      });
      return split === state ? state : { ...split, nextKey, selectedKey: null };
    }

    case "baseFramesPlaced": {
      let nextKey = state.nextKey;
      const placed = editCurrentSpread(state, (spread) => placeBaseFrames(spread, () => `new-${nextKey++}`));
      return placed === state ? state : { ...placed, nextKey };
    }

    case "undone": {
      const previous = state.history[state.history.length - 1];
      if (!previous) {
        return state;
      }
      // 戻した見開きは、保存した形と違うかもしれないので、版を進めて「保存していない」にする
      const revisions = { ...state.revisions };
      for (const spread of previous) {
        if (state.spreads.find((s) => s.id === spread.id) !== spread) {
          revisions[spread.id] = (revisions[spread.id] ?? 0) + 1;
        }
      }
      return {
        ...state,
        spreads: previous,
        revisions,
        history: state.history.slice(0, -1),
        selectedKey: null,
        editingKey: null,
      };
    }

    case "spreadSaved": {
      const id = action.spread.id;
      // 保存の途中で編集されていたら、画面の内容を残し、「保存していない」のままにする。
      // 吹き出しの文字を入力している最中も同じ（置き換えると入力欄が消え、打っている文字が失われる）
      if ((state.revisions[id] ?? 0) !== action.revision || (state.editingKey !== null && id === state.currentSpreadId)) {
        return state;
      }
      const saved = fromApiSpread(action.spread);
      const spreads = state.spreads.map((spread) => (spread.id === id ? saved : spread));
      const selectedStillThere =
        id !== state.currentSpreadId || state.selectedKey === null ? state.selectedKey : null;
      return {
        ...state,
        spreads,
        savedRevisions: { ...state.savedRevisions, [id]: action.revision },
        selectedKey: selectedStillThere,
      };
    }

    case "draftRestored": {
      let nextKey = state.nextKey;
      const newKey = () => `new-${nextKey++}`;
      const revisions = { ...state.revisions };
      const spreads = state.spreads.map((spread) => {
        const draft = action.spreads.find((d) => d.spreadId === spread.id);
        const samePages =
          draft &&
          draft.pages.length === spread.pages.length &&
          draft.pages.every((page, i) => page.pageId === spread.pages[i].id);
        if (!draft || !samePages) {
          return spread;
        }
        revisions[spread.id] = (revisions[spread.id] ?? 0) + 1;
        return {
          ...spread,
          pages: spread.pages.map((page, i) => ({ ...page, items: fromItemInputs(draft.pages[i].items, newKey) })),
        };
      });
      return { ...state, spreads, revisions, nextKey };
    }

    case "missingMaterialsRemoved": {
      const known = new Set(action.knownMaterialIds);
      const revisions = { ...state.revisions };
      let changed = false;
      const spreads = state.spreads.map((spread) => {
        const pruned = withoutMissingMaterials(spread, known);
        if (pruned !== spread) {
          changed = true;
          revisions[spread.id] = (revisions[spread.id] ?? 0) + 1;
        }
        return pruned;
      });
      if (!changed) {
        return state;
      }
      // 消えた素材が「元に戻す」で生き返らないよう、履歴は消す
      return {
        ...state,
        spreads,
        revisions,
        history: [],
        selectedKey: null,
        editingKey: null,
        missingMaterialsNotice: true,
      };
    }

    case "missingMaterialsNoticeClosed":
      return { ...state, missingMaterialsNotice: false };
  }
}
