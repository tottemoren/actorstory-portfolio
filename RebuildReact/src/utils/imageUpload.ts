// 画像のアップロードで、送る前に確かめること（設計ルール L6）。
// 本当の確認はサーバーが行う。ここは、利用者に早く分かるようにするためのもの。

export const ACCEPTED_IMAGE_TYPES = "image/png,image/jpeg,image/webp";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

// 送ってよければ null、だめなら知らせの種類（messages.ts の code）を返す
export function imageFileProblem(file: File): string | null {
  // 種類が分からない（空）ときは、ブラウザが知らないだけかもしれないので、サーバーの確認に任せる
  if (file.type !== "" && !ACCEPTED_IMAGE_TYPES.split(",").includes(file.type)) {
    return "UNSUPPORTED_IMAGE_TYPE";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "FILE_TOO_LARGE";
  }
  return null;
}

// サーバーの返事から知らせの種類を取り出す。CloudFront などの HTML の返事のときは、まとめて UPLOAD_FAILED にする
export async function uploadErrorCode(response: Response): Promise<string> {
  try {
    const body = await response.json();
    if (body && typeof body.code === "string") {
      return body.code;
    }
  } catch {
    // JSON ではない返事
  }
  return "UPLOAD_FAILED";
}
