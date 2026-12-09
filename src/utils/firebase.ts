import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  inMemoryPersistence,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  enableNetwork,
  getDocFromServer,
  getFirestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// CRITICAL: Must pass databaseId from config
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Google Auth Provider setup
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

const LEGACY_WRITE_COOLDOWN_KEY = 'bk_firestore_write_cooldown_until';
const LEGACY_QUOTA_EXCEEDED_KEY = 'bk_firestore_quota_exceeded_until';
const LEGACY_QUOTA_LOCK_KEY = '__firestore_quota_exceeded';
const WRITE_COOLDOWN_KEY = 'bk_firestore_write_cooldown_v2_until';
const DEFAULT_WRITE_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes auto-reset window for writes only

// Clean up any legacy lockout flags from earlier builds so Firestore reads/sync immediately recover
if (typeof window !== 'undefined') {
  try {
    localStorage.removeItem(LEGACY_WRITE_COOLDOWN_KEY);
    localStorage.removeItem(LEGACY_QUOTA_EXCEEDED_KEY);
    localStorage.removeItem(LEGACY_QUOTA_LOCK_KEY);
    delete (window as unknown as { __firestoreQuotaExceeded?: boolean }).__firestoreQuotaExceeded;
  } catch {
    // Ignore storage access errors in restricted frames
  }
}

// Configure resilient Auth persistence once without blocking user-gesture sign-in
void (async () => {
  try {
    await setPersistence(auth, browserLocalPersistence);
  } catch {
    try {
      await setPersistence(auth, browserSessionPersistence);
    } catch {
      try {
        await setPersistence(auth, inMemoryPersistence);
      } catch {
        // Use Firebase default
      }
    }
  }
})();

function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function isOfflineError(error: unknown): boolean {
  if (!error) return false;
  const errStr = error instanceof Error ? error.message : String(error);
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  return (
    code === 'failed-precondition' ||
    code === 'unavailable' ||
    errStr.includes('client is offline') ||
    errStr.includes('failed-precondition') ||
    errStr.includes('Failed to get document because the client is offline') ||
    (errStr.includes('backend') && errStr.includes('offline'))
  );
}

export function isQuotaError(error: unknown): boolean {
  if (!error) return false;
  const errStr = error instanceof Error ? error.message : String(error);
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const lower = errStr.toLowerCase();
  return (
    code === 'resource-exhausted' ||
    lower.includes('resource-exhausted') ||
    lower.includes('quota') ||
    errStr.includes('FIRESTORE_QUOTA_EXCEEDED')
  );
}

export function isPermissionError(error: unknown): boolean {
  if (!error) return false;
  const errStr = error instanceof Error ? error.message : String(error);
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const lower = errStr.toLowerCase();
  return (
    code === 'permission-denied' ||
    lower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions')
  );
}

function getFirestoreWriteCooldownUntil(): number {
  let memUntil = 0;
  if (typeof window !== 'undefined') {
    const w = window as unknown as { __bkFirestoreWritePausedUntil?: number };
    if (typeof w.__bkFirestoreWritePausedUntil === 'number') {
      memUntil = w.__bkFirestoreWritePausedUntil;
    }
    try {
      const raw = localStorage.getItem(WRITE_COOLDOWN_KEY);
      if (raw) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed) && parsed > memUntil) {
          memUntil = parsed;
        }
      }
    } catch {
      // Ignore storage restrictions
    }
  }
  if (memUntil > 0 && Date.now() >= memUntil) {
    clearFirestoreWriteCooldown();
    return 0;
  }
  return memUntil;
}

export function isFirestoreWritePaused(): boolean {
  return getFirestoreWriteCooldownUntil() > Date.now();
}

export function markFirestoreWriteQuotaExceeded(durationMs = DEFAULT_WRITE_COOLDOWN_MS): void {
  const until = Date.now() + Math.max(60_000, Math.min(durationMs, 10 * 60 * 1000));
  if (typeof window !== 'undefined') {
    (window as unknown as { __bkFirestoreWritePausedUntil?: number }).__bkFirestoreWritePausedUntil =
      until;
    try {
      localStorage.setItem(WRITE_COOLDOWN_KEY, String(until));
    } catch {
      // Ignore storage restrictions
    }
  }
}

export async function ensureFirestoreOnline(): Promise<void> {
  try {
    await enableNetwork(db);
  } catch {
    // Ignore network enable errors in offline environments
  }
}

export function clearFirestoreWriteCooldown(): void {
  if (typeof window !== 'undefined') {
    delete (window as unknown as { __bkFirestoreWritePausedUntil?: number })
      .__bkFirestoreWritePausedUntil;
    delete (window as unknown as { __bkFirestoreQuotaPausedUntil?: number })
      .__bkFirestoreQuotaPausedUntil;
    try {
      localStorage.removeItem(WRITE_COOLDOWN_KEY);
      localStorage.removeItem(LEGACY_WRITE_COOLDOWN_KEY);
      localStorage.removeItem(LEGACY_QUOTA_EXCEEDED_KEY);
      localStorage.removeItem(LEGACY_QUOTA_LOCK_KEY);
    } catch {
      // Ignore storage restrictions
    }
  }
  void enableNetwork(db).catch(() => {});
}

// Startup connection check (never disables Firestore network)
async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    const errStr = error instanceof Error ? error.message : String(error);
    if (errStr.includes('the client is offline') || isOfflineError(error)) {
      console.warn('Firestore connectivity check: client is currently offline.');
    }
  }
}
void testConnection();

// Structured Firestore error handling
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errStr = error instanceof Error ? error.message : String(error);
  if (isQuotaError(error)) {
    markFirestoreWriteQuotaExceeded();
    throw new Error('FIRESTORE_QUOTA_EXCEEDED');
  }
  if (isOfflineError(error)) {
    console.warn(`Firestore client offline during ${operationType} on ${path || 'doc'}`);
    throw new Error('FIRESTORE_CLIENT_OFFLINE');
  }
  const errInfo: FirestoreErrorInfo = {
    error: errStr,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface ParsedAuthError {
  code: string;
  message: string;
  needsNewTab: boolean;
  hostname: string;
}

export function parseAuthError(err: unknown): ParsedAuthError {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const hostname =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : 'domain ini';
  const inIframe = isRunningInIframe();

  if (code === 'auth/popup-blocked') {
    return {
      code,
      needsNewTab: true,
      hostname,
      message: inIframe
        ? 'Popup login Google diblokir di mode preview/iframe. Buka game di tab baru atau izinkan popup browser lalu coba lagi.'
        : 'Popup login Google diblokir oleh browser. Izinkan popup untuk situs ini lalu klik Masuk Google lagi.',
    };
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return {
      code,
      needsNewTab: false,
      hostname,
      message: 'Jendela login Google ditutup sebelum proses selesai. Silakan coba lagi.',
    };
  }
  if (code === 'auth/unauthorized-domain') {
    return {
      code,
      needsNewTab: false,
      hostname,
      message: `Domain "${hostname}" belum terdaftar di Firebase Authorized Domains. Tambahkan domain ini di Firebase Console > Authentication > Settings.`,
    };
  }
  if (
    code === 'auth/operation-not-supported-in-this-environment' ||
    code === 'auth/web-storage-unsupported'
  ) {
    return {
      code,
      needsNewTab: true,
      hostname,
      message:
        'Browser membatasi penyimpanan autentikasi di jendela ini (cookies/storage pihak ketiga diblokir). Buka game di tab baru untuk masuk dengan Google.',
    };
  }
  if (code === 'auth/network-request-failed') {
    return {
      code,
      needsNewTab: false,
      hostname,
      message: 'Koneksi internet bermasalah saat menghubungi server Google. Periksa jaringan lalu coba lagi.',
    };
  }
  if (code === 'auth/operation-not-allowed') {
    return {
      code,
      needsNewTab: false,
      hostname,
      message: 'Provider Google Sign-In belum diaktifkan di proyek Firebase.',
    };
  }
  if (code === 'auth/internal-error') {
    return {
      code,
      needsNewTab: inIframe,
      hostname,
      message: inIframe
        ? 'Autentikasi Google gagal di dalam iframe preview. Coba buka game di tab baru lalu klik Masuk Google.'
        : 'Terjadi gangguan internal saat masuk akun Google. Silakan coba lagi.',
    };
  }

  return {
    code,
    needsNewTab: inIframe,
    hostname,
    message: code
      ? `Gagal masuk akun Google (${code}). ${inIframe ? 'Coba buka game di tab baru.' : 'Silakan coba lagi.'}`
      : 'Gagal masuk akun Google. Silakan coba lagi.',
  };
}

export async function consumePendingRedirectAuth(): Promise<User | null> {
  try {
    const res = await getRedirectResult(auth);
    return res?.user ?? null;
  } catch (err) {
    console.warn('Redirect auth result notice:', err);
    throw err;
  }
}

export async function loginWithGoogle(): Promise<User> {
  try {
    // Must invoke signInWithPopup immediately inside the click gesture
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (popupErr) {
    const code =
      popupErr && typeof popupErr === 'object' && 'code' in popupErr
        ? String((popupErr as { code?: unknown }).code)
        : '';

    // Never redirect on user cancellation, unauthorized domain, network failure, or inside iframes
    const shouldTryRedirect =
      !isRunningInIframe() &&
      (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment');

    if (shouldTryRedirect) {
      try {
        await signInWithRedirect(auth, googleProvider);
      } catch {
        throw popupErr;
      }
    }

    throw popupErr;
  }
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}
