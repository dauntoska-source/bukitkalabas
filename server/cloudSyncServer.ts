import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORAGE_DIR = path.resolve(__dirname, '../data/user_saves');

try {
  fs.mkdirSync(STORAGE_DIR, { recursive: true });
} catch {
  // Directory already exists or in read-only environment
}

interface StoredUserSaveFile {
  userId: string;
  updatedAt: number;
  profile?: Record<string, unknown>;
  arcadeProfile?: Record<string, unknown>;
  slots: Record<
    string,
    {
      slotId: number;
      savedAt: number;
      savePayload: string;
      meta: Record<string, unknown>;
    }
  >;
}

const STATUS_FILE = path.resolve(__dirname, '../data/quota_status.json');

// Quota state - default to paused for today since project 1085658214999 hit free tier daily write limit
let firestoreQuotaExceededUntil = Date.now() + 24 * 60 * 60 * 1000;

try {
  if (fs.existsSync(STATUS_FILE)) {
    const rawStatus = fs.readFileSync(STATUS_FILE, 'utf-8');
    const parsed = JSON.parse(rawStatus) as { firestoreQuotaExceededUntil?: number };
    if (typeof parsed.firestoreQuotaExceededUntil === 'number') {
      firestoreQuotaExceededUntil = parsed.firestoreQuotaExceededUntil;
    }
  } else {
    // Record current initial quota lock to status file
    fs.writeFileSync(
      STATUS_FILE,
      JSON.stringify({ firestoreQuotaExceededUntil }, null, 2),
      'utf-8'
    );
  }
} catch {
  // Ignore filesystem status errors
}

export function isFirestoreQuotaExceededServer(): boolean {
  return firestoreQuotaExceededUntil > Date.now();
}

export function reportFirestoreQuotaExceededServer(durationMs = 24 * 60 * 60 * 1000): void {
  firestoreQuotaExceededUntil = Date.now() + durationMs;
  try {
    fs.writeFileSync(
      STATUS_FILE,
      JSON.stringify({ firestoreQuotaExceededUntil }, null, 2),
      'utf-8'
    );
  } catch {
    // Ignore status save error
  }
}

// Handler: GET /api/sync/status
export function handleGetSyncStatus(_req: Request, res: Response): void {
  const isPaused = isFirestoreQuotaExceededServer();
  res.json({
    ok: true,
    firestoreWriteQuotaExceeded: isPaused,
    quotaExceededUntil: isPaused ? firestoreQuotaExceededUntil : 0,
    serverStorageReady: true,
  });
}

// Handler: POST /api/sync/report-quota-exceeded
export function handleReportQuotaExceeded(_req: Request, res: Response): void {
  reportFirestoreQuotaExceededServer();
  res.json({
    ok: true,
    firestoreWriteQuotaExceeded: true,
    quotaExceededUntil: firestoreQuotaExceededUntil,
  });
}

// In-memory cache for fast lookups and fallback if disk write is constrained
const memoryCache = new Map<string, StoredUserSaveFile>();

function sanitizeId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
}

function getSaveFilePath(userId: string): string {
  const safe = sanitizeId(userId);
  return path.join(STORAGE_DIR, `${safe}.json`);
}

function loadUserData(userId: string): StoredUserSaveFile {
  const safe = sanitizeId(userId);
  const cached = memoryCache.get(safe);
  if (cached) return cached;

  const filePath = getSaveFilePath(userId);
  if (fs.existsSync(filePath)) {
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(content) as StoredUserSaveFile;
      memoryCache.set(safe, parsed);
      return parsed;
    } catch (err) {
      console.warn(`[SyncServer] Error reading save for user ${safe}:`, err);
    }
  }

  const empty: StoredUserSaveFile = {
    userId,
    updatedAt: Date.now(),
    slots: {},
  };
  memoryCache.set(safe, empty);
  return empty;
}

function saveUserData(userId: string, data: StoredUserSaveFile): void {
  const safe = sanitizeId(userId);
  data.updatedAt = Date.now();
  memoryCache.set(safe, data);

  const filePath = getSaveFilePath(userId);
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.warn(`[SyncServer] Error writing save file for user ${safe}:`, err);
  }
}

function getParam(param: string | string[] | undefined): string {
  if (Array.isArray(param)) return param[0] || '';
  return param || '';
}

// Handler: GET /api/sync/slots/:userId
export function handleGetSlots(req: Request, res: Response): void {
  const userId = getParam(req.params.userId);
  if (!userId) {
    res.status(400).json({ error: 'Missing userId' });
    return;
  }
  const data = loadUserData(userId);
  res.json({
    userId,
    updatedAt: data.updatedAt,
    slots: data.slots || {},
    firestoreWriteQuotaExceeded: isFirestoreQuotaExceededServer(),
    quotaExceededUntil: isFirestoreQuotaExceededServer() ? firestoreQuotaExceededUntil : 0,
  });
}

// Handler: POST /api/sync/slots/:userId/:slotId
export function handleSaveSlot(req: Request, res: Response): void {
  const userId = getParam(req.params.userId);
  const slotId = getParam(req.params.slotId);
  if (!userId || !slotId) {
    res.status(400).json({ error: 'Missing userId or slotId' });
    return;
  }
  const numSlot = Number(slotId);
  if (numSlot !== 1 && numSlot !== 2 && numSlot !== 3) {
    res.status(400).json({ error: 'Invalid slotId (must be 1, 2, or 3)' });
    return;
  }

  const { savedAt, savePayload, meta } = req.body || {};
  if (typeof savePayload !== 'string') {
    res.status(400).json({ error: 'Missing savePayload' });
    return;
  }

  const data = loadUserData(userId);
  data.slots[String(numSlot)] = {
    slotId: numSlot,
    savedAt: typeof savedAt === 'number' ? savedAt : Date.now(),
    savePayload,
    meta: meta && typeof meta === 'object' ? meta : {},
  };
  saveUserData(userId, data);

  res.json({
    ok: true,
    slotId: numSlot,
    savedAt: data.slots[String(numSlot)].savedAt,
  });
}

// Handler: DELETE /api/sync/slots/:userId/:slotId
export function handleDeleteSlot(req: Request, res: Response): void {
  const userId = getParam(req.params.userId);
  const slotId = getParam(req.params.slotId);
  if (!userId || !slotId) {
    res.status(400).json({ error: 'Missing userId or slotId' });
    return;
  }
  const data = loadUserData(userId);
  if (data.slots[slotId]) {
    delete data.slots[slotId];
    saveUserData(userId, data);
  }
  res.json({ ok: true, slotId });
}

// Handler: GET /api/sync/arcade-profile/:userId
export function handleGetArcadeProfile(req: Request, res: Response): void {
  const userId = getParam(req.params.userId);
  if (!userId) {
    res.status(400).json({ error: 'Missing userId' });
    return;
  }
  const data = loadUserData(userId);
  res.json({
    userId,
    profile: data.arcadeProfile || null,
    firestoreWriteQuotaExceeded: isFirestoreQuotaExceededServer(),
  });
}

// Handler: POST /api/sync/arcade-profile/:userId
export function handleSaveArcadeProfile(req: Request, res: Response): void {
  const userId = getParam(req.params.userId);
  if (!userId) {
    res.status(400).json({ error: 'Missing userId' });
    return;
  }
  const profile = req.body?.profile;
  if (!profile || typeof profile !== 'object') {
    res.status(400).json({ error: 'Missing profile object' });
    return;
  }
  const data = loadUserData(userId);
  data.arcadeProfile = profile;
  saveUserData(userId, data);
  res.json({ ok: true, profile: data.arcadeProfile });
}
