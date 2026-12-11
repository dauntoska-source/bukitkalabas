import React from 'react';
import { Coins, HandCoins, MapPin, ShoppingBag, X } from 'lucide-react';
import { getOnlineSellPrice, isVidiaBuyableItem, ITEMS } from '../data/cropsAndItems';
import { VIDIA_SPRITE_URL } from '../engine/vidiaRenderer';
import { InventorySlot } from '../types/game';
import { ItemIcon } from './ItemIcon';
import { NpcRelationBadge } from './NpcRelationBadge';

interface VidiaModalProps {
  playerName: string;
  farmName: string;
  gold: number;
  inventory: InventorySlot[];
  locationLabel: string;
  greeting: string;
  relationshipLevel?: number;
  onSellItem: (itemId: string, qty: number) => void;
  onSellAllSafe: () => void;
  onClose: () => void;
}

export const VidiaModal: React.FC<VidiaModalProps> = ({
  playerName,
  farmName,
  gold,
  inventory,
  locationLabel,
  greeting,
  relationshipLevel = 1,
  onSellItem,
  onSellAllSafe,
  onClose,
}) => {
  const sellableSlots = inventory.filter(
    (slot) => slot.quantity > 0 && isVidiaBuyableItem(slot.itemId)
  );

  const safeBatchSlots = sellableSlots.filter(
    (slot) => slot.itemId !== 'buah_kalabas' && slot.itemId !== 'batu_alam'
  );

  const safeBatchTotal = safeBatchSlots.reduce((sum, slot) => {
    const unit = ITEMS[slot.itemId]?.sellPrice ?? 0;
    return sum + unit * slot.quantity;
  }, 0);

  const safeBatchCount = safeBatchSlots.reduce((sum, slot) => sum + slot.quantity, 0);

  return (
    <div className="fixed inset-0 z-40 bg-stone-950/80 flex items-center justify-center p-3 sm:p-6">
      <div className="animate-modal-pop w-full max-w-4xl max-h-[90vh] bg-stone-900 border border-stone-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 bg-stone-950 border-b border-stone-800">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-b from-rose-100 to-pink-50 border border-stone-700 overflow-hidden shrink-0 flex items-center justify-center">
              <img
                src={VIDIA_SPRITE_URL}
                alt="Vidia"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-base sm:text-lg font-bold text-stone-100 leading-tight">
                  Vidia · Pembeli Hasil Desa
                </h2>
                <NpcRelationBadge level={relationshipLevel} showLabel={false} size="sm" />
              </div>
              <p className="text-xs text-stone-400 flex items-center gap-1.5 truncate mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                <span className="truncate">{locationLabel} · Harga Penuh 100% Bebas Pajak</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-1.5 bg-stone-900 border border-stone-700 px-3 py-1.5 rounded-lg font-mono tabular-nums text-sm font-bold text-amber-400">
              <Coins className="w-4 h-4" />
              <span>{gold.toLocaleString('id-ID')} EG</span>
            </div>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Vidia Dialogue & Quick Action */}
          <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-pink-300">
                Sapaan Vidia untuk {playerName}
              </div>
              <p className="text-sm text-stone-200 leading-relaxed">{greeting}</p>
              <p className="text-xs text-emerald-400">
                Jual hasil panen {farmName} langsung ke Vidia lebih untung 15% dibanding portal online TaniNet PC.
              </p>
            </div>

            {safeBatchCount > 0 && (
              <button
                onClick={onSellAllSafe}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap shrink-0 font-mono tabular-nums"
              >
                <HandCoins className="w-4 h-4" />
                <span>Jual Semua Hasil (+{safeBatchTotal.toLocaleString('id-ID')} EG)</span>
              </button>
            )}
          </div>

          {/* Item List */}
          {sellableSlots.length === 0 ? (
            <div className="text-center py-12 text-stone-400 border border-dashed border-stone-800 rounded-xl">
              <ShoppingBag className="w-8 h-8 mx-auto mb-2 text-stone-600" />
              <p className="text-sm font-medium">
                Tas {playerName} belum memiliki hasil panen dari {farmName} atau tangkapan untuk dijual.
              </p>
              <p className="text-xs text-stone-500 mt-1">
                Kumpulkan tanaman kebun, buah, jamur, kayu, atau ikan lalu temui Vidia pada pukul 16.00–21.19 di Area 1A.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {sellableSlots.map((slot) => {
                const def = ITEMS[slot.itemId];
                const fullUnitPrice = def.sellPrice ?? 0;
                const onlineUnitPrice = getOnlineSellPrice(fullUnitPrice);
                const totalVal = fullUnitPrice * slot.quantity;
                const isProtected = slot.itemId === 'buah_kalabas' || slot.itemId === 'batu_alam';
                return (
                  <div
                    key={slot.itemId}
                    className="bg-stone-950/70 border border-stone-800 rounded-xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-stone-900 border border-stone-700 flex items-center justify-center shrink-0">
                        <ItemIcon itemId={slot.itemId} size={26} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-stone-100 text-sm truncate">
                          {def.name}{' '}
                          <span className="font-mono tabular-nums text-stone-400">×{slot.quantity}</span>
                        </div>
                        <div className="font-mono tabular-nums text-xs text-emerald-400">
                          {fullUnitPrice.toLocaleString('id-ID')} EG / unit
                          <span className="text-stone-500 ml-1.5">
                            (PC {onlineUnitPrice.toLocaleString('id-ID')})
                          </span>
                        </div>
                        {isProtected && (
                          <div className="text-[11px] text-amber-400/90 mt-0.5">
                            Disimpan otomatis saat Jual Semua
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => onSellItem(slot.itemId, 1)}
                        className="px-3 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-100 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Jual 1
                      </button>
                      <button
                        onClick={() => onSellItem(slot.itemId, slot.quantity)}
                        className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer font-mono tabular-nums whitespace-nowrap"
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
      </div>
    </div>
  );
};
