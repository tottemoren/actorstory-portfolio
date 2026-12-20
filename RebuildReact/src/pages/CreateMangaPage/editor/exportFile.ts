// 見開きの PNG 書き出しの決まり（CreateManga.md 4.4）。React にもキャンバスにも頼らない（P4）。

// 仮の原稿用紙の 1 を、書き出す画像の何ピクセルにするか。
// 仮の原稿用紙は B4（1000 = 257mm。設計ルール M7）なので、2 なら見開き 4000×2828（B4 の約200dpi）。
// 画面の大きさに関係なく、いつも同じ大きさで書き出す
export const EXPORT_PIXELS_PER_UNIT = 2;

// ファイル名に使えない文字（Windows・Mac の両方）と、制御文字
// eslint-disable-next-line no-control-regex
const UNSAFE = /[\\/:*?"<>|\u0000-\u001F]/g;
const MAX_TITLE_LENGTH = 100;

// 「タイトル_1-2.png」。spreadIndex は見開きの順番（0 から）
export function exportFileName(title: string, spreadIndex: number): string {
  const safe = Array.from(title.replace(UNSAFE, "_").trim()).slice(0, MAX_TITLE_LENGTH).join("");
  return `${safe || "manga"}_${spreadIndex * 2 + 1}-${spreadIndex * 2 + 2}.png`;
}

// 端末に保存させる（リンクを作って押し、すぐ片付ける）
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // すぐ消すと、ブラウザによっては保存が始まる前に住所が無くなるので、少し待つ
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
