export interface PlayerFarmIdentity {
  playerName: string;
  farmName: string;
}

export const IDENTITY_MIN_LENGTH = 5;
export const IDENTITY_MAX_LENGTH = 9;
export const IDENTITY_MAX_SPACES = 1;

export const DEFAULT_PLAYER_NAME = 'Petani';
export const DEFAULT_FARM_NAME = 'Kebun Ku';

/**
 * Sanitizes live input while typing/pasting:
 * - Only letters (A-Z, a-z), digits (0-9), and space (' ')
 * - Never allows a leading space or consecutive spaces
 * - Allows at most 1 space anywhere in the string
 * - Caps total length to 9 characters
 */
export function sanitizeIdentityInput(raw: string): string {
  const alnumAndSpace = raw.replace(/[^A-Za-z0-9 ]+/g, '');
  const noLeading = alnumAndSpace.replace(/^ +/, '');
  const singleSpaced = noLeading.replace(/ {2,}/g, ' ');

  let spaceUsed = false;
  let cleaned = '';
  for (let i = 0; i < singleSpaced.length; i++) {
    const ch = singleSpaced[i];
    if (ch === ' ') {
      if (!spaceUsed && cleaned.length > 0) {
        cleaned += ch;
        spaceUsed = true;
      }
    } else {
      cleaned += ch;
    }
    if (cleaned.length >= IDENTITY_MAX_LENGTH) break;
  }
  return cleaned;
}

/**
 * Validates a field against:
 * - Required, 5..9 characters
 * - Only letters, numbers, and single spaces
 * - No leading/trailing space
 * - Maximum 1 space
 */
export function validateIdentityField(raw: string, fieldLabel: string): string | null {
  if (!raw) {
    return `${fieldLabel} wajib diisi (${IDENTITY_MIN_LENGTH}–${IDENTITY_MAX_LENGTH} karakter).`;
  }
  if (/[^A-Za-z0-9 ]/.test(raw)) {
    return `${fieldLabel} hanya boleh berisi huruf, angka, dan 1 spasi.`;
  }
  if (raw.startsWith(' ') || raw.endsWith(' ')) {
    return `${fieldLabel} tidak boleh diawali atau diakhiri spasi.`;
  }
  const spaceCount = (raw.match(/ /g) ?? []).length;
  if (spaceCount > IDENTITY_MAX_SPACES) {
    return `${fieldLabel} maksimal menggunakan 1 spasi.`;
  }
  if (raw.length < IDENTITY_MIN_LENGTH) {
    return `${fieldLabel} minimal ${IDENTITY_MIN_LENGTH} karakter (kurang ${IDENTITY_MIN_LENGTH - raw.length}).`;
  }
  if (raw.length > IDENTITY_MAX_LENGTH) {
    return `${fieldLabel} maksimal ${IDENTITY_MAX_LENGTH} karakter.`;
  }
  return null;
}

export function normalizeStoredIdentityName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().replace(/[^A-Za-z0-9 ]+/g, '').replace(/ {2,}/g, ' ');
  if (!trimmed) return fallback;
  // Preserve valid 5..9 names; if imported/legacy is valid format keep trimmed
  if (trimmed.length >= 2 && trimmed.length <= 24) {
    return trimmed;
  }
  return fallback;
}

export function formatSaveFileDisplayName(playerName: string, farmName: string): string {
  const safePlayer = normalizeStoredIdentityName(playerName, DEFAULT_PLAYER_NAME);
  const safeFarm = normalizeStoredIdentityName(farmName, DEFAULT_FARM_NAME);
  return `${safePlayer}-${safeFarm}`;
}

export function formatSaveExportFileName(playerName: string, farmName: string): string {
  return `${formatSaveFileDisplayName(playerName, farmName)}.json`;
}
