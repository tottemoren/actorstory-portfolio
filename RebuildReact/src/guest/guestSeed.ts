// お試しモードで最初に入っている中身。
// アイデア帳・ストーリー・白紙ボードは、新しく登録した人に入れる見本（RebuildJava/src/main/resources/sample-data/sample-data.json）と同じ物。
// 素材5枚（public/guest/ の、プログラムで描いた絵）と、それを置いた漫画1本は、お試しのために足した物

import type { BoardOrientation, BoardSide } from "../types/Board";
import type { MangaItem } from "../types/Manga";
import type { WritingDirection } from "../types/Memo";
import type { StoryWritingDirection } from "../types/Story";

export type GuestTheme = { id: number; code: string | null; name: string };
export type GuestMemo = {
  id: number;
  title: string;
  content: string;
  writingDirection: WritingDirection;
  themeId: number | null;
  createdAt: string;
  updatedAt: string;
};
export type GuestStory = {
  id: number;
  title: string;
  summary: string | null;
  genres: string[];
  writingDirection: StoryWritingDirection;
  dialogues: { id: number; talkerName: string; line: string }[];
  createdAt: string;
  updatedAt: string;
};
export type GuestFolder = { id: number; name: string; iconMaterialId: number | null; createdAt: string; updatedAt: string };
export type GuestMaterial = { id: number; folderId: number; fileName: string; url: string; createdAt: string };
export type GuestBoardMemo = { id: number; side: BoardSide; storyId: number | null; lineNo: number };
export type GuestBoard = {
  id: number;
  title: string;
  concept: string | null;
  orientation: BoardOrientation;
  stories: number[];
  memos: GuestBoardMemo[];
  updatedAt: string;
};
export type GuestPage = { id: number; items: MangaItem[] };
export type GuestSpread = { id: number; pages: GuestPage[] };
export type GuestManga = {
  id: number;
  title: string;
  boardId: number;
  episodes: { id: number; spreads: GuestSpread[] }[];
  updatedAt: string;
};

export type GuestData = {
  themes: GuestTheme[];
  memos: GuestMemo[];
  stories: GuestStory[];
  folders: GuestFolder[];
  materials: GuestMaterial[];
  boards: GuestBoard[];
  mangas: GuestManga[];
};

// 決まった7つのテーマ（docs/05-api/specifications/memo-themes.md の順）
const FIXED_THEMES: [string, string][] = [
  ["WORLD", "世界観"],
  ["DIALOGUE", "セリフ"],
  ["CHARACTER", "キャラ設定"],
  ["IDEA", "アイデア"],
  ["REFERENCE", "資料"],
  ["PROGRESS", "進捗"],
  ["PLOT", "プロット"],
];

// 見本の素材（ID 1〜5）。漫画の配置は、この ID で絵を指す
const MATERIAL_FILES = ["chara-a-smile", "chara-a-surprised", "chara-b-calm", "bg-corridor", "fx-focus"];

// 見本の漫画の見開き（右のページ・左のページ）。コマ枠の中の物の座標は、枠の左上から
function sampleSpreadPages(nextId: () => number): MangaItem[][] {
  let z = 0;
  const item = (fields: Omit<MangaItem, "id" | "zIndex">): MangaItem => ({ id: nextId(), zIndex: ++z, ...fields });
  const img = (materialId: number, x: number, y: number, width: number, height: number) =>
    item({ type: "IMAGE", materialId, x, y, width, height });
  const balloon = (text: string, x: number, y: number, width: number, height: number) =>
    item({ type: "BALLOON", text, writingDirection: "VERTICAL", x, y, width, height });
  const frame = (x: number, y: number, width: number, height: number, children: MangaItem[]) =>
    item({ type: "FRAME", x, y, width, height, children });

  const right = [
    frame(90, 110, 820, 560, [img(4, -20, -40, 860, 645), img(3, 420, 150, 360, 420), balloon("この鍵……\nぼくのだ。", 110, 40, 130, 330)]),
    frame(90, 690, 400, 614, [img(1, -60, 150, 460, 537), balloon("落とし物の箱に\n入ってたよ", 250, 30, 130, 360)]),
    frame(510, 690, 400, 614, [img(3, -90, 120, 520, 607), balloon("ありがとう", 40, 40, 110, 260)]),
  ];
  const left = [
    frame(90, 110, 820, 700, [img(5, -60, 0, 940, 705), img(2, 200, 120, 460, 537), balloon("えっ⁉\nまだ落として\nないのに？", 620, 40, 170, 400)]),
    frame(90, 830, 820, 474, [img(4, 0, -120, 820, 615), img(3, 60, 90, 330, 385), balloon("……明日、\n落とすのかも\nしれない", 500, 40, 170, 380)]),
  ];
  return [right, left];
}

// 呼ぶたびに新しい中身を作る（お試しをやり直したとき、前の変更を持ち越さないため）
export function createGuestSeed(now: string, nextId: () => number): GuestData {
  const themes = FIXED_THEMES.map(([code, name], index) => ({ id: index + 1, code, name }));
  const themeId = (code: string) => themes.find((theme) => theme.code === code)!.id;

  const memo = (id: number, title: string, content: string, writingDirection: WritingDirection, theme: string): GuestMemo => ({
    id,
    title,
    content,
    writingDirection,
    themeId: themeId(theme),
    createdAt: now,
    updatedAt: now,
  });
  const memos = [
    memo(
      1,
      "【見本】灯台の町",
      "海辺の小さな町。夜になると、古い灯台が町じゅうの落とし物を照らし出す。\n町の人は、落とし物を拾ったら灯台の下の箱に入れる決まりがある。",
      "horizontal",
      "WORLD"
    ),
    memo(
      2,
      "【見本】ミナト",
      "灯台守の見習い。15歳。忘れっぽいが、人の落とし物はすぐ見つける。\n口ぐせ：「それ、どこで落としたか覚えてる？」",
      "horizontal",
      "CHARACTER"
    ),
    memo(
      3,
      "【見本】このあとの展開",
      "箱の中に、まだ誰も落としていない物が入っている。\nそれは、明日の朝にミナトが落とすはずの鍵だった。",
      "vertical",
      "IDEA"
    ),
  ];

  const stories: GuestStory[] = [
    {
      id: 1,
      title: "【見本】灯台の落とし物",
      summary: "灯台守の見習いのミナトは、落とし物の箱の中に、自分の鍵を見つける。でも、その鍵はまだ落としていない。",
      genres: ["ファンタジー", "日常"],
      writingDirection: "VERTICAL",
      dialogues: [
        { id: 1, talkerName: "ミナト", line: "今夜も、箱がいっぱいだ。" },
        { id: 2, talkerName: "灯台守", line: "持ち主が見つかるまで、ちゃんと預かっておくんだよ。" },
        { id: 3, talkerName: "ミナト", line: "……あれ？　これ、ぼくの鍵だ。" },
        { id: 4, talkerName: "ミナト", line: "でも、鍵ならここに……。" },
      ],
      createdAt: now,
      updatedAt: now,
    },
  ];

  const boards: GuestBoard[] = [
    {
      id: 1,
      title: "【見本】灯台の落とし物のボード",
      concept: "ストーリーを中央に並べ、横に世界観やキャラ設定のアイデア帳を置いて、見比べながら漫画を作る。",
      orientation: "LANDSCAPE",
      stories: [1],
      memos: [
        { id: 1, side: "A", storyId: 1, lineNo: 0 },
        { id: 2, side: "B", storyId: 1, lineNo: 2 },
        { id: 3, side: "A", storyId: null, lineNo: 0 },
      ],
      updatedAt: now,
    },
  ];

  const folders: GuestFolder[] = [{ id: 1, name: "学校の2人", iconMaterialId: null, createdAt: now, updatedAt: now }];
  const materials: GuestMaterial[] = MATERIAL_FILES.map((name, index) => ({
    id: index + 1,
    folderId: 1,
    fileName: `${name}.png`,
    url: `/guest/${name}.png`,
    createdAt: now,
  }));

  const [right, left] = sampleSpreadPages(nextId);
  const mangas: GuestManga[] = [
    {
      id: 1,
      title: "【見本】灯台の落とし物",
      boardId: 1,
      episodes: [{ id: 1, spreads: [{ id: 1, pages: [{ id: 1, items: right }, { id: 2, items: left }] }] }],
      updatedAt: now,
    },
  ];

  return { themes, memos, stories, folders, materials, boards, mangas };
}
