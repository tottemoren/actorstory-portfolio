// 編集アイコンの絵。ライブラリを足さず、線だけの小さな SVG で描く（色は文字の色に合わせる）

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg className="ToolIcon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

export function UndoIcon() {
  return (
    <Icon>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </Icon>
  );
}

export function DeleteIcon() {
  return (
    <Icon>
      <path d="M4 7h16" />
      <path d="M10 11v6M14 11v6" />
      <path d="M6 7l1 13h10l1-13" />
      <path d="M9 7V4h6v3" />
    </Icon>
  );
}

// 基本枠：ページの形の中に、余白を取った枠
export function BaseFrameIcon() {
  return (
    <Icon>
      <rect x="4" y="3" width="16" height="18" rx="1" />
      <rect x="7" y="6" width="10" height="12" />
    </Icon>
  );
}

// 枠から出す：枠の中から外へ向かう矢印
export function ReleaseIcon() {
  return (
    <Icon>
      <path d="M14 4H4v16h16V10" />
      <path d="M11 13 21 3" />
      <path d="M15 3h6v6" />
    </Icon>
  );
}

// 区切る：枠の中に引いた線
export function SplitIcon() {
  return (
    <Icon>
      <rect x="4" y="4" width="16" height="16" rx="1" />
      <path d="M4 11h16M4 13h16" />
    </Icon>
  );
}

// 吹き出しを追加：楕円と、その中の線
export function BalloonIcon() {
  return (
    <Icon>
      <ellipse cx="12" cy="11" rx="9" ry="7" />
      <path d="M8 17.5 6 21l5-2.5" />
    </Icon>
  );
}

// 縦書き・横書きを切り替える：縦の線と横の線
export function WritingDirectionIcon() {
  return (
    <Icon>
      <path d="M8 4v16M5 7l3-3 3 3" />
      <path d="M13 16h7M17 13l3 3-3 3" />
    </Icon>
  );
}

// 重ね順：2枚の四角のうち、手前の1枚と矢印
export function ForwardIcon() {
  return (
    <Icon>
      <rect x="9" y="9" width="11" height="11" rx="1" />
      <path d="M4 15V5a1 1 0 0 1 1-1h10" />
    </Icon>
  );
}

export function BackwardIcon() {
  return (
    <Icon>
      <path d="M9 20H5a1 1 0 0 1-1-1V9" />
      <rect x="9" y="4" width="11" height="11" rx="1" strokeDasharray="2.5 2" />
      <path d="M9 9h6v6" />
    </Icon>
  );
}

// 最前面へ・最背面へ：上・下の線まで届く矢印
export function FrontIcon() {
  return (
    <Icon>
      <path d="M5 4h14" />
      <path d="M12 20V8M7 13l5-5 5 5" />
    </Icon>
  );
}

export function BackIcon() {
  return (
    <Icon>
      <path d="M5 20h14" />
      <path d="M12 4v12M7 11l5 5 5-5" />
    </Icon>
  );
}
