// 見開き一覧のサムネイル（CreateManga.md 3章 No.4）。コマ枠の線・素材の絵・吹き出しの形だけを描く（小さくて読めないので、文字は描かない）。
// 見開きが多くても重くならないよう、キャンバスのライブラリ（Konva）は使わず、SVG で描く

import { memo, useId } from "react";

import { resolveImageSrc } from "../../../utils/imageSrc";
import { type EditorItem, type EditorSpread, PAGE_HEIGHT, PAGE_WIDTH, SPREAD_WIDTH, toCanvasItems } from "../editor/canvasConvert";

const INK = "#1F2329";
// 一覧のサムネイル（幅72px）で、線が1px ほどになる太さ（原稿の座標で）
const LINE_WIDTH = 24;

type SpreadThumbnailProps = {
  spread: EditorSpread;
  materialUrls: Record<number, string>;
};

// 枠の中の物と、紙の上の物で共通。位置は (x, y) から
function Content({ item, x, y, materialUrls }: { item: EditorItem; x: number; y: number; materialUrls: Record<number, string> }) {
  if (item.type === "IMAGE") {
    const url = item.materialId !== undefined ? materialUrls[item.materialId] : undefined;
    // 素材の一覧を読み込む前は、置き場所だけ灰色で示す
    return url ? (
      <image href={resolveImageSrc(url)} x={x} y={y} width={item.width} height={item.height} preserveAspectRatio="none" />
    ) : (
      <rect x={x} y={y} width={item.width} height={item.height} fill="#E3E5E8" />
    );
  }
  if (item.type === "BALLOON") {
    return (
      <ellipse
        data-kind="balloon"
        cx={x + item.width / 2}
        cy={y + item.height / 2}
        rx={item.width / 2}
        ry={item.height / 2}
        fill="#FFFFFF"
        stroke={INK}
        strokeWidth={LINE_WIDTH}
      />
    );
  }
  return null;
}

function SpreadThumbnail({ spread, materialUrls }: SpreadThumbnailProps) {
  // 一覧に同じ形の SVG が並ぶので、切り取りの名前がぶつからないよう、部品ごとに名前を付ける
  // （React の名前には「:」などが入り、url(#...) の中で読めないことがあるので、英数字だけにする）
  const clipPrefix = `thumb${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <svg className="SpreadThumbnail" viewBox={`0 0 ${SPREAD_WIDTH} ${PAGE_HEIGHT}`} aria-hidden="true">
      <rect x={0} y={0} width={SPREAD_WIDTH} height={PAGE_HEIGHT} fill="#FFFFFF" />
      {/* 見開きの真ん中（ページの境目） */}
      <line x1={PAGE_WIDTH} y1={0} x2={PAGE_WIDTH} y2={PAGE_HEIGHT} stroke="#C9CDD2" strokeWidth={LINE_WIDTH} />
      {toCanvasItems(spread).map((item) => {
        if (item.type !== "FRAME") {
          return <Content key={item.key} item={item} x={item.spreadX} y={item.y} materialUrls={materialUrls} />;
        }
        // コマ枠の中の物は、枠からの位置で持っている。枠の外は隠す（M3）
        const clipId = `${clipPrefix}-${item.key}`;
        return (
          <g key={item.key} data-kind="frame">
            <clipPath id={clipId}>
              <rect x={item.spreadX} y={item.y} width={item.width} height={item.height} />
            </clipPath>
            <rect x={item.spreadX} y={item.y} width={item.width} height={item.height} fill="#FFFFFF" />
            <g clipPath={`url(#${clipId})`}>
              {[...(item.children ?? [])]
                .sort((a, b) => a.zIndex - b.zIndex)
                .map((child) => (
                  <Content
                    key={child.key}
                    item={child}
                    x={item.spreadX + child.x}
                    y={item.y + child.y}
                    materialUrls={materialUrls}
                  />
                ))}
            </g>
            <rect
              x={item.spreadX}
              y={item.y}
              width={item.width}
              height={item.height}
              fill="none"
              stroke={INK}
              strokeWidth={LINE_WIDTH}
            />
          </g>
        );
      })}
    </svg>
  );
}

// 編集のたびに全部の見開きを描き直さないよう、見開きが変わっていなければ描き直さない
export default memo(SpreadThumbnail);
