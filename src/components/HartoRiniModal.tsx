import React, { useState } from 'react';
import { Building2, Clock, Heart, Landmark, MapPin, UserCheck, Users, X } from 'lucide-react';
import { BU_RINI_SPRITE_URL, PAK_HARTO_SPRITE_URL } from '../engine/hartoRiniRenderer';
import { NpcRelationBadge } from './NpcRelationBadge';

interface HartoRiniModalProps {
  playerName?: string;
  farmName?: string;
  locationLabel: string;
  villageReport: string;
  vidiaStory: string;
  scheduleSummary: string;
  greeting: string;
  activeOnPatrol: boolean;
  relationshipLevel?: number;
  onClose: () => void;
}

export const HartoRiniModal: React.FC<HartoRiniModalProps> = ({
  playerName = 'Petani',
  farmName = 'Kebun Nusantara',
  locationLabel,
  villageReport,
  vidiaStory,
  scheduleSummary,
  greeting,
  activeOnPatrol,
  relationshipLevel = 1,
  onClose,
}) => {
  const [hartoFailed, setHartoFailed] = useState(false);
  const [riniFailed, setRiniFailed] = useState(false);

  return (
    <div
      className="fixed inset-0 z-40 bg-stone-950/80 flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop w-full max-w-2xl max-h-[90vh] bg-stone-900 border border-stone-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Dual Portraits */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-stone-950 border-b border-stone-800">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-amber-200/20 to-stone-900 border border-amber-400/45 overflow-hidden flex items-center justify-center">
                {!hartoFailed ? (
                  <img
                    src={PAK_HARTO_SPRITE_URL}
                    alt="Pak Harto"
                    referrerPolicy="no-referrer"
                    onError={() => setHartoFailed(true)}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <Landmark className="w-6 h-6 text-amber-300" />
                )}
              </div>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-rose-300/20 to-stone-900 border border-rose-400/45 overflow-hidden flex items-center justify-center">
                {!riniFailed ? (
                  <img
                    src={BU_RINI_SPRITE_URL}
                    alt="Bu Rini"
                    referrerPolicy="no-referrer"
                    onError={() => setRiniFailed(true)}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <Users className="w-6 h-6 text-rose-300" />
                )}
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="font-display text-base sm:text-lg font-bold text-stone-100 leading-tight truncate">
                  Pak Harto &amp; Bu Rini · Kepala Desa &amp; Orang Tua Vidia
                </h2>
                <NpcRelationBadge level={relationshipLevel} showLabel={false} size="sm" />
              </div>
              <p className="text-xs text-stone-400 flex items-center gap-1.5 truncate mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate">{locationLabel}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 flex items-center justify-center transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Couple Contextual Greeting */}
          <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <UserCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Sapaan Pak Harto &amp; Bu Rini untuk {playerName} ({farmName})
              </span>
            </div>
            <p className="text-sm text-stone-200 leading-relaxed">{greeting}</p>
          </div>

          {/* Village Report & Vidia Parents Story */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-stone-950/90 border border-stone-800 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <Building2 className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  {activeOnPatrol ? 'Tinjauan Keliling Area 1A' : 'Kabar Balai Desa Hari Ini'}
                </span>
              </div>
              <p className="text-xs text-stone-300 leading-relaxed">{villageReport}</p>
            </div>

            <div className="bg-stone-950/90 border border-stone-800 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-300">
                <Heart className="w-4 h-4 text-rose-400 shrink-0" />
                <span>Keluarga Kepala Desa &amp; Vidia</span>
              </div>
              <p className="text-xs text-stone-300 leading-relaxed">{vidiaStory}</p>
            </div>
          </div>

          {/* Patrol Schedule Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-stone-950/80 border border-stone-800 rounded-xl p-3.5 space-y-1">
              <div className="text-[11px] font-semibold text-amber-300/90 tabular-nums">
                05.00 – 07.00 · Keliling Pagi Bersama
              </div>
              <div className="text-sm font-bold text-stone-100">Sapa Warga &amp; Cek Alun-Alun</div>
              <p className="text-xs text-stone-300 leading-relaxed">
                Menyusuri sudut Alun-Alun, gerbang barat, Swalayan, hingga jembatan sungai timur sebelum masuk Balai Desa.
              </p>
            </div>
            <div className="bg-stone-950/80 border border-stone-800 rounded-xl p-3.5 space-y-1">
              <div className="text-[11px] font-semibold text-rose-300/90 tabular-nums">
                15.00 – 16.00 · Keliling Sore Bersama
              </div>
              <div className="text-sm font-bold text-stone-100">Pantau Sore &amp; Tengok Vidia</div>
              <p className="text-xs text-stone-300 leading-relaxed">
                Berjalan berdua mengitari Area 1A hingga depan Swalayan tempat Vidia berjualan pukul 16.00, lalu kembali ke Balai Desa.
              </p>
            </div>
          </div>

          {/* Daily Schedule Summary Footer */}
          <div className="bg-stone-950/70 border border-stone-800 rounded-xl px-4 py-3 text-xs text-stone-300 flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{scheduleSummary}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
