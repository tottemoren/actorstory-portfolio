// ジャンル名の表記ゆれをまとめる（バックエンドの GenreNames と同じ決まり）。
// 画面では、同じジャンルを2つ入れようとしたときに止めるのに使う（保存のときは、サーバーがまとめる）

export function displayGenre(raw: string): string {
  return raw.normalize("NFKC").trim().replace(/\s+/g, " ");
}

export function normalizeGenre(raw: string): string {
  return Array.from(displayGenre(raw).toLowerCase())
    .map((ch) => {
      const code = ch.codePointAt(0)!;
      // ひらがな（ぁ〜ゖ、ゝゞ）は、同じ位置のカタカナへ
      return (code >= 0x3041 && code <= 0x3096) || code === 0x309d || code === 0x309e
        ? String.fromCodePoint(code + 0x60)
        : ch;
    })
    .join("");
}
