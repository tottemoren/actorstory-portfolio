// 編集キャンバスに描く1つ1つの物（素材・コマ枠・枠の中の物・吹き出し）。
// 描くことと、操作（選ぶ・動かす・大きさを変える）を、見開きの左上からの位置にして SpreadCanvas へ伝えることだけを行う

import { useEffect, useState } from "react";
import { Ellipse, Group, Image as KonvaImage, Rect, Text } from "react-konva";
import type Konva from "konva";

import { resolveImageSrc } from "../../../utils/imageSrc";
import {
  BALLOON_FONT_FAMILY,
  BALLOON_FONT_SIZE,
  balloonTextBox,
  layoutVertical,
} from "../editor/balloonText";
import type { CanvasItem, EditorItem } from "../editor/canvasConvert";
import type { SpreadRect } from "../editor/frameEdits";
import { IMAGE_LOADING } from "./exportStage";

const INK = "#111111";
// 素材を運んでいるときに、入る先のコマ枠を光らせる色（theme.css の --color-accent と同じ）
const TARGET = "#2741B8";

export type NodeEvents = {
  onSelect: (key: string) => void;
  // 動かしている途中と、動かし終えたとき。altKey は Option（Alt）を押しているか
  onDragging: (item: EditorItem, rect: SpreadRect, altKey: boolean, inFrame: boolean) => void;
  onDragged: (item: EditorItem, rect: SpreadRect, altKey: boolean) => void;
  onResized: (item: EditorItem, rect: SpreadRect) => void;
  // 吹き出しをダブルクリックして、文字の入力を始める
  onEditBalloon: (key: string) => void;
};

function useHtmlImage(url: string | undefined): HTMLImageElement | undefined {
  const [loaded, setLoaded] = useState<{ url: string; image: HTMLImageElement } | null>(null);
  useEffect(() => {
    if (!url) return;
    const image = new window.Image();
    // 素材はバックエンド（別の住所）から来る。読み込みの許可を求めて読み込まないと、
    // キャンバスが「よその絵が混ざった」扱いになり、PNG に書き出せない（/uploads/** の CORS はサーバーで許可済み）。src より先に付ける
    image.crossOrigin = "anonymous";
    image.onload = () => setLoaded({ url, image });
    image.src = resolveImageSrc(url);
    return () => {
      image.onload = null;
    };
  }, [url]);
  return loaded && loaded.url === url ? loaded.image : undefined;
}

export function MaterialImage({ url, width, height }: { url: string | undefined; width: number; height: number }) {
  const image = useHtmlImage(url);
  // 絵が読み込まれるまで（または素材が消されたとき）は、灰色の四角を出す
  return image ? (
    <KonvaImage image={image} width={width} height={height} />
  ) : (
    <Rect name={url ? IMAGE_LOADING : undefined} width={width} height={height} fill="#E3E5E8" />
  );
}

// 吹き出し：楕円と、縦書き・横書きの文字（CreateManga.md No.7）。文字を入力している間は、入力欄と重ならないよう文字を出さない
function Balloon({ item, hideText }: { item: EditorItem; hideText: boolean }) {
  const box = balloonTextBox(item.width, item.height);
  const text = item.text ?? "";
  return (
    <>
      <Ellipse
        x={item.width / 2}
        y={item.height / 2}
        radiusX={item.width / 2}
        radiusY={item.height / 2}
        fill="#FFFFFF"
        stroke={INK}
        strokeWidth={3}
      />
      {!hideText &&
        (item.writingDirection === "HORIZONTAL" ? (
          <Text
            text={text}
            {...box}
            align="center"
            verticalAlign="middle"
            wrap="char"
            fontSize={BALLOON_FONT_SIZE}
            fontFamily={BALLOON_FONT_FAMILY}
            fill={INK}
          />
        ) : (
          layoutVertical(text, box).map((placed, index) => (
            <Text
              key={index}
              text={placed.char}
              x={placed.x + BALLOON_FONT_SIZE / 2}
              y={placed.y + BALLOON_FONT_SIZE / 2}
              offsetX={BALLOON_FONT_SIZE / 2}
              offsetY={BALLOON_FONT_SIZE / 2}
              width={BALLOON_FONT_SIZE}
              height={BALLOON_FONT_SIZE}
              align="center"
              verticalAlign="middle"
              rotation={placed.rotate ? 90 : 0}
              fontSize={BALLOON_FONT_SIZE}
              fontFamily={BALLOON_FONT_FAMILY}
              fill={INK}
            />
          ))
        ))}
    </>
  );
}

// 素材・吹き出しの中身（ページの上でも、枠の中でも、運んでいる途中の写しでも同じものを描く）
export function ItemContent({
  item,
  materialUrls,
  editingKey = null,
}: {
  item: EditorItem;
  materialUrls: Record<number, string>;
  editingKey?: string | null;
}) {
  if (item.type === "BALLOON") return <Balloon item={item} hideText={editingKey === item.key} />;
  const url = item.materialId !== undefined ? materialUrls[item.materialId] : undefined;
  return <MaterialImage url={url} width={item.width} height={item.height} />;
}

// テスト（E2E）で図形を探すための目印。stage.find(".item")・stage.find(".balloon") のように探せる。id は key
function nameOf(item: EditorItem): string {
  return `item ${item.type.toLowerCase()}`;
}

// Konva の大きさの変更は「拡大率」になるので、幅・高さに直して拡大率を1に戻す。位置は見開きの左上からにする
function readRect(node: Konva.Node, item: EditorItem, offsetX: number, offsetY: number): SpreadRect {
  const width = item.width * node.scaleX();
  const height = item.height * node.scaleY();
  node.scaleX(1);
  node.scaleY(1);
  return { spreadX: offsetX + node.x(), spreadY: offsetY + node.y(), width, height };
}

// 枠の中の素材の操作が、外側のコマ枠にも届いて枠まで動いたことにならないよう、自分の操作だけを扱う
function own(event: Konva.KonvaEventObject<Event>): boolean {
  return event.target === event.currentTarget;
}

function altKeyOf(event: Konva.KonvaEventObject<Event>): boolean {
  return (event.evt as MouseEvent).altKey === true;
}

type DragProps = {
  item: EditorItem;
  offsetX: number;
  offsetY: number;
  inFrame: boolean;
  // 区切るモードの間は、線を引くために、物を選んだり動かしたりしない
  locked: boolean;
  events: NodeEvents;
};

// 動かす・大きさを変える・選ぶ、の扱いをまとめる
function dragHandlers({ item, offsetX, offsetY, inFrame, locked, events }: DragProps) {
  if (locked) return { draggable: false };
  return {
    draggable: true,
    onMouseDown: (event: Konva.KonvaEventObject<MouseEvent>) => {
      event.cancelBubble = true;
      events.onSelect(item.key);
    },
    onTap: (event: Konva.KonvaEventObject<Event>) => {
      event.cancelBubble = true;
      events.onSelect(item.key);
    },
    onDragMove: (event: Konva.KonvaEventObject<DragEvent>) => {
      if (own(event)) events.onDragging(item, readRect(event.target, item, offsetX, offsetY), altKeyOf(event), inFrame);
    },
    onDragEnd: (event: Konva.KonvaEventObject<DragEvent>) => {
      if (own(event)) events.onDragged(item, readRect(event.target, item, offsetX, offsetY), altKeyOf(event));
    },
    onTransformEnd: (event: Konva.KonvaEventObject<Event>) => {
      if (own(event)) events.onResized(item, readRect(event.target, item, offsetX, offsetY));
    },
    ...(item.type === "BALLOON"
      ? {
          onDblClick: (event: Konva.KonvaEventObject<MouseEvent>) => {
            event.cancelBubble = true;
            events.onEditBalloon(item.key);
          },
          onDblTap: (event: Konva.KonvaEventObject<Event>) => {
            event.cancelBubble = true;
            events.onEditBalloon(item.key);
          },
        }
      : {}),
  };
}

// コマ枠の大きさは、枠の紙（白い四角）で測る。
// Konva は切り取り（clip）を大きさの計算に入れないので、そのままだと枠からはみ出た素材の分まで、持ち手の枠が大きくなる
const FRAME_PAPER = "frame-paper";

function measureByPaper(group: Konva.Group | null) {
  if (!group) return;
  const original = Object.getPrototypeOf(group).getClientRect;
  group.getClientRect = (config) => {
    const paper = group.findOne(`.${FRAME_PAPER}`);
    return paper ? paper.getClientRect(config) : original.call(group, config);
  };
}

type ItemNodeProps = {
  item: CanvasItem;
  materialUrls: Record<number, string>;
  // 運んでいる途中で、枠の外にも描いている（写しを出している）素材。元の方は見えなくする
  hiddenKey: string | null;
  targetFrameKey: string | null;
  editingKey: string | null;
  locked: boolean;
  events: NodeEvents;
  // 枠の線をつかめる幅（仮の原稿用紙の上の値）。中の素材が枠いっぱいでも、線の近くを押せば枠を選べるようにする
  lineHitWidth: number;
};

export function ItemNode({
  item,
  materialUrls,
  hiddenKey,
  targetFrameKey,
  editingKey,
  locked,
  events,
  lineHitWidth,
}: ItemNodeProps) {
  const handlers = dragHandlers({ item, offsetX: 0, offsetY: 0, inFrame: false, locked, events });

  if (item.type === "FRAME") {
    const isTarget = targetFrameKey === item.key;
    return (
      <Group ref={measureByPaper} id={item.key} name={nameOf(item)} x={item.spreadX} y={item.y} {...handlers}>
        <Rect name={FRAME_PAPER} width={item.width} height={item.height} fill="#FFFFFF" />
        {/* コマ枠の中の素材・吹き出しは、枠の外を表示しない（M3） */}
        <Group clipX={0} clipY={0} clipWidth={item.width} clipHeight={item.height}>
          {[...(item.children ?? [])]
            .sort((a, b) => a.zIndex - b.zIndex)
            .map((child) => (
              <Group
                key={child.key}
                id={child.key}
                name={nameOf(child)}
                x={child.x}
                y={child.y}
                opacity={hiddenKey === child.key ? 0 : 1}
                {...dragHandlers({ item: child, offsetX: item.spreadX, offsetY: item.y, inFrame: true, locked, events })}
              >
                <ItemContent item={child} materialUrls={materialUrls} editingKey={editingKey} />
              </Group>
            ))}
        </Group>
        <Rect
          width={item.width}
          height={item.height}
          stroke={isTarget ? TARGET : INK}
          strokeWidth={isTarget ? 8 : 4}
          fillEnabled={false}
          hitStrokeWidth={lineHitWidth}
        />
      </Group>
    );
  }

  return (
    <Group id={item.key} name={nameOf(item)} x={item.spreadX} y={item.y} {...handlers}>
      <ItemContent item={item} materialUrls={materialUrls} editingKey={editingKey} />
    </Group>
  );
}
