import React, { useMemo, useState } from 'react';
import {
  Building2,
  Coins,
  HeartHandshake,
  Info,
  Package,
  ScrollText,
  Sprout,
  X,
} from 'lucide-react';
import { ITEMS } from '../data/cropsAndItems';
import {
  InventorySlot,
  Pt3ContributionEntry,
  Pt3FoundationState,
} from '../types/game';
import { PT3_BUILDING_IMAGE_URL } from '../utils/spriteLoader';

type Pt3Tab = 'PROFIL' | 'DONASI' | 'CATATAN';

interface Pt3ModalProps {
  playerName?: string;
  farmName?: string;
  gold: number;
  inventory: InventorySlot[];
  pt3Foundation: Pt3FoundationState;
  onDonateGold: (amount: number) => void;
  onDonateItem: (itemId: string, qty: number) => void;
  onClose: () => void;
}

const GOLD_PRESETS = [100, 500, 1000, 5000] as const;

const BASE_COMMUNITY_LEDGER: Pt3ContributionEntry[] = [
  {
    id: 'base-seno',
    contributorName: 'Pak Seno (Ternak Seno)',
    sector: 'Ternak',
    detail: 'Cadangan pakan ternak bersama & pupuk kandang desa',
    dateLabel: 'Pendiri Yayasan',
    goldAmount: 15000,
    itemQty: 40,
  },
  {
    id: 'base-wahyu',
    contributorName: 'Mas Wahyu (Tambak Mina Jaya)',
    sector: 'Tambak',
    detail: 'Iuran perawatan saluran air tambak & bibit ikan warga',
    dateLabel: 'Pendiri Yayasan',
    goldAmount: 12500,
    itemQty: 35,
  },
  {
    id: 'base-tani',
    contributorName: 'Paguyuban Petani Kalabas',
    sector: 'Tani',
    detail: 'Lumbung benih darurat Mareng–Penghujan & alat tani pinjam',
    dateLabel: 'Pendiri Yayasan',
    goldAmount: 18000,
    itemQty: 65,
  },
];

const FOUNDATION_BASE_GOLD = BASE_COMMUNITY_LEDGER.reduce((acc, e) => acc + e.goldAmount, 0);
const FOUNDATION_BASE_ITEMS = BASE_COMMUNITY_LEDGER.reduce((acc, e) => acc + e.itemQty, 0);

export const Pt3Modal: React.FC<Pt3ModalProps> = ({
  playerName = 'Petani',
  farmName = 'Kebun Nusantara',
  gold,
  inventory,
  pt3Foundation,
  onDonateGold,
  onDonateItem,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<Pt3Tab>('PROFIL');
  const [selectedGold, setSelectedGold] = useState<number>(500);
  const [imgFailed, setImgFailed] = useState(false);

  const donatableItems = useMemo(
    () =>
      inventory.filter((slot) => {
        if (slot.quantity <= 0) return false;
        const def = ITEMS[slot.itemId];
        if (!def) return false;
        return (
          def.category === 'CROP' ||
          def.category === 'FORAGE' ||
          def.category === 'FISH'
        );
      }),
    [inventory]
  );

  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const resolvedItemId = useMemo(() => {
    if (selectedItemId && donatableItems.some((s) => s.itemId === selectedItemId)) {
      return selectedItemId;
    }
    return donatableItems[0]?.itemId ?? '';
  }, [donatableItems, selectedItemId]);

  const selectedSlot = useMemo(
    () => donatableItems.find((s) => s.itemId === resolvedItemId) ?? null,
    [donatableItems, resolvedItemId]
  );

  const [donateItemQty, setDonateItemQty] = useState<number>(1);
  const safeItemQty = selectedSlot
    ? Math.max(1, Math.min(selectedSlot.quantity, donateItemQty))
    : 0;

  const combinedLedger = useMemo(
    () => [...(pt3Foundation.contributions ?? []), ...BASE_COMMUNITY_LEDGER],
    [pt3Foundation.contributions]
  );

  const totalVillageGold = FOUNDATION_BASE_GOLD + (pt3Foundation.totalDonatedGold ?? 0);
  const totalVillageItems = FOUNDATION_BASE_ITEMS + (pt3Foundation.totalDonatedItems ?? 0);

  return (
    <div
      className="fixed inset-0 z-40 bg-stone-950/80 flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop w-full max-w-2xl max-h-[90vh] bg-stone-900 border border-stone-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Papan Informasi PT3 */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-stone-950 border-b border-stone-800">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-16 h-12 rounded-xl bg-gradient-to-b from-emerald-950/80 to-stone-900 border border-emerald-500/35 overflow-hidden shrink-0 flex items-center justify-center">
              {!imgFailed ? (
                <img
                  src={PT3_BUILDING_IMAGE_URL}
                  alt="Gedung PT3 Paguyuban Tani Ternak dan Tambak"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Building2 className="w-6 h-6 text-emerald-300" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-stone-100 truncate">
                PT3 · Paguyuban Tani Ternak dan Tambak
              </h2>
              <p className="text-xs text-stone-400 mt-0.5 truncate">
                Yayasan Swadaya Desa · Non-Profit · Tenggara Alun-Alun
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup papan PT3"
            className="w-9 h-9 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigasi */}
        <div className="px-5 pt-3 pb-2 bg-stone-950/70 border-b border-stone-800 flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('PROFIL')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'PROFIL'
                ? 'bg-emerald-600 text-white'
                : 'bg-stone-800/80 text-stone-300 hover:bg-stone-800 hover:text-white'
            }`}
          >
            <Info className="w-3.5 h-3.5" />
            <span>Profil Yayasan</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('DONASI')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'DONASI'
                ? 'bg-emerald-600 text-white'
                : 'bg-stone-800/80 text-stone-300 hover:bg-stone-800 hover:text-white'
            }`}
          >
            <HeartHandshake className="w-3.5 h-3.5" />
            <span>Kotak Donasi</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('CATATAN')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'CATATAN'
                ? 'bg-emerald-600 text-white'
                : 'bg-stone-800/80 text-stone-300 hover:bg-stone-800 hover:text-white'
            }`}
          >
            <ScrollText className="w-3.5 h-3.5" />
            <span>Catatan Kontribusi</span>
          </button>
        </div>

        {/* Isi Konten */}
        <div className="p-5 space-y-4 overflow-y-auto text-sm text-stone-200 leading-relaxed">
          {activeTab === 'PROFIL' && (
            <>
              <div className="rounded-xl bg-stone-800/60 border border-stone-700/70 p-4 space-y-2.5">
                <p className="text-xs font-semibold text-emerald-300">
                  Papan Informasi Resmi Paguyuban
                </p>
                <p className="text-stone-100">
                  Selamat datang, {playerName} dari {farmName}. Gedung PT3 (Paguyuban Tani Ternak
                  dan Tambak) adalah yayasan swadaya desa non-profit yang didirikan secara
                  gotong royong oleh para petani ladang, peternak kandang, dan petambak ikan air
                  tawar untuk saling menopang kesejahteraan bersama.
                </p>
              </div>

              {/* Tiga Pilar Program Swadaya */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-stone-800/45 border border-stone-800 p-3.5 space-y-1">
                  <p className="text-xs font-semibold text-stone-100">Lumbung Tani Desa</p>
                  <p className="text-xs text-stone-400 leading-relaxed">
                    Menyediakan cadangan benih musiman dan bantuan bagi kebun yang terdampak
                    kemarau panjang.
                  </p>
                </div>
                <div className="rounded-xl bg-stone-800/45 border border-stone-800 p-3.5 space-y-1">
                  <p className="text-xs font-semibold text-stone-100">Gotong Royong Ternak</p>
                  <p className="text-xs text-stone-400 leading-relaxed">
                    Menghimpun surplus hijauan dan kompos kandang bersama peternak desa tanpa
                    pungutan biaya.
                  </p>
                </div>
                <div className="rounded-xl bg-stone-800/45 border border-stone-800 p-3.5 space-y-1">
                  <p className="text-xs font-semibold text-stone-100">Iuran Tambak & Irigasi</p>
                  <p className="text-xs text-stone-400 leading-relaxed">
                    Menjaga kebersihan pintu air sungai Area 1A hingga tambak selatan agar
                    budidaya ikan tetap lestari.
                  </p>
                </div>
              </div>

              {/* Ringkasan Kas Swadaya */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="rounded-xl bg-stone-950/75 border border-stone-800 px-4 py-3">
                  <div className="text-xs text-stone-400">Kas Swadaya Desa</div>
                  <div className="text-base font-bold text-stone-100 tabular-nums mt-0.5">
                    {totalVillageGold.toLocaleString('id-ID')} EG
                  </div>
                </div>
                <div className="rounded-xl bg-stone-950/75 border border-stone-800 px-4 py-3">
                  <div className="text-xs text-stone-400">Cadangan Hasil Bumi</div>
                  <div className="text-base font-bold text-stone-100 tabular-nums mt-0.5">
                    {totalVillageItems.toLocaleString('id-ID')} unit
                  </div>
                </div>
                <div className="rounded-xl bg-stone-950/75 border border-stone-800 px-4 py-3">
                  <div className="text-xs text-stone-400">Kontribusi Anda</div>
                  <div className="text-base font-bold text-emerald-300 tabular-nums mt-0.5">
                    {(pt3Foundation.totalDonatedGold ?? 0).toLocaleString('id-ID')} EG ·{' '}
                    {(pt3Foundation.totalDonatedItems ?? 0).toLocaleString('id-ID')} unit
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'DONASI' && (
            <div className="space-y-4">
              {/* Donasi Emas Game */}
              <div className="rounded-xl bg-stone-800/50 border border-stone-700/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Coins className="w-4 h-4 text-emerald-300 shrink-0" />
                    <h3 className="text-sm font-semibold text-stone-100">
                      Sumbangan Dana Swadaya (EG)
                    </h3>
                  </div>
                  <span className="text-xs text-stone-400 tabular-nums">
                    Saldo Anda: {gold.toLocaleString('id-ID')} EG
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {GOLD_PRESETS.map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => setSelectedGold(amount)}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold tabular-nums border transition-colors whitespace-nowrap ${
                        selectedGold === amount
                          ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200'
                          : 'bg-stone-900 border-stone-700 text-stone-300 hover:border-stone-500'
                      }`}
                    >
                      {amount.toLocaleString('id-ID')} EG
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <p className="text-xs text-stone-400">
                    Sifat sukarela tanpa imbalan komersial untuk kas paguyuban warga.
                  </p>
                  <button
                    type="button"
                    disabled={gold < selectedGold}
                    onClick={() => onDonateGold(selectedGold)}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-stone-800 disabled:text-stone-500 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    Kirim Donasi {selectedGold.toLocaleString('id-ID')} EG
                  </button>
                </div>
              </div>

              {/* Donasi Hasil Bumi / Tambak / Hutan */}
              <div className="rounded-xl bg-stone-800/50 border border-stone-700/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-emerald-300 shrink-0" />
                    <h3 className="text-sm font-semibold text-stone-100">
                      Sumbangan Hasil Panen, Buah & Ikan
                    </h3>
                  </div>
                  <span className="text-xs text-stone-400 tabular-nums">
                    {donatableItems.length} jenis tersedia di tas
                  </span>
                </div>

                {donatableItems.length === 0 ? (
                  <div className="rounded-lg bg-stone-950/60 border border-stone-800 p-3.5 flex items-center gap-2.5 text-xs text-stone-400">
                    <Sprout className="w-4 h-4 text-stone-500 shrink-0" />
                    <span>
                      Belum ada hasil panen, buah hutan, atau ikan tangkapan di tas untuk
                      disumbangkan.
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-0.5">
                      {donatableItems.map((slot) => {
                        const def = ITEMS[slot.itemId];
                        if (!def) return null;
                        const active = resolvedItemId === slot.itemId;
                        return (
                          <button
                            key={slot.itemId}
                            type="button"
                            onClick={() => {
                              setSelectedItemId(slot.itemId);
                              setDonateItemQty(1);
                            }}
                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left transition-colors ${
                              active
                                ? 'bg-emerald-950/80 border-emerald-400 text-emerald-100'
                                : 'bg-stone-900 border-stone-700 text-stone-300 hover:border-stone-500'
                            }`}
                          >
                            <span className="text-xs font-medium truncate">{def.name}</span>
                            <span className="text-xs text-stone-400 tabular-nums shrink-0">
                              ×{slot.quantity}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {selectedSlot && (
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-stone-400 mr-1">Jumlah:</span>
                          {[1, 5].map((q) => (
                            <button
                              key={q}
                              type="button"
                              disabled={selectedSlot.quantity < q}
                              onClick={() => setDonateItemQty(q)}
                              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold tabular-nums border transition-colors ${
                                safeItemQty === q
                                  ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200'
                                  : 'bg-stone-900 border-stone-700 text-stone-300 disabled:opacity-40'
                              }`}
                            >
                              {q}
                            </button>
                          ))}
                          {selectedSlot.quantity > 1 && (
                            <button
                              type="button"
                              onClick={() => setDonateItemQty(selectedSlot.quantity)}
                              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold tabular-nums border transition-colors ${
                                safeItemQty === selectedSlot.quantity &&
                                safeItemQty !== 1 &&
                                safeItemQty !== 5
                                  ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200'
                                  : 'bg-stone-900 border-stone-700 text-stone-300'
                              }`}
                            >
                              Semua ({selectedSlot.quantity})
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onDonateItem(selectedSlot.itemId, safeItemQty)}
                          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                        >
                          Serahkan {safeItemQty}× {ITEMS[selectedSlot.itemId]?.name}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {activeTab === 'CATATAN' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-stone-400">
                <span>Buku Catatan Kontribusi Warga & Pendiri PT3</span>
                <span className="tabular-nums">{combinedLedger.length} entri tercatat</span>
              </div>
              <div className="rounded-xl bg-stone-950/70 border border-stone-800 divide-y divide-stone-800">
                {combinedLedger.map((entry) => (
                  <div
                    key={entry.id}
                    className="px-4 py-3 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-stone-100 truncate">
                        {entry.contributorName}
                      </p>
                      <p className="text-xs text-stone-400 mt-0.5">{entry.detail}</p>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Sektor {entry.sector} · {entry.dateLabel}
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      {entry.goldAmount > 0 && (
                        <p className="text-xs font-semibold text-emerald-300">
                          +{entry.goldAmount.toLocaleString('id-ID')} EG
                        </p>
                      )}
                      {entry.itemQty > 0 && (
                        <p className="text-xs font-medium text-stone-300">
                          +{entry.itemQty.toLocaleString('id-ID')} unit hasil
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-stone-950 border-t border-stone-800 flex items-center justify-between gap-3">
          <span className="text-xs text-stone-400 truncate">
            Dari warga, oleh warga, untuk kesejahteraan petani, peternak, dan petambak.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-semibold text-stone-200 transition-colors whitespace-nowrap shrink-0"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
