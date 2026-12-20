// 白紙ボードから選んだ、吹き出しに貼る文。key は選んだ元（セリフの行は行の key、なぞって選んだ文は SELECTION_KEY）。
// 選んだ元に色を付けるのに使う
export type PickedText = { text: string; key: string };

export const SELECTION_KEY = "selection";

// 帯に出すときは長い文を縮める
const SHORT_LENGTH = 40;

export function shortened(text: string): string {
  const oneLine = text.replace(/\s+/g, " ").trim();
  return oneLine.length > SHORT_LENGTH ? `${oneLine.slice(0, SHORT_LENGTH)}…` : oneLine;
}
