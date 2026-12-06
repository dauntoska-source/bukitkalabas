import { SceneId } from '../types/game';
import { getKbtStationForScene } from './kbtStations';

export const VENDING_MACHINE_FOOTPRINT = {
  scene: 'AREA_1A' as const,
  tx1: 41,
  ty1: 14,
  tx2: 42,
  ty2: 15,
  spawnX: 42.0,
  spawnY: 16.65,
};

export type VendingSection = 'MAKANAN' | 'MINUMAN' | 'ROKOK';

interface VendingCatalogItem {
  id: string;
  section: VendingSection;
  code: string;
  tag: string;
}

export const VENDING_CATALOG: VendingCatalogItem[] = [
  // Makanan (banyak menambah Health, efek minor Mood/Speed)
  { id: 'roti_tawar', section: 'MAKANAN', code: 'A1', tag: 'Roti Harian' },
  { id: 'kebab_turki', section: 'MAKANAN', code: 'A2', tag: 'Kebab Panggang' },
  { id: 'hamburger_beef', section: 'MAKANAN', code: 'A3', tag: 'Burger Daging' },
  { id: 'sushi_roll', section: 'MAKANAN', code: 'A4', tag: 'Sushi Roll' },
  { id: 'ramen_hangat', section: 'MAKANAN', code: 'A5', tag: 'Ramen Kuah' },

  // Minuman (banyak menambah Speed, efek minor Health/Mood)
  { id: 'chocolatos_boba', section: 'MINUMAN', code: 'B1', tag: 'Cokelat Boba' },
  { id: 'hot_espresso', section: 'MINUMAN', code: 'B2', tag: 'Kopi Shot Panas' },
  { id: 'iced_americano', section: 'MINUMAN', code: 'B3', tag: 'Kopi Hitam Dingin' },
  { id: 'milkshake_segar', section: 'MINUMAN', code: 'B4', tag: 'Susu Kocok Dingin' },
  { id: 'hot_cappuccino', section: 'MINUMAN', code: 'B5', tag: 'Kopi Susu Busa' },
  { id: 'iced_matcha', section: 'MINUMAN', code: 'B6', tag: 'Matcha Latte Dingin' },
  { id: 'hot_mocca', section: 'MINUMAN', code: 'B7', tag: 'Kopi Cokelat Panas' },

  // Rokok Putihan (khusus menambah Mood saja)
  { id: 'rokok_camel', section: 'ROKOK', code: 'C1', tag: 'Rokok Putihan' },
  { id: 'rokok_dunhill', section: 'ROKOK', code: 'C2', tag: 'Rokok Putihan' },
  { id: 'rokok_lucky_strike', section: 'ROKOK', code: 'C3', tag: 'Rokok Putihan' },
  { id: 'rokok_esse', section: 'ROKOK', code: 'C4', tag: 'Rokok Putihan Slim' },
  { id: 'rokok_mild_seven', section: 'ROKOK', code: 'C5', tag: 'Rokok Putihan Impor' },
  { id: 'rokok_marlboro', section: 'ROKOK', code: 'C6', tag: 'Rokok Putihan Premium' },
];

export function isVendingSolidTile(scene: SceneId, tx: number, ty: number): boolean {
  if (scene !== VENDING_MACHINE_FOOTPRINT.scene) return false;
  return (
    tx >= VENDING_MACHINE_FOOTPRINT.tx1 &&
    tx <= VENDING_MACHINE_FOOTPRINT.tx2 &&
    ty >= VENDING_MACHINE_FOOTPRINT.ty1 &&
    ty <= VENDING_MACHINE_FOOTPRINT.ty2
  );
}

export function isPointInVendingClickBounds(scene: SceneId, wx: number, wy: number): boolean {
  if (scene !== VENDING_MACHINE_FOOTPRINT.scene) return false;
  // Strictly avoid overlapping KBT2 booth click area to the left (tx: 35..39)
  const kbt = getKbtStationForScene('AREA_1A');
  const minX = kbt ? Math.max(VENDING_MACHINE_FOOTPRINT.tx1 - 0.15, kbt.tx2 + 1 + 0.56) : VENDING_MACHINE_FOOTPRINT.tx1 - 0.15;
  return (
    wx >= minX &&
    wx <= VENDING_MACHINE_FOOTPRINT.tx2 + 1.15 &&
    wy >= VENDING_MACHINE_FOOTPRINT.ty1 - 1.35 &&
    wy <= VENDING_MACHINE_FOOTPRINT.ty2 + 1.08
  );
}

export function isPlayerNearVending(scene: SceneId, px: number, py: number): boolean {
  if (scene !== VENDING_MACHINE_FOOTPRINT.scene) return false;
  const clampedX = Math.max(
    VENDING_MACHINE_FOOTPRINT.tx1,
    Math.min(VENDING_MACHINE_FOOTPRINT.tx2 + 1, px)
  );
  const clampedY = Math.max(
    VENDING_MACHINE_FOOTPRINT.ty1,
    Math.min(VENDING_MACHINE_FOOTPRINT.ty2 + 1, py)
  );
  return Math.hypot(px - clampedX, py - clampedY) <= 1.0;
}
