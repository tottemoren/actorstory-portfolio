// 吹き出しの文字の決まりと、縦書きで1文字ずつ置く位置の計算（CreateManga.md No.7）。React にもキャンバスにも頼らない（P4）。
// キャンバスのライブラリ（Konva）は縦書きができないので、1文字ずつ上から下へ並べ、列を右から左へ進める

// 文字の大きさ（仮の原稿用紙の上の値）。後から吹き出しごとに変えられるようにするときは、ここを既定の値にする
export const BALLOON_FONT_SIZE = 32;
export const BALLOON_FONT_FAMILY = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", sans-serif';
// ストーリーに書き方の設定ができるまで（段階2b）は、縦書きで始める
export const DEFAULT_WRITING_DIRECTION = "VERTICAL" as const;
export const NEW_BALLOON_SIZE = { width: 240, height: 360 };

// 列と列の間（文字の大きさに対する割合）
const COLUMN_STEP = 1.4;
// 楕円の中で、文字を置く四角の大きさ（楕円の幅・高さに対する割合）
const TEXT_BOX_RATIO = 0.72;

export type Box = { x: number; y: number; width: number; height: number };

// 楕円の内側に収まる、文字を置く四角（吹き出しの左上から）
export function balloonTextBox(width: number, height: number): Box {
  return {
    x: (width * (1 - TEXT_BOX_RATIO)) / 2,
    y: (height * (1 - TEXT_BOX_RATIO)) / 2,
    width: width * TEXT_BOX_RATIO,
    height: height * TEXT_BOX_RATIO,
  };
}

// 縦書きでは形が変わる文字（かっこは縦向きの字に置き換え、伸ばす記号は90度回す）
const VERTICAL_FORMS: Record<string, string> = {
  "「": "﹁",
  "」": "﹂",
  "『": "﹃",
  "』": "﹄",
  "（": "︵",
  "）": "︶",
  "(": "︵",
  ")": "︶",
};
const ROTATED = new Set(["ー", "－", "-", "—", "―", "…", "‥", "〜", "～", "~", "＝", "="]);
// 句読点は、字の場所の右上に寄せる
const PUNCTUATION = new Set(["、", "。", "，", "．"]);

// 1文字の置き場所。x・y は字の場所の左上（box の左上から）。rotate なら、字の場所の真ん中で90度回して描く
export type PlacedChar = { char: string; x: number; y: number; rotate: boolean };

export function layoutVertical(text: string, box: Box, fontSize: number = BALLOON_FONT_SIZE): PlacedChar[] {
  const perColumn = Math.max(1, Math.floor(box.height / fontSize));
  // 改行と、列に入りきらないところで列を分ける
  const columns: string[][] = [];
  for (const line of text.split("\n")) {
    const chars = Array.from(line);
    if (chars.length === 0) columns.push([]);
    for (let i = 0; i < chars.length; i += perColumn) columns.push(chars.slice(i, i + perColumn));
  }

  // 文字のかたまりを、四角の真ん中に置く（右の列から並べる）
  const step = fontSize * COLUMN_STEP;
  const blockWidth = (columns.length - 1) * step + fontSize;
  const longest = Math.max(...columns.map((column) => column.length));
  const rightColumnX = box.x + (box.width + blockWidth) / 2 - fontSize;
  const top = box.y + Math.max(0, (box.height - longest * fontSize) / 2);

  return columns.flatMap((column, columnIndex) =>
    column.map((char, row) => {
      const x = rightColumnX - columnIndex * step;
      const y = top + row * fontSize;
      if (PUNCTUATION.has(char)) {
        return { char, x: x + fontSize * 0.6, y: y - fontSize * 0.6, rotate: false };
      }
      return { char: VERTICAL_FORMS[char] ?? char, x, y, rotate: ROTATED.has(char) };
    })
  );
}
