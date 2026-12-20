export type Folder = {

  id: number;

  name: string;

  // アイコンにする絵（素材の ID）。無ければ、フォルダの最初の素材をアイコンにする
  iconMaterialId?: number | null;

  // 名前やアイコンの絵を変えたときに新しくなる（素材を足しても変わらない）
  updatedAt?: string;

}
