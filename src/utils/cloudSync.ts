import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
} from 'firebase/firestore';
import { getPlayerLevel, SEASONS } from '../data/cropsAndItems';
import { SCENE_MAPS } from '../engine/maps';
import { SaveData } from '../types/game';
import {
  clearFirestoreWriteCooldown,
  db,
  isFirestoreWritePaused,
  isOfflineError,
  isQuotaError,
  markFirestoreWriteQuotaExceeded,
} from './firebase';
import { formatSaveFileDisplayName } from './playerIdentity';
import {
  readRawSaveSlot,
  SaveSlotId,
  SAVE_SLOT_IDS,
  writeStoredSavePayload,
} from './saveStorage';

export interface CloudSlotMetadata {
  slotId: SaveSlotId;
  exists: boolean;
  savedAt: number | null;
  playerName?: string;
  farmName?: string;
  saveDisplayName?: string;
  level?: number;
  gold?: number;
  year?: number;
  season?: string;
  seasonLabel?: string;
  dayInSeason?: number;
  sceneName?: string;
}

const PROFILE_SYNC_CACHE_PREFIX = 'bk_profile_synced_';
const PROFILE_SYNC_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 hours

export function createEmptyCloudSlots(): Record<SaveSlotId, CloudSlotMetadata> {
  return {
    1: { slotId: 1, exists: false, savedAt: null },
    2: { slotId: 2, exists: false, savedAt: null },
    3: { slotId: 3, exists: false, savedAt: null },
  };
}

export function buildCloudSlotMetadata(
  slotId: SaveSlotId,
  data: Partial<SaveData>,
  savedAt: number
): CloudSlotMetadata {
  const playerName = data.playerName || 'Petani';
  const farmName = data.farmName || 'Kebun Ku';
  const season = data.season && SEASONS[data.season] ? data.season : 'MARENG';
  const scene = data.scene && SCENE_MAPS[data.scene] ? data.scene : 'FARM';
  const xp = typeof data.xp === 'number' && Number.isFinite(data.xp) ? Math.max(0, data.xp) : 0;
  return {
    slotId,
    exists: true,
    savedAt,
    playerName,
    farmName,
    saveDisplayName: formatSaveFileDisplayName(playerName, farmName),
    level: getPlayerLevel(xp),
    gold: typeof data.gold === 'number' && Number.isFinite(data.gold) ? Math.max(0, Math.floor(data.gold)) : 0,
    year: typeof data.year === 'number' && Number.isFinite(data.year) ? Math.max(1, Math.floor(data.year)) : 1,
    season,
    seasonLabel: SEASONS[season]?.name,
    dayInSeason:
      typeof data.dayInSeason === 'number' && Number.isFinite(data.dayInSeason)
        ? Math.max(1, Math.floor(data.dayInSeason))
        : 1,
    sceneName: SCENE_MAPS[scene]?.name,
  };
}

// -------------------------------------------------------------
// Server-backed Cloud Sync Helpers (Zero-Quota Resilient Fallback)
// -------------------------------------------------------------
interface ServerSlotRecord {
  slotId: number;
  savedAt: number;
  savePayload: string;
  meta: Record<string, unknown>;
}

async function fetchServerSlots(
  userId: string
): Promise<Record<string, ServerSlotRecord> | null> {
  try {
    const res = await fetch(`/api/sync/slots/${encodeURIComponent(userId)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return (data.slots as Record<string, ServerSlotRecord>) || {};
  } catch {
    return null;
  }
}

async function uploadSlotToServer(
  userId: string,
  slotId: SaveSlotId,
  savedAt: number,
  savePayload: string,
  meta: CloudSlotMetadata
): Promise<boolean> {
  try {
    const res = await fetch(`/api/sync/slots/${encodeURIComponent(userId)}/${slotId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ savedAt, savePayload, meta }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function deleteSlotFromServer(
  userId: string,
  slotId: SaveSlotId
): Promise<boolean> {
  try {
    const res = await fetch(`/api/sync/slots/${encodeURIComponent(userId)}/${slotId}`, {
      method: 'DELETE',
    });
    return res.ok;
  } catch {
    return false;
  }
}

// -------------------------------------------------------------
// Public Sync Methods
// -------------------------------------------------------------
// Public Sync Methods
// -------------------------------------------------------------
export async function syncUserProfile(user: User): Promise<void> {
  if (isFirestoreWritePaused()) {
    return;
  }

  // Throttle profile writes to once every 24h per UID unless displayName/email changed
  const cacheKey = `${PROFILE_SYNC_CACHE_PREFIX}${user.uid}`;
  const signature = `${user.email || ''}|${user.displayName || ''}`;
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { at?: number; sig?: string };
        if (
          typeof parsed.at === 'number' &&
          Date.now() - parsed.at < PROFILE_SYNC_INTERVAL_MS &&
          parsed.sig === signature
        ) {
          return;
        }
      }
    } catch {
      // Ignore parse errors
    }
  }

  try {
    const userRef = doc(db, 'users', user.uid);
    await setDoc(
      userRef,
      {
        uid: user.uid,
        email: (user.email || '').slice(0, 200),
        displayName: (user.displayName || 'Pemain Bukit Kalabas').slice(0, 100),
        photoURL: (user.photoURL || '').slice(0, 500),
        updatedAt: new Date().toISOString().slice(0, 50),
      },
      { merge: true }
    );
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), sig: signature }));
      } catch {
        // Ignore storage errors
      }
    }
  } catch (error) {
    if (isQuotaError(error)) {
      markFirestoreWriteQuotaExceeded();
      console.warn('User profile sync paused: Firestore daily write quota reached.');
      return;
    }
    if (isOfflineError(error)) {
      return;
    }
    console.warn('Non-fatal user profile sync notice:', error);
  }
}

export async function uploadSlotToCloud(
  userId: string,
  slotId: SaveSlotId,
  saveData: Partial<SaveData> & { savedAt?: number; ownerUid?: string }
): Promise<boolean> {
  const savedAt =
    typeof saveData.savedAt === 'number' && Number.isFinite(saveData.savedAt)
      ? saveData.savedAt
      : Date.now();
  const playerName = (saveData.playerName || 'Petani').slice(0, 32);
  const farmName = (saveData.farmName || 'Kebun Ku').slice(0, 32);
  const season = saveData.season && SEASONS[saveData.season] ? saveData.season : 'MARENG';
  const scene = saveData.scene && SCENE_MAPS[saveData.scene] ? saveData.scene : 'FARM';
  const xp =
    typeof saveData.xp === 'number' && Number.isFinite(saveData.xp)
      ? Math.max(0, saveData.xp)
      : 0;
  const gold =
    typeof saveData.gold === 'number' && Number.isFinite(saveData.gold)
      ? Math.max(0, Math.floor(saveData.gold))
      : 0;
  const year =
    typeof saveData.year === 'number' && Number.isFinite(saveData.year)
      ? Math.max(1, Math.floor(saveData.year))
      : 1;
  const dayInSeason =
    typeof saveData.dayInSeason === 'number' && Number.isFinite(saveData.dayInSeason)
      ? Math.max(1, Math.floor(saveData.dayInSeason))
      : 1;

  const cleanSaveData = { ...saveData };
  delete cleanSaveData.ownerUid;

  const payloadString = JSON.stringify({
    ...cleanSaveData,
    savedAt,
  });

  const meta = buildCloudSlotMetadata(slotId, saveData, savedAt);

  // 1. Always upload to server cloud sync (works across ais-dev and ais-pre reliably with zero quota limitations)
  let serverOk = false;
  try {
    serverOk = await uploadSlotToServer(userId, slotId, savedAt, payloadString, meta);
  } catch (err) {
    console.warn('[Sync] Server upload notice:', err);
  }

  // 2. Also save to Firestore IF write quota is NOT paused
  let firestoreOk = false;
  if (!isFirestoreWritePaused()) {
    try {
      const slotDocRef = doc(db, 'users', userId, 'slots', `slot_${slotId}`);
      await setDoc(slotDocRef, {
        slotId,
        userId,
        savedAt,
        playerName,
        farmName,
        saveDisplayName: formatSaveFileDisplayName(playerName, farmName).slice(0, 64),
        year,
        season: String(season).slice(0, 20),
        seasonLabel: (SEASONS[season]?.name ?? 'Mareng (Semi)').slice(0, 30),
        dayInSeason,
        gold,
        xp,
        level: getPlayerLevel(xp),
        scene: String(scene).slice(0, 30),
        sceneName: (SCENE_MAPS[scene]?.name ?? 'Ladang').slice(0, 50),
        savePayload: payloadString,
      });
      firestoreOk = true;
    } catch (error) {
      if (isQuotaError(error)) {
        markFirestoreWriteQuotaExceeded();
        console.warn('Firestore write quota exceeded during slot upload. Relying on server sync.');
      } else if (isOfflineError(error)) {
        console.warn('Firestore offline during slot upload. Relying on server sync.');
      } else {
        console.warn('Non-fatal Firestore slot write notice:', error);
      }
    }
  }

  return serverOk || firestoreOk;
}

export async function downloadSlotFromCloud(
  userId: string,
  slotId: SaveSlotId
): Promise<boolean> {
  // 1. Try server cloud sync first
  try {
    const serverSlots = await fetchServerSlots(userId);
    const slotRecord = serverSlots?.[String(slotId)];
    if (slotRecord && typeof slotRecord.savePayload === 'string') {
      const parsed = JSON.parse(slotRecord.savePayload) as Partial<SaveData> & {
        savedAt?: number;
        ownerUid?: string;
      };
      writeStoredSavePayload(slotId, {
        ...parsed,
        savedAt: slotRecord.savedAt || Date.now(),
        ownerUid: userId,
      });
      return true;
    }
  } catch (err) {
    console.warn('[Sync] Server slot download notice:', err);
  }

  // 2. Fallback to Firestore read IF write quota is not paused
  if (!isFirestoreWritePaused()) {
    try {
      const slotDocRef = doc(db, 'users', userId, 'slots', `slot_${slotId}`);
      const snap = await getDoc(slotDocRef);
      if (!snap.exists()) return false;
      const data = snap.data();
      if (!data || typeof data.savePayload !== 'string') return false;

      const parsed = JSON.parse(data.savePayload) as Partial<SaveData> & {
        savedAt?: number;
        ownerUid?: string;
      };
      const cloudSavedAt =
        typeof data.savedAt === 'number' && Number.isFinite(data.savedAt)
          ? data.savedAt
          : typeof parsed.savedAt === 'number'
          ? parsed.savedAt
          : Date.now();

      writeStoredSavePayload(slotId, {
        ...parsed,
        savedAt: cloudSavedAt,
        ownerUid: userId,
      });
      return true;
    } catch (error) {
      if (isQuotaError(error)) {
        markFirestoreWriteQuotaExceeded();
        console.warn('Cloud download skipped: Firestore read quota reached.');
        return false;
      }
      if (isOfflineError(error)) {
        return false;
      }
      console.warn('Non-fatal Firestore slot download notice:', error);
    }
  }

  return false;
}

export async function deleteCloudSlot(
  userId: string,
  slotId: SaveSlotId
): Promise<boolean> {
  // Delete from server
  await deleteSlotFromServer(userId, slotId);

  // Delete from Firestore if write quota allows
  if (!isFirestoreWritePaused()) {
    try {
      const slotDocRef = doc(db, 'users', userId, 'slots', `slot_${slotId}`);
      await deleteDoc(slotDocRef);
    } catch (error) {
      if (isQuotaError(error)) {
        markFirestoreWriteQuotaExceeded();
      } else {
        console.warn('Non-fatal Firestore slot delete notice:', error);
      }
    }
  }

  return true;
}

export async function syncAllSlotsWithCloud(
  userId: string,
  options?: { forceRetryWrites?: boolean }
): Promise<{
  syncedCount: number;
  downloadedCount: number;
  uploadedCount: number;
  writePaused: boolean;
  cloudSlots: Record<SaveSlotId, CloudSlotMetadata>;
  message: string;
}> {
  if (options?.forceRetryWrites) {
    clearFirestoreWriteCooldown();
  }

  const cloudSlots = createEmptyCloudSlots();
  // Map of slotId -> { savedAt, savePayload, meta }
  const remoteSlotsBySlot = new Map<
    SaveSlotId,
    { savedAt: number; savePayload: string; meta?: Partial<CloudSlotMetadata> }
  >();

  // Step 1: Read from Server Cloud Storage (Fast & Quota-Independent)
  try {
    const serverSlots = await fetchServerSlots(userId);
    if (serverSlots) {
      for (const [key, record] of Object.entries(serverSlots)) {
        const sId = Number(key) as SaveSlotId;
        if (sId === 1 || sId === 2 || sId === 3) {
          remoteSlotsBySlot.set(sId, {
            savedAt: record.savedAt,
            savePayload: record.savePayload,
            meta: record.meta as Partial<CloudSlotMetadata>,
          });
        }
      }
    }
  } catch (err) {
    console.warn('[Sync] Server slots fetch notice:', err);
  }

  // Step 2: Read from Firestore (only if not currently quota-paused)
  if (!isFirestoreWritePaused()) {
    try {
      const colRef = collection(db, 'users', userId, 'slots');
      const snap = await getDocs(colRef);
      snap.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        const rawSlotId = d.slotId;
        const docSlotMatch = /^slot_([123])$/.exec(docSnap.id);
        const sId =
          rawSlotId === 1 || rawSlotId === 2 || rawSlotId === 3
            ? (rawSlotId as SaveSlotId)
            : docSlotMatch
            ? (Number(docSlotMatch[1]) as SaveSlotId)
            : null;
        if (sId && typeof d.savePayload === 'string') {
          const fsSavedAt = typeof d.savedAt === 'number' ? d.savedAt : 0;
          const existing = remoteSlotsBySlot.get(sId);
          if (!existing || fsSavedAt > existing.savedAt) {
            remoteSlotsBySlot.set(sId, {
              savedAt: fsSavedAt,
              savePayload: d.savePayload,
              meta: {
                slotId: sId,
                exists: true,
                savedAt: fsSavedAt,
                playerName: typeof d.playerName === 'string' ? d.playerName : undefined,
                farmName: typeof d.farmName === 'string' ? d.farmName : undefined,
                saveDisplayName:
                  typeof d.saveDisplayName === 'string' ? d.saveDisplayName : undefined,
                level: typeof d.level === 'number' ? d.level : undefined,
                gold: typeof d.gold === 'number' ? d.gold : undefined,
                year: typeof d.year === 'number' ? d.year : undefined,
                season: typeof d.season === 'string' ? d.season : undefined,
                seasonLabel: typeof d.seasonLabel === 'string' ? d.seasonLabel : undefined,
                dayInSeason: typeof d.dayInSeason === 'number' ? d.dayInSeason : undefined,
                sceneName: typeof d.sceneName === 'string' ? d.sceneName : undefined,
              },
            });
          }
        }
      });
    } catch (error) {
      if (isQuotaError(error)) {
        markFirestoreWriteQuotaExceeded();
        console.warn('Firestore read quota reached during sync. Using server cloud sync.');
      } else if (isOfflineError(error)) {
        console.warn('Firestore offline during sync. Using server cloud sync.');
      } else {
        console.warn('Non-fatal Firestore sync read notice:', error);
      }
    }
  }

  // Populate cloudSlots state from remote data
  for (const [sId, rem] of remoteSlotsBySlot.entries()) {
    cloudSlots[sId] = {
      slotId: sId,
      exists: true,
      savedAt: rem.savedAt || null,
      playerName: rem.meta?.playerName,
      farmName: rem.meta?.farmName,
      saveDisplayName: rem.meta?.saveDisplayName,
      level: rem.meta?.level,
      gold: rem.meta?.gold,
      year: rem.meta?.year,
      season: rem.meta?.season,
      seasonLabel: rem.meta?.seasonLabel,
      dayInSeason: rem.meta?.dayInSeason,
      sceneName: rem.meta?.sceneName,
    };
  }

  let downloadedCount = 0;
  let uploadedCount = 0;

  // Step 3: Reconcile each slot between local and remote
  for (const slotId of SAVE_SLOT_IDS) {
    const local = readRawSaveSlot(slotId);
    const remote = remoteSlotsBySlot.get(slotId);

    if (remote && typeof remote.savePayload === 'string') {
      const remoteSavedAt = remote.savedAt || 0;
      const localBelongsToOtherAccount =
        Boolean(local?.ownerUid) && local?.ownerUid !== userId;
      const localSavedAt =
        local && typeof local.savedAt === 'number' && Number.isFinite(local.savedAt)
          ? local.savedAt
          : 0;

      if (!local || localBelongsToOtherAccount || remoteSavedAt > localSavedAt) {
        // Remote is newer -> Download to local storage
        try {
          const parsed = JSON.parse(remote.savePayload) as Partial<SaveData> & {
            savedAt?: number;
            ownerUid?: string;
          };
          const resolvedSavedAt =
            remoteSavedAt > 0
              ? remoteSavedAt
              : typeof parsed.savedAt === 'number'
              ? parsed.savedAt
              : Date.now();
          writeStoredSavePayload(slotId, {
            ...parsed,
            savedAt: resolvedSavedAt,
            ownerUid: userId,
          });
          downloadedCount++;
        } catch (err) {
          console.warn(`[Sync] Failed to parse remote slot ${slotId}:`, err);
        }
      } else if (localSavedAt > remoteSavedAt) {
        // Local is newer -> Upload to Cloud
        const ok = await uploadSlotToCloud(userId, slotId, local);
        if (ok) {
          cloudSlots[slotId] = {
            slotId,
            exists: true,
            savedAt: localSavedAt,
            playerName: local.playerName,
            farmName: local.farmName,
            saveDisplayName:
              local.playerName && local.farmName
                ? formatSaveFileDisplayName(local.playerName, local.farmName)
                : undefined,
            level: getPlayerLevel(typeof local.xp === 'number' ? local.xp : 0),
            gold: typeof local.gold === 'number' ? local.gold : 0,
            year: typeof local.year === 'number' ? local.year : 1,
            season: local.season,
            seasonLabel: local.season && SEASONS[local.season]?.name,
            dayInSeason: typeof local.dayInSeason === 'number' ? local.dayInSeason : 1,
            sceneName: local.scene && SCENE_MAPS[local.scene]?.name,
          };
          uploadedCount++;
        }
      }
    } else if (local && (!local.ownerUid || local.ownerUid === userId)) {
      // Local exists but not on remote -> Upload to Cloud
      const ok = await uploadSlotToCloud(userId, slotId, local);
      if (ok) {
        const localSavedAt =
          typeof local.savedAt === 'number' && Number.isFinite(local.savedAt)
            ? local.savedAt
            : Date.now();
        cloudSlots[slotId] = {
          slotId,
          exists: true,
          savedAt: localSavedAt,
          playerName: local.playerName,
          farmName: local.farmName,
          saveDisplayName:
            local.playerName && local.farmName
              ? formatSaveFileDisplayName(local.playerName, local.farmName)
              : undefined,
          level: getPlayerLevel(typeof local.xp === 'number' ? local.xp : 0),
          gold: typeof local.gold === 'number' ? local.gold : 0,
          year: typeof local.year === 'number' ? local.year : 1,
          season: local.season,
          seasonLabel: local.season && SEASONS[local.season]?.name,
          dayInSeason: typeof local.dayInSeason === 'number' ? local.dayInSeason : 1,
          sceneName: local.scene && SCENE_MAPS[local.scene]?.name,
        };
        uploadedCount++;
      }
    }
  }

  const writePaused = isFirestoreWritePaused();
  const syncedCount = downloadedCount + uploadedCount;
  let message = 'Semua slot simpanan sudah sinkron dengan Akun Google.';
  if (downloadedCount > 0 && uploadedCount > 0) {
    message = `${downloadedCount} slot dimuat & ${uploadedCount} slot diunggah ke Cloud Akun Google.`;
  } else if (downloadedCount > 0) {
    message = `${downloadedCount} slot simpanan dimuat dari Cloud Akun Google.`;
  } else if (uploadedCount > 0) {
    message = `${uploadedCount} slot simpanan berhasil disimpan ke Cloud Akun Google.`;
  }

  return {
    syncedCount,
    downloadedCount,
    uploadedCount,
    writePaused,
    cloudSlots,
    message,
  };
}
