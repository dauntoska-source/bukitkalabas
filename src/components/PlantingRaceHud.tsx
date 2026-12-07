import React, { useState } from 'react';
import {
  Bot,
  Flag,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ArcadeMatchSnapshot,
  RacePlotActionType,
} from '../types/arcade';
import { ZOOM_PRESETS } from './HUD';

export type RaceToolSelection = 'AUTO' | RacePlotActionType;

interface PlantingRaceHudProps {
  snapshot: ArcadeMatchSnapshot;
  localUid: string;
  selectedTool: RaceToolSelection;
  onSelectTool: (tool: RaceToolSelection) => void;
  onTriggerNearestAction: () => void;
  onForfeit: () => void;
  zoom: number;
  onChangeZoom: (nextZoom: number) => void;
  autoPlay: boolean;
  onToggleAutoPlay: () => void;
}

function formatTimer(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

const RACE_TOOL_BUTTONS: { id: RaceToolSelection; label: string; icon: string; desc: string }[] = [
  { id: 'AUTO', label: 'Otomatis', icon: '⚡', desc: 'Aksi cerdas otomatis sesuai kondisi petak' },
  { id: 'TILL', label: 'Cangkul', icon: '⛏️', desc: 'Buka lahan petak kosong' },
  { id: 'PLANT', label: 'Tanam', icon: '🌱', desc: 'Tanam bibit sayur cepat' },
  { id: 'WATER', label: 'Siram', icon: '💧', desc: 'Siram air ke bibit' },
  { id: 'FERTILIZE', label: 'Pupuk', icon: '✨', desc: 'Percepat tumbuh dengan pupuk' },
  { id: 'HARVEST', label: 'Panen', icon: '🧺', desc: 'Panen tanaman matang (+skor!)' },
];

export const PlantingRaceHud: React.FC<PlantingRaceHudProps> = ({
  snapshot,
  localUid,
  selectedTool,
  onSelectTool,
  onTriggerNearestAction,
  onForfeit,
  zoom,
  onChangeZoom,
  autoPlay,
  onToggleAutoPlay,
}) => {
  const [confirmForfeit, setConfirmForfeit] = useState(false);

  const racers = snapshot.racers || [];
  const localRacer = racers.find((r) => r.uid === localUid) ?? racers[0];
  const rivalRacer = racers.find((r) => r.uid !== localUid) ?? racers[1];

  const myTeam = localRacer?.team ?? 1;
  const myScore = localRacer?.score ?? 0;
  const rivalScore = rivalRacer?.score ?? 0;
  const myHarvests = localRacer?.harvestCount ?? 0;
  const rivalHarvests = rivalRacer?.harvestCount ?? 0;

  const plots = snapshot.racePlots || [];
  const myPlots = plots.filter((p) => p.team === myTeam);
  const myReadyCount = myPlots.filter((p) => p.stage === 'READY').length;
  const myGrowingCount = myPlots.filter(
    (p) => p.stage === 'PLANTED' || p.stage === 'WATERED' || p.stage === 'GROWING'
  ).length;

  const timeRemainingMs = snapshot.timeRemainingMs;
  const isUrgent = timeRemainingMs <= 10_000;

  const currentZoomIndex = ZOOM_PRESETS.findIndex((z) => Math.abs(z - zoom) < 0.05);

  const handleZoomOut = () => {
    const nextIdx = Math.max(0, (currentZoomIndex === -1 ? 1 : currentZoomIndex) - 1);
    onChangeZoom(ZOOM_PRESETS[nextIdx]);
  };

  const handleZoomIn = () => {
    const nextIdx = Math.min(
      ZOOM_PRESETS.length - 1,
      (currentZoomIndex === -1 ? 1 : currentZoomIndex) + 1
    );
    onChangeZoom(ZOOM_PRESETS[nextIdx]);
  };

  return (
    <div className="fixed inset-0 pointer-events-none z-40 flex flex-col justify-between p-2.5 sm:p-4 select-none">
      {/* Top Banner: Race Scoreboard */}
      <div className="w-full max-w-4xl mx-auto flex flex-col items-center gap-1.5">
        <div className="w-full pointer-events-auto rounded-2xl bg-stone-950/90 border border-amber-500/40 shadow-2xl backdrop-blur-md p-3 sm:p-4 flex items-center justify-between gap-3">
          {/* My Team Column */}
          <div className="flex-1 min-w-0">
            <div className="text-xs sm:text-sm font-bold text-emerald-300 truncate">
              {localRacer ? localRacer.playerName : 'Kamu'} · Tim {myTeam}
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black tabular-nums text-emerald-400">
                {myScore}
              </span>
              <span className="text-[11px] text-stone-400 font-semibold uppercase tracking-wider">
                Poin · {myHarvests} Panen
              </span>
            </div>
            <div className="text-[11px] text-stone-300 flex items-center gap-2 mt-0.5 tabular-nums">
              <span>Siap Panen: <strong className="text-amber-300">{myReadyCount}</strong></span>
              <span>· Tumbuh: {myGrowingCount}</span>
              <span>· 40 Petak</span>
            </div>
          </div>

          {/* Central Timer */}
          <div className="shrink-0 flex flex-col items-center px-3 py-1">
            <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300/80">
              Lomba Menanam 4x10
            </div>
            <div
              className={`text-2xl sm:text-4xl font-black tabular-nums tracking-wider ${
                isUrgent ? 'text-rose-400' : 'text-stone-100'
              }`}
            >
              {snapshot.status === 'COUNTDOWN'
                ? `Mulai ${Math.max(1, snapshot.countdownSec)}...`
                : formatTimer(timeRemainingMs)}
            </div>
            <div className="text-[10px] text-stone-400 font-medium mt-0.5 tabular-nums">
              Taruhan {snapshot.stakeTier.toLocaleString('id-ID')} EG
            </div>
          </div>

          {/* Rival Team Column */}
          <div className="flex-1 min-w-0 text-right">
            <div className="text-xs sm:text-sm font-bold text-rose-300 truncate">
              {rivalRacer ? rivalRacer.playerName : 'Lawan'} · Tim {myTeam === 1 ? 2 : 1}
            </div>
            <div className="mt-1 flex items-baseline justify-end gap-2">
              <span className="text-[11px] text-stone-400 font-semibold uppercase tracking-wider">
                {rivalHarvests} Panen · Poin
              </span>
              <span className="text-2xl sm:text-3xl font-black tabular-nums text-rose-400">
                {rivalScore}
              </span>
            </div>
            <div className="text-[11px] text-stone-400 mt-0.5 tabular-nums">
              {myScore > rivalScore ? (
                <span className="text-emerald-400 font-bold">Unggul +{myScore - rivalScore}</span>
              ) : myScore < rivalScore ? (
                <span className="text-rose-400 font-bold">Tertinggal {rivalScore - myScore}</span>
              ) : (
                <span className="text-amber-300 font-semibold">Skor Seimbang</span>
              )}
            </div>
          </div>
        </div>

        {/* Clean instruction strip without capsule pill */}
        <div className="text-[11px] text-stone-200/90 bg-stone-950/75 px-3 py-1 rounded-lg border border-stone-800/80 shadow">
          Tap atau gerakkan karakter ke petak Tim {myTeam} ({myTeam === 1 ? 'Sisi Kiri' : 'Sisi Kanan'}) untuk bertani 4x10 petak.
        </div>
      </div>

      {/* Middle Floating Utilities: Zoom, AutoPlay & Forfeit */}
      <div className="pointer-events-auto flex items-end justify-between w-full">
        {/* Left Side Controls: Zoom + AutoPlay + Forfeit */}
        <div className="flex flex-col gap-2">
          {/* Zoom controls */}
          <div className="flex flex-col w-fit rounded-xl bg-stone-900/90 border border-stone-700/80 shadow-lg overflow-hidden backdrop-blur-sm">
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={currentZoomIndex === ZOOM_PRESETS.length - 1}
              className="p-2.5 text-stone-300 hover:text-white hover:bg-stone-800 disabled:opacity-40 transition-colors cursor-pointer"
              title="Perbesar Tampilan"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <div className="h-px bg-stone-800" />
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={currentZoomIndex === 0}
              className="p-2.5 text-stone-300 hover:text-white hover:bg-stone-800 disabled:opacity-40 transition-colors cursor-pointer"
              title="Perkecil Tampilan"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
          </div>

          {/* Play Otomatis Toggle */}
          <button
            type="button"
            onClick={onToggleAutoPlay}
            className={`px-3 py-2 rounded-xl border text-xs font-bold shadow-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 backdrop-blur-sm cursor-pointer ${
              autoPlay
                ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-300 text-stone-950'
                : 'bg-stone-900/90 hover:border-amber-400 border-stone-700 text-stone-200'
            }`}
            title={autoPlay ? 'Matikan Play Otomatis' : 'Aktifkan Play Otomatis saat lomba'}
          >
            <Bot className="w-4 h-4 shrink-0" />
            <span>{autoPlay ? 'Otomatis: ON' : 'Play Otomatis'}</span>
          </button>

          {/* Forfeit button */}
          {confirmForfeit ? (
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-rose-950/90 border border-rose-600 shadow-xl backdrop-blur-sm">
              <button
                type="button"
                onClick={onForfeit}
                className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Yakin Menyerah
              </button>
              <button
                type="button"
                onClick={() => setConfirmForfeit(false)}
                className="px-2 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmForfeit(true)}
              className="px-3 py-2 rounded-xl bg-stone-900/90 hover:bg-rose-950/80 border border-stone-700 hover:border-rose-700 text-stone-300 hover:text-rose-200 text-xs font-bold shadow-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 backdrop-blur-sm cursor-pointer"
              title="Menyerah dari Lomba"
            >
              <Flag className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>Menyerah</span>
            </button>
          )}
        </div>

        {/* Big Action Button (Tap nearest plot / action) */}
        <button
          type="button"
          onClick={onTriggerNearestAction}
          className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-amber-600 to-yellow-400 hover:from-amber-500 hover:to-yellow-300 active:scale-95 text-stone-950 font-black shadow-2xl border-2 border-yellow-200 flex flex-col items-center justify-center gap-0.5 transition-transform cursor-pointer"
          title="Tekan untuk Aksi Petak Terdekat"
        >
          <span className="text-xl sm:text-2xl">🌱</span>
          <span className="text-[10px] sm:text-xs tracking-tighter uppercase font-extrabold whitespace-nowrap">
            Aksi Petak
          </span>
        </button>
      </div>

      {/* Bottom Tool Bar */}
      <div className="pointer-events-auto w-full max-w-2xl mx-auto flex flex-col items-center gap-2">
        <div className="w-full flex items-center justify-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 rounded-2xl bg-stone-950/90 border border-stone-700/80 shadow-2xl backdrop-blur-md overflow-x-auto">
          {RACE_TOOL_BUTTONS.map((tool) => {
            const isSelected = selectedTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onSelectTool(tool.id)}
                className={`flex-1 min-w-[56px] sm:min-w-[76px] py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all text-center cursor-pointer whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-amber-500 text-stone-950 font-black shadow-lg scale-105 border border-amber-300'
                    : 'bg-stone-900/90 hover:bg-stone-800 text-stone-300 border border-stone-800'
                }`}
                title={tool.desc}
              >
                <span className="text-base sm:text-lg">{tool.icon}</span>
                <span className="text-[10px] sm:text-xs leading-none">{tool.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
