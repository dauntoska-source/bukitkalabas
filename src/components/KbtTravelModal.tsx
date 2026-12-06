import React from 'react';
import { ArrowRight, Coins, MapPin, Navigation, X } from 'lucide-react';
import {
  getKbtStationForScene,
  KBT_STATION_LIST,
  KBT_TRAVEL_COST,
  OutdoorSceneId,
} from '../data/kbtStations';
import { SceneId } from '../types/game';
import { KBT1_IMAGE_URL, KBT2_IMAGE_URL } from '../utils/spriteLoader';

interface KbtTravelModalProps {
  currentScene: SceneId;
  gold: number;
  onSelectDestination: (targetScene: OutdoorSceneId) => void;
  onClose: () => void;
}

export const KbtTravelModal: React.FC<KbtTravelModalProps> = ({
  currentScene,
  gold,
  onSelectDestination,
  onClose,
}) => {
  const activeStation = getKbtStationForScene(currentScene) ?? KBT_STATION_LIST[0];
  const canAfford = gold >= KBT_TRAVEL_COST;
  const activeImageUrl = activeStation.variant === 'KBT2' ? KBT2_IMAGE_URL : KBT1_IMAGE_URL;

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
        aria-labelledby="kbt-dialog-title"
      >
        {/* Terminal Header */}
        <div className="px-4 py-3.5 bg-stone-950/95 border-b border-stone-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-stone-800/90 border border-stone-700/80 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src={activeImageUrl}
                alt={activeStation.boothName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <h2
                id="kbt-dialog-title"
                className="text-sm sm:text-base font-bold text-stone-100 truncate flex items-center gap-2"
              >
                <span>Loket {activeStation.boothName}</span>
              </h2>
              <div className="flex items-center gap-1.5 text-xs text-stone-400 truncate mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                <span className="truncate">{activeStation.areaTitle}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate text-stone-500">{activeStation.areaSubtitle}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="text-right px-3 py-1.5 rounded-xl bg-stone-900 border border-stone-800">
              <div className="text-[10px] text-stone-400 font-medium">Saldo Anda</div>
              <div
                className={`font-mono-num text-xs sm:text-sm font-bold flex items-center justify-end gap-1 ${
                  canAfford ? 'text-amber-400' : 'text-rose-400'
                }`}
              >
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

        {/* Fare & Status Strip */}
        <div className="px-4 py-2.5 bg-stone-950/60 border-b border-stone-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-stone-300 flex items-center gap-1.5">
            <Navigation className="w-3.5 h-3.5 text-violet-400 shrink-0" />
            <span>Pilih area tujuan perjalanan cepat lewat jaringan TMD.</span>
          </div>
          <div className="font-mono-num font-bold text-stone-200">
            Tarif perjalanan:{' '}
            <span className="text-amber-400">{KBT_TRAVEL_COST.toLocaleString('id-ID')} EG</span>
            {!canAfford && (
              <span className="ml-2 text-rose-400 font-semibold">(Saldo tidak mencukupi)</span>
            )}
          </div>
        </div>

        {/* Destinations Grid */}
        <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-[#101614]">
          {KBT_STATION_LIST.map((station) => {
            const isHere = station.scene === currentScene;
            const disabled = isHere || !canAfford;

            return (
              <button
                key={station.scene}
                type="button"
                disabled={disabled}
                onClick={() => onSelectDestination(station.scene)}
                className={`group text-left p-3 rounded-xl border transition-all duration-150 flex items-center justify-between gap-3 ${
                  isHere
                    ? 'bg-emerald-950/35 border-emerald-500/45 cursor-default'
                    : canAfford
                    ? 'bg-stone-900/95 border-stone-700/80 hover:border-violet-400/80 hover:bg-stone-800/90 hover:-translate-y-0.5 cursor-pointer'
                    : 'bg-stone-900/50 border-stone-800 opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-stone-100 truncate group-hover:text-violet-200 transition-colors">
                    {station.areaTitle}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-stone-400 truncate">
                    <span className="text-violet-300 font-medium">{station.boothName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{station.elevationText}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{station.areaSubtitle}</span>
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-1.5 whitespace-nowrap">
                  {isHere ? (
                    <span className="text-xs font-bold text-emerald-300">Lokasi Saat Ini</span>
                  ) : (
                    <>
                      <span
                        className={`font-mono-num text-xs font-bold ${
                          canAfford ? 'text-amber-400' : 'text-rose-400'
                        }`}
                      >
                        {KBT_TRAVEL_COST} EG
                      </span>
                      <ArrowRight
                        className={`w-4 h-4 transition-transform duration-150 ${
                          canAfford
                            ? 'text-violet-400 group-hover:translate-x-0.5'
                            : 'text-stone-600'
                        }`}
                      />
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
