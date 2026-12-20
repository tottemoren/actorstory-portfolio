// 表示中の見開きを PNG に書き出して、端末に保存させる（CreateManga.md 4.4）。
// 撮るのは編集キャンバス（SpreadCanvas が exporterRef に渡す働き）、ファイル名と保存は exportFile が受け持つ

import { useRef, useState } from "react";

import { ExportError, type ExportErrorCode } from "../layout/exportStage";
import type { SpreadExporter } from "../layout/SpreadCanvas";
import { downloadBlob, exportFileName } from "./exportFile";

export function useSpreadExport(title: string, spreadIndex: number) {
  const exporterRef = useRef<SpreadExporter | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [errorCode, setErrorCode] = useState<ExportErrorCode | null>(null);

  const exportSpread = async () => {
    const exporter = exporterRef.current;
    if (!exporter || spreadIndex < 0) return;
    setErrorCode(null);
    setIsExporting(true);
    try {
      downloadBlob(await exporter.exportPng(), exportFileName(title, spreadIndex));
    } catch (error) {
      setErrorCode(error instanceof ExportError ? error.code : "EDITOR_EXPORT_FAILED");
    } finally {
      setIsExporting(false);
    }
  };

  return { exporterRef, isExporting, errorCode, clearError: () => setErrorCode(null), exportSpread };
}
