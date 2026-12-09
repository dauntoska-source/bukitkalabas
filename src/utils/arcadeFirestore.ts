import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  ARCADE_PARTNERS,
  ArcadeMatchFinishedPayload,
  ArcadePartnerId,
} from '../types/arcade';
import {
  auth,
  db,
  handleFirestoreError,
  isFirestoreWritePaused,
  isOfflineError,
  isPermissionError,
  isQuotaError,
  markFirestoreWriteQuotaExceeded,
  OperationType,
} from './firebase';

export interface ArcadeProfileSummary {
  userId: string;
  displayName: string;
  playerName: string;
  farmName: string;
  level: number;
  wins: number;
  losses: number;
  netGoldEarned: number;
  lastPartnerId: ArcadePartnerId;
  updatedAt: string;
}

// -------------------------------------------------------------
// Server Sync Helpers for Arcade Profile
// -------------------------------------------------------------
async function fetchServerArcadeProfile(
  userId: string
): Promise<ArcadeProfileSummary | null> {
  try {
    const res = await fetch(`/api/sync/arcade-profile/${encodeURIComponent(userId)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return (data.profile as ArcadeProfileSummary) || null;
  } catch {
    return null;
  }
}

async function saveServerArcadeProfile(
  userId: string,
  profile: ArcadeProfileSummary
): Promise<boolean> {
  try {
    const res = await fetch(`/api/sync/arcade-profile/${encodeURIComponent(userId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// -------------------------------------------------------------
// Public Arcade Profile Methods
// -------------------------------------------------------------
export async function fetchArcadeProfile(userId: string): Promise<ArcadeProfileSummary | null> {
  // 1. Try Firestore first when signed in (never block reads on write pause)
  if (auth.currentUser) {
    const profilePath = `arcadeProfiles/${userId}`;
    try {
      const snap = await getDoc(doc(db, 'arcadeProfiles', userId));
      if (snap.exists()) {
        const d = snap.data() as Record<string, unknown>;
        const rawPartner =
          typeof d.favoritePartner === 'string'
            ? d.favoritePartner
            : typeof d.lastPartnerId === 'string'
            ? d.lastPartnerId
            : 'robot_tanah';
        const lastPartnerId: ArcadePartnerId = Object.prototype.hasOwnProperty.call(
          ARCADE_PARTNERS,
          rawPartner
        )
          ? (rawPartner as ArcadePartnerId)
          : 'robot_tanah';
        const prof: ArcadeProfileSummary = {
          userId,
          displayName: typeof d.displayName === 'string' ? d.displayName : 'Pemain Bukit Kalabas',
          playerName: typeof d.playerName === 'string' ? d.playerName : 'Petani',
          farmName: typeof d.farmName === 'string' ? d.farmName : 'Kebun Ku',
          level: typeof d.level === 'number' ? Math.max(1, Math.floor(d.level)) : 1,
          wins: typeof d.wins === 'number' ? Math.max(0, Math.floor(d.wins)) : 0,
          losses: typeof d.losses === 'number' ? Math.max(0, Math.floor(d.losses)) : 0,
          netGoldEarned: typeof d.netGoldEarned === 'number' ? Math.round(d.netGoldEarned) : 0,
          lastPartnerId,
          updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : '',
        };
        void saveServerArcadeProfile(userId, prof);
        return prof;
      }
    } catch (error) {
      if (isPermissionError(error)) {
        handleFirestoreError(error, OperationType.GET, profilePath);
      }
      if (!isQuotaError(error) && !isOfflineError(error)) {
        console.warn('Non-fatal arcade profile read notice:', error);
      }
    }
  }

  // 2. Fallback to local Express cache if Firestore unavailable
  try {
    const serverProf = await fetchServerArcadeProfile(userId);
    if (serverProf) {
      return serverProf;
    }
  } catch {
    // Ignore cache fallback error
  }

  return null;
}

export async function syncArcadeProfileAfterMatch(params: {
  userId: string;
  displayName: string;
  playerName: string;
  farmName: string;
  level: number;
  partnerId: ArcadePartnerId;
  won: boolean;
  goldDelta: number;
}): Promise<ArcadeProfileSummary> {
  const existing = await fetchArcadeProfile(params.userId).catch(() => null);
  const nextWins = (existing?.wins ?? 0) + (params.won ? 1 : 0);
  const nextLosses = (existing?.losses ?? 0) + (params.won ? 0 : 1);
  const nextNetGold = (existing?.netGoldEarned ?? 0) + Math.round(params.goldDelta);

  const updatedAt = new Date().toISOString().slice(0, 50);
  const displayName = (params.displayName || 'Pemain Bukit Kalabas').slice(0, 100);
  const playerName = (params.playerName || 'Petani').slice(0, 32);
  const farmName = (params.farmName || 'Kebun Ku').slice(0, 32);
  const level = Math.max(1, Math.floor(params.level));

  const record: ArcadeProfileSummary = {
    userId: params.userId,
    displayName,
    playerName,
    farmName,
    level,
    wins: nextWins,
    losses: nextLosses,
    netGoldEarned: nextNetGold,
    lastPartnerId: params.partnerId,
    updatedAt,
  };

  await saveServerArcadeProfile(params.userId, record);

  if (!isFirestoreWritePaused() && auth.currentUser?.uid === params.userId) {
    const profilePath = `arcadeProfiles/${params.userId}`;
    try {
      await setDoc(
        doc(db, 'arcadeProfiles', params.userId),
        {
          uid: params.userId,
          displayName,
          playerName,
          farmName,
          level,
          favoritePartner: String(params.partnerId).slice(0, 32),
          wins: nextWins,
          losses: nextLosses,
          netGoldEarned: nextNetGold,
          updatedAt,
        },
        { merge: true }
      );
    } catch (error) {
      if (isQuotaError(error)) {
        markFirestoreWriteQuotaExceeded();
      } else if (isPermissionError(error)) {
        handleFirestoreError(error, OperationType.WRITE, profilePath);
      } else if (!isOfflineError(error)) {
        console.warn('Non-fatal arcade profile write notice:', error);
      }
    }
  }

  return record;
}

export async function recordArcadeMatchResult(
  myUid: string,
  payload: ArcadeMatchFinishedPayload
): Promise<void> {
  if (isFirestoreWritePaused() || auth.currentUser?.uid !== myUid) {
    return;
  }

  const safeMatchId = payload.matchId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  if (!safeMatchId) return;

  const f1 = payload.fighters[0];
  const f2 = payload.fighters[1];
  const matchPath = `arcadeMatches/${safeMatchId}`;

  try {
    await setDoc(doc(db, 'arcadeMatches', safeMatchId), {
      matchId: safeMatchId,
      recordedByUid: myUid,
      player1Uid: f1.uid,
      player2Uid: f2.uid,
      winnerUid: payload.winnerUid,
      loserUid: payload.loserUid,
      stakeAmount: payload.stakeTier,
      reason: String(payload.reason || 'KO').slice(0, 24),
      settledAt: Date.now(),
    });
  } catch (error) {
    if (isQuotaError(error)) {
      markFirestoreWriteQuotaExceeded();
      return;
    }
    if (isOfflineError(error)) {
      return;
    }
    if (isPermissionError(error)) {
      handleFirestoreError(error, OperationType.CREATE, matchPath);
    }
    console.warn('Non-fatal arcade match record notice:', error);
  }
}
