import React, { useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, FileText, Sprout, User, X } from 'lucide-react';
import {
  formatSaveFileDisplayName,
  IDENTITY_MAX_LENGTH,
  IDENTITY_MAX_SPACES,
  IDENTITY_MIN_LENGTH,
  PlayerFarmIdentity,
  sanitizeIdentityInput,
  validateIdentityField,
} from '../utils/playerIdentity';

interface NewGameIdentityModalProps {
  initialIdentity?: PlayerFarmIdentity | null;
  onConfirmIdentity: (identity: PlayerFarmIdentity) => void;
  onClose: () => void;
}

export const NewGameIdentityModal: React.FC<NewGameIdentityModalProps> = ({
  initialIdentity,
  onConfirmIdentity,
  onClose,
}) => {
  const [playerName, setPlayerName] = useState<string>(initialIdentity?.playerName ?? '');
  const [farmName, setFarmName] = useState<string>(initialIdentity?.farmName ?? '');
  const [touchedPlayer, setTouchedPlayer] = useState<boolean>(false);
  const [touchedFarm, setTouchedFarm] = useState<boolean>(false);
  const [submittedOnce, setSubmittedOnce] = useState<boolean>(false);

  const playerError = validateIdentityField(playerName, 'Nama Player');
  const farmError = validateIdentityField(farmName, 'Nama Pertanian');
  const isFormValid = playerError === null && farmError === null;

  const playerSpaceCount = (playerName.match(/ /g) ?? []).length;
  const farmSpaceCount = (farmName.match(/ /g) ?? []).length;

  const showPlayerError = (touchedPlayer || submittedOnce) && playerError !== null;
  const showFarmError = (touchedFarm || submittedOnce) && farmError !== null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedOnce(true);
    setTouchedPlayer(true);
    setTouchedFarm(true);
    if (!isFormValid) return;
    onConfirmIdentity({ playerName, farmName });
  };

  const previewLabel =
    playerName || farmName
      ? `${playerName || 'namaplayer'}-${farmName || 'nama pertanian'}`
      : 'namaplayer-nama pertanian';

  return (
    <div className="fixed inset-0 z-40 bg-stone-950/85 flex items-center justify-center p-4">
      <div className="animate-modal-pop w-full max-w-lg bg-stone-900 border border-stone-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-stone-950 border-b border-stone-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Sprout className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-stone-100 truncate">
                Identitas Petani Baru
              </h2>
              <p className="text-xs text-stone-400 truncate">
                Langkah 1 dari 2 · Isi nama sebelum memilih slot simpanan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {/* Rules summary */}
          <div className="bg-stone-950/85 border border-stone-800 rounded-xl px-4 py-3 text-xs text-stone-300 leading-relaxed">
            Setiap kolom wajib terdiri dari{' '}
            <span className="font-semibold text-amber-300 tabular-nums">
              {IDENTITY_MIN_LENGTH}–{IDENTITY_MAX_LENGTH} karakter
            </span>{' '}
            (huruf &amp; angka saja) dengan maksimal{' '}
            <span className="font-semibold text-amber-300 tabular-nums">
              {IDENTITY_MAX_SPACES} spasi
            </span>{' '}
            di tengah.
          </div>

          {/* Player Name Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="newgame-player-name"
                className="text-sm font-semibold text-stone-100 flex items-center gap-2"
              >
                <User className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Nama Player</span>
              </label>
              <span className="text-xs font-mono tabular-nums text-stone-400">
                {playerName.length}/{IDENTITY_MAX_LENGTH} char · {playerSpaceCount}/{IDENTITY_MAX_SPACES} spasi
              </span>
            </div>
            <input
              id="newgame-player-name"
              type="text"
              autoFocus
              value={playerName}
              maxLength={IDENTITY_MAX_LENGTH}
              onChange={(e) => {
                setPlayerName(sanitizeIdentityInput(e.target.value));
              }}
              onBlur={() => setTouchedPlayer(true)}
              placeholder="Contoh: Bima01"
              className={`w-full px-3.5 py-2.5 rounded-xl bg-stone-950 border text-sm text-stone-100 placeholder:text-stone-600 focus-visible:outline-none focus-visible:ring-2 transition-colors ${
                showPlayerError
                  ? 'border-rose-500/70 focus-visible:ring-rose-400'
                  : playerError === null
                  ? 'border-emerald-500/60 focus-visible:ring-emerald-400'
                  : 'border-stone-700 focus-visible:ring-amber-400'
              }`}
            />
            {showPlayerError ? (
              <p className="text-xs text-rose-400 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{playerError}</span>
              </p>
            ) : playerError === null ? (
              <p className="text-xs text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Nama Player valid dan siap digunakan.</span>
              </p>
            ) : (
              <p className="text-xs text-stone-500">
                Minimal {IDENTITY_MIN_LENGTH} karakter, maksimal {IDENTITY_MAX_LENGTH} karakter.
              </p>
            )}
          </div>

          {/* Farm Name Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="newgame-farm-name"
                className="text-sm font-semibold text-stone-100 flex items-center gap-2"
              >
                <Sprout className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Nama Pertanian</span>
              </label>
              <span className="text-xs font-mono tabular-nums text-stone-400">
                {farmName.length}/{IDENTITY_MAX_LENGTH} char · {farmSpaceCount}/{IDENTITY_MAX_SPACES} spasi
              </span>
            </div>
            <input
              id="newgame-farm-name"
              type="text"
              value={farmName}
              maxLength={IDENTITY_MAX_LENGTH}
              onChange={(e) => {
                setFarmName(sanitizeIdentityInput(e.target.value));
              }}
              onBlur={() => setTouchedFarm(true)}
              placeholder="Contoh: Sari Tani"
              className={`w-full px-3.5 py-2.5 rounded-xl bg-stone-950 border text-sm text-stone-100 placeholder:text-stone-600 focus-visible:outline-none focus-visible:ring-2 transition-colors ${
                showFarmError
                  ? 'border-rose-500/70 focus-visible:ring-rose-400'
                  : farmError === null
                  ? 'border-emerald-500/60 focus-visible:ring-emerald-400'
                  : 'border-stone-700 focus-visible:ring-amber-400'
              }`}
            />
            {showFarmError ? (
              <p className="text-xs text-rose-400 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{farmError}</span>
              </p>
            ) : farmError === null ? (
              <p className="text-xs text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Nama Pertanian valid dan siap digunakan.</span>
              </p>
            ) : (
              <p className="text-xs text-stone-500">
                Minimal {IDENTITY_MIN_LENGTH} karakter, maksimal {IDENTITY_MAX_LENGTH} karakter.
              </p>
            )}
          </div>

          {/* Live Save File Preview */}
          <div className="bg-stone-950 border border-stone-800 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-stone-400 shrink-0">
              <FileText className="w-4 h-4 text-amber-400" />
              <span>Nama File Simpanan</span>
            </div>
            <span className="text-xs sm:text-sm font-mono font-bold text-amber-300 truncate">
              {isFormValid ? formatSaveFileDisplayName(playerName, farmName) : previewLabel}
            </span>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-semibold text-sm cursor-pointer whitespace-nowrap"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!isFormValid}
              className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                isFormValid
                  ? 'bg-emerald-300 hover:bg-emerald-200 text-stone-950 cursor-pointer shadow-lg'
                  : 'bg-stone-800 text-stone-500 cursor-not-allowed'
              }`}
            >
              <span>Lanjut Pilih Slot</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
