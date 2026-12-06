import { getPlayerLevel, SEASONS } from '../data/cropsAndItems';
import { SCENE_MAPS } from '../engine/maps';
import { SaveData, SceneId, Season } from '../types/game';
import {
  DEFAULT_FARM_NAME,
  DEFAULT_PLAYER_NAME,
  formatSaveFileDisplayName,
  normalizeStoredIdentityName,
} from './playerIdentity';

export type SaveSlotId = 1 | 2 | 3;

export const SAVE_SLOT_IDS: readonly SaveSlotId[] = [1, 2, 3] as const;
export const LEGACY_SAVE_KEY = 'nusa_tani_save_v1';
const ACTIVE_SLOT_KEY = 'nusa_tani_active_slot_v1';
export const TREE_LAYOUT_VERSION = 26;

export interface SaveSlotSummary {
  slotId: SaveSlotId;
  exists: boolean;
  savedAt: number | null;
  playerName?: string;
  farmName?: string;
  saveDisplayName?: string;
  year?: number;
  season?: Season;
  seasonLabel?: string;
  dayInSeason?: number;
  gold?: number;
  xp?: number;
  level?: number;
  scene?: SceneId;
  sceneName?: string;
}

type StoredSavePayload = Partial<SaveData> & {
  savedAt?: number;
  treeLayoutVersion?: number;
  ownerUid?: string;
};

export function getSaveSlotKey(slotId: SaveSlotId): string {
  return `nusa_tani_save_slot_${slotId}_v1`;
}

export function getActiveSaveSlot(): SaveSlotId {
  try {
    const raw = localStorage.getItem(ACTIVE_SLOT_KEY);
    if (raw === '1' || raw === '2' || raw === '3') {
      return Number(raw) as SaveSlotId;
    }
  } catch {
    // Ignore storage access errors
  }
  return 1;
}

export function setActiveSaveSlot(slotId: SaveSlotId): void {
  try {
    localStorage.setItem(ACTIVE_SLOT_KEY, String(slotId));
  } catch {
    // Ignore storage access errors
  }
}

export function requestPersistentDeviceStorage(): void {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      void navigator.storage.persist().catch(() => {});
    }
  } catch {
    // Ignore unsupported environments
  }
}

export function migrateLegacySaveToSlot1(): void {
  try {
    const slot1Key = getSaveSlotKey(1);
    const legacyRaw = localStorage.getItem(LEGACY_SAVE_KEY);
    if (!legacyRaw) return;
    if (!localStorage.getItem(slot1Key)) {
      const parsed = JSON.parse(legacyRaw) as StoredSavePayload;
      const stamped: StoredSavePayload = {
        ...parsed,
        savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
      };
      localStorage.setItem(slot1Key, JSON.stringify(stamped));
      setActiveSaveSlot(1);
    }
    localStorage.removeItem(LEGACY_SAVE_KEY);
  } catch (err) {
    console.error('Failed to migrate legacy save to slot 1:', err);
  }
}

export function readRawSaveSlot(slotId: SaveSlotId): StoredSavePayload | null {
  try {
    const raw = localStorage.getItem(getSaveSlotKey(slotId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSavePayload;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeRawSaveSlot(slotId: SaveSlotId, data: SaveData, ownerUid?: string): number {
  const savedAt = Date.now();
  const payload: StoredSavePayload = {
    ...data,
    savedAt,
    treeLayoutVersion: TREE_LAYOUT_VERSION,
    ...(ownerUid ? { ownerUid } : {}),
  };
  localStorage.setItem(getSaveSlotKey(slotId), JSON.stringify(payload));
  return savedAt;
}

export function writeStoredSavePayload(slotId: SaveSlotId, payload: StoredSavePayload): void {
  localStorage.setItem(getSaveSlotKey(slotId), JSON.stringify(payload));
}

export function deleteSaveSlot(slotId: SaveSlotId): void {
  try {
    localStorage.removeItem(getSaveSlotKey(slotId));
  } catch (err) {
    console.error(`Failed to delete save slot ${slotId}:`, err);
  }
}

export function getSaveSlotSummaries(): SaveSlotSummary[] {
  return SAVE_SLOT_IDS.map((slotId) => {
    const raw = readRawSaveSlot(slotId);
    if (!raw) {
      return {
        slotId,
        exists: false,
        savedAt: null,
      };
    }
    const season: Season =
      typeof raw.season === 'string' && Object.prototype.hasOwnProperty.call(SEASONS, raw.season)
        ? (raw.season as Season)
        : 'MARENG';
    const rawScene =
      typeof raw.scene === 'string' && Object.prototype.hasOwnProperty.call(SCENE_MAPS, raw.scene)
        ? (raw.scene as SceneId)
        : 'FARM';
    const scene: SceneId = rawScene === 'ARCADE_ARENA' ? 'AREA_1A' : rawScene;
    const xp = typeof raw.xp === 'number' && Number.isFinite(raw.xp) ? Math.max(0, raw.xp) : 0;
    const savedAt =
      typeof raw.savedAt === 'number' && Number.isFinite(raw.savedAt) ? raw.savedAt : null;
    const year =
      typeof raw.year === 'number' && Number.isFinite(raw.year) ? Math.max(1, Math.floor(raw.year)) : 1;
    const dayInSeason =
      typeof raw.dayInSeason === 'number' && Number.isFinite(raw.dayInSeason)
        ? Math.max(1, Math.floor(raw.dayInSeason))
        : 1;
    const gold =
      typeof raw.gold === 'number' && Number.isFinite(raw.gold) ? Math.max(0, Math.floor(raw.gold)) : 0;
    const playerName = normalizeStoredIdentityName(raw.playerName, DEFAULT_PLAYER_NAME);
    const farmName = normalizeStoredIdentityName(raw.farmName, DEFAULT_FARM_NAME);
    const saveDisplayName = formatSaveFileDisplayName(playerName, farmName);
    return {
      slotId,
      exists: true,
      savedAt,
      playerName,
      farmName,
      saveDisplayName,
      year,
      season,
      seasonLabel: SEASONS[season].name,
      dayInSeason,
      gold,
      xp,
      level: getPlayerLevel(xp),
      scene,
      sceneName: SCENE_MAPS[scene].name,
    };
  });
}

export function formatSaveTimestamp(ts: number | null): string {
  if (!ts) return 'Tersimpan di perangkat ini';
  try {
    return new Date(ts).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Tersimpan di perangkat ini';
  }
}
