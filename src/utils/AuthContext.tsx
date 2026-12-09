import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  auth,
  consumePendingRedirectAuth,
  isFirestoreWritePaused,
  loginWithGoogle,
  logoutUser,
  ParsedAuthError,
  parseAuthError,
} from './firebase';
import {
  buildCloudSlotMetadata,
  CloudSlotMetadata,
  createEmptyCloudSlots,
  downloadSlotFromCloud,
  syncAllSlotsWithCloud,
  syncUserProfile,
  uploadSlotToCloud,
} from './cloudSync';
import {
  readRawSaveSlot,
  SaveSlotId,
  writeStoredSavePayload,
} from './saveStorage';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  syncing: boolean;
  syncVersion: number;
  syncMessage: string | null;
  authError: ParsedAuthError | null;
  cloudWritePaused: boolean;
  cloudSlots: Record<SaveSlotId, CloudSlotMetadata>;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  clearAuthError: () => void;
  triggerSync: () => Promise<void>;
  restoreSlotFromCloud: (slotId: SaveSlotId) => Promise<boolean>;
  saveLocalSlotToCloud: (slotId: SaveSlotId) => Promise<boolean>;
  updateCloudSlotState: (slotId: SaveSlotId, meta: CloudSlotMetadata) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(() => auth.currentUser);
  const [loading, setLoading] = useState(() => !auth.currentUser);
  const [syncing, setSyncing] = useState(false);
  const [syncVersion, setSyncVersion] = useState(0);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [authError, setAuthError] = useState<ParsedAuthError | null>(null);
  const [cloudWritePaused, setCloudWritePaused] = useState(() => isFirestoreWritePaused());
  const [cloudSlots, setCloudSlots] = useState<Record<SaveSlotId, CloudSlotMetadata>>(() =>
    createEmptyCloudSlots()
  );

  const messageTimerRef = useRef<number | null>(null);
  const inFlightSyncRef = useRef<{ uid: string; promise: Promise<void> } | null>(null);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const showTimedMessage = useCallback((msg: string, durationMs = 5000) => {
    setSyncMessage(msg);
    if (messageTimerRef.current !== null) {
      window.clearTimeout(messageTimerRef.current);
    }
    messageTimerRef.current = window.setTimeout(() => {
      messageTimerRef.current = null;
      setSyncMessage(null);
    }, durationMs);
  }, []);

  const runSync = useCallback(
    async (
      activeUser: User,
      options?: { forceRetryWrites?: boolean; forceRefresh?: boolean }
    ): Promise<void> => {
      if (inFlightSyncRef.current && inFlightSyncRef.current.uid === activeUser.uid) {
        return inFlightSyncRef.current.promise;
      }

      const promise = (async () => {
        try {
          setSyncing(true);
          try {
            await syncUserProfile(activeUser);
          } catch (profileErr) {
            console.warn('Non-fatal profile sync error:', profileErr);
          }
          const res = await syncAllSlotsWithCloud(activeUser.uid, options);
          setCloudSlots(res.cloudSlots);
          setCloudWritePaused(res.writePaused);
          setSyncVersion((v) => v + 1);
          showTimedMessage(res.message);
        } catch (err) {
          console.warn('Notice during cloud sync:', err);
          setCloudWritePaused(isFirestoreWritePaused());
          showTimedMessage('Gagal menyinkronkan slot dengan Cloud Google. Coba lagi.');
        } finally {
          setSyncing(false);
          if (inFlightSyncRef.current?.uid === activeUser.uid) {
            inFlightSyncRef.current = null;
          }
        }
      })();

      inFlightSyncRef.current = { uid: activeUser.uid, promise };
      return promise;
    },
    [showTimedMessage]
  );

  useEffect(() => {
    let mounted = true;

    // Never leave the Masuk Google button stuck disabled if auth takes long
    const authInitFallbackTimer = window.setTimeout(() => {
      if (mounted) {
        setLoading(false);
      }
    }, 2500);

    // Handle any pending top-level redirect result cleanly
    void consumePendingRedirectAuth()
      .then((redirectUser) => {
        if (!mounted) return;
        if (redirectUser) {
          setUser(redirectUser);
          setAuthError(null);
          void runSync(redirectUser);
        }
      })
      .catch((err) => {
        if (!mounted) return;
        const parsed = parseAuthError(err);
        setAuthError(parsed);
        showTimedMessage(parsed.message, 6500);
      });

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      window.clearTimeout(authInitFallbackTimer);
      if (!mounted) return;
      setUser(currentUser);
      setLoading(false);
      if (currentUser) {
        setAuthError(null);
        await runSync(currentUser);
      } else {
        setCloudSlots(createEmptyCloudSlots());
        setSyncVersion((v) => v + 1);
      }
    });

    return () => {
      mounted = false;
      window.clearTimeout(authInitFallbackTimer);
      unsubscribe();
      if (messageTimerRef.current !== null) {
        window.clearTimeout(messageTimerRef.current);
      }
    };
  }, [runSync, showTimedMessage]);

  const login = async () => {
    setAuthError(null);
    try {
      setLoading(true);
      const loggedInUser = await loginWithGoogle();
      setUser(loggedInUser);
      setAuthError(null);
      await runSync(loggedInUser, { forceRetryWrites: true, forceRefresh: true });
    } catch (err) {
      console.error('Login error:', err);
      const parsed = parseAuthError(err);
      setAuthError(parsed);
      showTimedMessage(parsed.message, 7000);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await logoutUser();
      setUser(null);
      setAuthError(null);
      setCloudSlots(createEmptyCloudSlots());
      setSyncVersion((v) => v + 1);
      showTimedMessage('Berhasil keluar dari akun.', 3000);
    } catch (err) {
      console.error('Logout error:', err);
      showTimedMessage('Gagal keluar dari akun.');
    }
  };

  const triggerSync = async () => {
    if (!user) return;
    await runSync(user, { forceRetryWrites: true, forceRefresh: true });
  };

  const restoreSlotFromCloud = useCallback(
    async (slotId: SaveSlotId): Promise<boolean> => {
      if (!user) {
        showTimedMessage('Silakan masuk Google terlebih dahulu untuk memuat dari Cloud.');
        return false;
      }
      try {
        setSyncing(true);
        const res = await downloadSlotFromCloud(user.uid, slotId);
        if (res.ok) {
          const restoredRaw = readRawSaveSlot(slotId);
          if (restoredRaw) {
            const resolvedAt =
              typeof res.savedAt === 'number' && Number.isFinite(res.savedAt)
                ? res.savedAt
                : typeof restoredRaw.savedAt === 'number'
                ? restoredRaw.savedAt
                : Date.now();
            setCloudSlots((prev) => ({
              ...prev,
              [slotId]: buildCloudSlotMetadata(slotId, restoredRaw, resolvedAt),
            }));
          }
          setSyncVersion((v) => v + 1);
          showTimedMessage(`Simpanan Slot ${slotId} berhasil dimuat dari Cloud Google.`);
          return true;
        }
        showTimedMessage(res.errorMessage || `Slot ${slotId} belum memiliki simpanan di Cloud.`);
        return false;
      } catch (err) {
        console.error('Failed to restore slot from cloud:', err);
        showTimedMessage(`Gagal memuat Slot ${slotId} dari Cloud Google.`);
        return false;
      } finally {
        setSyncing(false);
      }
    },
    [showTimedMessage, user]
  );

  const saveLocalSlotToCloud = useCallback(
    async (slotId: SaveSlotId): Promise<boolean> => {
      if (!user) {
        showTimedMessage('Silakan masuk Google terlebih dahulu untuk menyimpan ke Cloud.');
        return false;
      }
      const localRaw = readRawSaveSlot(slotId);
      if (!localRaw) {
        showTimedMessage(`Slot ${slotId} belum memiliki data di perangkat ini.`);
        return false;
      }
      try {
        setSyncing(true);
        const savedAt =
          typeof localRaw.savedAt === 'number' && Number.isFinite(localRaw.savedAt)
            ? localRaw.savedAt
            : Date.now();
        const res = await uploadSlotToCloud(
          user.uid,
          slotId,
          { ...localRaw, savedAt },
          { forceRetryWrites: true }
        );
        setCloudWritePaused(isFirestoreWritePaused());
        if (res.firestoreOk) {
          writeStoredSavePayload(slotId, {
            ...localRaw,
            savedAt: res.savedAt,
            ownerUid: user.uid,
          });
          setCloudSlots((prev) => ({
            ...prev,
            [slotId]: buildCloudSlotMetadata(slotId, localRaw, res.savedAt),
          }));
          setSyncVersion((v) => v + 1);
          showTimedMessage(`Slot ${slotId} berhasil disimpan ke Cloud Google!`);
          return true;
        }
        showTimedMessage(
          res.errorMessage || `Gagal menyimpan Slot ${slotId} ke Cloud Google.`
        );
        return false;
      } catch (err) {
        console.error('Failed to upload local slot to cloud:', err);
        setCloudWritePaused(isFirestoreWritePaused());
        showTimedMessage(`Gagal menyimpan Slot ${slotId} ke Cloud Google.`);
        return false;
      } finally {
        setSyncing(false);
      }
    },
    [showTimedMessage, user]
  );

  const updateCloudSlotState = useCallback(
    (slotId: SaveSlotId, meta: CloudSlotMetadata) => {
      setCloudSlots((prev) => ({
        ...prev,
        [slotId]: meta,
      }));
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        syncing,
        syncVersion,
        syncMessage,
        authError,
        cloudWritePaused,
        cloudSlots,
        login,
        logout,
        clearAuthError,
        triggerSync,
        restoreSlotFromCloud,
        saveLocalSlotToCloud,
        updateCloudSlotState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
