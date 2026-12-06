import React, { useRef, useState } from 'react';
import { ArrowUpCircle, Backpack, ChevronDown, ChevronUp, Gauge, Utensils, X } from 'lucide-react';
import {
  getBagCapacity,
  getLevelMinXp,
  getMaxPlayerStat,
  getNextLevelXp,
  getPlayerLevel,
  getPlayerLevelSpec,
  getPlayerMoveSpeedTiles,
  getXpSpeedBonusPct,
  ITEMS,
  MAX_PLAYER_LEVEL,
  PLAYER_LEVEL_SPECS,
  SLOTS_PER_BAG_UPGRADE,
  XP_SPEED_BONUS_MAX_PCT,
} from '../data/cropsAndItems';
import { InventorySlot } from '../types/game';
import { ItemIcon } from './ItemIcon';

interface BackpackModalProps {
  inventory: InventorySlot[];
  xp: number;
  speedStat?: number;
  xpMoneyRemainder?: number;
  xpKalabasRemainder?: number;
  bagLevel: number;
  selectedHotbarSlot: number;
  onSelectHotbarSlot: (idx: number) => void;
  onSwapSlots: (idxA: number, idxB: number) => void;
  onConsumeItem: (itemId: string) => void;
  onUpgradeBag: () => void;
  onClose: () => void;
}

export const BackpackModal: React.FC<BackpackModalProps> = ({
  inventory,
  xp,
  speedStat = 100,
  xpMoneyRemainder = 0,
  xpKalabasRemainder = 0,
  bagLevel,
  selectedHotbarSlot,
  onSelectHotbarSlot,
  onSwapSlots,
  onConsumeItem,
  onUpgradeBag,
  onClose,
}) => {
  const [pickedSlotIdx, setPickedSlotIdx] = useState<number | null>(null);
  const [showLevelSpecs, setShowLevelSpecs] = useState(false);
  const lastSlotClickRef = useRef<{ idx: number; time: number } | null>(null);

  const isEdibleItem = (itemId: string): boolean => {
    const def = ITEMS[itemId];
    return Boolean(
      def &&
        def.id !== 'buah_kalabas' &&
        ((def.restoreHealth ?? 0) > 0 ||
          (def.restoreMood ?? 0) > 0 ||
          (def.boostSpeed ?? 0) > 0)
    );
  };

  const playerLevel = getPlayerLevel(xp);
  const levelSpec = getPlayerLevelSpec(playerLevel);
  const maxStat = getMaxPlayerStat(playerLevel);
  const minXp = getLevelMinXp(playerLevel);
  const nextXp = getNextLevelXp(playerLevel);
  const maxSlots = getBagCapacity(bagLevel);
  const canUpgradeBag = bagLevel < MAX_PLAYER_LEVEL;
  const nextCapacity = getBagCapacity(bagLevel + 1);
  const xpSpeedBonusPct = getXpSpeedBonusPct(xp);
  const currentMoveSpeed = getPlayerMoveSpeedTiles(speedStat, xp);

  const xpRatio = nextXp
    ? Math.max(0, Math.min(1, (xp - minXp) / (nextXp - minXp)))
    : 1;

  const inspectedIdx = pickedSlotIdx ?? selectedHotbarSlot;
  const inspectedSlot = inventory[inspectedIdx];
  const inspectedDef = inspectedSlot ? ITEMS[inspectedSlot.itemId] : null;
  const isEdible = inspectedSlot ? isEdibleItem(inspectedSlot.itemId) : false;

  const handleSlotClick = (idx: number) => {
    const now = performance.now();
    const slot = inventory[idx];
    const prevClick = lastSlotClickRef.current;
    const isRapidSecondClick = Boolean(prevClick && prevClick.idx === idx && now - prevClick.time <= 650);

    if (pickedSlotIdx === null) {
      if (isRapidSecondClick && slot && isEdibleItem(slot.itemId)) {
        lastSlotClickRef.current = null;
        onConsumeItem(slot.itemId);
        return;
      }
      onSelectHotbarSlot(idx);
      if (slot) {
        setPickedSlotIdx(idx);
        lastSlotClickRef.current = { idx, time: now };
      } else {
        lastSlotClickRef.current = null;
      }
      return;
    }

    if (pickedSlotIdx === idx) {
      if (isRapidSecondClick && slot && isEdibleItem(slot.itemId)) {
        lastSlotClickRef.current = null;
        setPickedSlotIdx(null);
        onConsumeItem(slot.itemId);
        return;
      }
      lastSlotClickRef.current = slot ? { idx, time: now } : null;
      setPickedSlotIdx(null);
      return;
    }

    onSwapSlots(pickedSlotIdx, idx);
    setPickedSlotIdx(null);
    lastSlotClickRef.current = null;
  };

  return (
    <div className="fixed inset-0 z-40 bg-stone-950/80 flex items-center justify-center p-4">
      <div className="animate-modal-pop w-full max-w-2xl bg-stone-900 border border-stone-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-stone-950 border-b border-stone-800">
          <div className="flex items-center gap-2.5">
            <Backpack className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-stone-100 leading-tight">
                Tas Petani ({inventory.length}/{maxSlots} Slot)
              </h2>
              <p className="text-xs text-stone-400">
                Semua inventori tersimpan dalam 1 tas · Gulir ke bawah untuk melihat seluruh slot
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto overscroll-contain tas-scrollbar space-y-5">
          {/* Player Level, XP, Speed Breakdown & Bag Upgrade Panel */}
          <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-bold text-amber-300 text-sm">
                    Level {playerLevel} / {MAX_PLAYER_LEVEL} · {levelSpec.title}
                  </span>
                  <span className="font-mono-num text-stone-300 shrink-0">
                    {nextXp ? `${xp} / ${nextXp} XP` : `${xp} XP (Level Maksimal)`}
                  </span>
                </div>
                <div className="h-2 bg-stone-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-transform duration-200 origin-left"
                    style={{ transform: `scaleX(${xpRatio})` }}
                  />
                </div>
                <p className="text-[11px] text-stone-400">
                  XP +10 tiap uang mencapai kelipatan 10.000 EG ({xpMoneyRemainder.toLocaleString('id-ID')}/10.000) atau mengumpulkan 100 Buah Kalabas ({xpKalabasRemainder}/100) · Maks Health/Mood/Speed: {maxStat} · Tas: {maxSlots} slot
                </p>
              </div>

              <div className="shrink-0">
                {!canUpgradeBag ? (
                  <div className="text-xs font-semibold text-emerald-400 px-3 py-2 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
                    Tas Maksimal ({maxSlots} Slot)
                  </div>
                ) : (
                  <button
                    onClick={onUpgradeBag}
                    className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs flex items-center gap-2 shadow cursor-pointer"
                  >
                    <ArrowUpCircle className="w-4 h-4" />
                    <span>Beli / Upgrade Tas → {nextCapacity} Slot (+{SLOTS_PER_BAG_UPGRADE})</span>
                  </button>
                )}
              </div>
            </div>

            <div className="pt-2.5 border-t border-stone-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-300">
                <Gauge className="w-4 h-4 shrink-0" />
                <span>
                  Kecepatan Jalan: <strong className="font-mono-num">{currentMoveSpeed.toFixed(2)} tile/dtk</strong>
                </span>
                <span className="text-stone-400 text-[11px]">
                  (Stat {Math.round(speedStat)} · Bonus Lv +{levelSpec.levelSpeedBonusPct}% · Progres XP +{xpSpeedBonusPct.toFixed(1)}%)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowLevelSpecs((prev) => !prev)}
                className="px-2.5 py-1 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-amber-300 font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <span>Spesifikasi Level 1–9</span>
                {showLevelSpecs ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>

            {showLevelSpecs && (
              <div className="bg-stone-900/90 border border-stone-800 rounded-xl p-2.5 space-y-1.5">
                <div className="text-[11px] text-stone-400 flex flex-wrap items-center justify-between gap-1 px-1">
                  <span>Tiap level punya batas XP, maks stat, kapasitas tas, & bonus kecepatan (plus s.d. +{XP_SPEED_BONUS_MAX_PCT}% dari XP aktif).</span>
                </div>
                <div className="max-h-44 overflow-y-auto overscroll-contain tas-scrollbar pr-1">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead>
                      <tr className="text-stone-400 border-b border-stone-800">
                        <th className="py-1 px-1.5 font-semibold">Level</th>
                        <th className="py-1 px-1.5 font-semibold">Rentang XP</th>
                        <th className="py-1 px-1.5 font-semibold text-right">Maks Stat</th>
                        <th className="py-1 px-1.5 font-semibold text-right">Tas</th>
                        <th className="py-1 px-1.5 font-semibold text-right">Bonus Lv</th>
                        <th className="py-1 px-1.5 font-semibold text-right">Maks Jalan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {PLAYER_LEVEL_SPECS.map((spec) => {
                        const isActive = spec.level === playerLevel;
                        const maxTilePerSec = getPlayerMoveSpeedTiles(spec.maxStat, spec.minXp);
                        return (
                          <tr
                            key={spec.level}
                            className={`border-b border-stone-800/50 last:border-b-0 ${
                              isActive ? 'bg-amber-500/15 text-amber-200 font-semibold' : 'text-stone-300'
                            }`}
                          >
                            <td className="py-1 px-1.5 whitespace-nowrap">
                              Lv.{spec.level} <span className="text-stone-400 font-normal">· {spec.title}</span>
                            </td>
                            <td className="py-1 px-1.5 font-mono-num whitespace-nowrap">
                              {spec.maxXp !== null ? `${spec.minXp}–${spec.maxXp}` : `${spec.minXp}+`}
                            </td>
                            <td className="py-1 px-1.5 font-mono-num text-right">{spec.maxStat}</td>
                            <td className="py-1 px-1.5 font-mono-num text-right">{spec.bagSlots}</td>
                            <td className="py-1 px-1.5 font-mono-num text-right text-emerald-300">
                              +{spec.levelSpeedBonusPct}%
                            </td>
                            <td className="py-1 px-1.5 font-mono-num text-right">
                              {maxTilePerSec.toFixed(2)} t/s
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* 1-Tas Slot Grid (All unlocked slots 1..maxSlots, always scrollable downward) */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-400">
              <span>Klik 2× item makanan/minuman untuk makan · Klik 1× lalu slot lain untuk tukar</span>
              {pickedSlotIdx !== null && (
                <span className="text-amber-300 font-semibold">
                  Pilih slot tujuan untuk ditukar
                </span>
              )}
            </div>

            <div className="max-h-[176px] sm:max-h-[188px] overflow-y-auto overscroll-contain touch-pan-y tas-scrollbar pr-1">
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pb-1">
                {Array.from({ length: maxSlots }).map((_, idx) => {
                  const slot = inventory[idx];
                  const def = slot ? ITEMS[slot.itemId] : null;
                  const isPicked = pickedSlotIdx === idx;
                  const isActiveSlot = inspectedIdx === idx;
                  const isQuickSlot = idx < 9;

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSlotClick(idx)}
                      title={def ? `${def.name} — ${def.description}` : `Slot Kosong ${idx + 1}`}
                      className={`relative aspect-square rounded-xl flex items-center justify-center transition-transform cursor-pointer ${
                        isPicked
                          ? 'bg-amber-500/25 border-2 border-amber-400 scale-95'
                          : isActiveSlot
                          ? 'bg-stone-900 border-2 border-amber-400/75'
                          : slot
                          ? 'bg-stone-950 border border-stone-700 hover:border-amber-400/70'
                          : 'bg-stone-950/40 border border-dashed border-stone-800 hover:border-stone-600'
                      }`}
                    >
                      <span
                        className={`absolute top-1.5 left-2 font-mono-num text-[10px] leading-none ${
                          isQuickSlot ? 'text-amber-400/85 font-bold' : 'text-stone-500'
                        }`}
                      >
                        {idx + 1}
                      </span>

                      {slot && <ItemIcon itemId={slot.itemId} size={34} />}

                      {slot && slot.quantity > 1 && (
                        <span className="absolute bottom-1.5 right-2 font-mono-num text-xs font-bold text-stone-100 leading-none">
                          {slot.quantity}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Selected Item Inspector & Consume Action */}
          {inspectedSlot && inspectedDef ? (
            <div className="bg-stone-950 border border-stone-800 rounded-xl p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-stone-900 border border-stone-700 flex items-center justify-center shrink-0">
                  <ItemIcon itemId={inspectedSlot.itemId} size={24} />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-stone-100 truncate">
                    {inspectedDef.name}
                    {inspectedSlot.quantity > 1 && (
                      <span className="font-mono-num text-amber-400 ml-1.5">×{inspectedSlot.quantity}</span>
                    )}
                  </div>
                  <p className="text-xs text-stone-400 truncate">{inspectedDef.description}</p>
                </div>
              </div>

              {isEdible && (
                <button
                  onClick={() => {
                    onConsumeItem(inspectedSlot.itemId);
                    setPickedSlotIdx(null);
                    lastSlotClickRef.current = null;
                  }}
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Utensils className="w-3.5 h-3.5" />
                  <span>Makan</span>
                </button>
              )}
            </div>
          ) : (
            <div className="bg-stone-950/70 border border-stone-800/80 rounded-xl p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-stone-300">
                  Slot Kosong #{inspectedIdx + 1}
                </div>
                <p className="text-xs text-stone-500">
                  Belum ada item di slot ini · Posisi tangan kosong siap dipakai
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
