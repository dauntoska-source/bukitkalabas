import React, { useRef, useState } from 'react';
import {
  Calendar,
  Clock,
  Cloud,
  Coins,
  Download,
  ExternalLink,
  FolderOpen,
  HardDrive,
  MapPin,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../utils/AuthContext';
import {
  formatSaveFileDisplayName,
  PlayerFarmIdentity,
} from '../utils/playerIdentity';
import {
  formatSaveTimestamp,
  SaveSlotId,
  SaveSlotSummary,
} from '../utils/saveStorage';

interface SaveSlotModalProps {
  mode: 'CONTINUE' | 'NEW_GAME';
  slots: SaveSlotSummary[];
  activeSlot: SaveSlotId;
  pendingIdentity?: PlayerFarmIdentity | null;
  onBackToIdentity?: () => void;
  onSelectContinue: (slotId: SaveSlotId) => void;
  onSelectNewGame: (slotId: SaveSlotId) => void;
  onDeleteSlot: (slotId: SaveSlotId) => void;
  onExportSlot: (slotId: SaveSlotId) => void;
  onImportSlot: (slotId: SaveSlotId, file: File) => void;
  onClose: () => void;
}

export const SaveSlotModal: React.FC<SaveSlotModalProps> = ({
  mode,
  slots,
  activeSlot,
  pendingIdentity,
  onBackToIdentity,
  onSelectContinue,
  onSelectNewGame,
  onDeleteSlot,
  onExportSlot,
  onImportSlot,
  onClose,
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
    clearAuthError,
    triggerSync,
    restoreSlotFromCloud,
    saveLocalSlotToCloud,
  } = useAuth();
  const [confirmOverwriteSlot, setConfirmOverwriteSlot] = useState<SaveSlotId | null>(null);
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<SaveSlotId | null>(null);
  const [restoringSlotId, setRestoringSlotId] = useState<SaveSlotId | null>(null);
  const [uploadingSlotId, setUploadingSlotId] = useState<SaveSlotId | null>(null);
  const fileInputRefs = useRef<Record<number, HTMLInputElement | null>>({});

  const pendingLabel = pendingIdentity
    ? formatSaveFileDisplayName(pendingIdentity.playerName, pendingIdentity.farmName)
    : null;

  const handleRestoreCloud = async (slotId: SaveSlotId, launchAfterLoad = false) => {
    setRestoringSlotId(slotId);
    try {
      const ok = await restoreSlotFromCloud(slotId);
      if (ok && launchAfterLoad) {
        onSelectContinue(slotId);
      }
    } finally {
      setRestoringSlotId(null);
    }
  };

  const handleUploadToCloud = async (slotId: SaveSlotId) => {
    setUploadingSlotId(slotId);
    try {
      await saveLocalSlotToCloud(slotId);
    } finally {
      setUploadingSlotId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-stone-950/85 flex items-center justify-center p-4">
      <div className="animate-modal-pop w-full max-w-xl bg-stone-900 border border-stone-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-stone-950 border-b border-stone-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              {mode === 'CONTINUE' ? (
                <FolderOpen className="w-5 h-5" />
              ) : (
                <Plus className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-stone-100 truncate">
                {mode === 'CONTINUE' ? 'Lanjutkan Permainan' : 'Pilih Slot Mulai Baru'}
              </h2>
              <p className="text-xs text-stone-400 flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>
                  {mode === 'CONTINUE'
                    ? 'Pilih file simpanan dari perangkat ini atau Cloud Google (maks. 3 slot)'
                    : 'Langkah 2 dari 2 · Pilih slot penyimpanan untuk memulai'}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cloud Status Banner */}
        <div className="px-5 py-2.5 bg-stone-950/90 border-b border-stone-800 flex items-center justify-between gap-3 flex-wrap">
          {user ? (
            <div className="flex items-center gap-2 text-xs text-stone-300 min-w-0">
              <Cloud
                className={`w-4 h-4 shrink-0 ${
                  syncing
                    ? 'text-amber-300'
                    : cloudWritePaused
                    ? 'text-sky-400'
                    : 'text-emerald-400'
                }`}
              />
              <span className="truncate">
                Akun:{' '}
                <strong className="text-stone-100 font-semibold">{user.displayName || user.email}</strong>
              </span>
              <span
                className={`font-medium shrink-0 ${
                  syncing
                    ? 'text-amber-300'
                    : cloudWritePaused
                    ? 'text-sky-300'
                    : 'text-emerald-400'
                }`}
              >
                {syncing
                  ? '· Menyinkronkan...'
                  : cloudWritePaused
                  ? '· Mode Baca Cloud'
                  : '· Cloud Aktif'}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-stone-400">
              <Cloud className="w-4 h-4 text-stone-500 shrink-0" />
              <span>Login Google untuk memuat &amp; menyimpan progres ke Cloud</span>
            </div>
          )}

          {user ? (
            <button
              type="button"
              onClick={() => {
                void triggerSync();
              }}
              disabled={syncing}
              className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-amber-300 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Menyinkronkan...' : 'Sinkronkan Cloud'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                void login();
              }}
              disabled={loading}
              className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <span>{loading ? 'Menghubungkan...' : 'Masuk Google'}</span>
            </button>
          )}
        </div>

        {authError && !user && (
          <div className="px-5 py-2.5 bg-rose-950/50 border-b border-rose-500/35 text-xs text-rose-100 flex flex-wrap items-center justify-between gap-2">
            <span className="flex-1 min-w-[200px] leading-relaxed text-rose-200">{authError.message}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  void login();
                }}
                disabled={loading}
                className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold cursor-pointer"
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
              <button
                type="button"
                onClick={clearAuthError}
                className="text-stone-400 hover:text-white cursor-pointer"
                aria-label="Tutup pesan"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {((syncMessage && !authError) || syncing) && (
          <div className="px-5 py-2 bg-amber-950/35 border-b border-amber-500/25 text-xs text-amber-200 flex items-center gap-2">
            {syncing && <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-300 shrink-0" />}
            <span>{syncMessage || 'Menyinkronkan data simpanan dengan Cloud Google...'}</span>
          </div>
        )}

        {mode === 'NEW_GAME' && pendingLabel && (
          <div className="px-5 py-2.5 bg-emerald-950/45 border-b border-emerald-500/25 flex items-center justify-between gap-3">
            <div className="text-xs text-emerald-100 truncate">
              Simpanan baru:{' '}
              <span className="font-mono font-bold text-amber-300">{pendingLabel}</span>
            </div>
            {onBackToIdentity && (
              <button
                type="button"
                onClick={onBackToIdentity}
                className="text-xs font-semibold text-emerald-300 hover:text-emerald-200 underline underline-offset-2 shrink-0 cursor-pointer"
              >
                Ubah Nama
              </button>
            )}
          </div>
        )}

        {/* Slot List */}
        <div className="p-5 space-y-3 overflow-y-auto">
          {slots.map((slot) => {
            const isActive = slot.slotId === activeSlot;
            const isConfirmingOverwrite = confirmOverwriteSlot === slot.slotId;
            const isConfirmingDelete = confirmDeleteSlot === slot.slotId;
            const cloudMeta = cloudSlots[slot.slotId];
            const hasCloudSave = Boolean(user && cloudMeta?.exists);
            const isCloudOnly = !slot.exists && hasCloudSave;
            const hasAnySave = slot.exists || isCloudOnly;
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
            const isRestoringThis = restoringSlotId === slot.slotId;
            const isUploadingThis = uploadingSlotId === slot.slotId;

            return (
              <div
                key={slot.slotId}
                className={`rounded-xl border p-4 transition-colors ${
                  slot.exists
                    ? isActive
                      ? 'bg-stone-950/90 border-amber-500/50'
                      : 'bg-stone-950 border-stone-800'
                    : isCloudOnly
                    ? 'bg-stone-950/85 border-sky-500/45'
                    : 'bg-stone-950/50 border-dashed border-stone-800'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-bold text-sm text-stone-100">
                        Slot {slot.slotId}
                      </span>
                      {displaySummary ? (
                        <>
                          {displaySummary.saveDisplayName && (
                            <span className="text-xs font-mono font-bold text-amber-300 truncate max-w-[14rem]">
                              · {displaySummary.saveDisplayName}
                            </span>
                          )}
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono-num">
                            Lv.{displaySummary.level ?? 1}
                          </span>
                          {slot.exists && isActive && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                              Terakhir Dimainkan
                            </span>
                          )}
                          {isCloudOnly && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                              Tersedia di Cloud
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-stone-800 text-stone-400">
                          Slot Kosong
                        </span>
                      )}
                    </div>

                    {displaySummary ? (
                      <>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-300">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-amber-400" />
                            <span>
                              Tahun {displaySummary.year ?? 1} · {displaySummary.seasonLabel ?? 'Mareng (Semi)'}{' '}
                              Hari {displaySummary.dayInSeason ?? 1}
                            </span>
                          </span>
                          <span className="flex items-center gap-1 font-mono-num text-amber-300 font-semibold">
                            <Coins className="w-3.5 h-3.5" />
                            <span>{(displaySummary.gold ?? 0).toLocaleString('id-ID')} EG</span>
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-400">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-sky-400" />
                            <span>{displaySummary.sceneName ?? 'Ladang'}</span>
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-stone-500" />
                            <span>{formatSaveTimestamp(displaySummary.savedAt)}</span>
                          </span>
                          {user && (
                            <span
                              className={`flex items-center gap-1 font-medium ${
                                isCloudOnly
                                  ? 'text-sky-400'
                                  : !cloudMeta?.exists
                                  ? 'text-amber-300'
                                  : cloudIsNewer
                                  ? 'text-sky-300'
                                  : cloudTimestampDiffers
                                  ? 'text-amber-300'
                                  : 'text-emerald-400'
                              }`}
                            >
                              <Cloud className="w-3 h-3" />
                              <span>
                                {isCloudOnly
                                  ? 'Di Cloud Google'
                                  : !cloudMeta?.exists
                                  ? syncing
                                    ? 'Memeriksa Cloud...'
                                    : 'Belum di Cloud'
                                  : cloudIsNewer
                                  ? 'Cloud Lebih Baru'
                                  : cloudTimestampDiffers
                                  ? 'Lokal Lebih Baru'
                                  : 'Cloud Tersimpan'}
                              </span>
                            </span>
                          )}
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-stone-500">
                        {user && syncing
                          ? 'Memeriksa simpanan Cloud Google untuk slot ini...'
                          : 'Belum ada data permainan tersimpan di slot ini.'}
                      </p>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <input
                      ref={(el) => {
                        fileInputRefs.current[slot.slotId] = el;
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

                    {mode === 'CONTINUE' ? (
                      slot.exists ? (
                        isConfirmingDelete ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteSlot(slot.slotId);
                                setConfirmDeleteSlot(null);
                              }}
                              className="px-2.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                            >
                              Ya, Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSlot(null)}
                              className="px-2.5 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-semibold cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <>
                            {cloudIsNewer ? (
                              <button
                                type="button"
                                onClick={() => {
                                  void handleRestoreCloud(slot.slotId, true);
                                }}
                                disabled={syncing || isRestoringThis}
                                title="Muat versi terbaru dari Cloud Google lalu langsung mainkan"
                                className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                              >
                                <Cloud className="w-3.5 h-3.5" />
                                <span>{isRestoringThis ? 'Memuat...' : 'Muat Cloud & Main'}</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onSelectContinue(slot.slotId)}
                                className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span>Mainkan</span>
                              </button>
                            )}
                            {cloudIsNewer && (
                              <button
                                type="button"
                                onClick={() => onSelectContinue(slot.slotId)}
                                title="Mainkan data lokal tanpa memuat Cloud"
                                className="px-2.5 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-amber-300 text-xs font-semibold cursor-pointer"
                              >
                                Lokal
                              </button>
                            )}
                            {localCanUploadToCloud && (
                              <button
                                type="button"
                                onClick={() => {
                                  void handleUploadToCloud(slot.slotId);
                                }}
                                disabled={syncing || isUploadingThis}
                                title="Simpan file slot ini ke Cloud Google"
                                className="px-2.5 py-2 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              >
                                <Cloud className="w-3.5 h-3.5" />
                                <span>{isUploadingThis ? 'Menyimpan...' : 'Simpan Cloud'}</span>
                              </button>
                            )}
                            {hasCloudSave && !cloudIsNewer && (
                              <button
                                type="button"
                                onClick={() => {
                                  void handleRestoreCloud(slot.slotId, false);
                                }}
                                disabled={syncing || isRestoringThis}
                                title="Muat ulang file yang tersimpan di Cloud Google ke perangkat ini"
                                className="px-2.5 py-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              >
                                <Cloud className="w-3.5 h-3.5" />
                                <span>{isRestoringThis ? 'Memuat...' : 'Muat Cloud'}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onExportSlot(slot.slotId)}
                              title="Unduh file simpanan (.json) ke perangkat"
                              className="p-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 cursor-pointer"
                              aria-label={`Ekspor Slot ${slot.slotId}`}
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSlot(slot.slotId)}
                              title="Hapus slot simpanan"
                              className="p-2 rounded-lg bg-stone-800 hover:bg-rose-950 hover:text-rose-300 text-stone-400 cursor-pointer"
                              aria-label={`Hapus Slot ${slot.slotId}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )
                      ) : isCloudOnly ? (
                        isConfirmingDelete ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteSlot(slot.slotId);
                                setConfirmDeleteSlot(null);
                              }}
                              className="px-2.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                            >
                              Ya, Hapus Cloud
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSlot(null)}
                              className="px-2.5 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-semibold cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                void handleRestoreCloud(slot.slotId, true);
                              }}
                              disabled={syncing || isRestoringThis}
                              className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              <Cloud className="w-3.5 h-3.5" />
                              <span>{isRestoringThis ? 'Memuat...' : 'Muat & Mainkan'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                void handleRestoreCloud(slot.slotId, false);
                              }}
                              disabled={syncing || isRestoringThis}
                              title="Unduh data dari Cloud Google ke slot perangkat ini"
                              className="px-2.5 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-sky-200 text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              Unduh
                            </button>
                            <button
                              type="button"
                              onClick={() => fileInputRefs.current[slot.slotId]?.click()}
                              title="Impor file simpanan (.json) dari perangkat"
                              className="p-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 cursor-pointer"
                              aria-label={`Impor File ke Slot ${slot.slotId}`}
                            >
                              <Upload className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSlot(slot.slotId)}
                              title="Hapus simpanan di Cloud"
                              className="p-2 rounded-lg bg-stone-800 hover:bg-rose-950 hover:text-rose-300 text-stone-400 cursor-pointer"
                              aria-label={`Hapus Cloud Slot ${slot.slotId}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileInputRefs.current[slot.slotId]?.click()}
                          className="px-3 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Impor File</span>
                        </button>
                      )
                    ) : hasAnySave ? (
                      isConfirmingOverwrite ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmOverwriteSlot(null);
                              onSelectNewGame(slot.slotId);
                            }}
                            className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                          >
                            Timpa &amp; Mulai
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmOverwriteSlot(null)}
                            className="px-2.5 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-semibold cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmOverwriteSlot(slot.slotId)}
                          className="px-3.5 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-amber-300 font-semibold text-xs cursor-pointer"
                        >
                          Timpa Slot {slot.slotId}
                        </button>
                      )
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectNewGame(slot.slotId)}
                          className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Mulai di Slot {slot.slotId}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => fileInputRefs.current[slot.slotId]?.click()}
                          title="Impor file simpanan (.json) dari perangkat"
                          className="p-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 cursor-pointer"
                          aria-label={`Impor File ke Slot ${slot.slotId}`}
                        >
                          <Upload className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
