import React, { useEffect, useRef, useState } from 'react';
import { Backpack, Bot, ChevronDown, ChevronUp, CloudRain, CloudSun, Coins, Eye, EyeOff, FastForward, Heart, Map as MapIcon, Maximize, Minimize, Pause, Smile, Sun, Volume2, VolumeX, Zap, ZoomIn, ZoomOut } from 'lucide-react';
import {
  DAYS_PER_SEASON,
  getBagCapacity,
  getMaxPlayerStat,
  getNextLevelXp,
  getPlayerLevel,
  getPlayerLevelSpec,
  getPlayerMoveSpeedTiles,
  ITEMS,
  SEASONS,
  WEATHER_LABELS,
} from '../data/cropsAndItems';
import { InventorySlot, PlayerStats, Season, WeatherType } from '../types/game';
import { FARMER_IMAGE_URL } from '../utils/spriteLoader';
import { ItemIcon } from './ItemIcon';

export type TimeSpeed = 1 | 2 | 4 | 8;
const TIME_SPEED_OPTIONS: readonly TimeSpeed[] = [1, 2, 4, 8];

interface HUDProps {
  playerName: string;
  farmName: string;
  gold: number;
  xp: number;
  bagLevel: number;
  year: number;
  season: Season;
  dayInSeason: number;
  timeMinutes: number;
  weather: WeatherType;
  rainfallMm: number;
  stats: PlayerStats;
  wateringCanCharges: number;
  maxWaterCharges: number;
  inventory: InventorySlot[];
  selectedSlot: number;
  toastMessage: string | null;
  muted: boolean;
  zoom: number;
  areaName: string;
  timeSpeed: TimeSpeed;
  autoPlay: boolean;
  hudHidden: boolean;
  onSelectSlot: (idx: number) => void;
  onConsumeItem?: (itemId: string) => void;
  onOpenBackpack: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onChangeZoom: (nextZoom: number) => void;
  onChangeTimeSpeed: (speed: TimeSpeed) => void;
  onToggleAutoPlay: () => void;
  onOpenMap: () => void;
  onToggleHudHidden: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

export const ZOOM_PRESETS = [0.5, 0.75, 1, 1.5, 2] as const;

function formatGameClock(timeMinutes: number): string {
  const clamped = Math.min(1800, Math.max(360, Math.floor(timeMinutes)));
  const displayTotal = Math.floor(clamped / 10) * 10;
  const hh = Math.floor(displayTotal / 60) % 24;
  const mm = displayTotal % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export const HUD: React.FC<HUDProps> = ({
  playerName,
  farmName,
  gold,
  xp,
  bagLevel,
  year,
  season,
  dayInSeason,
  timeMinutes,
  weather,
  rainfallMm,
  stats,
  wateringCanCharges,
  maxWaterCharges,
  inventory,
  selectedSlot,
  toastMessage,
  muted,
  zoom,
  areaName,
  timeSpeed,
  autoPlay,
  hudHidden,
  onSelectSlot,
  onConsumeItem,
  onOpenBackpack,
  onToggleMute,
  onPause,
  onChangeZoom,
  onChangeTimeSpeed,
  onToggleAutoPlay,
  onOpenMap,
  onToggleHudHidden,
  isFullscreen = false,
  onToggleFullscreen,
}) => {
  const seasonMeta = SEASONS[season];
  const weatherMeta = WEATHER_LABELS[weather];
  const selectedItem = inventory[selectedSlot] ? ITEMS[inventory[selectedSlot].itemId] : null;
  const isLateNight = timeMinutes >= 1320; // >= 22:00

  const playerLevel = getPlayerLevel(xp);
  const levelSpec = getPlayerLevelSpec(playerLevel);
  const maxStat = getMaxPlayerStat(playerLevel);
  const nextLevelXp = getNextLevelXp(playerLevel);
  const maxBagSlots = getBagCapacity(bagLevel);
  const moveSpeedTiles = getPlayerMoveSpeedTiles(stats.speed, xp);

  const [quickSlotsCollapsed, setQuickSlotsCollapsed] = useState(false);
  const tasClickTimerRef = useRef<number | null>(null);
  const lastLeftSlotClickRef = useRef<{ idx: number; time: number } | null>(null);

  const isHudEdibleItem = (itemId: string): boolean => {
    const def = ITEMS[itemId];
    return Boolean(
      def &&
        def.id !== 'buah_kalabas' &&
        ((def.restoreHealth ?? 0) > 0 ||
          (def.restoreMood ?? 0) > 0 ||
          (def.boostSpeed ?? 0) > 0)
    );
  };

  const handleLeftSlotClick = (idx: number) => {
    const now = performance.now();
    const slot = inventory[idx];
    const prevClick = lastLeftSlotClickRef.current;
    const isRapidSecondClick = Boolean(
      prevClick && prevClick.idx === idx && now - prevClick.time <= 650
    );

    onSelectSlot(idx);

    if (isRapidSecondClick && slot && isHudEdibleItem(slot.itemId) && onConsumeItem) {
      lastLeftSlotClickRef.current = null;
      onConsumeItem(slot.itemId);
      return;
    }

    lastLeftSlotClickRef.current = slot ? { idx, time: now } : null;
  };

  useEffect(() => {
    return () => {
      if (tasClickTimerRef.current !== null) {
        window.clearTimeout(tasClickTimerRef.current);
      }
    };
  }, []);

  const handleTasButtonClick = () => {
    if (tasClickTimerRef.current !== null) {
      window.clearTimeout(tasClickTimerRef.current);
      tasClickTimerRef.current = null;
      onOpenBackpack();
      return;
    }
    tasClickTimerRef.current = window.setTimeout(() => {
      tasClickTimerRef.current = null;
      setQuickSlotsCollapsed((prev) => !prev);
    }, 210);
  };

  const renderWeatherIcon = () => {
    if (weather === 'HUJAN_DERAS' || weather === 'GERIMIS') return <CloudRain className="w-4 h-4 text-sky-400" />;
    if (weather === 'BERAWAN') return <CloudSun className="w-4 h-4 text-stone-300" />;
    return <Sun className="w-4 h-4 text-amber-400" />;
  };

  return (
    <>
      {/* Top-Left: Status Card + Left-Side Stardew 1-Tas Vertical Bar (1.5x) */}
      <div className="fixed top-3 left-3 sm:top-4 sm:left-4 z-20 pointer-events-none flex flex-col items-start gap-2.5">
        {/* Farmer Portrait + HP (Health, Mood, Speed) + Level & XP */}
        <div className="pointer-events-auto bg-stone-900/95 border border-stone-700/80 rounded-xl p-2.5 shadow-lg flex items-center gap-3">
          <div className="w-12 h-12 rounded-lg overflow-hidden bg-stone-800 border border-stone-600 shrink-0">
            <img
              src={FARMER_IMAGE_URL}
              alt={playerName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div className="flex flex-col gap-1 min-w-[206px]">
            <div className="flex items-center justify-between gap-2 text-xs leading-tight">
              <span className="font-bold text-stone-100 truncate max-w-[100px]" title={playerName}>
                {playerName}
              </span>
              <span className="text-emerald-300 font-semibold truncate max-w-[105px]" title={farmName}>
                {farmName}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] pb-0.5 border-b border-stone-800 gap-2">
              <span className="font-bold text-amber-300 truncate" title={levelSpec.title}>
                Lv.{playerLevel}/9 · {levelSpec.title}
              </span>
              <span className="font-mono-num text-stone-400 shrink-0">
                {nextLevelXp ? `${xp}/${nextLevelXp} XP` : `${xp} XP (Maks)`}
              </span>
            </div>

            {/* Health */}
            <div className="flex items-center gap-2 text-xs">
              <Heart className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span className="text-stone-300 w-11 shrink-0 font-medium">Health</span>
              <div className="flex-1 h-1.5 bg-stone-800 rounded-sm overflow-hidden">
                <div
                  className="h-full bg-rose-500 transition-transform duration-150 origin-left"
                  style={{ transform: `scaleX(${Math.max(0, Math.min(1, stats.health / maxStat))})` }}
                />
              </div>
              <span className="font-mono-num text-[11px] text-stone-200 w-12 text-right">
                {Math.round(stats.health)}/{maxStat}
              </span>
            </div>

            {/* Mood */}
            <div className="flex items-center gap-2 text-xs">
              <Smile className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-stone-300 w-11 shrink-0 font-medium">Mood</span>
              <div className="flex-1 h-1.5 bg-stone-800 rounded-sm overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-transform duration-150 origin-left"
                  style={{ transform: `scaleX(${Math.max(0, Math.min(1, stats.mood / maxStat))})` }}
                />
              </div>
              <span className="font-mono-num text-[11px] text-stone-200 w-12 text-right">
                {Math.round(stats.mood)}/{maxStat}
              </span>
            </div>

            {/* Speed */}
            <div className="flex items-center gap-2 text-xs">
              <Zap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="text-stone-300 w-11 shrink-0 font-medium">Speed</span>
              <div className="flex-1 h-1.5 bg-stone-800 rounded-sm overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-transform duration-150 origin-left"
                  style={{ transform: `scaleX(${Math.max(0, Math.min(1, stats.speed / maxStat))})` }}
                />
              </div>
              <span className="font-mono-num text-[11px] text-stone-200 w-12 text-right">
                {Math.round(stats.speed)}/{maxStat}
              </span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-emerald-300/90 pt-0.5">
              <span>Kecepatan jalan</span>
              <span className="font-mono-num font-semibold">
                {moveSpeedTiles.toFixed(2)} tile/dtk
              </span>
            </div>
          </div>
        </div>

        {/* Left-Side Stardew Valley Mobile Style: 1 Tas Button + Scrollable Slots (all unlocked slots 1..maxBagSlots) */}
        <div className="flex items-start gap-2.5">
          <div
            onWheel={(e) => e.stopPropagation()}
            className="pointer-events-auto bg-stone-900/95 border border-stone-700/80 rounded-2xl p-[9px] shadow-xl flex flex-col items-center"
          >
            {/* Click 1x: pull up / expand slots · Click 2x: open full Tas modal */}
            <button
              type="button"
              onClick={handleTasButtonClick}
              aria-expanded={!quickSlotsCollapsed}
              title={`Tas (${inventory.length}/${maxBagSlots}) · Klik 1× tarik/buka slot, Klik 2× buka isi Tas`}
              className={`relative w-[66px] py-[7px] rounded-xl border text-amber-300 flex flex-col items-center justify-center gap-0.5 shrink-0 transition-colors cursor-pointer ${
                quickSlotsCollapsed
                  ? 'bg-stone-800/95 hover:bg-stone-700 border-amber-500/60'
                  : 'bg-stone-800 hover:bg-stone-700 border-stone-600'
              }`}
            >
              <Backpack className="w-6 h-6" />
              <span className="font-mono-num text-[15px] font-bold leading-none">
                {inventory.length}/{maxBagSlots}
              </span>
              <span className="text-stone-400 leading-none">
                {quickSlotsCollapsed ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronUp className="w-3.5 h-3.5" />
                )}
              </span>
            </button>

            <div
              className={`grid transition-[grid-template-rows,opacity,transform] duration-200 ease-out origin-top ${
                quickSlotsCollapsed
                  ? 'grid-rows-[0fr] opacity-0 -translate-y-2 pointer-events-none'
                  : 'grid-rows-[1fr] opacity-100 translate-y-0'
              }`}
              aria-hidden={quickSlotsCollapsed}
            >
              <div className="min-h-0 overflow-hidden flex flex-col items-center">
                <div className="w-12 h-px bg-stone-700 mt-2 mb-1.5 shrink-0" />

                {/* Scrollable Slot List: renders all unlocked slots (9..33) so empty Tas can always scroll down */}
                <div className="w-full max-h-[min(300px,calc(100dvh-335px))] min-h-[76px] overflow-y-auto overscroll-contain touch-pan-y tas-scrollbar flex flex-col items-center gap-1.5 px-0.5 py-0.5">
                  {Array.from({ length: maxBagSlots }).map((_, idx) => {
                    const slot = inventory[idx];
                    const isSelected = selectedSlot === idx;
                    const item = slot ? ITEMS[slot.itemId] : null;
                    return (
                      <button
                        key={idx}
                        type="button"
                        tabIndex={quickSlotsCollapsed ? -1 : 0}
                        onClick={() => handleLeftSlotClick(idx)}
                        title={
                          item
                            ? isHudEdibleItem(item.id)
                              ? `${item.name} · Klik 2× untuk makan`
                              : item.name
                            : `Slot Kosong ${idx + 1}`
                        }
                        className={`relative w-[60px] h-[60px] rounded-xl flex items-center justify-center shrink-0 transition-transform cursor-pointer ${
                          isSelected
                            ? 'bg-amber-500/20 border-2 border-amber-400 translate-x-0.5'
                            : slot
                            ? 'bg-stone-800/90 border border-stone-700 hover:border-stone-500'
                            : 'bg-stone-800/50 border border-dashed border-stone-700/80 hover:border-stone-500'
                        }`}
                      >
                        <span className="absolute top-1 left-1.5 font-mono-num text-[13px] text-stone-400 leading-none">
                          {idx + 1}
                        </span>
                        {slot && <ItemIcon itemId={slot.itemId} size={35} />}
                        {slot && slot.quantity > 1 && (
                          <span className="absolute bottom-1 right-1.5 font-mono-num text-[15px] font-bold text-stone-100 leading-none drop-shadow">
                            {slot.quantity}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Selected Item Caption beside left bar */}
          {selectedItem && (
            <div className="flex flex-col gap-1.5 mt-1">
              <div className="text-sm sm:text-[15px] font-medium text-stone-200 bg-stone-900/92 border border-stone-700/70 px-3.5 py-1.5 rounded-lg shadow">
                {selectedItem.name}
                {selectedItem.toolKind === 'WATERING_CAN' && (
                  <span className="font-mono-num text-sky-300 ml-1.5">
                    ({wateringCanCharges}/{maxWaterCharges})
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Top-Right: Season, Day, Time, Rainfall, EG, Audio/Pause + Zoom Controls */}
      {!hudHidden && (
        <div className="fixed top-3 right-3 sm:top-4 sm:right-4 z-20 pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex items-start gap-2">
            <div className="bg-stone-900/95 border border-stone-700/80 rounded-xl px-3.5 py-2.5 shadow-lg flex flex-col gap-1 text-right">
              <div className="text-[11px] font-bold text-amber-200 tracking-wide">
                {areaName}
              </div>
              <div className="flex items-center justify-end gap-2 text-xs text-stone-300">
                <span>Tahun {year}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold" style={{ color: seasonMeta.accentHex }}>
                  {seasonMeta.name} Hari {dayInSeason}/{DAYS_PER_SEASON}
                </span>
              </div>
              <div className="flex items-center justify-end gap-3 text-sm">
                <div className="flex items-center gap-1.5 text-stone-200">
                  {renderWeatherIcon()}
                  <span className="text-xs font-medium">{weatherMeta.label}</span>
                  <span className="font-mono-num text-xs text-sky-300">{rainfallMm}mm</span>
                </div>
                <span aria-hidden="true" className="text-stone-600">|</span>
                <div className={`font-mono-num font-bold ${isLateNight ? 'text-rose-400' : 'text-stone-100'}`}>
                  {formatGameClock(timeMinutes)}
                </div>
                <span aria-hidden="true" className="text-stone-600">|</span>
                <div className="flex items-center gap-1.5 font-mono-num font-bold text-amber-400">
                  <Coins className="w-4 h-4" />
                  <span>{gold.toLocaleString('id-ID')} EG</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <button
                onClick={onPause}
                title="Jeda"
                className="w-10 h-10 rounded-xl bg-stone-900/95 border border-stone-700/80 hover:border-amber-400 text-stone-200 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
              <button
                onClick={onToggleMute}
                title={muted ? 'Nyalakan Suara' : 'Matikan Suara'}
                className="w-10 h-10 rounded-xl bg-stone-900/95 border border-stone-700/80 hover:border-amber-400 text-stone-200 flex items-center justify-center transition-colors cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Camera Zoom Controls (0.5x, 0.75x, 1x, 1.5x, 2x) */}
          <div className="bg-stone-900/95 border border-stone-700/80 rounded-xl p-1 shadow-lg flex items-center gap-1">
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
                  title={
                    preset > 1
                      ? `Zoom In ${preset}×`
                      : preset < 1
                      ? `Zoom Out ${preset}×`
                      : 'Zoom Normal 1×'
                  }
                  className={`px-2 h-7 rounded-lg font-mono-num text-[11px] font-bold transition-colors cursor-pointer ${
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
      )}

      {/* Bottom-Center Toast */}
      {!hudHidden && toastMessage && (
        <div className="pointer-events-none fixed bottom-20 sm:bottom-5 left-1/2 -translate-x-1/2 z-20 bg-stone-900/95 border border-amber-500/60 text-amber-100 text-xs sm:text-sm font-medium px-4 py-2 rounded-lg shadow-lg max-w-[90vw] text-center">
          {toastMessage}
        </div>
      )}

      {/* Bottom-Left: Peta above Hide / Show HUD Toggle */}
      <div className="fixed bottom-3 left-3 sm:bottom-4 sm:left-4 z-20 pointer-events-auto flex flex-col items-start gap-2">
        {!hudHidden && (
          <button
            type="button"
            onClick={onOpenMap}
            title="Buka Peta Dunia (M)"
            className="h-10 px-3.5 rounded-xl bg-stone-900/95 hover:border-amber-400 border border-stone-700/80 text-stone-100 shadow-lg flex items-center gap-2 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <MapIcon className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Peta</span>
          </button>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleHudHidden}
            aria-pressed={hudHidden}
            title={
              hudHidden
                ? 'Tampilkan kembali semua HUD (H)'
                : 'Sembunyikan HUD kecuali Status Player & Tools (H)'
            }
            className={`h-10 px-3.5 rounded-xl border shadow-lg flex items-center gap-2 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              hudHidden
                ? 'bg-stone-900/95 hover:bg-stone-800 border-amber-400/80 text-amber-200'
                : 'bg-stone-900/95 hover:border-amber-400 border-stone-700/80 text-stone-100'
            }`}
          >
            {hudHidden ? (
              <Eye className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <EyeOff className="w-4 h-4 text-stone-300 shrink-0" />
            )}
            <span>{hudHidden ? 'Show' : 'Hide'}</span>
          </button>

          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Keluar dari Layar Penuh' : 'Masuk ke Layar Penuh'}
              className="h-10 px-3.5 rounded-xl bg-stone-900/95 hover:border-amber-400 border border-stone-700/80 text-stone-100 shadow-lg flex items-center gap-2 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize className="w-4 h-4 text-amber-400 shrink-0" />
              ) : (
                <Maximize className="w-4 h-4 text-stone-300 shrink-0" />
              )}
              <span>{isFullscreen ? 'Layar Biasa' : 'Layar Penuh'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom-Right: Time Speed + Play Otomatis Menu */}
      {!hudHidden && (
        <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 pointer-events-auto flex flex-wrap items-center justify-end gap-2">
          <div
            className="bg-stone-900/95 border border-stone-700/80 rounded-xl p-1 shadow-lg flex items-center gap-1"
            role="group"
            aria-label="Percepat Waktu"
          >
            <div
              title="Percepat Waktu"
              className="flex items-center gap-1 px-1.5 text-[11px] font-semibold text-stone-300"
            >
              <FastForward className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden sm:inline">Waktu</span>
            </div>
            {TIME_SPEED_OPTIONS.map((spd) => {
              const active = timeSpeed === spd;
              return (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onChangeTimeSpeed(spd)}
                  title={spd === 1 ? 'Kecepatan Normal 1×' : `Percepat Waktu ${spd}×`}
                  className={`px-2.5 h-8 rounded-lg font-mono-num text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-500 text-stone-950 shadow-sm'
                      : 'bg-stone-800/85 hover:bg-stone-700 text-stone-300'
                  }`}
                >
                  {spd}×
                </button>
              );
            })}
          </div>

          {/* Play Otomatis (Bot AI) Toggle */}
          <button
            type="button"
            onClick={onToggleAutoPlay}
            title={autoPlay ? 'Matikan Play Otomatis' : 'Aktifkan Play Otomatis (Bot AI)'}
            className={`h-10 px-3.5 rounded-xl border shadow-lg flex items-center gap-2 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              autoPlay
                ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-300 text-stone-950'
                : 'bg-stone-900/95 hover:border-amber-400 border-stone-700/80 text-stone-100'
            }`}
          >
            <Bot className="w-4 h-4 shrink-0" />
            <span>{autoPlay ? 'Play Otomatis: ON' : 'Play Otomatis'}</span>
          </button>
        </div>
      )}
    </>
  );
};
