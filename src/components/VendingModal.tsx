import React, { useState } from 'react';
import { Cigarette, Coins, Coffee, Heart, MapPin, ShoppingBag, Smile, Utensils, X, Zap } from 'lucide-react';
import { ITEMS } from '../data/cropsAndItems';
import { VENDING_CATALOG, VendingSection } from '../data/vendingItems';
import { PlayerStats } from '../types/game';
import { VENDING_MACHINE_IMAGE_URL } from '../utils/spriteLoader';
import { ItemIcon } from './ItemIcon';

interface VendingModalProps {
  gold: number;
  stats: PlayerStats;
  maxStat: number;
  onBuyItem: (itemId: string, consumeNow: boolean) => void;
  onClose: () => void;
}

export const VendingModal: React.FC<VendingModalProps> = ({
  gold,
  stats,
  maxStat,
  onBuyItem,
  onClose,
}) => {
  const [tab, setTab] = useState<VendingSection>('MAKANAN');
  const visibleItems = VENDING_CATALOG.filter((entry) => entry.section === tab);

  return (
    <div
      className="fixed inset-0 z-40 bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-stone-900 border border-stone-700/90 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="vending-dialog-title"
      >
        {/* Header */}
        <div className="px-4 py-3.5 bg-stone-950/95 border-b border-stone-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-stone-800/90 border border-stone-700/80 p-1 flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src={VENDING_MACHINE_IMAGE_URL}
                alt="Vending Machine TMD"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <h2
                id="vending-dialog-title"
                className="text-sm sm:text-base font-bold text-stone-100 truncate"
              >
                Vending Machine TMD
              </h2>
              <div className="flex items-center gap-1.5 text-xs text-stone-400 truncate mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>Area 1A · Alun-Alun Desa</span>
                <span aria-hidden="true">·</span>
                <span className="text-stone-500 truncate">Sisi Kanan KBT2 / Atas Arcade</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="text-right px-3 py-1.5 rounded-xl bg-stone-900 border border-stone-800">
              <div className="text-[10px] text-stone-400 font-medium">Saldo Anda</div>
              <div className="font-mono-num text-xs sm:text-sm font-bold flex items-center justify-end gap-1 text-amber-400">
                <Coins className="w-3.5 h-3.5 shrink-0" />
                <span>{gold.toLocaleString('id-ID')} EG</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              title="Tutup Dialog (Esc)"
              aria-label="Tutup"
              className="w-9 h-9 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter & Live Stats Strip */}
        <div className="px-4 py-2.5 bg-stone-950/60 border-b border-stone-800/80 flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center gap-1 p-1 bg-stone-900 border border-stone-800 rounded-lg">
            <button
              type="button"
              onClick={() => setTab('MAKANAN')}
              className={`px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                tab === 'MAKANAN'
                  ? 'bg-emerald-700 text-white'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>Makanan</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('MINUMAN')}
              className={`px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                tab === 'MINUMAN'
                  ? 'bg-sky-700 text-white'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              <Coffee className="w-3.5 h-3.5" />
              <span>Minuman</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('ROKOK')}
              className={`px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                tab === 'ROKOK'
                  ? 'bg-amber-700 text-white'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              <Cigarette className="w-3.5 h-3.5" />
              <span>Rokok Putihan</span>
            </button>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-mono-num text-stone-300">
            <span className="flex items-center gap-1 text-emerald-300 font-semibold">
              <Heart className="w-3.5 h-3.5" />
              HP {stats.health}/{maxStat}
            </span>
            <span className="flex items-center gap-1 text-amber-300 font-semibold">
              <Smile className="w-3.5 h-3.5" />
              Mood {stats.mood}/{maxStat}
            </span>
            <span className="flex items-center gap-1 text-sky-300 font-semibold">
              <Zap className="w-3.5 h-3.5" />
              Speed {stats.speed}/{maxStat}
            </span>
          </div>
        </div>

        {/* Item Grid */}
        <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#101614]">
          {visibleItems.map((entry) => {
            const def = ITEMS[entry.id];
            if (!def || def.buyPrice === undefined) return null;
            const canAfford = gold >= def.buyPrice;
            const codeClass =
              entry.section === 'MAKANAN'
                ? 'text-emerald-300 font-semibold'
                : entry.section === 'MINUMAN'
                ? 'text-sky-300 font-semibold'
                : 'text-amber-300 font-semibold';

            return (
              <div
                key={entry.id}
                className="rounded-xl border border-stone-700/80 bg-stone-900/95 p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-xl bg-stone-950/90 border border-stone-800 flex items-center justify-center shrink-0">
                    <ItemIcon itemId={entry.id} size={34} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-stone-100 truncate">{def.name}</h3>
                      <span
                        className={`font-mono-num text-xs font-bold shrink-0 ${
                          canAfford ? 'text-amber-400' : 'text-rose-400'
                        }`}
                      >
                        {def.buyPrice.toLocaleString('id-ID')} EG
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-400 mt-0.5 flex items-center gap-1.5">
                      <span className={codeClass}>{entry.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.tag}</span>
                    </div>
                    <p className="text-xs text-stone-400 mt-1.5 line-clamp-2">{def.description}</p>
                  </div>
                </div>

                {/* Stat Recovery Metadata */}
                <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono-num border-t border-stone-800/80 pt-2">
                  {(def.restoreHealth ?? 0) > 0 && (
                    <span className="text-emerald-300 font-semibold">+{def.restoreHealth} HP</span>
                  )}
                  {(def.restoreMood ?? 0) > 0 && (
                    <span className="text-amber-300 font-semibold">+{def.restoreMood} Mood</span>
                  )}
                  {(def.boostSpeed ?? 0) > 0 && (
                    <span className="text-sky-300 font-semibold">+{def.boostSpeed} Speed</span>
                  )}
                </div>

                {/* Actions */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyItem(entry.id, true)}
                    className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 ${
                      canAfford
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                        : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <Utensils className="w-3.5 h-3.5" />
                    <span>Beli &amp; Konsumsi</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyItem(entry.id, false)}
                    className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 ${
                      canAfford
                        ? 'bg-stone-800 hover:bg-stone-700 border-stone-600 text-stone-100 cursor-pointer'
                        : 'bg-stone-900 border-stone-800 text-stone-600 cursor-not-allowed'
                    }`}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Simpan ke Tas</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
