// 編集キャンバス：表示中の見開きを Konva で描く（CreateManga.md 3章 No.6）。
// ここは描くことと、利用者の操作（選ぶ・動かす・大きさを変える・素材を落とす）を親に伝えることだけを行う。
// 位置の計算（どのページ・どの枠に所属するか）は canvasConvert・frameEdits、作品の変更は reducer が行う（設計ルール P3・P4）

import { type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Group, Layer, Line, Rect, Stage, Transformer } from "react-konva";
import type Konva from "konva";

import { messageFor } from "../../../utils/messages";
import { BALLOON_FONT_FAMILY, BALLOON_FONT_SIZE } from "../editor/balloonText";
import { editingBalloonBox } from "../editor/editingBalloon";
import {
  type EditorItem,
  type EditorSpread,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  SPREAD_WIDTH,
  frameAt,
  toCanvasItems,
} from "../editor/canvasConvert";
import {
  type Drop,
  type FrameGaps,
  type Point,
  type SpreadRect,
  locate,
  splitBand,
} from "../editor/frameEdits";
import BalloonTextEditor from "./BalloonTextEditor";
import ItemPickMenu from "./ItemPickMenu";
import { usePickUnder } from "./usePickUnder";
import { ItemContent, ItemNode, type NodeEvents } from "./CanvasNodes";
import PasteLayer, { type PasteTarget } from "./PasteLayer";
import { UI_ONLY, exportStage } from "./exportStage";
import { useFitScale } from "./useFitScale";
import { useMaterialDrop } from "./useMaterialDrop";

export { MATERIAL_DRAG_TYPE, type MaterialDragData } from "./useMaterialDrop";

// 親（画面）が、表示中の見開きを PNG に書き出すときに使う
export type SpreadExporter = { exportPng: () => Promise<Blob> };

type SpreadCanvasProps = {
  spread: EditorSpread;
  materialUrls: Record<number, string>;
  selectedKey: string | null;
  onSelect: (key: string | null) => void;
  // 動かした・大きさを変えた。drop は動かし終えたときだけ（手を離した位置で、入る枠を決め直す）
  onChange: (key: string, rect: SpreadRect, drop?: Drop) => void;
  onDropMaterial: (materialId: number, rect: SpreadRect, drop: Drop) => void;
  // 紙の左右に、少なくとも残す幅。机の左端に重ねて置くアイコンの列に、紙がかぶらないようにする
  minSideSpace?: number;
  // 区切るモード。線を引き終えたら onSplit で伝える（設計ルール M16）
  splitMode?: boolean;
  gaps: FrameGaps;
  onSplit: (start: Point, end: Point) => void;
  // 文字を入力している吹き出し。入力を終えたら onBalloonTextDone で伝える
  editingKey: string | null;
  onEditBalloon: (key: string) => void;
  onBalloonTextDone: (key: string, text: string) => void;
  exporterRef?: Ref<SpreadExporter>;
  // 白紙ボードの文を選んでいる間（貼るモード）。押した所の吹き出し（無ければ、押した点）を onPaste で伝える。
  // いつもの「選ぶ・動かす・入力する」より優先する
  pasting?: boolean;
  onPaste?: (target: PasteTarget) => void;
};

// 枠の線をつかめる幅（画面の px）
const LINE_HIT_PX = 16;

// 枠の中の物を運んでいる間は、枠に切り取られて見えなくならないよう、枠の外に写しを描く
type Ghost = { item: EditorItem; rect: SpreadRect };

function SpreadCanvas({
  spread,
  materialUrls,
  selectedKey,
  onSelect,
  onChange,
  onDropMaterial,
  minSideSpace = 0,
  splitMode = false,
  gaps,
  onSplit,
  editingKey,
  onEditBalloon,
  onBalloonTextDone,
  exporterRef,
  pasting = false,
  onPaste,
}: SpreadCanvasProps) {
  const areaRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const [targetFrameKey, setTargetFrameKey] = useState<string | null>(null);
  const [ghost, setGhost] = useState<Ghost | null>(null);
  // 区切るモードで引いている線
  const [line, setLine] = useState<{ start: Point; end: Point } | null>(null);

  const scale = useFitScale(areaRef, minSideSpace);

  useImperativeHandle(
    exporterRef,
    () => ({
      exportPng: () => {
        const stage = stageRef.current;
        return stage ? exportStage(stage, scale) : Promise.reject(new Error("no stage"));
      },
    }),
    [scale]
  );

  const items = toCanvasItems(spread);
  const selected = selectedKey ? locate(spread, selectedKey)?.item : undefined;

  // 指（マウス）の位置を、見開きの左上からの値にする
  const pointerOnSpread = (): { x: number; y: number } | null => {
    const pointer = stageRef.current?.getPointerPosition();
    return pointer ? { x: pointer.x / scale, y: pointer.y / scale } : null;
  };

  const picker = usePickUnder({
    spread,
    selectedKey,
    onSelect,
    scale,
    pointer: pointerOnSpread,
    disabled: splitMode || pasting || editingKey !== null,
  });

  // 選んだ物に、大きさを変える持ち手を付ける。素材は縦横の比率を保つ（CreateManga.md 4.3）。
  // 一覧から選んだ物を、持ち手の枠の中全体でつかめるようにしたときも描き直す。後回しの描き直し（batchDraw）だと、
  // 次の画面の更新まで「どこを押すと何に当たるか」の情報が古いままで、すぐ運ぶと上の物をつかんでしまうので、その場で描く
  useEffect(() => {
    const transformer = transformerRef.current;
    const stage = stageRef.current;
    if (!transformer || !stage) return;
    const node = selectedKey ? stage.findOne(`#${selectedKey}`) : undefined;
    transformer.nodes(node ? [node] : []);
    transformer.getLayer()?.draw();
  }, [selectedKey, spread, picker.draggingPicked]);

  // 素材を運んでいる間は、入る先のコマ枠を光らせる。Option（Alt）を押していれば、どの枠にも入れない
  const showTarget = (altKey: boolean) => {
    const pointer = pointerOnSpread();
    const key = !altKey && pointer ? (frameAt(spread, pointer.x, pointer.y)?.key ?? null) : null;
    setTargetFrameKey((current) => (current === key ? current : key));
  };

  const events: NodeEvents = {
    onSelect: picker.select,
    onDragging: (item: EditorItem, rect, altKey, inFrame) => {
      if (item.type === "FRAME") return;
      showTarget(altKey);
      if (inFrame) setGhost({ item, rect });
    },
    onDragged: (item, rect, altKey) => {
      setTargetFrameKey(null);
      setGhost(null);
      const pointer = pointerOnSpread();
      onChange(item.key, rect, pointer ? { ...pointer, outsideFrames: altKey } : undefined);
    },
    onResized: (item, rect) => onChange(item.key, rect),
    onEditBalloon,
  };

  // 文字を入力している吹き出しの、文字を置く四角（画面の上の px。Stage の左上から）
  const editing = editingKey ? editingBalloonBox(spread, editingKey, scale) : null;

  // 引いている線で区切ったときの隙間を、枠の上に帯で見せる
  const splitPreview = line ? splitBand(spread, line.start, line.end, gaps) : null;

  const drop = useMaterialDrop({
    stageRef,
    pointer: pointerOnSpread,
    showTarget,
    clearTarget: () => setTargetFrameKey(null),
    onDropMaterial,
  });

  return (
    <div
      ref={areaRef}
      className={`SpreadCanvas${splitMode ? " is-splitting" : ""}${pasting ? " is-pasting" : ""}`}
      aria-label={messageFor("EDITOR_CANVAS_LABEL")}
      {...drop}
    >
      <div className="SpreadCanvas-stage">
        <Stage
          ref={stageRef}
          width={SPREAD_WIDTH * scale}
          height={PAGE_HEIGHT * scale}
          scaleX={scale}
          scaleY={scale}
          onMouseDown={(event) => {
            if (splitMode) {
              const pointer = pointerOnSpread();
              if (pointer) setLine({ start: pointer, end: pointer });
              return;
            }
            // 何も無い所（原稿用紙）を押したら、選ぶのをやめる
            if (event.target === event.target.getStage() || event.target.name() === "paper") {
              picker.select(null);
            }
          }}
          onMouseMove={() => {
            if (!line) return;
            const pointer = pointerOnSpread();
            if (pointer) setLine({ start: line.start, end: pointer });
          }}
          onMouseUp={() => {
            if (!line) return;
            setLine(null);
            onSplit(line.start, line.end);
          }}
          onMouseLeave={() => setLine(null)}
          onContextMenu={(event) => {
            event.evt.preventDefault();
            picker.openMenu();
          }}
        >
          <Layer>
            <Rect name="paper" width={SPREAD_WIDTH} height={PAGE_HEIGHT} fill="#FFFFFF" />
            <Line name={UI_ONLY} points={[PAGE_WIDTH, 0, PAGE_WIDTH, PAGE_HEIGHT]} stroke="#C7CBD1" strokeWidth={2} dash={[12, 8]} />
            {items.map((item) => (
              <ItemNode
                key={item.key}
                item={item}
                materialUrls={materialUrls}
                lineHitWidth={LINE_HIT_PX / scale}
                hiddenKey={ghost?.item.key ?? null}
                targetFrameKey={targetFrameKey}
                editingKey={editingKey}
                locked={splitMode || pasting}
                events={events}
              />
            ))}
            {ghost && (
              <Group name={UI_ONLY} x={ghost.rect.spreadX} y={ghost.rect.spreadY} opacity={0.75} listening={false}>
                <ItemContent
                  item={{ ...ghost.item, width: ghost.rect.width, height: ghost.rect.height }}
                  materialUrls={materialUrls}
                />
              </Group>
            )}
            {line && (
              <Line
                name={UI_ONLY}
                points={[line.start.x, line.start.y, line.end.x, line.end.y]}
                stroke="#2741B8"
                strokeWidth={3}
                dash={[10, 8]}
                listening={false}
              />
            )}
            {splitPreview && (
              <Rect name={UI_ONLY} {...splitPreview} fill="#2741B8" opacity={0.35} listening={false} />
            )}
            <Transformer
              ref={transformerRef}
              name={UI_ONLY}
              shouldOverdrawWholeArea={picker.draggingPicked}
              onClick={(event) => {
                if (picker.draggingPicked && event.target.name() === "back") picker.clickThrough();
              }}
              rotateEnabled={false}
              keepRatio={selected?.type === "IMAGE"}
              enabledAnchors={
                selected?.type === "IMAGE"
                  ? ["top-left", "top-right", "bottom-left", "bottom-right"]
                  : undefined
              }
            />
            {pasting && onPaste && <PasteLayer spread={spread} pointer={pointerOnSpread} onPaste={onPaste} />}
          </Layer>
        </Stage>
        {editing && (
          <BalloonTextEditor
            key={editing.item.key}
            text={editing.item.text ?? ""}
            vertical={editing.item.writingDirection !== "HORIZONTAL"}
            left={editing.left}
            top={editing.top}
            width={editing.width}
            height={editing.height}
            fontSize={BALLOON_FONT_SIZE * scale}
            fontFamily={BALLOON_FONT_FAMILY}
            onDone={(text) => onBalloonTextDone(editing.item.key, text)}
          />
        )}
        {picker.menu && (
          <ItemPickMenu {...picker.menu} materialUrls={materialUrls} onPick={picker.pick} onClose={picker.closeMenu} />
        )}
      </div>
    </div>
  );
}

export default SpreadCanvas;
