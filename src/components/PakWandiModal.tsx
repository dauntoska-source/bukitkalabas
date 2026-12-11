import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Coffee,
  Coins,
  Home,
  Leaf,
  MapPin,
  ShoppingBag,
  Sprout,
  X,
} from 'lucide-react';
import { ITEMS, SEASONS } from '../data/cropsAndItems';
import { PAK_WANDI_PORTRAIT_URL } from '../data/npcDialogues';
import {
  getCachedPakWandiPortraitUrl,
  getPakWandiEstateCycleInfo,
  preloadPakWandiAssets,
} from '../engine/pakWandiRenderer';
import type { Season } from '../types/game';
import { RUMAH_PAK_WANDI_IMAGE_URL } from '../utils/spriteLoader';
import { ItemIcon } from './ItemIcon';
import { NpcRelationBadge } from './NpcRelationBadge';

interface PakWandiModalProps {
  playerName?: string;
  farmName?: string;
  locationLabel: string;
  relationshipLevel?: number;
  year: number;
  season: Season;
  dayInSeason: number;
  gold: number;
  dailyPurchases?: Record<string, number>;
  onBuyHarvest: (itemId: string, qty: number, unitPrice: number) => void;
  onOpenEncyclopedia: (targetId?: string) => void;
  onClose: () => void;
}

export const PakWandiModal: React.FC<PakWandiModalProps> = ({
  playerName = 'Petani',
  farmName = 'Kebun Kita',
  locationLabel,
  relationshipLevel = 1,
  year,
  season,
  dayInSeason,
  gold,
  dailyPurchases = {},
  onBuyHarvest,
  onOpenEncyclopedia,
  onClose,
}) => {
  const [houseImgFailed, setHouseImgFailed] = useState(false);
  const [portraitSrc, setPortraitSrc] = useState<string>(
    () => getCachedPakWandiPortraitUrl() ?? PAK_WANDI_PORTRAIT_URL
  );

  useEffect(() => {
    if (!getCachedPakWandiPortraitUrl()) {
      void preloadPakWandiAssets().then(() => {
        const url = getCachedPakWandiPortraitUrl();
        if (url) setPortraitSrc(url);
      });
    }
  }, []);

  const cycle = getPakWandiEstateCycleInfo(season, dayInSeason);
  const seasonName = SEASONS[season].name;
  const purchaseKeyPrefix = `Y${year}_${season}_D${dayInSeason}:`;

  const coffeePurchasedToday = dailyPurchases[`${purchaseKeyPrefix}panen_kopi_arabika`] ?? 0;
  const coffeeRemaining = Math.max(0, cycle.coffee.stockAvailable - coffeePurchasedToday);

  return (
    <div
      className="fixed inset-0 z-40 bg-stone-950/80 flex items-center justify-center p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Kios Panen & Info Kebun Pak Wandi"
    >
      <div className="animate-modal-pop w-full max-w-3xl max-h-[90vh] bg-stone-900 border border-stone-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-stone-950 border-b border-stone-800">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-emerald-950 to-stone-900 border border-emerald-500/45 overflow-hidden shrink-0 flex items-center justify-center">
              <img
                src={portraitSrc}
                alt="Pak Wandi"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="font-display text-base sm:text-lg font-bold text-stone-100 leading-tight truncate">
                  Pak Wandi · Kebun &amp; Kios Panen Area 2A
                </h2>
                <NpcRelationBadge level={relationshipLevel} showLabel={false} size="sm" />
              </div>
              <p className="text-xs text-stone-400 flex items-center gap-1.5 truncate mt-0.5 tabular-nums">
                <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">
                  {locationLabel} · Thn {year}, {seasonName} Hari {dayInSeason}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-1.5 bg-stone-900 border border-stone-700 px-3 py-1.5 rounded-lg font-mono tabular-nums text-xs sm:text-sm font-bold text-amber-400 whitespace-nowrap">
              <Coins className="w-4 h-4 shrink-0" />
              <span>{gold.toLocaleString('id-ID')} EG</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-10 h-10 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* House & Routine Overview */}
          <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 flex flex-col sm:flex-row items-center gap-4">
            <div className="w-full sm:w-44 h-32 rounded-lg bg-stone-900 border border-stone-800 overflow-hidden shrink-0 flex items-center justify-center">
              {houseImgFailed ? (
                <Home className="w-10 h-10 text-emerald-400" />
              ) : (
                <img
                  src={RUMAH_PAK_WANDI_IMAGE_URL}
                  alt="Rumah Pak Wandi"
                  referrerPolicy="no-referrer"
                  onError={() => setHouseImgFailed(true)}
                  className="w-full h-full object-contain p-1.5"
                />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="text-xs font-semibold text-emerald-300">
                Kakak Ayah {playerName} · Petani Kopi &amp; Tembakau Area 2A
              </div>
              <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">
                Setiap pukul <strong className="text-stone-100 tabular-nums">06.00 – 17.00</strong>{' '}
                Pakde <strong className="text-stone-100">Pak Wandi</strong> turun merawat kebun kanan–kiri rumahnya. Hasil panen segar siap diborong untuk dibawa ke{' '}
                <span className="text-emerald-300 font-medium">{farmName}</span> atau dijual kembali lewat Vidia dan TaniNet.
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-stone-400 pt-0.5">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>Kopi Arabika: tumbuh sepanjang tahun, panen q2 hari di Labuh</span>
                </span>
              </div>
            </div>
          </div>

          {/* Live Seasonal Status of Twin 6x6 Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-stone-950/85 border border-stone-800 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-lime-300">
                  <Leaf className="w-4 h-4 text-lime-400 shrink-0" />
                  <span>
                    Lahan Kiri (6×6) ·{' '}
                    {cycle.leftField.mode === 'TEMBAKAU' ? 'Tembakau Lokal' : 'Rotasi Musiman'}
                  </span>
                </div>
                <span className="text-[11px] text-stone-400 tabular-nums">36 Petak</span>
              </div>
              <p className="text-xs text-stone-200 font-medium">{cycle.leftField.statusLabel}</p>
              <p className="text-xs text-stone-400 leading-relaxed">
                {cycle.leftField.mode === 'TEMBAKAU'
                  ? 'Musim Mareng & Kemarau khusus menanam Tembakau Lokal sekali panen dengan masa tumbuh 12 hari.'
                  : 'Saat musim Labuh & Penghujan, lahan kiri ditanami tanaman musiman desa persis seperti petani lainnya.'}
              </p>
              <button
                type="button"
                onClick={() => onOpenEncyclopedia('tembakau_lokal')}
                className="text-xs font-medium text-lime-300 hover:text-lime-200 underline-offset-2 hover:underline cursor-pointer"
              >
                Lihat Tembakau Lokal di Ensiklopedia
              </button>
            </div>

            <div className="bg-stone-950/85 border border-stone-800 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                  <Coffee className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Lahan Kanan (6×6) · Kopi Arabika</span>
                </div>
                <span className="text-[11px] text-stone-400 tabular-nums">36 Petak</span>
              </div>
              <p className="text-xs text-stone-200 font-medium">{cycle.coffee.statusLabel}</p>
              <p className="text-xs text-stone-400 leading-relaxed">
                Pohon kopi abadi terus tumbuh sepanjang 4 musim dan rutin berbuah ceri merah setiap 2 hari sekali selama musim Labuh.
              </p>
              <button
                type="button"
                onClick={() => onOpenEncyclopedia('kopi_arabika')}
                className="text-xs font-medium text-amber-300 hover:text-amber-200 underline-offset-2 hover:underline cursor-pointer"
              >
                Lihat Kopi Arabika di Ensiklopedia
              </button>
            </div>
          </div>

          {/* Kios Hasil Panen Segar Pak Wandi */}
          <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-stone-100">
                <ShoppingBag className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Kios Hasil Panen Kebun Pak Wandi</span>
              </div>
              <span className="text-[11px] text-stone-400 tabular-nums">
                Stok dibuka otomatis pada hari panen aktif
              </span>
            </div>

            <div className="space-y-2.5">
              {/* Row 1: Kopi Arabika */}
              {(() => {
                const item = ITEMS.panen_kopi_arabika;
                const price = cycle.coffee.unitPrice;
                const canBuyOne = coffeeRemaining >= 1 && gold >= price;
                const canBuyFive = coffeeRemaining >= 5 && gold >= price * 5;
                return (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-stone-900/90 border border-stone-800 rounded-xl px-3.5 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-stone-950 border border-stone-800 flex items-center justify-center shrink-0">
                        <ItemIcon itemId="panen_kopi_arabika" size={28} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-stone-100 truncate">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-stone-400 tabular-nums">
                          Beli {price} EG · Jual Vidia {item.sellPrice} EG ·{' '}
                          {cycle.coffee.isHarvestDay
                            ? `Sisa stok hari ini: ${coffeeRemaining}`
                            : cycle.coffee.isHarvestSeason
                              ? 'Panen ceri besok (siklus 2 hari)'
                              : `Panen Labuh (${cycle.coffee.daysUntilNextHarvest} hari lagi)`}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={!canBuyOne}
                        onClick={() => onBuyHarvest('panen_kopi_arabika', 1, price)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 tabular-nums"
                      >
                        Beli 1 ({price} EG)
                      </button>
                      <button
                        type="button"
                        disabled={!canBuyFive}
                        onClick={() => onBuyHarvest('panen_kopi_arabika', 5, price)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 tabular-nums"
                      >
                        Beli 5 ({price * 5} EG)
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Row 2+: Left Field Crops (Tembakau Lokal in Mareng/Kemarau, Seasonal Crops in Labuh/Penghujan) */}
              {cycle.leftField.stockItems.map((stockItem) => {
                const itemDef = ITEMS[stockItem.itemId];
                const boughtToday = dailyPurchases[`${purchaseKeyPrefix}${stockItem.itemId}`] ?? 0;
                const remaining = stockItem.readyNow
                  ? Math.max(0, stockItem.stockMax - boughtToday)
                  : 0;
                const canBuyOne = remaining >= 1 && gold >= stockItem.unitPrice;
                const canBuyFive = remaining >= 5 && gold >= stockItem.unitPrice * 5;

                return (
                  <div
                    key={stockItem.itemId}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-stone-900/90 border border-stone-800 rounded-xl px-3.5 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-stone-950 border border-stone-800 flex items-center justify-center shrink-0">
                        <ItemIcon itemId={stockItem.itemId} size={28} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-stone-100 truncate">
                          {itemDef?.name ?? stockItem.name}
                        </div>
                        <div className="text-[11px] text-stone-400 tabular-nums">
                          Beli {stockItem.unitPrice} EG · Jual Vidia {itemDef?.sellPrice ?? stockItem.unitPrice} EG ·{' '}
                          {stockItem.readyNow
                            ? `Sisa stok hari ini: ${remaining}`
                            : stockItem.note}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={!canBuyOne}
                        onClick={() => onBuyHarvest(stockItem.itemId, 1, stockItem.unitPrice)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 tabular-nums"
                      >
                        Beli 1 ({stockItem.unitPrice} EG)
                      </button>
                      <button
                        type="button"
                        disabled={!canBuyFive}
                        onClick={() => onBuyHarvest(stockItem.itemId, 5, stockItem.unitPrice)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 tabular-nums"
                      >
                        Beli 5 ({stockItem.unitPrice * 5} EG)
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Note */}
          <div className="bg-stone-950/60 border border-stone-800 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs text-stone-300">
            <Sprout className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="leading-relaxed">
              Setiap transaksi atau obrolan bersama Pakde Pak Wandi di Area 2A membantu menjaga tradisi keluarga hingga keakraban Level 5.
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-stone-950 border-t border-stone-800 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => onOpenEncyclopedia('pak_wandi')}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-stone-950 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Buka Ensiklopedia</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
