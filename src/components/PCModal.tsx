import React, { useState } from 'react';
import {
  CheckCircle2,
  CloudRain,
  Coins,
  Computer,
  PackageCheck,
  ShoppingBag,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  CROPS,
  DAYS_PER_SEASON,
  getOnlineBuyPrice,
  getOnlineSellPrice,
  ITEMS,
  SEASON_ORDER,
  SEASONS,
  WEATHER_LABELS,
} from '../data/cropsAndItems';
import {
  DailyOrder,
  InventorySlot,
  Season,
  WeatherType,
} from '../types/game';
import { ItemIcon } from './ItemIcon';

interface PCModalProps {
  gold: number;
  season: Season;
  dayInSeason: number;
  weather: WeatherType;
  tomorrowWeather: WeatherType;
  rainfallMm: number;
  inventory: InventorySlot[];
  dailyOrder: DailyOrder | null;
  onBuyItem: (itemId: string, qty: number) => void;
  onSellItem: (itemId: string, qty: number) => void;
  onDeliverOrder: () => void;
  onClose: () => void;
}

type PCTab = 'SHOP' | 'SELL' | 'BMKG';

export const PCModal: React.FC<PCModalProps> = ({
  gold,
  season,
  dayInSeason,
  weather,
  tomorrowWeather,
  rainfallMm,
  inventory,
  dailyOrder,
  onBuyItem,
  onSellItem,
  onDeliverOrder,
  onClose,
}) => {
  const [tab, setTab] = useState<PCTab>('SHOP');
  const [shopFilter, setShopFilter] = useState<'CURRENT' | Season | 'FERTILIZER'>('CURRENT');

  const activeSeasonFilter = shopFilter === 'CURRENT' ? season : shopFilter;

  const sellableSlots = inventory.filter((slot) => {
    const def = ITEMS[slot.itemId];
    return def && def.category !== 'TOOL' && (def.sellPrice ?? 0) > 0;
  });

  const orderOwnedQty = dailyOrder
    ? inventory.find((s) => s.itemId === dailyOrder.itemId)?.quantity ?? 0
    : 0;

  return (
    <div className="fixed inset-0 z-40 bg-stone-950/80 flex items-center justify-center p-3 sm:p-6">
      <div className="animate-modal-pop w-full max-w-5xl max-h-[90vh] bg-stone-900 border border-stone-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* PC OS Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 bg-stone-950 border-b border-stone-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <Computer className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-stone-100 leading-tight">
                TaniNet PC — Portal Transaksi Online
              </h2>
              <p className="text-xs text-stone-400">
                Musim {SEASONS[season].name} · Hari {dayInSeason}/{DAYS_PER_SEASON} · Pajak transaksi online 15% (beli +15%, jual -15%)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 bg-stone-900 border border-stone-700 px-3 py-1.5 rounded-lg font-mono-num text-sm font-bold text-amber-400">
              <Coins className="w-4 h-4" />
              <span>{gold.toLocaleString('id-ID')} EG</span>
            </div>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Tutup PC"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 px-5 py-2.5 bg-stone-900 border-b border-stone-800 overflow-x-auto">
          <button
            onClick={() => setTab('SHOP')}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === 'SHOP'
                ? 'bg-amber-500 text-stone-950'
                : 'text-stone-300 hover:bg-stone-800'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Toko Bibit &amp; Pupuk</span>
          </button>
          <button
            onClick={() => setTab('SELL')}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === 'SELL'
                ? 'bg-amber-500 text-stone-950'
                : 'text-stone-300 hover:bg-stone-800'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Pasar Jual Hasil ({sellableSlots.length})</span>
          </button>
          <button
            onClick={() => setTab('BMKG')}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === 'BMKG'
                ? 'bg-amber-500 text-stone-950'
                : 'text-stone-300 hover:bg-stone-800'
            }`}
          >
            <CloudRain className="w-4 h-4" />
            <span>BMKG &amp; 4 Musim</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'SHOP' && (
            <>
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center gap-1.5 bg-stone-950 p-1.5 rounded-xl border border-stone-800">
                <button
                  onClick={() => setShopFilter('CURRENT')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    shopFilter === 'CURRENT'
                      ? 'bg-emerald-600 text-white'
                      : 'text-stone-400 hover:text-stone-100'
                  }`}
                >
                  Musim Ini ({SEASONS[season].name})
                </button>
                {SEASON_ORDER.map((s) => (
                  <button
                    key={s}
                    onClick={() => setShopFilter(s)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      shopFilter === s
                        ? 'bg-stone-700 text-white'
                        : 'text-stone-400 hover:text-stone-100'
                    }`}
                  >
                    {SEASONS[s].name}
                  </button>
                ))}
                <button
                  onClick={() => setShopFilter('FERTILIZER')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    shopFilter === 'FERTILIZER'
                      ? 'bg-amber-600 text-white'
                      : 'text-stone-400 hover:text-stone-100'
                  }`}
                >
                  Pupuk Organik
                </button>
              </div>

              {shopFilter !== 'FERTILIZER' ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-stone-400 px-1">
                    <span>
                      Bibit Musim <strong className="text-stone-200">{SEASONS[activeSeasonFilter as Season].name}</strong> ·{' '}
                      {SEASONS[activeSeasonFilter as Season].rainfallRange}
                    </span>
                    {activeSeasonFilter !== season && (
                      <span className="text-amber-400 font-medium">
                        Catatan: Hanya bisa ditanam saat musim {SEASONS[activeSeasonFilter as Season].name}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {Object.values(CROPS)
                      .filter((c) => c.season === activeSeasonFilter)
                      .map((crop) => {
                        const owned = inventory.find((i) => i.itemId === crop.seedId)?.quantity ?? 0;
                        const onlineSeedPrice = getOnlineBuyPrice(crop.seedPrice);
                        const canAfford1 = gold >= onlineSeedPrice;
                        const canAfford5 = gold >= onlineSeedPrice * 5;
                        return (
                          <div
                            key={crop.id}
                            className="bg-stone-950/70 border border-stone-800 rounded-xl p-4 flex flex-col justify-between gap-3"
                          >
                            <div className="space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-10 h-10 rounded-lg bg-stone-900 border border-stone-700 flex items-center justify-center shrink-0">
                                    <ItemIcon itemId={crop.seedId} size={28} />
                                  </div>
                                  <div>
                                    <h3 className="font-semibold text-stone-100 text-sm">{crop.name}</h3>
                                    <div className="text-[11px] text-stone-400">
                                      Tumbuh {crop.growthDays} hari · Jual normal {crop.sellPrice} EG
                                    </div>
                                  </div>
                                </div>
                                {owned > 0 && (
                                  <span className="font-mono-num text-xs text-emerald-400 font-semibold">
                                    Milik: {owned}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-stone-400 leading-relaxed">{crop.description}</p>
                              <div className="text-[11px] text-sky-300">
                                Kebutuhan Hujan: {crop.rainPreference}
                                {crop.droughtResistant ? ' · Tahan Kering' : ''}
                                {crop.waterLover ? ' · Cepat saat Hujan' : ''}
                                {crop.regrowDays ? ` · Panen ulang /${crop.regrowDays}h` : ''}
                              </div>
                              <div className="text-[11px] text-amber-300/90 font-mono tabular-nums">
                                Harga dasar {crop.seedPrice} EG + pajak online 15% = {onlineSeedPrice} EG
                              </div>
                            </div>

                            <div className="flex items-center gap-2 pt-2 border-t border-stone-800/80">
                              <button
                                onClick={() => onBuyItem(crop.seedId, 1)}
                                disabled={!canAfford1}
                                className="flex-1 py-2 px-3 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 transition-colors cursor-pointer disabled:cursor-not-allowed font-mono-num"
                              >
                                Beli 1 ({onlineSeedPrice} EG)
                              </button>
                              <button
                                onClick={() => onBuyItem(crop.seedId, 5)}
                                disabled={!canAfford5}
                                className="py-2 px-3 rounded-lg text-xs font-semibold bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-stone-100 transition-colors cursor-pointer disabled:cursor-not-allowed font-mono-num"
                              >
                                ×5 ({onlineSeedPrice * 5})
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-stone-200">Pupuk Kebun</h3>
                  {(() => {
                    const id = 'pupuk_kompos';
                    const item = ITEMS[id];
                    const basePrice = item.buyPrice ?? 0;
                    const price = getOnlineBuyPrice(basePrice);
                    const owned = inventory.find((s) => s.itemId === id)?.quantity ?? 0;
                    return (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                        <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4 flex flex-col justify-between gap-3">
                          <div className="flex items-start gap-2.5">
                            <div className="w-10 h-10 rounded-lg bg-stone-900 border border-stone-700 flex items-center justify-center shrink-0">
                              <ItemIcon itemId={id} size={26} />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <h4 className="font-semibold text-stone-100 text-sm">{item.name}</h4>
                                {owned > 0 && <span className="font-mono-num text-xs text-emerald-400">{owned}</span>}
                              </div>
                              <p className="text-xs text-stone-400 mt-1">{item.description}</p>
                              <div className="text-[11px] text-amber-300/90 mt-1.5 font-mono tabular-nums">
                                Dasar {basePrice} EG + pajak 15% = {price} EG
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 pt-2 border-t border-stone-800/80">
                            <button
                              onClick={() => onBuyItem(id, 1)}
                              disabled={gold < price}
                              className="flex-1 py-2 px-3 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 transition-colors cursor-pointer disabled:cursor-not-allowed font-mono-num"
                            >
                              Beli 1 ({price} EG)
                            </button>
                            <button
                              onClick={() => onBuyItem(id, 5)}
                              disabled={gold < price * 5}
                              className="py-2 px-3 rounded-lg text-xs font-semibold bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-stone-100 transition-colors cursor-pointer disabled:cursor-not-allowed font-mono-num"
                            >
                              ×5 ({price * 5})
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </>
          )}

          {tab === 'SELL' && (
            <div className="space-y-5">
              {/* Daily Online Export Order */}
              {dailyOrder && (
                <div className="bg-stone-950 border border-amber-500/40 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                      <PackageCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-amber-400">Kontrak Ekspor Online Hari Ini (+60% Bonus Harga)</div>
                      <h3 className="text-base font-bold text-stone-100 mt-0.5">
                        Kirim {dailyOrder.requiredQty} {dailyOrder.itemName}
                      </h3>
                      <p className="text-xs text-stone-400 mt-0.5 font-mono-num">
                        Terkirim: {dailyOrder.deliveredQty}/{dailyOrder.requiredQty} · Di Tas Anda: {orderOwnedQty} · Harga kontrak: {((ITEMS[dailyOrder.itemId]?.sellPrice ?? 0) + dailyOrder.bonusPerUnit).toLocaleString('id-ID')} EG/unit
                      </p>
                    </div>
                  </div>

                  {dailyOrder.completed ? (
                    <div className="flex items-center gap-1.5 text-emerald-400 text-sm font-semibold shrink-0">
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Kontrak Selesai</span>
                    </div>
                  ) : (
                    <button
                      onClick={onDeliverOrder}
                      disabled={orderOwnedQty <= 0}
                      className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
                    >
                      Kirim Pesanan
                    </button>
                  )}
                </div>
              )}

              <div className="text-xs text-amber-300/90 bg-stone-950/80 border border-stone-800 rounded-xl px-4 py-2.5">
                Penjualan pasar reguler online dikenai pajak 15% (terima 85%). Mulai Musim Labuh, jual langsung ke Vidia di Area 1A (16.00–21.19) untuk harga penuh tanpa pajak!
              </div>

              {sellableSlots.length === 0 ? (
                <div className="text-center py-12 text-stone-400 border border-dashed border-stone-800 rounded-xl">
                  <p className="text-sm font-medium">Tas hasil panen &amp; hutan masih kosong.</p>
                  <p className="text-xs text-stone-500 mt-1">
                    Panen tanaman dari kebun atau kumpulkan kayu &amp; jamur di Hutan sebelah kanan untuk dijual di sini.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {sellableSlots.map((slot) => {
                    const def = ITEMS[slot.itemId];
                    const baseUnitPrice = def.sellPrice ?? 0;
                    const unitPrice = getOnlineSellPrice(baseUnitPrice);
                    const totalVal = unitPrice * slot.quantity;
                    return (
                      <div
                        key={slot.itemId}
                        className="bg-stone-950/70 border border-stone-800 rounded-xl p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-stone-900 border border-stone-700 flex items-center justify-center shrink-0">
                            <ItemIcon itemId={slot.itemId} size={26} />
                          </div>
                          <div>
                            <div className="font-semibold text-stone-100 text-sm">
                              {def.name} <span className="font-mono-num text-stone-400">×{slot.quantity}</span>
                            </div>
                            <div className="font-mono-num text-xs text-amber-400">
                              {unitPrice.toLocaleString('id-ID')} EG / unit
                              <span className="text-stone-500 ml-1">
                                (dasar {baseUnitPrice.toLocaleString('id-ID')}, -15%)
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => onSellItem(slot.itemId, 1)}
                            className="px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-100 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Jual 1
                          </button>
                          <button
                            onClick={() => onSellItem(slot.itemId, slot.quantity)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer font-mono-num"
                          >
                            Jual Semua (+{totalVal.toLocaleString('id-ID')})
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'BMKG' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-stone-950 border border-stone-800 rounded-xl p-4">
                  <div className="text-xs text-stone-400">Cuaca Hari Ini</div>
                  <div className="text-lg font-bold text-stone-100 mt-1">
                    {WEATHER_LABELS[weather].label} · <span className="font-mono-num text-sky-400">{rainfallMm} mm</span>
                  </div>
                  <p className="text-xs text-stone-400 mt-1">
                    {WEATHER_LABELS[weather].watersCrops
                      ? 'Hujan alami menyiram seluruh tanaman luar ruangan hari ini!'
                      : 'Tidak ada hujan hari ini. Pastikan menyiram kebun menggunakan Ember Siram.'}
                  </p>
                </div>

                <div className="bg-stone-950 border border-stone-800 rounded-xl p-4">
                  <div className="text-xs text-stone-400">Prakiraan Cuaca Besok (BMKG Desa)</div>
                  <div className="text-lg font-bold text-amber-300 mt-1">
                    {WEATHER_LABELS[tomorrowWeather].label}
                  </div>
                  <p className="text-xs text-stone-400 mt-1">
                    {WEATHER_LABELS[tomorrowWeather].watersCrops
                      ? 'Besok diprediksi turun hujan. Cocok untuk menanam bibit penyuka air!'
                      : 'Besok diprediksi kering/berawan. Siapkan air di sumur.'}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-stone-200 mb-3">Almanak 4 Musim & Siklus Curah Hujan Nusantara ({DAYS_PER_SEASON} Hari / Musim)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {SEASON_ORDER.map((s) => {
                    const meta = SEASONS[s];
                    const seasonCrops = Object.values(CROPS).filter((c) => c.season === s);
                    const isNow = s === season;
                    return (
                      <div
                        key={s}
                        className={`rounded-xl p-4 border ${
                          isNow ? 'bg-stone-950 border-amber-500/60' : 'bg-stone-950/60 border-stone-800'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-base" style={{ color: meta.accentHex }}>
                            {meta.name} {isNow ? '(Sedang Berlangsung)' : ''}
                          </h4>
                          <span className="text-xs text-stone-400">{meta.subtitle}</span>
                        </div>
                        <p className="text-xs text-stone-300 mt-1.5">{meta.description}</p>
                        <div className="text-xs text-sky-300 mt-2">{meta.rainfallRange}</div>
                        <div className="text-xs text-stone-400 mt-1">Tanaman: {seasonCrops.map((c) => c.name).join(' · ')}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
