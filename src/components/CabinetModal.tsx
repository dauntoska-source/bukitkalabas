import React, { useState } from 'react';
import { Archive, ArrowDownToLine, ArrowUpFromLine, Lock, X } from 'lucide-react';
import { ITEMS } from '../data/cropsAndItems';
import { InventorySlot } from '../types/game';
import { isFridgeFoodItem } from './FridgeModal';
import { ItemIcon } from './ItemIcon';

const CABINET_COLS = 5;
const CABINET_ROWS = 3;
const CABINET_PAGE_SIZE = CABINET_COLS * CABINET_ROWS; // 15 slots per page
const CABINET_PAGES = 5;
export const CABINET_TOTAL_SLOTS = CABINET_PAGE_SIZE * CABINET_PAGES; // 75 slots total

export function isCabinetNonFoodItem(itemId: string): boolean {
  const def = ITEMS[itemId];
  if (!def) return false;
  return !isFridgeFoodItem(itemId);
}

interface CabinetModalProps {
  cabinetSlots: (InventorySlot | null)[];
  inventory: InventorySlot[];
  onStoreItem: (itemId: string, qty: number, preferredSlotIdx?: number) => void;
  onWithdrawItem: (slotIdx: number, qty: number) => void;
  onSwapCabinetSlots: (idxA: number, idxB: number) => void;
  onClose: () => void;
}

export const CabinetModal: React.FC<CabinetModalProps> = ({
  cabinetSlots,
  inventory,
  onStoreItem,
  onWithdrawItem,
  onSwapCabinetSlots,
  onClose,
}) => {
  const [page, setPage] = useState(0);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [selectedBagItemId, setSelectedBagItemId] = useState<string | null>(null);
  const [ruleHint, setRuleHint] = useState<string | null>(null);

  const normalizedSlots: (InventorySlot | null)[] = Array.from(
    { length: CABINET_TOTAL_SLOTS },
    (_, idx) => cabinetSlots[idx] ?? null
  );

  const totalFilled = normalizedSlots.filter(Boolean).length;
  const pageStart = page * CABINET_PAGE_SIZE;
  const pageSlots = normalizedSlots.slice(pageStart, pageStart + CABINET_PAGE_SIZE);
  const bagNonFoodSlots = inventory.filter((slot) => isCabinetNonFoodItem(slot.itemId));
  const bagFoodSlots = inventory.filter((slot) => isFridgeFoodItem(slot.itemId));

  const inspectedSlot =
    selectedSlotIdx !== null ? normalizedSlots[selectedSlotIdx] : null;
  const inspectedDef = inspectedSlot ? ITEMS[inspectedSlot.itemId] : null;

  const handleCabinetSlotClick = (globalIdx: number) => {
    const clickedSlot = normalizedSlots[globalIdx];
    setRuleHint(null);

    if (selectedBagItemId) {
      const bagSlot = bagNonFoodSlots.find((s) => s.itemId === selectedBagItemId);
      if (bagSlot && (!clickedSlot || clickedSlot.itemId === selectedBagItemId)) {
        onStoreItem(selectedBagItemId, 1, globalIdx);
        if (bagSlot.quantity <= 1) {
          setSelectedBagItemId(null);
        }
        setSelectedSlotIdx(globalIdx);
        return;
      }
      if (bagSlot && clickedSlot) {
        setRuleHint('Slot ini berisi item berbeda. Pilih slot kosong atau item yang sama.');
      }
      setSelectedBagItemId(null);
    }

    if (selectedSlotIdx === null) {
      if (clickedSlot) {
        setSelectedSlotIdx(globalIdx);
      }
      return;
    }

    if (selectedSlotIdx === globalIdx) {
      setSelectedSlotIdx(null);
      return;
    }

    // Move to empty slot, stack same item, or swap positions within cabinet
    onSwapCabinetSlots(selectedSlotIdx, globalIdx);
    setSelectedSlotIdx(globalIdx);
  };

  const getStoreTargetIdx = (itemId: string): number | undefined => {
    if (selectedSlotIdx === null) return undefined;
    const slot = normalizedSlots[selectedSlotIdx];
    if (!slot || slot.itemId === itemId) return selectedSlotIdx;
    return undefined;
  };

  return (
    <div className="fixed inset-0 z-40 bg-stone-950/80 flex items-center justify-center p-4">
      <div className="animate-modal-pop w-full max-w-2xl bg-stone-900 border border-stone-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-stone-950 border-b border-stone-800 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400 shrink-0">
              <Archive className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-stone-100 leading-tight truncate">
                Lemari Penyimpanan Non-Makanan ({totalFilled}/{CABINET_TOTAL_SLOTS} Slot)
              </h2>
              <p className="text-xs text-stone-400 truncate">
                5×3 Slot × 5 Halaman · Khusus alat, senjata, bibit, pupuk, kayu, batu &amp; Kalabas
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Tutup Lemari"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* 5 Page Selector Tabs */}
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: CABINET_PAGES }).map((_, pageIdx) => {
              const start = pageIdx * CABINET_PAGE_SIZE;
              const filledOnPage = normalizedSlots
                .slice(start, start + CABINET_PAGE_SIZE)
                .filter(Boolean).length;
              const active = page === pageIdx;

              return (
                <button
                  key={pageIdx}
                  onClick={() => {
                    setPage(pageIdx);
                    setRuleHint(null);
                  }}
                  className={`py-2 px-2 rounded-xl border text-xs font-semibold transition-colors flex flex-col items-center gap-0.5 cursor-pointer ${
                    active
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-stone-950 border-stone-800 hover:border-stone-600 text-stone-400'
                  }`}
                >
                  <span>Hal {pageIdx + 1}</span>
                  <span className="font-mono-num text-[10px] opacity-80">
                    {filledOnPage}/{CABINET_PAGE_SIZE}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 5x3 Cabinet Grid */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-stone-400 gap-2">
              <span>
                {selectedBagItemId
                  ? `Klik slot kosong atau ${ITEMS[selectedBagItemId]?.name} di bawah untuk menyimpan`
                  : selectedSlotIdx !== null && inspectedSlot
                  ? 'Klik slot lain untuk memindah/menukar, atau gunakan Ambil'
                  : `Rak Halaman ${page + 1} (5×3 Slot) · Khusus item yang tidak dapat dimakan`}
              </span>
              {selectedBagItemId && (
                <button
                  onClick={() => setSelectedBagItemId(null)}
                  className="text-amber-300 hover:text-amber-200 font-semibold shrink-0 cursor-pointer"
                >
                  Batal pilih tas
                </button>
              )}
            </div>

            {ruleHint && (
              <div className="bg-rose-950/60 border border-rose-500/40 rounded-lg px-3 py-2 text-xs text-rose-200">
                {ruleHint}
              </div>
            )}

            <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-3">
              <div className="grid grid-cols-5 gap-2.5">
                {pageSlots.map((slot, localIdx) => {
                  const globalIdx = pageStart + localIdx;
                  const def = slot ? ITEMS[slot.itemId] : null;
                  const isSelected = selectedSlotIdx === globalIdx;
                  const canPlaceBagHere =
                    Boolean(selectedBagItemId) &&
                    (!slot || slot.itemId === selectedBagItemId);

                  return (
                    <button
                      key={globalIdx}
                      onClick={() => handleCabinetSlotClick(globalIdx)}
                      title={
                        def
                          ? `${def.name} (×${slot?.quantity ?? 0}) — ${def.description}`
                          : `Rak ${page + 1} Slot ${localIdx + 1} (Kosong)`
                      }
                      className={`relative aspect-square rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-amber-500/25 border-2 border-amber-400 scale-[0.97]'
                          : canPlaceBagHere
                          ? 'bg-emerald-950/40 border border-emerald-400/70 hover:bg-emerald-900/40'
                          : slot
                          ? 'bg-stone-900 border border-stone-700 hover:border-amber-400/70'
                          : 'bg-stone-950/60 border border-dashed border-stone-800 hover:border-stone-600'
                      }`}
                    >
                      <span className="absolute top-1 left-1.5 font-mono-num text-[9px] text-stone-500 leading-none">
                        {localIdx + 1}
                      </span>

                      {slot && <ItemIcon itemId={slot.itemId} size={28} />}

                      {slot && slot.quantity > 1 && (
                        <span className="absolute bottom-1 right-1.5 font-mono-num text-[11px] font-bold text-stone-100 leading-none">
                          {slot.quantity}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Selected Cabinet Slot Inspector */}
          {inspectedSlot && inspectedDef && selectedSlotIdx !== null && (
            <div className="bg-stone-950 border border-amber-500/35 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-stone-900 border border-stone-700 flex items-center justify-center shrink-0">
                  <ItemIcon itemId={inspectedSlot.itemId} size={24} />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-stone-100 truncate">
                    {inspectedDef.name}
                    <span className="font-mono-num text-amber-400 ml-1.5">
                      ×{inspectedSlot.quantity}
                    </span>
                  </div>
                  <p className="text-xs text-stone-400 truncate">
                    {inspectedDef.description}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  onClick={() => onWithdrawItem(selectedSlotIdx, 1)}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowUpFromLine className="w-3.5 h-3.5" />
                  <span>Ambil 1</span>
                </button>
                {inspectedSlot.quantity > 1 && (
                  <button
                    onClick={() =>
                      onWithdrawItem(selectedSlotIdx, inspectedSlot.quantity)
                    }
                    className="px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-600 text-stone-100 text-xs font-bold cursor-pointer"
                  >
                    Ambil Semua
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Bag Non-Food Items Ready to Store */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-stone-400">
                Item Non-Makanan di Tas
              </span>
              <span className="text-[11px] text-stone-500">
                Makanan &amp; minuman disimpan di Kulkas
              </span>
            </div>

            {bagNonFoodSlots.length === 0 ? (
              <div className="bg-stone-950 border border-stone-800 rounded-xl p-3.5 text-xs text-stone-400">
                Tidak ada item non-makanan di tas Anda saat ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                {bagNonFoodSlots.map((slot) => {
                  const def = ITEMS[slot.itemId];
                  if (!def) return null;
                  const isPicked = selectedBagItemId === slot.itemId;
                  return (
                    <div
                      key={slot.itemId}
                      className={`rounded-xl p-2.5 border flex items-center justify-between gap-2 transition-colors ${
                        isPicked
                          ? 'bg-emerald-950/35 border-emerald-500/60'
                          : 'bg-stone-950 border-stone-800'
                      }`}
                    >
                      <button
                        onClick={() => {
                          setRuleHint(null);
                          setSelectedBagItemId((prev) =>
                            prev === slot.itemId ? null : slot.itemId
                          );
                        }}
                        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                        title="Klik untuk pilih target slot di rak lemari"
                      >
                        <div className="w-8 h-8 rounded-lg bg-stone-900 border border-stone-700 flex items-center justify-center shrink-0">
                          <ItemIcon itemId={slot.itemId} size={20} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-stone-100 truncate">
                            {def.name}{' '}
                            <span className="font-mono-num text-amber-400">
                              ×{slot.quantity}
                            </span>
                          </div>
                          <div className="text-[11px] text-stone-400 truncate">
                            {def.category}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => {
                            setRuleHint(null);
                            onStoreItem(slot.itemId, 1, getStoreTargetIdx(slot.itemId));
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <ArrowDownToLine className="w-3 h-3" />
                          <span>1</span>
                        </button>
                        {slot.quantity > 1 && (
                          <button
                            onClick={() => {
                              setRuleHint(null);
                              onStoreItem(slot.itemId, slot.quantity, getStoreTargetIdx(slot.itemId));
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 text-[11px] font-bold cursor-pointer"
                          >
                            Semua
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {bagFoodSlots.length > 0 && (
              <div className="pt-1 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-stone-500">
                  <span className="font-semibold uppercase tracking-wider">Makanan &amp; Minuman (Khusus Kulkas)</span>
                  <span>Tidak dapat disimpan di Lemari</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-28 overflow-y-auto pr-1">
                  {bagFoodSlots.map((slot) => {
                    const def = ITEMS[slot.itemId];
                    if (!def) return null;
                    return (
                      <button
                        key={slot.itemId}
                        onClick={() =>
                          setRuleHint(
                            `${def.name} adalah makanan/minuman. Simpan makanan & minuman di Kulkas.`
                          )
                        }
                        className="rounded-lg px-2.5 py-1.5 border border-stone-800/80 bg-stone-950/40 text-stone-500 flex items-center justify-between gap-2 text-left cursor-not-allowed opacity-75 hover:opacity-100"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <ItemIcon itemId={slot.itemId} size={16} />
                          <span className="text-xs truncate">
                            {def.name} ×{slot.quantity}
                          </span>
                        </div>
                        <Lock className="w-3.5 h-3.5 shrink-0 text-stone-500" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
