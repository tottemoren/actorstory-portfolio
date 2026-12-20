// 編集キャンバスの倍率：見開き全体が、表示できる場所（area）に収まる倍率を返す。
// 仮の原稿用紙の 1 が、画面の何 px になるか

import { type RefObject, useEffect, useState } from "react";

import { PAGE_HEIGHT, SPREAD_WIDTH } from "../editor/canvasConvert";

export function useFitScale(areaRef: RefObject<HTMLDivElement | null>, minSideSpace: number): number {
  const [scale, setScale] = useState(0.3);

  // 見開き全体が、表示できる場所に収まる倍率にする。
  // 窓の形によらず、紙の周りにいつも余白（短い辺の5%、少なくとも24px）を残し、紙が机の端に貼り付かないようにする。
  // 左右の余白は同じ幅にして、紙を机の真ん中に置く（左のアイコンの列の分も、右に同じだけ取る）
  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const update = () => {
      const width = area.clientWidth;
      const height = area.clientHeight;
      const margin = Math.max(24, Math.min(width, height) * 0.05);
      const sideMargin = Math.max(margin, minSideSpace);
      const byWidth = (width - sideMargin * 2) / SPREAD_WIDTH;
      const byHeight = height > 0 ? (height - margin * 2) / PAGE_HEIGHT : byWidth;
      setScale(Math.max(0.05, Math.min(byWidth, byHeight)));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(area);
    return () => observer.disconnect();
  }, [areaRef, minSideSpace]);

  return scale;
}
