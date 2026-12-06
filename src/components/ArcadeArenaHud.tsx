import React, { useState } from 'react';
import { Flag, Heart, Swords, ZoomIn, ZoomOut } from 'lucide-react';
import {
  ARCADE_WEAPONS,
  ArcadeFighterSnapshot,
  ArcadeMatchSnapshot,
  ArcadePartnerSnapshot,
  ArcadeWeaponId,
} from '../types/arcade';
import { ZOOM_PRESETS } from './HUD';
import { ITEMS } from '../data/cropsAndItems';
import { ItemIcon } from './ItemIcon';

interface ArcadeArenaHudProps {
  snapshot: ArcadeMatchSnapshot;
  localUid: string;
  selectedWeapon: ArcadeWeaponId;
  zoom: number;
  onSelectWeapon: (weaponId: ArcadeWeaponId) => void;
  onTriggerAttack: () => void;
  onForfeit: () => void;
  onChangeZoom: (nextZoom: number) => void;
  onUseItem: (itemId: string) => void;
}

function formatTimer(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function HpMiniPanel({
  fighter,
  partner,
  isLocal,
  alignRight,
}: {
  fighter: ArcadeFighterSnapshot;
  partner: ArcadePartnerSnapshot;
  isLocal: boolean;
  alignRight?: boolean;
}) {
  const fRatio = fighter.maxHp > 0 ? Math.max(0, Math.min(100, (fighter.hp / fighter.maxHp) * 100)) : 0;
  const pRatio = partner.maxHp > 0 ? Math.max(0, Math.min(100, (partner.hp / partner.maxHp) * 100)) : 0;
  const partnerKo = partner.hp <= 0 || partner.koRespawnTimer > 0;

  return (
    <div className={`flex-1 min-w-0 max-w-xs ${alignRight ? 'text-right' : 'text-left'}`}>
      <div className={`flex items-center justify-between gap-2 text-xs font-bold ${alignRight ? 'flex-row-reverse' : ''}`}>
        <span className="truncate text-stone-100">
          {fighter.playerName} {isLocal ? '(Kamu)' : ''}
        </span>
        <span className="tabular-nums text-stone-200 whitespace-nowrap flex items-center gap-1">
          <Heart className={`w-3 h-3 ${fighter.team === 1 ? 'text-rose-400' : 'text-sky-400'}`} />
          {Math.max(0, Math.round(fighter.hp))}/{fighter.maxHp}
        </span>
      </div>

      <div className="mt-1 h-2.5 rounded-full bg-stone-900 border border-stone-700 overflow-hidden">
        <div
          className={`h-full transition-all duration-100 ${
            fighter.team === 1 ? 'bg-rose-500' : 'bg-sky-500'
          }`}
          style={{ width: `${fRatio}%`, marginLeft: alignRight ? 'auto' : undefined }}
        />
      </div>

      <div className={`mt-1 flex items-center justify-between gap-2 text-[11px] text-stone-300 ${alignRight ? 'flex-row-reverse' : ''}`}>
        <span className="truncate">{partner.name}</span>
        <span className="tabular-nums whitespace-nowrap">
          {partnerKo
            ? `KO · ${Math.ceil(partner.koRespawnTimer)}d`
            : `HP ${Math.max(0, Math.round(partner.hp))}/${partner.maxHp}`}
        </span>
      </div>
      <div className="mt-0.5 h-1.5 rounded-full bg-stone-900 overflow-hidden">
        <div
          className={`h-full transition-all duration-100 ${
            partnerKo ? 'bg-stone-600' : 'bg-amber-400'
          }`}
          style={{ width: `${pRatio}%`, marginLeft: alignRight ? 'auto' : undefined }}
        />
      </div>
    </div>
  );
}

export const ArcadeArenaHud: React.FC<ArcadeArenaHudProps> = ({
  snapshot,
  localUid,
  selectedWeapon,
  zoom,
  onSelectWeapon,
  onTriggerAttack,
  onForfeit,
  onChangeZoom,
  onUseItem,
}) => {
  const [confirmForfeit, setConfirmForfeit] = useState(false);

  const f1 = snapshot.fighters[0];
  const f2 = snapshot.fighters[1];
  const p1 = snapshot.partners[0];
  const p2 = snapshot.partners[1];
  const localFighter = f1.uid === localUid ? f1 : f2;

  const consumableSlots = (localFighter?.inventory ?? []).filter((slot) => {
    const def = ITEMS[slot.itemId];
    return def && ((def.restoreHealth ?? 0) > 0 || (def.restoreMood ?? 0) > 0) && slot.quantity > 0;
  });
  const itemCooldown = localFighter?.itemCooldown ?? 0;
  const itemOnCd = itemCooldown > 0.05;

  return (
    <>
      {/* Top Duel Status Strip & Zoom Controls */}
      <div className="fixed top-2 left-2 right-2 z-30 pointer-events-none flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="pointer-events-auto w-full max-w-4xl mx-auto bg-stone-950/90 border border-stone-700/90 rounded-2xl px-3 sm:px-4 py-2 shadow-2xl flex items-center justify-between gap-3">
          <HpMiniPanel fighter={f1} partner={p1} isLocal={f1.uid === localUid} />

          <div className="flex flex-col items-center justify-center shrink-0 px-1.5">
            <div className="text-base sm:text-lg font-extrabold text-stone-100 tabular-nums leading-tight">
              {snapshot.status === 'COUNTDOWN'
                ? `Mulai ${snapshot.countdownSec}`
                : formatTimer(snapshot.timeRemainingMs)}
            </div>
            <div className="text-[11px] font-bold text-amber-300 tabular-nums whitespace-nowrap">
              Taruhan {snapshot.stakeTier.toLocaleString('id-ID')} EG
            </div>
            {confirmForfeit ? (
              <div className="mt-1 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmForfeit(false);
                    onForfeit();
                  }}
                  className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer whitespace-nowrap"
                >
                  Ya, Menyerah
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmForfeit(false)}
                  className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-300 text-[10px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmForfeit(true)}
                className="mt-0.5 px-2 py-0.5 rounded bg-stone-800/90 hover:bg-rose-900/70 border border-stone-700 text-stone-300 hover:text-rose-200 text-[10px] font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Flag className="w-2.5 h-2.5" />
                Menyerah
              </button>
            )}
          </div>

          <HpMiniPanel fighter={f2} partner={p2} isLocal={f2.uid === localUid} alignRight />
        </div>

        {/* Camera Zoom Controls (Top Right) */}
        <div className="pointer-events-auto self-end sm:self-auto bg-stone-950/90 border border-stone-700/90 rounded-xl p-1 shadow-2xl flex items-center gap-1 shrink-0">
          <button
            onClick={() => {
              const idx = ZOOM_PRESETS.indexOf(zoom as (typeof ZOOM_PRESETS)[number]);
              if (idx > 0) onChangeZoom(ZOOM_PRESETS[idx - 1]);
            }}
            disabled={zoom <= ZOOM_PRESETS[0]}
            title="Zoom Out (Perkecil)"
            aria-label="Zoom Out"
            className="w-7 h-7 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-40 disabled:hover:bg-stone-800 text-stone-200 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          {ZOOM_PRESETS.map((preset) => {
            const active = Math.abs(zoom - preset) < 0.01;
            return (
              <button
                key={preset}
                onClick={() => onChangeZoom(preset)}
                title={`${preset}×`}
                className={`px-2 h-7 rounded-lg font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-500 text-stone-950 shadow-sm'
                    : 'bg-stone-800/80 hover:bg-stone-700 text-stone-300'
                }`}
              >
                {preset}×
              </button>
            );
          })}

          <button
            onClick={() => {
              const idx = ZOOM_PRESETS.indexOf(zoom as (typeof ZOOM_PRESETS)[number]);
              if (idx >= 0 && idx < ZOOM_PRESETS.length - 1) onChangeZoom(ZOOM_PRESETS[idx + 1]);
            }}
            disabled={zoom >= ZOOM_PRESETS[ZOOM_PRESETS.length - 1]}
            title="Zoom In (Perbesar)"
            aria-label="Zoom In"
            className="w-7 h-7 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-40 disabled:hover:bg-stone-800 text-stone-200 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Countdown Overlay */}
      {snapshot.status === 'COUNTDOWN' && (
        <div className="fixed inset-0 z-20 pointer-events-none flex items-center justify-center">
          <div className="bg-stone-950/80 border border-amber-400/50 rounded-2xl px-8 py-5 text-center shadow-2xl">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Pertandingan Arcade Dimulai Dalam
            </div>
            <div className="text-5xl font-black text-white tabular-nums mt-1">
              {Math.max(1, snapshot.countdownSec)}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Arena Arsenal Hotbar */}
      <div className="fixed bottom-3 left-2 right-2 z-30 pointer-events-none flex flex-col items-center gap-1.5">
        {consumableSlots.length > 0 && (
          <div className="pointer-events-auto bg-stone-950/90 border border-emerald-500/40 rounded-2xl p-1.5 shadow-2xl flex items-center gap-1.5 max-w-full overflow-x-auto">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 px-2 shrink-0">
              Heal Bekal:
            </div>
            {consumableSlots.map((slot) => {
              const def = ITEMS[slot.itemId];
              if (!def) return null;
              const healVal = def.restoreHealth ?? def.restoreMood ?? 20;

              return (
                <button
                  key={slot.itemId}
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    if (!itemOnCd) onUseItem(slot.itemId);
                  }}
                  disabled={itemOnCd}
                  title={`Gunakan ${def.name} (+${healVal} HP Fighter & Partner) — Jeda 3s`}
                  className="relative group min-h-[38px] px-2.5 py-1.5 rounded-xl bg-stone-900/90 border border-emerald-500/40 hover:border-emerald-400 text-stone-200 text-left transition-colors cursor-pointer disabled:opacity-60 flex items-center gap-2 shrink-0 min-w-[110px]"
                >
                  <div className="w-5 h-5 shrink-0 flex items-center justify-center">
                    <ItemIcon itemId={slot.itemId} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[11px] font-bold truncate text-emerald-300">{def.name}</span>
                    <span className="text-[10px] font-semibold text-stone-400 whitespace-nowrap">
                      x{slot.quantity} · +{healVal}HP
                    </span>
                  </div>
                  {itemOnCd && (
                    <div className="absolute inset-0 rounded-xl bg-stone-950/85 flex items-center justify-center text-xs font-bold text-amber-300 tabular-nums">
                      {itemCooldown.toFixed(1)}s
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="pointer-events-auto bg-stone-950/90 border border-stone-700/90 rounded-2xl p-1.5 shadow-2xl flex items-center gap-1.5 max-w-full overflow-x-auto">
          {ARCADE_WEAPONS.map((weapon) => {
            const active = selectedWeapon === weapon.id;
            const cd = localFighter?.cooldowns?.[weapon.id] ?? 0;
            const onCd = cd > 0.05;

            return (
              <button
                key={weapon.id}
                type="button"
                tabIndex={-1}
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectWeapon(weapon.id);
                }}
                title={`${weapon.name} — ${weapon.shortDesc} (DMG ${weapon.damage})`}
                className={`relative min-h-[44px] px-2.5 sm:px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer min-w-[84px] sm:min-w-[106px] ${
                  active
                    ? 'bg-amber-500/20 border-amber-400 text-stone-100 shadow-inner'
                    : 'bg-stone-900/90 border-stone-800 text-stone-300 hover:border-stone-600'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold text-amber-300 whitespace-nowrap">
                    {weapon.kind === 'RANGED' || weapon.kind === 'WATER_JET' ? 'Jauh' : 'Dekat'}
                  </span>
                  <span className="text-[10px] font-semibold text-stone-400 tabular-nums whitespace-nowrap">
                    {weapon.damage} DMG
                  </span>
                </div>
                <div className="text-xs font-bold truncate mt-0.5">{weapon.name}</div>
                {onCd && (
                  <div className="absolute inset-0 rounded-xl bg-stone-950/75 flex items-center justify-center text-xs font-bold text-amber-300 tabular-nums">
                    {cd.toFixed(1)}d
                  </div>
                )}
              </button>
            );
          })}

          <button
            type="button"
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.currentTarget.blur();
              onTriggerAttack();
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-95 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-transform"
          >
            <Swords className="w-4 h-4" />
            Serang
          </button>
        </div>

        <div className="px-3 py-1 rounded-lg bg-stone-950/75 border border-stone-800/80 text-[11px] text-stone-300 text-center">
          Tap Arena: Jalan ke Titik Tujuan · Pilih Bekal/Senjata &amp; Tombol Serang: Aksi
        </div>
      </div>
    </>
  );
};

