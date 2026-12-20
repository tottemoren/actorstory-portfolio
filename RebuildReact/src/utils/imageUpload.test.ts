import { describe, expect, it } from "vitest";
import { imageFileProblem, MAX_IMAGE_BYTES, uploadErrorCode } from "./imageUpload";

function fileOf(type: string, size: number): File {
  const file = new File(["x"], "a", { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

describe("imageFileProblem", () => {
  it("PNG・JPEG・WebP で 5MB 以下なら、問題なし", () => {
    expect(imageFileProblem(fileOf("image/png", 10))).toBeNull();
    expect(imageFileProblem(fileOf("image/jpeg", MAX_IMAGE_BYTES))).toBeNull();
    expect(imageFileProblem(fileOf("image/webp", 10))).toBeNull();
  });

  it("SVG・GIF は受け付けない", () => {
    expect(imageFileProblem(fileOf("image/svg+xml", 10))).toBe("UNSUPPORTED_IMAGE_TYPE");
    expect(imageFileProblem(fileOf("image/gif", 10))).toBe("UNSUPPORTED_IMAGE_TYPE");
  });

  it("ブラウザが種類を知らない（空）ときは、サーバーの確認に任せる", () => {
    expect(imageFileProblem(fileOf("", 10))).toBeNull();
  });

  it("5MB を超えると、大きすぎる", () => {
    expect(imageFileProblem(fileOf("image/png", MAX_IMAGE_BYTES + 1))).toBe("FILE_TOO_LARGE");
  });
});

describe("uploadErrorCode", () => {
  it("サーバーの返事の code を取り出す", async () => {
    const response = new Response(JSON.stringify({ status: 400, code: "UNSUPPORTED_IMAGE_TYPE" }), { status: 400 });
    expect(await uploadErrorCode(response)).toBe("UNSUPPORTED_IMAGE_TYPE");
  });

  it("HTML の返事（CloudFront のお断りなど）は UPLOAD_FAILED", async () => {
    const response = new Response("<html>403 ERROR</html>", { status: 403 });
    expect(await uploadErrorCode(response)).toBe("UPLOAD_FAILED");
  });
});
