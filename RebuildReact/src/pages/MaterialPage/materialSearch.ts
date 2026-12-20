// 素材を名前で探す。全角・半角、英字の大文字・小文字、前後の空白の違いは気にしない
// （「ＡＢＣ」でも「abc」でも見つかるように）

function normalize(text: string): string {
  return text.normalize("NFKC").toLowerCase().trim();
}

export function matchesName(name: string, query: string): boolean {
  const q = normalize(query);
  return q === "" || normalize(name).includes(q);
}
