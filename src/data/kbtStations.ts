import { SceneId } from '../types/game';

export type OutdoorSceneId = Exclude<SceneId, 'HOUSE' | 'ARCADE_ARENA' | 'PLANTING_RACE'>;
type KbtVariant = 'KBT1' | 'KBT2';

export const KBT_TRAVEL_COST = 750;

export interface KbtStationDef {
  scene: OutdoorSceneId;
  variant: KbtVariant;
  boothName: 'KBT1 by TMD' | 'KBT2 by TMD';
  areaTitle: string;
  areaSubtitle: string;
  elevationText: string;
  tx1: number;
  ty1: number;
  tx2: number;
  ty2: number;
  spawnX: number;
  spawnY: number;
  mapRelX: number;
  mapRelY: number;
}

export const KBT_STATIONS: Record<OutdoorSceneId, KbtStationDef> = {
  FARM: {
    scene: 'FARM',
    variant: 'KBT1',
    boothName: 'KBT1 by TMD',
    areaTitle: 'Area 0 · Kebun Kita',
    areaSubtitle: 'Sebelah kanan sungai irigasi',
    elevationText: 'Tingkat +1',
    tx1: 21,
    ty1: 10,
    tx2: 22,
    ty2: 11,
    spawnX: 22.0,
    spawnY: 12.55,
    mapRelX: 22 / 42,
    mapRelY: 10.6 / 42,
  },
  AREA_1A: {
    scene: 'AREA_1A',
    variant: 'KBT2',
    boothName: 'KBT2 by TMD',
    areaTitle: 'Area 1A · Alun-Alun Desa',
    areaSubtitle: 'Selatan jalan timur Alun-Alun',
    elevationText: 'Tingkat +2',
    tx1: 35,
    ty1: 14,
    tx2: 39,
    ty2: 15,
    spawnX: 37.5,
    spawnY: 16.65,
    mapRelX: 37.5 / 84,
    mapRelY: 15.0 / 42,
  },
  AREA_1D: {
    scene: 'AREA_1D',
    variant: 'KBT1',
    boothName: 'KBT1 by TMD',
    areaTitle: 'Area 1B · Hamparan Hijau',
    areaSubtitle: 'Simpang selatan jalan batu',
    elevationText: 'Tingkat +2',
    tx1: 35,
    ty1: 28,
    tx2: 36,
    ty2: 29,
    spawnX: 36.0,
    spawnY: 30.55,
    mapRelX: 36 / 84,
    mapRelY: 29 / 42,
  },
  LAB: {
    scene: 'LAB',
    variant: 'KBT2',
    boothName: 'KBT2 by TMD',
    areaTitle: 'Area 1C · Lab PT TMD',
    areaSubtitle: 'Sisi timur gerbang Lab',
    elevationText: 'Tingkat +4',
    tx1: 27,
    ty1: 24,
    tx2: 31,
    ty2: 25,
    spawnX: 29.5,
    spawnY: 26.55,
    mapRelX: 29.5 / 51,
    mapRelY: 25 / 42,
  },
  ORCHARD: {
    scene: 'ORCHARD',
    variant: 'KBT2',
    boothName: 'KBT2 by TMD',
    areaTitle: 'Area 1D · Kebun PT TMD',
    areaSubtitle: 'Sisi timur perempatan kebun',
    elevationText: 'Tingkat +3',
    tx1: 27,
    ty1: 22,
    tx2: 31,
    ty2: 23,
    spawnX: 29.5,
    spawnY: 24.55,
    mapRelX: 29.5 / 51,
    mapRelY: 23 / 42,
  },
  FOREST: {
    scene: 'FOREST',
    variant: 'KBT1',
    boothName: 'KBT1 by TMD',
    areaTitle: 'Area 2A · Hutan & Sungai',
    areaSubtitle: 'Utara jalan setapak hutan',
    elevationText: 'Tingkat +2',
    tx1: 12,
    ty1: 17,
    tx2: 13,
    ty2: 18,
    spawnX: 13.0,
    spawnY: 19.55,
    mapRelX: 13 / 42,
    mapRelY: 18 / 42,
  },
  CLIFF: {
    scene: 'CLIFF',
    variant: 'KBT1',
    boothName: 'KBT1 by TMD',
    areaTitle: 'Area 2B · Tebing & Bukit Batu',
    areaSubtitle: 'Pelataran batu jalur barat',
    elevationText: 'Tingkat +3',
    tx1: 14,
    ty1: 17,
    tx2: 15,
    ty2: 18,
    spawnX: 15.0,
    spawnY: 19.55,
    mapRelX: 15 / 42,
    mapRelY: 18 / 42,
  },
  AREA_3A: {
    scene: 'AREA_3A',
    variant: 'KBT1',
    boothName: 'KBT1 by TMD',
    areaTitle: 'AREA 3A · Pantai & Tambak',
    areaSubtitle: 'Pesisir pasir timur muara',
    elevationText: '0 mdpl',
    tx1: 38,
    ty1: 8,
    tx2: 39,
    ty2: 9,
    spawnX: 39.0,
    spawnY: 10.55,
    mapRelX: 39 / 93,
    mapRelY: 9.4 / 42,
  },
  AREA_3B: {
    scene: 'AREA_3B',
    variant: 'KBT1',
    boothName: 'KBT1 by TMD',
    areaTitle: 'AREA 3B · Tebing & Bukit Pasir',
    areaSubtitle: 'Pelataran batu barat celah bukit',
    elevationText: 'Tingkat +1',
    tx1: 54,
    ty1: 14,
    tx2: 55,
    ty2: 15,
    spawnX: 55.0,
    spawnY: 16.55,
    mapRelX: 55 / 93,
    mapRelY: 15 / 42,
  },
  PEAK: {
    scene: 'PEAK',
    variant: 'KBT1',
    boothName: 'KBT1 by TMD',
    areaTitle: 'AREA 4A · Lembah Misteri',
    areaSubtitle: 'Sisi timur jalur masuk gua',
    elevationText: '0 mdpl',
    tx1: 22,
    ty1: 12,
    tx2: 23,
    ty2: 13,
    spawnX: 23.0,
    spawnY: 14.55,
    mapRelX: 23 / 42,
    mapRelY: 13 / 42,
  },
  AREA_3A_WEST: {
    scene: 'AREA_3A_WEST',
    variant: 'KBT1',
    boothName: 'KBT1 by TMD',
    areaTitle: 'AREA 4B · Lembah Barat',
    areaSubtitle: 'Utara pertigaan menuju 1A',
    elevationText: 'Tingkat +1',
    tx1: 23,
    ty1: 51,
    tx2: 24,
    ty2: 52,
    spawnX: 24.0,
    spawnY: 53.55,
    mapRelX: 24 / 42,
    mapRelY: 52 / 84,
  },
};

const KBT_DESTINATION_ORDER: OutdoorSceneId[] = [
  'FARM',
  'AREA_1A',
  'AREA_1D',
  'LAB',
  'ORCHARD',
  'FOREST',
  'CLIFF',
  'AREA_3A',
  'AREA_3B',
  'PEAK',
  'AREA_3A_WEST',
];

export const KBT_STATION_LIST: KbtStationDef[] = KBT_DESTINATION_ORDER.map((id) => KBT_STATIONS[id]);

export function getKbtStationForScene(scene: SceneId): KbtStationDef | null {
  if (scene === 'HOUSE' || scene === 'ARCADE_ARENA' || scene === 'PLANTING_RACE') return null;
  return KBT_STATIONS[scene];
}

export function isKbtSolidTile(scene: SceneId, tx: number, ty: number): boolean {
  const st = getKbtStationForScene(scene);
  if (!st) return false;
  return tx >= st.tx1 && tx <= st.tx2 && ty >= st.ty1 && ty <= st.ty2;
}

export function isPointInKbtClickBounds(scene: SceneId, wx: number, wy: number): boolean {
  const st = getKbtStationForScene(scene);
  if (!st) return false;
  const marginX = st.variant === 'KBT2' ? 0.55 : 0.18;
  return (
    wx >= st.tx1 - marginX &&
    wx <= st.tx2 + 1 + marginX &&
    wy >= st.ty1 - 1.35 &&
    wy <= st.ty2 + 1.08
  );
}

export function isPlayerNearKbt(scene: SceneId, px: number, py: number): boolean {
  const st = getKbtStationForScene(scene);
  if (!st) return false;
  const clampedX = Math.max(st.tx1, Math.min(st.tx2 + 1, px));
  const clampedY = Math.max(st.ty1, Math.min(st.ty2 + 1, py));
  return Math.hypot(px - clampedX, py - clampedY) <= 1.0;
}
