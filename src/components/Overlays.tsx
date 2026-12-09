import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BedDouble,
  BookOpen,
  Bot,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Cloud,
  Coins,
  Download,
  Droplets,
  ExternalLink,
  FolderOpen,
  Hammer,
  HardDrive,
  KeyRound,
  LogOut,
  Moon,
  Music,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  Sprout,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAuth } from '../utils/AuthContext';
import { SEASONS, WEATHER_LABELS } from '../data/cropsAndItems';
import { DaySummaryData, RobotCareMode } from '../types/game';
import { MUSIC_TRACKS, MusicTrackId, soundEngine } from '../utils/audio';
import {
  formatSaveTimestamp,
  SaveSlotId,
  SaveSlotSummary,
} from '../utils/saveStorage';

import { formatSaveFileDisplayName } from '../utils/playerIdentity';

interface PauseModalProps {
  playerName: string;
  farmName: string;
  muted: boolean;
  volume: number;
  musicVolume: number;
  musicTrack: MusicTrackId;
  activeSlot: SaveSlotId;
  saveSlots: SaveSlotSummary[];
  onChangeVolume: (vol: number) => void;
  onChangeMusicVolume: (vol: number) => void;
  onChangeMusicTrack: (trackId: MusicTrackId) => void;
  onToggleMute: () => void;
  onRedeemCode: (rawCode: string) => { ok: boolean; message: string };
  onResume: () => void;
  onSaveToSlot: (slotId: SaveSlotId) => Promise<void> | void;
  onLoadSlot: (slotId: SaveSlotId) => void;
  onLoadCloudSlot: (slotId: SaveSlotId) => Promise<void> | void;
  onDeleteSlot: (slotId: SaveSlotId) => void;
  onExportSlot: (slotId: SaveSlotId) => void;
  onImportSlot: (slotId: SaveSlotId, file: File) => void;
  onOpenEncyclopedia: () => void;
  onExitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  playerName,
  farmName,
  muted,
  volume,
  musicVolume,
  musicTrack,
  activeSlot,
  saveSlots,
  onChangeVolume,
  onChangeMusicVolume,
  onChangeMusicTrack,
  onToggleMute,
  onRedeemCode,
  onResume,
  onSaveToSlot,
  onLoadSlot,
  onLoadCloudSlot,
  onDeleteSlot,
  onExportSlot,
  onImportSlot,
  onOpenEncyclopedia,
  onExitToTitle,
}) => {
  const {
    user,
    loading,
    syncing,
    syncMessage,
    authError,
    cloudWritePaused,
    cloudSlots,
    login,
    logout,
    clearAuthError,
    triggerSync,
    saveLocalSlotToCloud,
  } = useAuth();
  const [view, setView] = useState<'MAIN' | 'MUSIC' | 'VOLUME' | 'CODE' | 'SAVE'>('MAIN');
  const [codeInput, setCodeInput] = useState<string>('');
  const [codeFeedback, setCodeFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [confirmOverwriteSlot, setConfirmOverwriteSlot] = useState<SaveSlotId | null>(null);
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<SaveSlotId | null>(null);
  const [savingSlotId, setSavingSlotId] = useState<SaveSlotId | null>(null);
  const [uploadingSlotId, setUploadingSlotId] = useState<SaveSlotId | null>(null);
  const [loadingCloudSlotId, setLoadingCloudSlotId] = useState<SaveSlotId | null>(null);
  const saveFileInputRefs = useRef<Record<number, HTMLInputElement | null>>({});

  const volumePct = Math.round(volume * 100);
  const musicPct = Math.round(musicVolume * 100);
  const effectiveMusicPctOfSfx = Math.round(volume * musicVolume * 80);
  const activeTrackMeta = MUSIC_TRACKS.find((t) => t.id === musicTrack) ?? MUSIC_TRACKS[0];

  const handleSubmitCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) {
      setCodeFeedback({ ok: false, message: 'Masukkan kode terlebih dahulu.' });
      return;
    }
    const res = onRedeemCode(codeInput);
    setCodeFeedback(res);
    if (res.ok) {
      setCodeInput('');
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-stone-950/80 flex items-center justify-center p-4">
      <div className="animate-modal-pop w-full max-w-md bg-stone-900 border border-stone-700 rounded-2xl p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        {view === 'MAIN' && (
          <>
            <div className="text-left space-y-0.5">
              <h2 className="font-display text-2xl font-bold text-stone-100 leading-tight">
                Permainan Dijeda
              </h2>
              <p className="text-xs text-stone-400 truncate">
                {playerName || 'Petani'} · {farmName || 'Kebun Nusantara'}
              </p>
            </div>

            {/* Google Cloud Account Card */}
            <div className="p-3.5 rounded-xl bg-stone-950/85 border border-stone-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-stone-300 min-w-0">
                  <Cloud
                    className={`w-4 h-4 shrink-0 ${
                      user ? (cloudWritePaused ? 'text-sky-400' : 'text-emerald-400') : 'text-stone-500'
                    }`}
                  />
                  <span className="truncate">
                    {user
                      ? `${user.displayName || user.email}${cloudWritePaused ? ' · Mode Baca' : ''}`
                      : 'Belum terhubung ke Cloud Google'}
                  </span>
                </div>
                {user ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        void triggerSync();
                      }}
                      disabled={syncing}
                      title="Sinkronkan Cloud"
                      className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-amber-300 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-amber-400' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void logout();
                      }}
                      title="Keluar Akun"
                      className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-400 hover:text-rose-400 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      void login();
                    }}
                    disabled={loading}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold cursor-pointer shrink-0 disabled:opacity-50"
                  >
                    {loading ? 'Menghubungkan...' : 'Masuk Google'}
                  </button>
                )}
              </div>
              {authError && !user && (
                <div className="rounded-lg bg-rose-950/60 border border-rose-500/40 p-2.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[11px] text-rose-200 leading-relaxed">{authError.message}</p>
                    <button
                      type="button"
                      onClick={clearAuthError}
                      className="text-stone-400 hover:text-white shrink-0 cursor-pointer"
                      aria-label="Tutup"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void login();
                      }}
                      disabled={loading}
                      className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 text-[11px] font-semibold cursor-pointer"
                    >
                      Coba Lagi
                    </button>
                    {authError.needsNewTab && typeof window !== 'undefined' && (
                      <a
                        href={window.location.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-stone-600 text-amber-300 text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <span>Buka di Tab Baru</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              )}
              {syncMessage && !authError && (
                <p className="text-[11px] text-amber-300 leading-relaxed">{syncMessage}</p>
              )}
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={onResume}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span className="whitespace-nowrap truncate">Lanjutkan</span>
                </span>
                <span className="flex items-center gap-1.5 text-xs font-semibold text-stone-950/75 whitespace-nowrap shrink-0">
                  <span>Kembali main</span>
                  <ChevronRight className="w-4 h-4" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => setView('MUSIC')}
                className="w-full py-2.5 px-4 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 font-semibold text-sm flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0 shrink-0">
                  <Music className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="whitespace-nowrap">Musik</span>
                </span>
                <span className="flex items-center gap-1.5 min-w-0">
                  <span className="text-xs font-medium text-stone-400 truncate">
                    {activeTrackMeta.label} · {activeTrackMeta.title}
                  </span>
                  <ChevronRight className="w-4 h-4 text-stone-500 shrink-0" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => setView('VOLUME')}
                className="w-full py-2.5 px-4 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 font-semibold text-sm flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0 shrink-0">
                  {muted || volumePct === 0 ? (
                    <VolumeX className="w-4 h-4 text-rose-400 shrink-0" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-sky-400 shrink-0" />
                  )}
                  <span className="whitespace-nowrap">Pengaturan Volume</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span className="text-xs font-medium text-stone-400 tabular-nums whitespace-nowrap">
                    {muted ? 'Bisukan' : `SFX ${volumePct}% · Musik ${musicPct}%`}
                  </span>
                  <ChevronRight className="w-4 h-4 text-stone-500 shrink-0" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCodeFeedback(null);
                  setView('CODE');
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 font-semibold text-sm flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0 shrink-0">
                  <KeyRound className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="whitespace-nowrap">Masukkan Kode</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span className="text-xs font-medium text-stone-400 whitespace-nowrap">
                    Klaim hadiah
                  </span>
                  <ChevronRight className="w-4 h-4 text-stone-500 shrink-0" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setConfirmOverwriteSlot(null);
                  setConfirmDeleteSlot(null);
                  setView('SAVE');
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 font-semibold text-sm flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0 shrink-0">
                  <Save className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="whitespace-nowrap">Simpan Progres (3 Slot)</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span className="text-xs font-medium text-amber-300 tabular-nums whitespace-nowrap">
                    Slot {activeSlot}
                  </span>
                  <ChevronRight className="w-4 h-4 text-stone-500 shrink-0" />
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenEncyclopedia}
                className="w-full py-2.5 px-4 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 font-semibold text-sm flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0 shrink-0">
                  <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="whitespace-nowrap">Ensiklopedia</span>
                </span>
                <span className="flex items-center gap-1.5 min-w-0">
                  <span className="text-xs font-medium text-stone-400 truncate">
                    Warga, Jadwal &amp; Item
                  </span>
                  <ChevronRight className="w-4 h-4 text-stone-500 shrink-0" />
                </span>
              </button>

              <button
                type="button"
                onClick={onExitToTitle}
                className="w-full py-2.5 px-4 rounded-xl bg-stone-950 hover:bg-stone-800 border border-stone-800 text-stone-300 font-semibold text-sm flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0 shrink-0">
                  <RotateCcw className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">Kembali ke Layar Judul</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span className="text-xs font-medium text-stone-500 whitespace-nowrap">
                    Menu utama
                  </span>
                  <ChevronRight className="w-4 h-4 text-stone-500 shrink-0" />
                </span>
              </button>
            </div>
          </>
        )}

        {view === 'MUSIC' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setView('MAIN')}
                  className="w-8 h-8 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 flex items-center justify-center cursor-pointer"
                  aria-label="Kembali"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h2 className="font-display text-lg font-bold text-stone-100">Menu Musik</h2>
                  <p className="text-xs text-stone-400">Pilih musik latar permainan</p>
                </div>
              </div>
              <button
                onClick={onResume}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer"
              >
                Selesai
              </button>
            </div>

            <div className="space-y-2.5">
              {MUSIC_TRACKS.map((track) => {
                const isActive = musicTrack === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => onChangeMusicTrack(track.id)}
                    className={`w-full px-4 py-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-emerald-950/60 border-emerald-500/70 text-emerald-100'
                        : 'bg-stone-950 hover:bg-stone-800 border-stone-800 text-stone-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          isActive
                            ? 'bg-emerald-500 text-stone-950'
                            : 'bg-stone-800 text-stone-400'
                        }`}
                      >
                        <Music className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold uppercase tracking-wide text-amber-300">
                          {track.label}
                          {track.id === 'pedesaan' ? ' · Default' : ''}
                        </div>
                        <div className="text-sm font-semibold truncate">{track.title}</div>
                      </div>
                    </div>
                    {isActive && (
                      <Check className="w-5 h-5 text-emerald-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {view === 'VOLUME' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setView('MAIN')}
                  className="w-8 h-8 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 flex items-center justify-center cursor-pointer"
                  aria-label="Kembali"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h2 className="font-display text-lg font-bold text-stone-100">Pengaturan Volume</h2>
                  <p className="text-xs text-stone-400">Atur suara efek permainan &amp; musik latar</p>
                </div>
              </div>
              <button
                onClick={onResume}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer"
              >
                Selesai
              </button>
            </div>

            <div className="space-y-3">
              {/* Sound Effects Volume */}
              <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-stone-100">
                    {muted || volumePct === 0 ? (
                      <VolumeX className="w-4 h-4 text-rose-400" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-sky-400" />
                    )}
                    <span>Volume Sound Efek</span>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-amber-300">
                    {muted ? 'Bisukan' : volumePct === 100 ? '100% · Maksimal' : `${volumePct}%`}
                  </span>
                </div>

                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={muted ? 0 : volumePct}
                  onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
                  className="w-full accent-amber-500 cursor-pointer"
                  aria-label="Pengatur Volume Sound Efek"
                />

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      onChangeVolume(1);
                      soundEngine.playTestSound();
                    }}
                    className="flex-1 py-1.5 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-semibold cursor-pointer"
                  >
                    Maksimal (100%)
                  </button>
                  <button
                    onClick={() => soundEngine.playTestSound()}
                    className="py-1.5 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Tes Efek
                  </button>
                </div>
              </div>

              {/* Background Music Volume (Max 80% of Sound Effects) */}
              <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-stone-100">
                    <Music className="w-4 h-4 text-emerald-400" />
                    <span>Volume Musik Latar</span>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-emerald-300">
                    {muted || volumePct === 0
                      ? 'Bisukan'
                      : `${musicPct}% (${effectiveMusicPctOfSfx}% SFX)`}
                  </span>
                </div>

                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={muted ? 0 : musicPct}
                  onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                  className="w-full accent-emerald-500 cursor-pointer"
                  aria-label="Pengatur Volume Musik Latar"
                />

                <div className="flex items-center justify-between gap-2 text-[11px] text-stone-400">
                  <span>Batas maksimal musik: 80% dari volume sound efek</span>
                  <button
                    onClick={() => onChangeMusicVolume(1)}
                    className="px-2.5 py-1 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-semibold shrink-0 cursor-pointer"
                  >
                    Maks (80%)
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={onToggleMute}
                  className="flex-1 py-2 px-3 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold cursor-pointer"
                >
                  {muted ? 'Nyalakan Semua Suara' : 'Bisukan Semua'}
                </button>
                <button
                  onClick={() => {
                    onChangeVolume(1);
                    onChangeMusicVolume(1);
                    soundEngine.playTestSound();
                  }}
                  className="flex-1 py-2 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-semibold cursor-pointer"
                >
                  Maksimal Semua
                </button>
              </div>
            </div>
          </>
        )}

        {view === 'CODE' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setView('MAIN')}
                  className="w-8 h-8 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 flex items-center justify-center cursor-pointer"
                  aria-label="Kembali"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h2 className="font-display text-lg font-bold text-stone-100">Masukkan Kode</h2>
                  <p className="text-xs text-stone-400">Tukarkan kode hadiah level atau uang game</p>
                </div>
              </div>
              <button
                onClick={onResume}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer"
              >
                Selesai
              </button>
            </div>

            <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-3.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-stone-100">
                <KeyRound className="w-4 h-4 text-amber-400" />
                <span>Penukaran Kode Hadiah</span>
              </div>

              <form onSubmit={handleSubmitCode} className="space-y-3">
                <div className="space-y-1.5">
                  <label className="block text-xs text-stone-400">Ketik kode hadiah Anda:</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                      placeholder="Masukkan kode..."
                      className="flex-1 bg-stone-900 border border-stone-700 focus:border-amber-400 rounded-lg px-3 py-2.5 text-sm font-mono-num tracking-wider text-stone-100 placeholder:text-stone-500 outline-none"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold shrink-0 cursor-pointer"
                    >
                      Gunakan
                    </button>
                  </div>
                </div>

                {codeFeedback && (
                  <div
                    className={`rounded-lg px-3 py-2 text-xs font-medium ${
                      codeFeedback.ok
                        ? 'bg-emerald-950/70 border border-emerald-500/40 text-emerald-300'
                        : 'bg-rose-950/70 border border-rose-500/40 text-rose-300'
                    }`}
                  >
                    {codeFeedback.message}
                  </div>
                )}
              </form>
            </div>
          </>
        )}

        {view === 'SAVE' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setView('MAIN')}
                  className="w-8 h-8 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 flex items-center justify-center cursor-pointer"
                  aria-label="Kembali"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h2 className="font-display text-lg font-bold text-stone-100">Slot Simpanan</h2>
                  <p className="text-xs text-stone-400 flex items-center gap-1">
                    <HardDrive className="w-3 h-3 text-emerald-400" />
                    <span>Perangkat &amp; Cloud Google (maks. 3 slot)</span>
                  </p>
                </div>
              </div>
              <button
                onClick={onResume}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer"
              >
                Selesai
              </button>
            </div>

            {/* Cloud Status Bar in Save Menu */}
            <div className="rounded-xl bg-stone-950/90 border border-stone-800 px-3 py-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-stone-300 min-w-0">
                  <Cloud
                    className={`w-4 h-4 shrink-0 ${
                      !user
                        ? 'text-stone-500'
                        : syncing
                        ? 'text-amber-300'
                        : cloudWritePaused
                        ? 'text-sky-400'
                        : 'text-emerald-400'
                    }`}
                  />
                  <span className="truncate">
                    {user
                      ? `${user.displayName || user.email} · ${
                          syncing ? 'Menyinkronkan...' : cloudWritePaused ? 'Mode Baca' : 'Cloud Aktif'
                        }`
                      : 'Masuk Google untuk simpan & muat Cloud'}
                  </span>
                </div>
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      void triggerSync();
                    }}
                    disabled={syncing}
                    className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-amber-300 text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin' : ''}`} />
                    <span>{syncing ? 'Sync...' : 'Sinkronkan'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      void login();
                    }}
                    disabled={loading}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-[11px] font-semibold shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {loading ? 'Menghubungkan...' : 'Masuk Google'}
                  </button>
                )}
              </div>
              {syncMessage && !authError && (
                <p className="text-[11px] text-amber-300 leading-relaxed">{syncMessage}</p>
              )}
            </div>

            <button
              type="button"
              disabled={savingSlotId !== null}
              onClick={async () => {
                setSavingSlotId(activeSlot);
                try {
                  await onSaveToSlot(activeSlot);
                } finally {
                  setSavingSlotId(null);
                }
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-start text-left gap-3 cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {savingSlotId === activeSlot
                  ? `Menyimpan Slot ${activeSlot}...`
                  : `Simpan Cepat (${formatSaveFileDisplayName(playerName, farmName)} · Slot ${activeSlot}${
                      user ? ' + Cloud' : ''
                    })`}
              </span>
            </button>

            <div className="space-y-2.5">
              {saveSlots.map((slot) => {
                const isCurrent = slot.slotId === activeSlot;
                const isConfirmOverwrite = confirmOverwriteSlot === slot.slotId;
                const isConfirmDelete = confirmDeleteSlot === slot.slotId;
                const cloudMeta = cloudSlots[slot.slotId];
                const hasCloudSave = Boolean(user && cloudMeta?.exists);
                const isCloudOnly = !slot.exists && hasCloudSave;
                const displaySummary = slot.exists ? slot : isCloudOnly ? cloudMeta : null;
                const cloudTimestampDiffers = Boolean(
                  slot.exists &&
                    hasCloudSave &&
                    cloudMeta.savedAt &&
                    (!slot.savedAt || cloudMeta.savedAt !== slot.savedAt)
                );
                const cloudIsNewer = Boolean(
                  slot.exists &&
                    hasCloudSave &&
                    cloudMeta.savedAt &&
                    (!slot.savedAt || cloudMeta.savedAt > slot.savedAt)
                );
                const localCanUploadToCloud = Boolean(
                  slot.exists &&
                    user &&
                    (!hasCloudSave ||
                      (slot.savedAt && (!cloudMeta?.savedAt || slot.savedAt > cloudMeta.savedAt)))
                );
                const isBusySlot =
                  savingSlotId === slot.slotId ||
                  uploadingSlotId === slot.slotId ||
                  loadingCloudSlotId === slot.slotId;

                return (
                  <div
                    key={slot.slotId}
                    className={`rounded-xl border p-3 space-y-2.5 ${
                      isCurrent
                        ? 'bg-stone-950 border-amber-500/50'
                        : isCloudOnly
                        ? 'bg-stone-950/90 border-sky-500/45'
                        : 'bg-stone-950/75 border-stone-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-display font-bold text-sm text-stone-100 shrink-0">
                          Slot {slot.slotId}
                        </span>
                        {displaySummary && displaySummary.saveDisplayName && (
                          <span className="text-xs font-mono font-bold text-amber-300 truncate">
                            · {displaySummary.saveDisplayName}
                          </span>
                        )}
                        {isCurrent && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0">
                            Slot Aktif
                          </span>
                        )}
                        {isCloudOnly && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 shrink-0">
                            Di Cloud
                          </span>
                        )}
                        {!displaySummary && (
                          <span className="text-[11px] px-2 py-0.5 rounded bg-stone-800 text-stone-400">
                            Kosong
                          </span>
                        )}
                      </div>
                      {displaySummary && (
                        <span className="text-[11px] font-mono-num text-emerald-300 font-semibold shrink-0">
                          Lv.{displaySummary.level ?? 1}
                        </span>
                      )}
                    </div>

                    {displaySummary ? (
                      <div className="space-y-1 text-xs text-stone-300">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-amber-400" />
                            <span>
                              Th {displaySummary.year ?? 1} · {displaySummary.seasonLabel ?? 'Mareng (Semi)'}{' '}
                              Hr {displaySummary.dayInSeason ?? 1}
                            </span>
                          </span>
                          <span className="flex items-center gap-1 font-mono-num text-amber-300 font-semibold">
                            <Coins className="w-3.5 h-3.5" />
                            <span>{(displaySummary.gold ?? 0).toLocaleString('id-ID')} EG</span>
                          </span>
                        </div>
                        <div className="text-[11px] text-stone-400 flex flex-wrap items-center justify-between gap-2">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-stone-500" />
                            <span>{formatSaveTimestamp(displaySummary.savedAt)}</span>
                          </span>
                          {user && (
                            <span
                              className={`flex items-center gap-1 font-medium ${
                                isCloudOnly || cloudIsNewer
                                  ? 'text-sky-300'
                                  : !hasCloudSave || cloudTimestampDiffers
                                  ? 'text-amber-300'
                                  : 'text-emerald-400'
                              }`}
                            >
                              <Cloud className="w-3 h-3" />
                              <span>
                                {isCloudOnly
                                  ? 'Di Cloud Google'
                                  : !hasCloudSave
                                  ? 'Belum di Cloud'
                                  : cloudIsNewer
                                  ? 'Cloud Lebih Baru'
                                  : cloudTimestampDiffers
                                  ? 'Lokal Lebih Baru'
                                  : 'Cloud Tersimpan'}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-stone-500">Slot ini masih kosong.</p>
                    )}

                    <input
                      ref={(el) => {
                        saveFileInputRefs.current[slot.slotId] = el;
                      }}
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          onImportSlot(slot.slotId, file);
                          e.target.value = '';
                        }
                      }}
                    />

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {isConfirmOverwrite ? (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              setConfirmOverwriteSlot(null);
                              setSavingSlotId(slot.slotId);
                              try {
                                await onSaveToSlot(slot.slotId);
                              } finally {
                                setSavingSlotId(null);
                              }
                            }}
                            className="flex-1 py-1.5 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold cursor-pointer"
                          >
                            Ya, Timpa Slot {slot.slotId}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmOverwriteSlot(null)}
                            className="py-1.5 px-2.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-semibold cursor-pointer"
                          >
                            Batal
                          </button>
                        </>
                      ) : isConfirmDelete ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteSlot(null);
                              onDeleteSlot(slot.slotId);
                            }}
                            className="flex-1 py-1.5 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                          >
                            Ya, Hapus Slot {slot.slotId}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSlot(null)}
                            className="py-1.5 px-2.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-semibold cursor-pointer"
                          >
                            Batal
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={isBusySlot || syncing}
                            onClick={async () => {
                              if ((slot.exists || isCloudOnly) && !isCurrent) {
                                setConfirmOverwriteSlot(slot.slotId);
                              } else {
                                setSavingSlotId(slot.slotId);
                                try {
                                  await onSaveToSlot(slot.slotId);
                                } finally {
                                  setSavingSlotId(null);
                                }
                              }
                            }}
                            className="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-600/85 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>
                              {savingSlotId === slot.slotId
                                ? 'Menyimpan...'
                                : `Simpan Slot ${slot.slotId}`}
                            </span>
                          </button>

                          {localCanUploadToCloud && (
                            <button
                              type="button"
                              disabled={isBusySlot || syncing}
                              onClick={async () => {
                                setUploadingSlotId(slot.slotId);
                                try {
                                  await saveLocalSlotToCloud(slot.slotId);
                                } finally {
                                  setUploadingSlotId(null);
                                }
                              }}
                              title="Simpan file slot ini ke Cloud Google"
                              className="py-1.5 px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Cloud className="w-3.5 h-3.5" />
                              <span>
                                {uploadingSlotId === slot.slotId ? 'Mengunggah...' : 'Simpan Cloud'}
                              </span>
                            </button>
                          )}

                          {hasCloudSave && (
                            <button
                              type="button"
                              disabled={isBusySlot || syncing}
                              onClick={async () => {
                                setLoadingCloudSlotId(slot.slotId);
                                try {
                                  await onLoadCloudSlot(slot.slotId);
                                } finally {
                                  setLoadingCloudSlotId(null);
                                }
                              }}
                              title="Muat file simpanan dari Cloud Google"
                              className="py-1.5 px-2.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Cloud className="w-3.5 h-3.5" />
                              <span>
                                {loadingCloudSlotId === slot.slotId ? 'Memuat...' : 'Muat Cloud'}
                              </span>
                            </button>
                          )}

                          {slot.exists && !isCurrent && (
                            <button
                              type="button"
                              onClick={() => onLoadSlot(slot.slotId)}
                              className="py-1.5 px-2.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <FolderOpen className="w-3.5 h-3.5" />
                              <span>Muat</span>
                            </button>
                          )}

                          {slot.exists && (
                            <button
                              type="button"
                              onClick={() => onExportSlot(slot.slotId)}
                              title="Unduh file simpanan (.json) ke perangkat"
                              className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 cursor-pointer"
                              aria-label={`Ekspor Slot ${slot.slotId}`}
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => saveFileInputRefs.current[slot.slotId]?.click()}
                            title="Muat file simpanan (.json) dari perangkat"
                            className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 cursor-pointer"
                            aria-label={`Impor Slot ${slot.slotId}`}
                          >
                            <Upload className="w-3.5 h-3.5" />
                          </button>

                          {(slot.exists || isCloudOnly) && !isCurrent && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSlot(slot.slotId)}
                              title="Hapus slot ini"
                              className="p-1.5 rounded-lg bg-stone-800 hover:bg-rose-950 hover:text-rose-300 text-stone-400 cursor-pointer"
                              aria-label={`Hapus Slot ${slot.slotId}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

interface DaySummaryModalProps {
  summary: DaySummaryData;
  onNextDay: () => void;
}

export const DaySummaryModal: React.FC<DaySummaryModalProps> = ({ summary, onNextDay }) => {
  const netProfit = (summary.dailyIncome ?? 0) - (summary.dailyExpenses ?? 0);
  return (
    <div className="fixed inset-0 z-40 bg-stone-950/90 flex items-center justify-center p-4">
      <div className="animate-modal-pop w-full max-w-lg bg-stone-900 border border-stone-700 rounded-2xl p-6 shadow-2xl space-y-5">
        {/* Header with Top-Right Next Day Menu */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-800">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Moon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-stone-100">
                {summary.fainted ? 'Pingsan Lewat Pukul 00:00!' : 'Rekapitulasi Pergantian Hari'}
              </h2>
              <p className="text-xs text-stone-400">
                {SEASONS[summary.prevSeason].name} Hari {summary.prevDay} → {SEASONS[summary.nextSeason].name} Hari {summary.nextDay}
              </p>
            </div>
          </div>
          {/* Top-right next day menu button */}
          <button
            onClick={onNextDay}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer shadow-lg transform hover:scale-105 transition-all"
          >
            <span>Lanjut ke Hari Berikutnya</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Time Transition & Recovery */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-sky-950/50 border border-sky-500/35 rounded-xl p-3 text-xs text-sky-100 space-y-1">
            <div className="font-semibold text-sky-300 flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              <span>Pergantian Waktu & Cuaca</span>
            </div>
            <p>Cuaca Baru: <strong>{WEATHER_LABELS[summary.weatherNext].label} ({summary.rainfallMm} mm)</strong></p>
            <p>Bangun di Kamar Tidur: Health/Mood/Speed ke <strong>{summary.wakeStat ?? 50}</strong></p>
          </div>

          {/* Level Achievement */}
          <div className="bg-purple-950/50 border border-purple-500/35 rounded-xl p-3 text-xs text-purple-100 space-y-1">
            <div className="font-semibold text-purple-300 flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              <span>Pencapaian Level</span>
            </div>
            <p>Level: <strong>Level {summary.nextLevel}</strong> {summary.levelUp && <span className="text-amber-400 font-bold">✨ LEVEL UP!</span>}</p>
            <p>XP Total: <strong className="font-mono-num">{summary.nextXp.toLocaleString('id-ID')} XP</strong></p>
          </div>
        </div>

        {/* Financial Summary: Income & Expenses */}
        <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-stone-300 pb-2 border-b border-stone-800">
            <span className="flex items-center gap-1.5"><Coins className="w-4 h-4 text-amber-400" /> Pendapatan & Pengeluaran Hari Ini</span>
            <span className={netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
              Net: {netProfit >= 0 ? '+' : ''}{netProfit.toLocaleString('id-ID')} EG
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-emerald-950/40 border border-emerald-500/30 rounded-lg p-2.5">
              <span className="text-emerald-400 block font-semibold">Pendapatan</span>
              <span className="font-mono-num font-bold text-emerald-200 text-sm">+{summary.dailyIncome.toLocaleString('id-ID')} EG</span>
            </div>
            <div className="bg-rose-950/40 border border-rose-500/30 rounded-lg p-2.5">
              <span className="text-rose-400 block font-semibold">Pengeluaran</span>
              <span className="font-mono-num font-bold text-rose-200 text-sm">-{summary.dailyExpenses.toLocaleString('id-ID')} EG</span>
            </div>
          </div>
          {summary.faintPenalty > 0 && (
            <p className="text-[11px] text-rose-300 italic">Termasuk denda pingsan malam: -{summary.faintPenalty.toLocaleString('id-ID')} EG</p>
          )}
        </div>

        {/* Other Farming Stats */}
        <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-2 text-xs text-stone-300">
          <div className="flex justify-between">
            <span>Tanaman Bertumbuh:</span>
            <span className="font-mono-num font-semibold text-emerald-400">{summary.cropsGrown} petak</span>
          </div>
          {summary.rainWateredCount > 0 && (
            <div className="flex justify-between">
              <span>Disiram Hujan / Robot:</span>
              <span className="font-mono-num font-semibold text-sky-400">{summary.rainWateredCount} petak</span>
            </div>
          )}
          {(summary.robotWateredCount ?? 0) > 0 && (
            <div className="flex justify-between">
              <span>Robot Tanah Menyiram:</span>
              <span className="font-mono-num font-semibold text-cyan-400">{summary.robotWateredCount} petak</span>
            </div>
          )}
          {(summary.robotHarvestedCount ?? 0) > 0 && (
            <div className="flex justify-between">
              <span>Robot Tanah Memanen:</span>
              <span className="font-mono-num font-semibold text-lime-400">{summary.robotHarvestedCount} tanaman</span>
            </div>
          )}
          {summary.robotFarmBuildFinished && (
            <div className="bg-emerald-950/60 border border-emerald-500/40 rounded-lg px-3 py-2 text-emerald-200 font-semibold">
              Lahan pertanian baru 10×8 di bawah kebunmu telah selesai dibuat!
            </div>
          )}
          {summary.wiltedCount > 0 && (
            <div className="flex justify-between">
              <span>Layu (Kekeringan / Ganti Musim):</span>
              <span className="font-mono-num font-semibold text-rose-400">{summary.wiltedCount} petak</span>
            </div>
          )}
        </div>

        {/* Bottom Corner Action Menu */}
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-stone-400">Tekan menu di pojok kanan untuk melanjutkan hari.</span>
          <button
            onClick={onNextDay}
            className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm flex items-center gap-2 cursor-pointer shadow-lg transform hover:scale-105 transition-all"
          >
            <span>Lanjut ke Hari Berikutnya</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

interface SleepConfirmModalProps {
  timeMinutes: number;
  onConfirmSleep: () => void;
  onCancel: () => void;
}

export const SleepConfirmModal: React.FC<SleepConfirmModalProps> = ({
  timeMinutes,
  onConfirmSleep,
  onCancel,
}) => {
  const clamped = Math.min(1800, Math.max(360, Math.floor(timeMinutes)));
  const hh = Math.floor(clamped / 60) % 24;
  const mm = Math.floor((clamped % 60) / 10) * 10;
  const timeText = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-40 bg-stone-950/80 flex items-center justify-center p-4">
      <div className="animate-modal-pop w-full max-w-sm bg-stone-900 border border-stone-700 rounded-2xl p-6 shadow-2xl space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <BedDouble className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-stone-100 leading-snug">
              Konfirmasi Tidur
            </h2>
            <p className="text-xs text-stone-400 font-mono-num">
              Waktu saat ini: {timeText} · Istirahat otomatis pukul 06:00
            </p>
          </div>
        </div>

        <p className="text-sm text-stone-200 leading-relaxed">
          Apakah Anda mau tidur dan mengakhiri hari ini?
        </p>

        <div className="bg-stone-950 border border-stone-800 rounded-xl p-3 text-xs text-stone-400 leading-relaxed">
          Progres akan disimpan, tanaman yang sudah disiram akan bertumbuh, dan Anda akan bangun besok pagi pukul 06:00.
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 px-4 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-semibold text-sm transition-colors cursor-pointer"
          >
            Belum
          </button>
          <button
            onClick={onConfirmSleep}
            className="flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm transition-colors cursor-pointer"
          >
            Ya, Tidur
          </button>
        </div>
      </div>
    </div>
  );
};

const ROBOT_CARE_PACKAGES: Array<{ days: 3 | 5 | 7; cost: number }> = [
  { days: 3, cost: 75 },
  { days: 5, cost: 350 },
  { days: 7, cost: 500 },
];

const ROBOT_BUILD_FARM_DAYS = 5;
const ROBOT_BUILD_FARM_COST = 900;

interface RobotRecruitModalProps {
  playerName: string;
  farmName: string;
  playerLevel: number;
  kalabasCount: number;
  gold: number;
  robotOwned: boolean;
  rentedCareDaysLeft: number;
  rentedCareMode: RobotCareMode | null;
  rentedCareStartsTomorrow?: boolean;
  buildFarmDaysLeft: number;
  buildFarmStartsTomorrow?: boolean;
  expandedFarmBuilt: boolean;
  onHireCare: (mode: RobotCareMode, days: 3 | 5 | 7, cost: number) => void;
  onHireBuildFarm: () => void;
  onRecruit: () => void;
  onClose: () => void;
}

export const RobotRecruitModal: React.FC<RobotRecruitModalProps> = ({
  playerName,
  farmName,
  playerLevel,
  kalabasCount,
  gold,
  robotOwned,
  rentedCareDaysLeft,
  rentedCareMode,
  rentedCareStartsTomorrow = false,
  buildFarmDaysLeft,
  buildFarmStartsTomorrow = false,
  expandedFarmBuilt,
  onHireCare,
  onHireBuildFarm,
  onRecruit,
  onClose,
}) => {
  const [selectedCareMode, setSelectedCareMode] = useState<RobotCareMode>(
    rentedCareMode ?? 'WATER'
  );
  const canRecruit = !robotOwned && playerLevel >= 7 && kalabasCount >= 100 && gold >= 1_000_000;
  const canBuildFarm = !expandedFarmBuilt && buildFarmDaysLeft <= 0 && kalabasCount >= ROBOT_BUILD_FARM_COST;

  return (
    <div className="fixed inset-0 z-40 bg-stone-950/80 flex items-center justify-center p-4">
      <div className="animate-modal-pop w-full max-w-lg max-h-[90vh] overflow-y-auto bg-stone-900 border border-stone-700 rounded-2xl p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-900/40 border border-amber-600/40 flex items-center justify-center text-amber-400 shrink-0">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-stone-100 leading-snug">
                Robot Tanah PT TMD
              </h2>
              <p className="text-xs text-stone-400">
                Halo {playerName} · Sewa bantuan untuk {farmName} (06:00–18:00)
              </p>
            </div>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-stone-950 border border-amber-500/35 text-xs font-semibold text-amber-300 font-mono-num shrink-0">
            {kalabasCount.toLocaleString('id-ID')} Kalabas
          </div>
        </div>

        {(rentedCareDaysLeft > 0 || buildFarmDaysLeft > 0 || robotOwned) && (
          <div className="bg-emerald-950/45 border border-emerald-500/35 rounded-xl p-3.5 space-y-1.5 text-xs text-emerald-200">
            {robotOwned && (
              <div className="flex items-center gap-2 font-bold text-emerald-300">
                <Award className="w-4 h-4 shrink-0" />
                <span>Robot Mecha Penjaga Kebun Aktif (Siram Otomatis Permanen)</span>
              </div>
            )}
            {rentedCareDaysLeft > 0 && (
              <div>
                Kontrak Perawatan:{' '}
                <strong className="text-emerald-300">
                  {rentedCareMode === 'HARVEST' ? 'Memanen Lahan' : 'Menyiram Lahan'}
                </strong>{' '}
                (sisa <span className="font-mono-num font-bold">{rentedCareDaysLeft}</span> hari ·{' '}
                {rentedCareStartsTomorrow ? (
                  <span className="text-amber-300 font-semibold">Mulai besok 06:00 dari Lab</span>
                ) : (
                  <span className="text-sky-300 font-semibold">Jadwal 06:00–18:00 (Lv.7)</span>
                )}
                )
              </div>
            )}
            {buildFarmDaysLeft > 0 && !expandedFarmBuilt && (
              <div>
                Proyek Lahan Baru 10×8:{' '}
                <strong className="text-amber-300">
                  {buildFarmStartsTomorrow
                    ? `Mulai besok 06:00 (${buildFarmDaysLeft} hari)`
                    : `Sedang Dikerjakan 06:00–18:00 (sisa ${buildFarmDaysLeft} hari)`}
                </strong>
              </div>
            )}
          </div>
        )}

        {/* 1. Jasa Merawat Lahan Pertanian */}
        <div className="bg-stone-950/85 border border-stone-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-stone-100">
              1. Merawat Lahan Pertanian
            </h3>
            <span className="text-[11px] text-stone-400">06:00–18:00 · Kecepatan Lv.7</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSelectedCareMode('WATER')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                selectedCareMode === 'WATER'
                  ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                  : 'bg-stone-900 border-stone-700 text-stone-400 hover:text-stone-200'
              }`}
            >
              <Droplets className="w-4 h-4" />
              <span>Menyiram</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedCareMode('HARVEST')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                selectedCareMode === 'HARVEST'
                  ? 'bg-lime-500/20 border-lime-400 text-lime-200'
                  : 'bg-stone-900 border-stone-700 text-stone-400 hover:text-stone-200'
              }`}
            >
              <Sprout className="w-4 h-4" />
              <span>Memanen</span>
            </button>
          </div>

          <p className="text-xs text-stone-400 leading-relaxed">
            {selectedCareMode === 'WATER'
              ? `Berangkat dari Lab jam 06:00, berjalan menyiram tiap petak di ${farmName} (kecepatan Lv.7), lalu pulang ke Lab jam 18:00. Kontrak baru mulai besok pagi.`
              : `Berangkat dari Lab jam 06:00, berjalan memanen tiap petak siap panen di ${farmName} (kecepatan Lv.7) ke tas/kulkas, lalu pulang ke Lab jam 18:00. Kontrak baru mulai besok pagi.`}
          </p>

          <div className="grid grid-cols-3 gap-2">
            {ROBOT_CARE_PACKAGES.map((pkg) => {
              const affordable = kalabasCount >= pkg.cost;
              const isExtendingSame = rentedCareDaysLeft > 0 && rentedCareMode === selectedCareMode;
              return (
                <button
                  key={pkg.days}
                  type="button"
                  disabled={!affordable}
                  onClick={() => onHireCare(selectedCareMode, pkg.days, pkg.cost)}
                  className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl border text-center transition-colors ${
                    affordable
                      ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/45 text-amber-100 cursor-pointer'
                      : 'bg-stone-900/60 border-stone-800 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  <span className="text-xs font-bold">
                    {isExtendingSame ? `+${pkg.days} Hari` : `${pkg.days} Hari`}
                  </span>
                  <span className="text-[11px] font-mono-num text-amber-300 mt-0.5">
                    {pkg.cost} Kalabas
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Jasa Membuatkan Lahan Pertanian Baru 10x8 */}
        <div className="bg-stone-950/85 border border-stone-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Hammer className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-bold text-stone-100">
                2. Buat Lahan Pertanian Baru (10×8)
              </h3>
            </div>
            <span className="text-[11px] font-mono-num text-amber-300 font-semibold">
              {ROBOT_BUILD_FARM_DAYS} Hari · {ROBOT_BUILD_FARM_COST} Kalabas
            </span>
          </div>

          <p className="text-xs text-stone-400 leading-relaxed">
            Membuka lahan subur baru seluas <strong>10×8 petak (80 petak)</strong> tepat di bawah area lahan {farmName} dalam {ROBOT_BUILD_FARM_DAYS} hari kerja (mulai besok jam 06:00).
          </p>

          {expandedFarmBuilt ? (
            <div className="w-full py-2.5 px-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-bold text-center">
              Lahan Baru 10×8 Sudah Selesai Dibuat
            </div>
          ) : buildFarmDaysLeft > 0 ? (
            <div className="w-full py-2.5 px-3 rounded-xl bg-amber-950/50 border border-amber-500/40 text-amber-200 text-xs font-bold text-center">
              {buildFarmStartsTomorrow
                ? `Dijadwalkan Mulai Besok 06:00 · ${buildFarmDaysLeft} Hari`
                : `Sedang Dikerjakan (06:00–18:00) · Sisa ${buildFarmDaysLeft} Hari`}
            </div>
          ) : (
            <button
              type="button"
              disabled={!canBuildFarm}
              onClick={onHireBuildFarm}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-colors ${
                canBuildFarm
                  ? 'bg-amber-500 hover:bg-amber-400 text-stone-950 cursor-pointer'
                  : 'bg-stone-800 text-stone-500 cursor-not-allowed'
              }`}
            >
              Buat Lahan Baru 10×8 ({ROBOT_BUILD_FARM_COST} Buah Kalabas)
            </button>
          )}
        </div>

        {/* 3. Rekrut Permanen (Robot Mecha) */}
        {!robotOwned && (
          <div className="bg-stone-950/60 border border-stone-800 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-stone-200">Rekrut Permanen (Robot Mecha)</span>
              <span className="text-stone-400">Lv.7 · 100 Kalabas · 1.000.000 EG</span>
            </div>
            {canRecruit && (
              <button
                type="button"
                onClick={onRecruit}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-sm transition-colors cursor-pointer"
              >
                Miliki Robot Permanen
              </button>
            )}
          </div>
        )}

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-semibold text-sm transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
