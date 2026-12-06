import React, { useEffect, useState } from 'react';
import { Cloud, ExternalLink, FolderOpen, LogOut, Maximize, Minimize, Monitor, Play, RefreshCw, X } from 'lucide-react';
import harvestTableImg from '../assets/images/harvest_table_clean_1794755721470.jpg';
import { useAuth } from '../utils/AuthContext';
import { PlayerFarmIdentity } from '../utils/playerIdentity';
import { SaveSlotId, SaveSlotSummary } from '../utils/saveStorage';
import { NewGameIdentityModal } from './NewGameIdentityModal';
import { SaveSlotModal } from './SaveSlotModal';

interface TitleScreenProps {
  slots: SaveSlotSummary[];
  activeSlot: SaveSlotId;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onSelectContinue: (slotId: SaveSlotId) => void;
  onSelectNewGame: (slotId: SaveSlotId, identity: PlayerFarmIdentity) => void;
  onDeleteSlot: (slotId: SaveSlotId) => void;
  onExportSlot: (slotId: SaveSlotId) => void;
  onImportSlot: (slotId: SaveSlotId, file: File) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  slots,
  activeSlot,
  isFullscreen = false,
  onToggleFullscreen,
  onSelectContinue,
  onSelectNewGame,
  onDeleteSlot,
  onExportSlot,
  onImportSlot,
}) => {
  const {
    user,
    loading,
    syncing,
    syncMessage,
    authError,
    cloudWritePaused,
    login,
    logout,
    clearAuthError,
    triggerSync,
  } = useAuth();
  const [imgError, setImgError] = useState(false);
  const [slotModalMode, setSlotModalMode] = useState<'NEW_GAME' | 'CONTINUE' | null>(null);
  const [showIdentityModal, setShowIdentityModal] = useState(false);
  const [pendingIdentity, setPendingIdentity] = useState<PlayerFarmIdentity | null>(null);

  const savedCount = slots.filter((s) => s.exists).length;
  const hasSave = savedCount > 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (showIdentityModal) {
        if (e.key === 'Escape') {
          setShowIdentityModal(false);
        }
        return;
      }
      if (slotModalMode !== null) {
        if (e.key === 'Escape') {
          setSlotModalMode(null);
        }
        return;
      }
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        if (hasSave) {
          setSlotModalMode('CONTINUE');
        } else {
          setPendingIdentity(null);
          setShowIdentityModal(true);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hasSave, showIdentityModal, slotModalMode]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-6 sm:p-12 bg-gradient-to-r from-stone-950/92 via-stone-950/75 to-stone-950/45">
      {/* Top Left: Fullscreen Toggle */}
      {onToggleFullscreen && (
        <div className="fixed top-4 left-4 sm:top-5 sm:left-5 z-50 pointer-events-auto">
          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Keluar dari Layar Penuh' : 'Masuk ke Layar Penuh'}
            className="px-3.5 py-2 rounded-xl bg-stone-900/90 hover:bg-stone-800 border border-stone-700/80 text-stone-200 hover:text-white text-xs font-semibold flex items-center gap-2 shadow-lg transition-all cursor-pointer whitespace-nowrap"
          >
            {isFullscreen ? (
              <Minimize className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <Maximize className="w-4 h-4 text-stone-300 shrink-0" />
            )}
            <span>{isFullscreen ? 'Layar Biasa' : 'Layar Penuh'}</span>
          </button>
        </div>
      )}

      {/* Top Right: Google Account & Cloud Status */}
      <div className="fixed top-5 right-5 z-40 flex flex-col items-end gap-2 max-w-[calc(100vw-2.5rem)]">
        <div className="flex flex-col-reverse sm:flex-row items-end sm:items-center gap-2.5">
          {syncMessage && !authError && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-900/95 border border-amber-500/40 text-amber-200 text-xs shadow-lg animate-fade-in">
              <span>{syncMessage}</span>
            </div>
          )}

          {!user ? (
            <button
              type="button"
              onClick={() => {
                void login();
              }}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl bg-stone-900/90 hover:bg-stone-800 border border-stone-700/80 text-stone-200 hover:text-white text-xs font-semibold flex items-center gap-2 shadow-lg transition-all cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>{loading ? 'Menghubungkan...' : 'Masuk Google'}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-stone-900/90 border border-emerald-500/40 text-stone-200 text-xs shadow-lg">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Akun'}
                    className="w-6 h-6 rounded-full object-cover border border-emerald-400/50"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-emerald-700 text-emerald-100 flex items-center justify-center font-bold text-[11px]">
                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                  </div>
                )}
                <div className="flex flex-col text-left">
                  <span className="font-semibold text-stone-100 truncate max-w-[8rem] sm:max-w-[11rem]">
                    {user.displayName || user.email}
                  </span>
                  <span
                    className={`text-[10px] flex items-center gap-1 font-medium ${
                      syncing
                        ? 'text-amber-300'
                        : cloudWritePaused
                        ? 'text-sky-300'
                        : 'text-emerald-400'
                    }`}
                  >
                    <Cloud
                      className={`w-3 h-3 ${
                        syncing
                          ? 'text-amber-300'
                          : cloudWritePaused
                          ? 'text-sky-300'
                          : 'text-emerald-400'
                      }`}
                    />
                    <span>
                      {syncing
                        ? 'Menyinkronkan...'
                        : cloudWritePaused
                        ? 'Mode Baca Cloud'
                        : 'Cloud Aktif'}
                    </span>
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  void triggerSync();
                }}
                disabled={syncing}
                title="Sinkronkan dengan Cloud"
                className="p-2 rounded-xl bg-stone-900/90 hover:bg-stone-800 border border-stone-700 text-stone-300 hover:text-amber-300 cursor-pointer shadow-lg transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-amber-400' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => {
                  void logout();
                }}
                title="Keluar dari akun Google"
                className="p-2 rounded-xl bg-stone-900/90 hover:bg-stone-800 border border-stone-700 text-stone-400 hover:text-rose-400 cursor-pointer shadow-lg transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {authError && !user && (
          <div className="w-full max-w-sm rounded-xl bg-stone-900/95 border border-rose-500/50 p-3 text-xs text-rose-100 shadow-2xl space-y-2">
            <div className="flex items-start justify-between gap-2">
              <p className="leading-relaxed text-rose-200">{authError.message}</p>
              <button
                type="button"
                onClick={clearAuthError}
                className="text-stone-400 hover:text-white shrink-0 cursor-pointer"
                aria-label="Tutup pesan login"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  void login();
                }}
                disabled={loading}
                className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold cursor-pointer disabled:opacity-50"
              >
                Coba Lagi
              </button>
              {authError.needsNewTab && typeof window !== 'undefined' && (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-600 text-amber-300 font-semibold inline-flex items-center gap-1"
                >
                  <span>Buka di Tab Baru</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="max-w-6xl w-full mx-auto flex flex-col md:flex-row items-center justify-between gap-8 lg:gap-12">
        {/* Left: Title Lockup & Menu Buttons (Mulai Baru on top, Lanjutkan directly below) */}
        <div className="flex-1 min-w-0 space-y-6 text-center md:text-left">
          <div className="inline-block max-w-full">
            <svg
              viewBox="0 0 430 84"
              className="w-72 sm:w-80 lg:w-[25rem] h-auto mx-auto md:mx-0"
              aria-label="Bukit Kalabas"
            >
              <g>
                <path
                  d="M22 66C12 48 18 26 38 16C34 36 38 52 48 66C38 64 28 64 22 66Z"
                  fill="#22C55E"
                />
                <path
                  d="M42 66C48 44 66 28 82 30C68 42 62 54 58 66H42Z"
                  fill="#F59E0B"
                />
                <text
                  x="96"
                  y="56"
                  fill="#FEF3C7"
                  fontFamily="Bricolage Grotesque, system-ui, sans-serif"
                  fontWeight="800"
                  fontSize="44"
                  letterSpacing="-1"
                >
                  Bukit Kalabas
                </text>
              </g>
            </svg>
          </div>

          <div className="flex flex-col items-stretch w-full max-w-xs mx-auto md:mx-0 gap-3">
            <button
              type="button"
              onClick={() => {
                setPendingIdentity(null);
                setShowIdentityModal(true);
              }}
              className="w-full px-6 py-3.5 rounded-xl bg-emerald-300 hover:bg-emerald-200 border border-emerald-200/80 text-stone-950 font-bold text-base flex items-center justify-center gap-2.5 shadow-lg transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Mulai Baru</span>
            </button>

            <button
              type="button"
              onClick={() => setSlotModalMode('CONTINUE')}
              className="w-full px-6 py-3.5 rounded-xl bg-emerald-300 hover:bg-emerald-200 border border-emerald-200/80 text-stone-950 font-bold text-sm sm:text-base flex items-center justify-between gap-2.5 shadow-lg transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <span className="flex items-center gap-2.5">
                <FolderOpen className="w-5 h-5" />
                <span>Lanjutkan</span>
              </span>
              <span className="text-xs font-mono-num px-2 py-0.5 rounded bg-stone-950/15 text-stone-900">
                {savedCount}/3 Slot
              </span>
            </button>
          </div>
        </div>

        {/* Right: Image-Only Showcase (1.5x enlarged, plain solid nude-green frame) */}
        <div className="w-full max-w-[30rem] sm:max-w-[36rem] md:w-[37.5rem] md:max-w-[58%] lg:max-w-none aspect-[4/3] shrink-0 p-2.5 bg-[#92AA8E]">
          {!imgError ? (
            <img
              src={harvestTableImg}
              alt="Hasil panen padi, kelapa, cabai, kalabas, dan kangkung berkumpul di atas meja di dekat satu set PC"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover block"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-stone-900 text-[#92AA8E]">
              <Monitor className="w-12 h-12" />
            </div>
          )}
        </div>
      </div>

      {showIdentityModal && (
        <NewGameIdentityModal
          initialIdentity={pendingIdentity}
          onConfirmIdentity={(identity) => {
            setPendingIdentity(identity);
            setShowIdentityModal(false);
            setSlotModalMode('NEW_GAME');
          }}
          onClose={() => {
            setShowIdentityModal(false);
            setPendingIdentity(null);
          }}
        />
      )}

      {slotModalMode !== null && (
        <SaveSlotModal
          mode={slotModalMode}
          slots={slots}
          activeSlot={activeSlot}
          pendingIdentity={slotModalMode === 'NEW_GAME' ? pendingIdentity : null}
          onBackToIdentity={
            slotModalMode === 'NEW_GAME'
              ? () => {
                  setSlotModalMode(null);
                  setShowIdentityModal(true);
                }
              : undefined
          }
          onSelectContinue={(slotId) => {
            setSlotModalMode(null);
            onSelectContinue(slotId);
          }}
          onSelectNewGame={(slotId) => {
            if (!pendingIdentity) {
              setSlotModalMode(null);
              setShowIdentityModal(true);
              return;
            }
            const confirmedIdentity = pendingIdentity;
            setSlotModalMode(null);
            setPendingIdentity(null);
            onSelectNewGame(slotId, confirmedIdentity);
          }}
          onDeleteSlot={onDeleteSlot}
          onExportSlot={onExportSlot}
          onImportSlot={onImportSlot}
          onClose={() => {
            setSlotModalMode(null);
            setPendingIdentity(null);
          }}
        />
      )}
    </div>
  );
};
