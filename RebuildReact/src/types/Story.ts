// 吹き出しを足すときの最初の書き方（設計ルール D4 に合わせて大文字）
export type StoryWritingDirection = "VERTICAL" | "HORIZONTAL";

export type Story = {
  id: number;
  title: string;
  summary: string | null;
  // 入力した順のジャンル名（3つまで）
  genres: string[];
  writingDirection: StoryWritingDirection;
  createdAt?: string;
  updatedAt?: string;
};
