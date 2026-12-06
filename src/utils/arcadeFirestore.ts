import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  ARCADE_PARTNERS,
  ArcadeMatchFinishedPayload,
  ArcadePartnerId,
} from '../types/arcade';
import {
  db,
  isFirestoreWritePaused,
  isOfflineError,
  isQuotaError,
  markFirestoreWriteQuotaExceeded,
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
  // 1. Try server cloud sync first (instantaneous & zero quota limit)
  try {
    const serverProf = await fetchServerArcadeProfile(userId);
    if (serverProf) {
      return serverProf;
    }
  } catch (err) {
    console.warn('[ArcadeSync] Server profile read error:', err);
  }

  // 2. Fallback to Firestore if not quota paused
  if (!isFirestoreWritePaused()) {
    try {
      const snap = await getDoc(doc(db, 'arcadeProfiles', userId));
      if (!snap.exists()) return null;
      const d = snap.data() as Record<string, unknown>;
      const rawPartner = typeof d.lastPartnerId === 'string' ? d.lastPartnerId : 'robot_tanah';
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
      // Cache to server
      void saveServerArcadeProfile(userId, prof);
      return prof;
    } catch (error) {
      if (isQuotaError(error)) {
        markFirestoreWriteQuotaExceeded();
        console.warn('Arcade profile fetch skipped: Firestore read quota reached.');
        return null;
      }
      if (isOfflineError(error)) {
        return null;
      }
      console.warn('Non-fatal arcade profile read notice:', error);
    }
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

  const record: ArcadeProfileSummary = {
    userId: params.userId,
    displayName: (params.displayName || 'Pemain Bukit Kalabas').slice(0, 100),
    playerName: (params.playerName || 'Petani').slice(0, 32),
    farmName: (params.farmName || 'Kebun Ku').slice(0, 32),
    level: Math.max(1, Math.floor(params.level)),
    wins: nextWins,
    losses: nextLosses,
    netGoldEarned: nextNetGold,
    lastPartnerId: params.partnerId,
    updatedAt: new Date().toISOString().slice(0, 50),
  };

  // 1. Save to server cloud sync
  await saveServerArcadeProfile(params.userId, record);

  // 2. Also save to Firestore if not write paused
  if (!isFirestoreWritePaused()) {
    try {
      await setDoc(doc(db, 'arcadeProfiles', params.userId), record, { merge: true });
    } catch (error) {
      if (isQuotaError(error)) {
        markFirestoreWriteQuotaExceeded();
        console.warn('Arcade profile sync paused: Firestore daily write quota reached.');
      } else if (isOfflineError(error)) {
        console.warn('Arcade profile sync notice: Firestore client offline.');
      } else {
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
  if (isFirestoreWritePaused()) {
    return;
  }
  // Sanitize ID to match firestore.rules isValidId regex ^[a-zA-Z0-9_-]+$
  const safeMatchId = payload.matchId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 72);
  const safeUid = myUid.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
  const docId = `${safeMatchId}_${safeUid}`.slice(0, 128);

  const f1 = payload.fighters[0];
  const f2 = payload.fighters[1];
  const p1 = payload.partners[0];
  const p2 = payload.partners[1];

  try {
    await setDoc(doc(db, 'arcadeMatches', docId), {
      matchId: safeMatchId,
      recordedByUid: myUid,
      player1Uid: f1.uid,
      player2Uid: f2.uid,
      player1Name: f1.playerName.slice(0, 48),
      player2Name: f2.playerName.slice(0, 48),
      player1Partner: p1.partnerId,
      player2Partner: p2.partnerId,
      stakeTier: payload.stakeTier,
      winnerUid: payload.winnerUid,
      loserUid: payload.loserUid,
      reason: payload.reason,
      createdAt: new Date().toISOString().slice(0, 50),
    });
  } catch (error) {
    if (isQuotaError(error)) {
      markFirestoreWriteQuotaExceeded();
      console.warn('Arcade match record paused: Firestore daily write quota reached.');
      return;
    }
    if (isOfflineError(error)) {
      return;
    }
    console.warn('Non-fatal arcade match record notice:', error);
  }
}
