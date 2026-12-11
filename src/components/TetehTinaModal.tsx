import React, { useState } from 'react';
import { Clock, Coffee, HeartHandshake, MapPin, Store, UserCheck, X } from 'lucide-react';
import { TETEH_TINA_SPRITE_URL } from '../engine/tetehTinaRenderer';
import { NpcRelationBadge } from './NpcRelationBadge';

interface TetehTinaModalProps {
  playerName?: string;
  farmName?: string;
  locationLabel: string;
  surveyNote: string;
  familyStory: string;
  scheduleSummary: string;
  greeting: string;
  activeOnSurvey: boolean;
  relationshipLevel?: number;
  onClose: () => void;
}

const CAFE_SURVEY_POINTS = [
  {
    zone: 'Sisi Kiri Alun-Alun',
    spot: 'Persimpangan Barat & Lahan Teduh',
    note: 'Mudah terlihat warga dari arah gerbang barat dengan ruang teduh untuk meja santai luar ruang.',
  },
  {
    zone: 'Pelataran Bawah Alun-Alun',
    spot: 'Teras Selatan Alun-Alun',
    note: 'Jalur paling hangat oleh arus petani dan pengunjung dari Kebun Kita serta area selatan.',
  },
  {
    zone: 'Taman Selatan Bawah',
    spot: 'Tepi Jalan Selatan',
    note: 'Tenang di sore hari, cocok untuk konsep kafe kopi rumahan bersama hasil panen segar.',
  },
];

export const TetehTinaModal: React.FC<TetehTinaModalProps> = ({
  playerName = 'Petani',
  farmName = 'Kebun Nusantara',
  locationLabel,
  surveyNote,
  familyStory,
  scheduleSummary,
  greeting,
  activeOnSurvey,
  relationshipLevel = 1,
  onClose,
}) => {
  const [portraitFailed, setPortraitFailed] = useState(false);

  return (
    <div
      className="fixed inset-0 z-40 bg-stone-950/80 flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop w-full max-w-2xl max-h-[90vh] bg-stone-900 border border-stone-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-stone-950 border-b border-stone-800">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-amber-300/20 to-stone-900 border border-amber-400/45 overflow-hidden shrink-0 flex items-center justify-center">
              {!portraitFailed ? (
                <img
                  src={TETEH_TINA_SPRITE_URL}
                  alt="Teteh Tina"
                  referrerPolicy="no-referrer"
                  onError={() => setPortraitFailed(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <Coffee className="w-6 h-6 text-amber-300" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="font-display text-base sm:text-lg font-bold text-stone-100 leading-tight truncate">
                  Teteh Tina · Pemilik Kafe Bawah Alun-Alun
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
          {/* Contextual Greeting */}
          <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <UserCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Sapaan Teteh Tina untuk {playerName} ({farmName})
              </span>
            </div>
            <p className="text-sm text-stone-200 leading-relaxed">{greeting}</p>
          </div>

          {/* Family Story & Current Cafe Survey Note */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-stone-950/90 border border-stone-800 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <HeartHandshake className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Kisah Keluarga Teteh Tina</span>
              </div>
              <p className="text-xs text-stone-300 leading-relaxed">{familyStory}</p>
            </div>

            <div className="bg-stone-950/90 border border-stone-800 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <Store className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  {activeOnSurvey ? 'Catatan Survei Lokasi Kafe' : 'Rangkuman Survei Hari Ini'}
                </span>
              </div>
              <p className="text-xs text-stone-300 leading-relaxed">{surveyNote}</p>
            </div>
          </div>

          {/* 3 Survey Candidate Spots on Left & Bottom of Alun-Alun */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-300">
              <Coffee className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Titik Pantauan Sewa di Kiri &amp; Bawah Alun-Alun</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {CAFE_SURVEY_POINTS.map((item) => (
                <div
                  key={item.zone}
                  className="bg-stone-950/85 border border-stone-800 rounded-xl p-3.5 space-y-1.5"
                >
                  <div className="text-[11px] font-semibold text-amber-300/90">{item.zone}</div>
                  <div className="text-sm font-bold text-stone-100">{item.spot}</div>
                  <p className="text-xs text-stone-300 leading-relaxed">{item.note}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Daily Schedule Footer */}
          <div className="bg-stone-950/70 border border-stone-800 rounded-xl px-4 py-3 text-xs text-stone-300 flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{scheduleSummary}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
