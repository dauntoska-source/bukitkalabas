import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  setDoc,
} from 'firebase/firestore';
import { getPlayerLevel, SEASONS } from '../data/cropsAndItems';
import { SCENE_MAPS } from '../engine/maps';
import { SaveData } from '../types/game';
import {
  auth,
  clearFirestoreWriteCooldown,
  db,
  ensureFirestoreOnline,
  handleFirestoreError,
  isFirestoreWritePaused,
  isOfflineError,
  isPermissionError,
  isQuotaError,
  markFirestoreWriteQuotaExceeded,
  OperationType,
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

interface CloudUploadResult {
  ok: boolean;
  firestoreOk: boolean;
  serverOk: boolean;
  savedAt: number;
  errorCode?: 'unauthenticated' | 'quota' | 'offline' | 'permission' | 'payload-too-large' | 'unknown';
  errorMessage?: string;
}

interface CloudDownloadResult {
  ok: boolean;
  source?: 'firestore' | 'server';
  savedAt?: number;
  errorCode?: 'unauthenticated' | 'not-found' | 'quota' | 'offline' | 'permission' | 'parse-error' | 'unknown';
  errorMessage?: string;
}

const PROFILE_SYNC_CACHE_PREFIX = 'bk_profile_synced_';
const PROFILE_SYNC_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_FIRESTORE_PAYLOAD_BYTES = 880_000; // Strictly under 900,000 byte security rule cap

function getUtf8ByteLength(value: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(value).length;
  }
  return value.length;
}

function compactSavePayloadForCloud(
  cleanSaveData: Partial<SaveData> & { savedAt?: number; ownerUid?: string },
  savedAt: number
): string {
  const payloadObj: Partial<SaveData> & { savedAt: number } = {
    ...cleanSaveData,
    savedAt,
  };
  let serialized = JSON.stringify(payloadObj);
  if (getUtf8ByteLength(serialized) <= MAX_FIRESTORE_PAYLOAD_BYTES) {
    return serialized;
  }

  // Trim bulky contribution log history while preserving aggregate PT3 totals
  if (payloadObj.pt3Foundation && Array.isArray(payloadObj.pt3Foundation.contributions)) {
    const trimmed = {
      ...payloadObj,
      pt3Foundation: {
        ...payloadObj.pt3Foundation,
        contributions: payloadObj.pt3Foundation.contributions.slice(-50),
      },
    };
    serialized = JSON.stringify(trimmed);
  }
  return serialized;
}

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
  const playerName = (data.playerName || 'Petani').slice(0, 32);
  const farmName = (data.farmName || 'Kebun Ku').slice(0, 32);
  const season = data.season && SEASONS[data.season] ? data.season : 'MARENG';
  const scene = data.scene && SCENE_MAPS[data.scene] ? data.scene : 'FARM';
  const xp = typeof data.xp === 'number' && Number.isFinite(data.xp) ? Math.max(0, data.xp) : 0;
  return {
    slotId,
    exists: true,
    savedAt,
    playerName,
    farmName,
    saveDisplayName: formatSaveFileDisplayName(playerName, farmName).slice(0, 64),
    level: getPlayerLevel(xp),
    gold: typeof data.gold === 'number' && Number.isFinite(data.gold) ? Math.max(0, Math.floor(data.gold)) : 0,
    year: typeof data.year === 'number' && Number.isFinite(data.year) ? Math.max(1, Math.floor(data.year)) : 1,
    season,
    seasonLabel: (SEASONS[season]?.name ?? 'Mareng (Semi)').slice(0, 30),
    dayInSeason:
      typeof data.dayInSeason === 'number' && Number.isFinite(data.dayInSeason)
        ? Math.max(1, Math.floor(data.dayInSeason))
        : 1,
    sceneName: (SCENE_MAPS[scene]?.name ?? 'Ladang').slice(0, 50),
  };
}

// -------------------------------------------------------------
// Server-backed Local Cache Helpers (Non-authoritative fallback)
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
export async function syncUserProfile(user: User): Promise<void> {
  if (isFirestoreWritePaused()) {
    return;
  }
  if (!auth.currentUser || auth.currentUser.uid !== user.uid) {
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

  const profilePath = `users/${user.uid}`;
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
    if (isPermissionError(error)) {
      handleFirestoreError(error, OperationType.WRITE, profilePath);
    }
    console.warn('Non-fatal user profile sync notice:', error);
  }
}

export async function uploadSlotToCloud(
  userId: string,
  slotId: SaveSlotId,
  saveData: Partial<SaveData> & { savedAt?: number; ownerUid?: string },
  options?: { forceRetryWrites?: boolean }
): Promise<CloudUploadResult> {
  const savedAt =
    typeof saveData.savedAt === 'number' && Number.isFinite(saveData.savedAt)
      ? saveData.savedAt
      : Date.now();

  if (!auth.currentUser || auth.currentUser.uid !== userId) {
    return {
      ok: false,
      firestoreOk: false,
      serverOk: false,
      savedAt,
      errorCode: 'unauthenticated',
      errorMessage: 'Sesi Google belum aktif. Silakan masuk Google lagi untuk menyimpan ke Cloud.',
    };
  }

  if (options?.forceRetryWrites) {
    clearFirestoreWriteCooldown();
    await ensureFirestoreOnline();
  }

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

  const payloadString = compactSavePayloadForCloud(cleanSaveData, savedAt);
  const payloadBytes = getUtf8ByteLength(payloadString);
  const meta = buildCloudSlotMetadata(slotId, saveData, savedAt);

  // Best-effort local Express cache (does NOT constitute persistent Cloud storage by itself)
  let serverOk = false;
  try {
    serverOk = await uploadSlotToServer(userId, slotId, savedAt, payloadString, meta);
  } catch {
    serverOk = false;
  }

  if (payloadBytes > 900_000) {
    return {
      ok: false,
      firestoreOk: false,
      serverOk,
      savedAt,
      errorCode: 'payload-too-large',
      errorMessage: 'Ukuran data simpanan melebihi batas dokumen Cloud Firestore (900 KB).',
    };
  }

  if (isFirestoreWritePaused() && !options?.forceRetryWrites) {
    return {
      ok: false,
      firestoreOk: false,
      serverOk,
      savedAt,
      errorCode: 'quota',
      errorMessage: 'Tulis Cloud Firestore sedang jeda sementara karena batas kuota. Klik Simpan ke Cloud lagi nanti.',
    };
  }

  const slotPath = `users/${userId}/slots/slot_${slotId}`;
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
    return {
      ok: true,
      firestoreOk: true,
      serverOk,
      savedAt,
    };
  } catch (error) {
    if (isQuotaError(error)) {
      markFirestoreWriteQuotaExceeded();
      return {
        ok: false,
        firestoreOk: false,
        serverOk,
        savedAt,
        errorCode: 'quota',
        errorMessage: 'Batas tulis harian Cloud Firestore sementara tercapai. Simpanan tetap aman di perangkat.',
      };
    }
    if (isOfflineError(error)) {
      return {
        ok: false,
        firestoreOk: false,
        serverOk,
        savedAt,
        errorCode: 'offline',
        errorMessage: 'Koneksi ke Cloud Google sedang offline. Periksa internet lalu coba Simpan ke Cloud lagi.',
      };
    }
    if (isPermissionError(error)) {
      handleFirestoreError(error, OperationType.WRITE, slotPath);
    }
    const errMsg = error instanceof Error ? error.message : String(error);
    console.warn('Firestore slot write notice:', errMsg);
    return {
      ok: false,
      firestoreOk: false,
      serverOk,
      savedAt,
      errorCode: 'unknown',
      errorMessage: `Gagal menyimpan Slot ${slotId} ke Cloud Google: ${errMsg}`,
    };
  }
}

export async function downloadSlotFromCloud(
  userId: string,
  slotId: SaveSlotId
): Promise<CloudDownloadResult> {
  if (!auth.currentUser || auth.currentUser.uid !== userId) {
    return {
      ok: false,
      errorCode: 'unauthenticated',
      errorMessage: 'Silakan masuk Google terlebih dahulu untuk memuat file dari Cloud.',
    };
  }

  await ensureFirestoreOnline();

  const slotPath = `users/${userId}/slots/slot_${slotId}`;
  const slotDocRef = doc(db, 'users', userId, 'slots', `slot_${slotId}`);

  let firestoreAuthoritative = false;
  let firestoreReadIssue: 'quota' | 'offline' | null = null;
  let bestSavedAt = -1;
  let bestPayload: string | null = null;
  let bestMeta: CloudSlotMetadata | null = null;
  let source: 'firestore' | 'server' | undefined;

  // 1. Always fetch authoritative file directly from Firestore Cloud first
  try {
    let snap;
    try {
      snap = await getDocFromServer(slotDocRef);
    } catch (serverErr) {
      if (isOfflineError(serverErr)) {
        snap = await getDoc(slotDocRef);
      } else {
        throw serverErr;
      }
    }
    firestoreAuthoritative = true;
    if (snap.exists()) {
      const data = snap.data();
      const rawPayload =
        typeof data?.savePayload === 'string'
          ? data.savePayload
          : data?.savePayload && typeof data.savePayload === 'object'
          ? JSON.stringify(data.savePayload)
          : null;
      if (rawPayload) {
        const fsSavedAt =
          typeof data.savedAt === 'number' && Number.isFinite(data.savedAt)
            ? data.savedAt
            : 0;
        bestSavedAt = fsSavedAt;
        bestPayload = rawPayload;
        source = 'firestore';
        const parsedForMeta = JSON.parse(rawPayload) as Partial<SaveData>;
        bestMeta = buildCloudSlotMetadata(slotId, parsedForMeta, fsSavedAt || Date.now());
      }
    }
  } catch (error) {
    if (isQuotaError(error)) {
      firestoreReadIssue = 'quota';
      console.warn('Firestore read quota reached during slot download.');
    } else if (isOfflineError(error)) {
      firestoreReadIssue = 'offline';
    } else if (isPermissionError(error)) {
      handleFirestoreError(error, OperationType.GET, slotPath);
    } else {
      console.warn('Firestore slot download notice:', error);
    }
  }

  // 2. Fallback to Express server cache ONLY if Firestore could not be queried authoritatively
  if (!firestoreAuthoritative) {
    try {
      const serverSlots = await fetchServerSlots(userId);
      const slotRecord = serverSlots?.[String(slotId)];
      if (slotRecord && typeof slotRecord.savePayload === 'string') {
        const serverSavedAt =
          typeof slotRecord.savedAt === 'number' && Number.isFinite(slotRecord.savedAt)
            ? slotRecord.savedAt
            : 0;
        bestSavedAt = serverSavedAt;
        bestPayload = slotRecord.savePayload;
        source = 'server';
      }
    } catch {
      // Ignore fallback server read errors
    }
  }

  if (!bestPayload) {
    if (firestoreReadIssue === 'offline') {
      return {
        ok: false,
        errorCode: 'offline',
        errorMessage: 'Koneksi ke Cloud Google sedang offline.',
      };
    }
    if (firestoreReadIssue === 'quota') {
      return {
        ok: false,
        errorCode: 'quota',
        errorMessage: 'Batas baca Cloud Firestore sementara tercapai.',
      };
    }
    return {
      ok: false,
      errorCode: 'not-found',
      errorMessage: `Slot ${slotId} belum memiliki simpanan di Cloud Google.`,
    };
  }

  try {
    const parsed = JSON.parse(bestPayload) as Partial<SaveData> & {
      savedAt?: number;
      ownerUid?: string;
    };
    const resolvedSavedAt =
      bestSavedAt > 0
        ? bestSavedAt
        : typeof parsed.savedAt === 'number'
        ? parsed.savedAt
        : Date.now();
    writeStoredSavePayload(slotId, {
      ...parsed,
      savedAt: resolvedSavedAt,
      ownerUid: userId,
    });
    if (source === 'firestore' && bestMeta) {
      void uploadSlotToServer(userId, slotId, resolvedSavedAt, bestPayload, bestMeta);
    }
    return {
      ok: true,
      source,
      savedAt: resolvedSavedAt,
    };
  } catch (err) {
    console.warn(`[Sync] Failed to parse downloaded slot ${slotId}:`, err);
    return {
      ok: false,
      errorCode: 'parse-error',
      errorMessage: `File simpanan Slot ${slotId} dari Cloud tidak valid.`,
    };
  }
}

export async function deleteCloudSlot(
  userId: string,
  slotId: SaveSlotId
): Promise<boolean> {
  await deleteSlotFromServer(userId, slotId);

  if (!auth.currentUser || auth.currentUser.uid !== userId) {
    return false;
  }

  clearFirestoreWriteCooldown();
  await ensureFirestoreOnline();

  const slotPath = `users/${userId}/slots/slot_${slotId}`;
  try {
    const slotDocRef = doc(db, 'users', userId, 'slots', `slot_${slotId}`);
    await deleteDoc(slotDocRef);
    return true;
  } catch (error) {
    if (isQuotaError(error)) {
      markFirestoreWriteQuotaExceeded();
      return false;
    }
    if (isOfflineError(error)) {
      return false;
    }
    if (isPermissionError(error)) {
      handleFirestoreError(error, OperationType.DELETE, slotPath);
    }
    console.warn('Firestore slot delete notice:', error);
    return false;
  }
}

export async function syncAllSlotsWithCloud(
  userId: string,
  options?: { forceRetryWrites?: boolean; forceRefresh?: boolean }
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
  await ensureFirestoreOnline();

  const cloudSlots = createEmptyCloudSlots();
  const remoteSlotsBySlot = new Map<
    SaveSlotId,
    { savedAt: number; savePayload: string; meta?: Partial<CloudSlotMetadata> }
  >();

  let firestoreReadIssue: 'quota' | 'offline' | 'error' | null = null;
  let firestoreAuthoritative = false;

  const applyFirestoreDoc = (docId: string, d: Record<string, unknown>) => {
    const rawSlotId = d.slotId;
    const docSlotMatch = /^slot_([123])$/.exec(docId);
    const sId =
      rawSlotId === 1 || rawSlotId === 2 || rawSlotId === 3
        ? (rawSlotId as SaveSlotId)
        : docSlotMatch
        ? (Number(docSlotMatch[1]) as SaveSlotId)
        : null;
    const rawPayload =
      typeof d.savePayload === 'string'
        ? d.savePayload
        : d.savePayload && typeof d.savePayload === 'object'
        ? JSON.stringify(d.savePayload)
        : null;
    if (!sId || !rawPayload) return;

    const fsSavedAt =
      typeof d.savedAt === 'number' && Number.isFinite(d.savedAt) ? d.savedAt : 0;
    const resolvedMeta: CloudSlotMetadata = {
      slotId: sId,
      exists: true,
      savedAt: fsSavedAt || null,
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
    };

    remoteSlotsBySlot.set(sId, {
      savedAt: fsSavedAt,
      savePayload: rawPayload,
      meta: resolvedMeta,
    });

    // Warm local Express cache
    void uploadSlotToServer(userId, sId, fsSavedAt || Date.now(), rawPayload, resolvedMeta);
  };

  // Step 1: Query authoritative Firestore slots collection
  const slotsColPath = `users/${userId}/slots`;
  try {
    const colRef = collection(db, 'users', userId, 'slots');
    let snap;
    if (options?.forceRefresh) {
      try {
        snap = await getDocsFromServer(colRef);
      } catch (serverErr) {
        if (isOfflineError(serverErr)) {
          snap = await getDocs(colRef);
        } else {
          throw serverErr;
        }
      }
    } else {
      snap = await getDocs(colRef);
    }
    firestoreAuthoritative = true;
    snap.forEach((docSnap) => {
      applyFirestoreDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
    });
  } catch (error) {
    if (isQuotaError(error)) {
      firestoreReadIssue = 'quota';
      console.warn('Firestore read quota reached during sync.');
    } else if (isOfflineError(error)) {
      firestoreReadIssue = 'offline';
      console.warn('Firestore offline during sync.');
    } else if (isPermissionError(error)) {
      handleFirestoreError(error, OperationType.LIST, slotsColPath);
    } else {
      firestoreReadIssue = 'error';
      console.warn('Firestore list sync notice, trying direct slot getDoc fallback:', error);
      let directSuccessCount = 0;
      for (const sId of SAVE_SLOT_IDS) {
        try {
          const singleSnap = await getDoc(doc(db, 'users', userId, 'slots', `slot_${sId}`));
          if (singleSnap.exists()) {
            applyFirestoreDoc(singleSnap.id, singleSnap.data() as Record<string, unknown>);
          }
          directSuccessCount++;
        } catch {
          // Keep checking remaining slots
        }
      }
      if (directSuccessCount === SAVE_SLOT_IDS.length) {
        firestoreAuthoritative = true;
        firestoreReadIssue = null;
      }
    }
  }

  // Step 2: Only use Express server cache if Firestore could NOT be queried authoritatively
  if (!firestoreAuthoritative) {
    try {
      const serverSlots = await fetchServerSlots(userId);
      if (serverSlots) {
        for (const [key, record] of Object.entries(serverSlots)) {
          const sId = Number(key) as SaveSlotId;
          if (
            (sId === 1 || sId === 2 || sId === 3) &&
            typeof record.savePayload === 'string' &&
            !remoteSlotsBySlot.has(sId)
          ) {
            const sAt =
              typeof record.savedAt === 'number' && Number.isFinite(record.savedAt)
                ? record.savedAt
                : 0;
            remoteSlotsBySlot.set(sId, {
              savedAt: sAt,
              savePayload: record.savePayload,
              meta: record.meta as Partial<CloudSlotMetadata>,
            });
          }
        }
      }
    } catch {
      // Ignore server cache errors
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
  let uploadErrorMsg: string | null = null;

  // Step 3: Reconcile each slot safely between local and remote
  for (const slotId of SAVE_SLOT_IDS) {
    const local = readRawSaveSlot(slotId);
    const remote = remoteSlotsBySlot.get(slotId);
    const isUntouchedGuestSave =
      Boolean(local) &&
      !local?.ownerUid &&
      (local?.year ?? 1) === 1 &&
      (local?.dayInSeason ?? 1) === 1 &&
      (local?.xp ?? 0) === 0;

    if (remote && typeof remote.savePayload === 'string') {
      const remoteSavedAt = remote.savedAt || 0;
      const localBelongsToOtherAccount =
        Boolean(local?.ownerUid) && local?.ownerUid !== userId;
      const localSavedAt =
        local && typeof local.savedAt === 'number' && Number.isFinite(local.savedAt)
          ? local.savedAt
          : 0;

      if (
        !local ||
        localBelongsToOtherAccount ||
        isUntouchedGuestSave ||
        remoteSavedAt > localSavedAt
      ) {
        // Remote is newer or local has no real progress -> Download to local storage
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
      } else if (localSavedAt > remoteSavedAt && local.ownerUid === userId) {
        // Only auto-upload over existing remote if local explicitly belongs to this same userId!
        // Guest local saves (!local.ownerUid) must NEVER silently overwrite an existing Cloud save.
        const uploadRes = await uploadSlotToCloud(userId, slotId, local, {
          forceRetryWrites: options?.forceRetryWrites,
        });
        if (uploadRes.firestoreOk) {
          cloudSlots[slotId] = buildCloudSlotMetadata(slotId, local, localSavedAt);
          uploadedCount++;
        } else if (uploadRes.errorMessage && !uploadErrorMsg) {
          uploadErrorMsg = uploadRes.errorMessage;
        }
      }
    } else if (
      local &&
      (local.ownerUid === userId || (!local.ownerUid && !isUntouchedGuestSave))
    ) {
      // Cloud slot is empty and local has real progress (or belongs to user) -> Upload to Cloud
      const uploadRes = await uploadSlotToCloud(userId, slotId, local, {
        forceRetryWrites: options?.forceRetryWrites,
      });
      if (uploadRes.firestoreOk) {
        const localSavedAt =
          typeof local.savedAt === 'number' && Number.isFinite(local.savedAt)
            ? local.savedAt
            : Date.now();
        writeStoredSavePayload(slotId, {
          ...local,
          savedAt: localSavedAt,
          ownerUid: userId,
        });
        cloudSlots[slotId] = buildCloudSlotMetadata(slotId, local, localSavedAt);
        uploadedCount++;
      } else if (uploadRes.errorMessage && !uploadErrorMsg) {
        uploadErrorMsg = uploadRes.errorMessage;
      }
    }
  }

  const writePaused = isFirestoreWritePaused();
  const syncedCount = downloadedCount + uploadedCount;
  let message = 'Semua slot simpanan sudah sinkron dengan Cloud Google.';
  if (downloadedCount > 0 && uploadedCount > 0) {
    message = `${downloadedCount} slot dimuat & ${uploadedCount} slot disimpan ke Cloud Google.`;
  } else if (downloadedCount > 0) {
    message = `${downloadedCount} slot simpanan dimuat dari Cloud Google.`;
  } else if (uploadedCount > 0) {
    message = `${uploadedCount} slot simpanan berhasil disimpan ke Cloud Google.`;
  } else if (uploadErrorMsg) {
    message = uploadErrorMsg;
  } else if (firestoreReadIssue === 'offline') {
    message = 'Koneksi ke Cloud Google sedang offline. Periksa jaringan lalu klik Sinkronkan.';
  } else if (firestoreReadIssue === 'quota') {
    message = 'Batas akses Cloud Google sementara penuh. Coba sinkronkan lagi beberapa saat lagi.';
  } else if (firestoreReadIssue === 'error') {
    message = 'Gagal membaca data dari Cloud Google. Klik Sinkronkan untuk mencoba ulang.';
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
