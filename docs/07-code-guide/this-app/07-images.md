# 7. 画像を安全に受け取り、配る

## たとえ

**空港の手荷物検査**。荷札（ファイル名・申告）は誰でも書き換えられるので信じず、**中身を X 線で見る**。通った荷物には、持ち主が分からない番号の札を付け直して預かる。

## なぜ気をつけるか

画像を上げられるサービスで、画像のふりをした `.html` や `.svg` を上げられると、それを開いた人のブラウザで、中に書かれたプログラムが動いてしまう（**保存型の XSS**）。ほかの人のログインを使って勝手に操作される恐れがある（段階1で対策した）。

## 受け取るとき：中身の先頭の数バイトで見分ける

画像の形式は、ファイルの**先頭の数バイト**（マジックナンバー）で決まっている。

`service/ImageValidator.java`

```java
private static final byte[] PNG  = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'};
private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};
// WebP は「RIFF」＋大きさ（4バイト）＋「WEBP」で始まる

if (startsWith(head, 0, PNG))  return ".png";
if (startsWith(head, 0, JPEG)) return ".jpg";
…
throw new ApiException(HttpStatus.BAD_REQUEST, "UNSUPPORTED_IMAGE_TYPE");
```

- ファイル名の拡張子と、送り手の申告（Content-Type）は**使わない**（書き換えられるため。設計ルール L1〜L3）
- 受け付けるのは PNG・JPEG・WebP だけ。SVG は中にプログラムを書けるので受け付けない
- 大きさの上限（5MB）は、ここより手前で Spring の設定が止める
- 画面の側でも送る前に確かめる（`utils/imageUpload.ts`）が、それは早く知らせるためで、**本当の確認はサーバー**

## 保存するとき：名前を付け直す

`service/MaterialService.java`

```java
String storedFileName = UUID.randomUUID() + imageValidator.extensionOf(file);
```

保存名は、ランダムな名前（UUID）＋確かめた形式の拡張子。上げた人が付けた名前（`../` などで別の場所を指す名前）は使わない。

## 配るとき

- 画像は `/uploads/…` の住所で、合言葉なしで配る（`<img>` は合言葉を付けられないため。`WebConfig`・`SecurityConfig`）
- すべての返事に `X-Content-Type-Options: nosniff` を付け、ブラウザに中身の種類を推測させない
- DB にはサーバーの住所を含めず `/uploads/materials/…` と保存し、画面で表示するときに補う（`utils/imageSrc.ts`。開発と本番でサーバーの住所が違っても壊れない）

今は EC2 のディスク（`RebuildJava/uploads/`）に保存している。S3 へ移すのは段階4。

## 覚えておくこと

- 画像かどうかは、名前や申告ではなく、中身の先頭のバイトで確かめる
- 保存名はサーバーが付け直す
- 画面での確認は「早く知らせる」ため。本当の確認はサーバー
