import React, { useState } from 'react';
import { Anchor, Clock, Fish, Home, MapPin, UserCheck, Waves, X } from 'lucide-react';
import { WAHYU_SPRITE_URL } from '../engine/wahyuRenderer';
import { NpcRelationBadge } from './NpcRelationBadge';

interface WahyuModalProps {
  playerName?: string;
  farmName?: string;
  locationLabel: string;
  scheduleSummary?: string;
  greeting: string;
  relationshipLevel?: number;
  onClose: () => void;
}

const TAMBAK_PONDS = [
  {
    name: 'Kolam Tambak Ikan',
    zoneLabel: 'Kolam Tanggul Barat',
    accentClass: 'text-sky-300 border-sky-500/35',
    description:
      'Dilengkapi kincir kayu pengaduk air dan pintu air tanggul untuk menjaga pasokan oksigen tetap stabil.',
  },
  {
    name: 'Kolam Tambak Udang',
    zoneLabel: 'Kolam Timur Atas',
    accentClass: 'text-teal-300 border-teal-500/35',
    description:
      'Dipasangi pancang bambu jaring udang tepat di sisi sungai saluran tawar agar salinitasnya selalu terjaga.',
  },
  {
    name: 'Kolam Tambak Lobster',
    zoneLabel: 'Kolam Timur Bawah',
    accentClass: 'text-amber-300 border-amber-500/35',
    description:
      'Dilengkapi deretan bubu anyaman dan selasar air yang menyambung hingga dermaga kecil tepi laut.',
  },
];

export const WahyuModal: React.FC<WahyuModalProps> = ({
  playerName = 'Petani',
  farmName = 'Kebun Nusantara',
  locationLabel,
  scheduleSummary = 'Jadwal Harian (06.00–18.00): 06.00 Patroli Tambak · 09.00 Pantai & Dermaga · 12.00 Tambak (atau Hutan Timur tiap 3 hari sekali) · 16.00 Beres-Beres Rumah · 18.00 Istirahat di Dalam Rumah.',
  greeting,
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
            <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-sky-200/20 to-teal-900/35 border border-sky-400/45 overflow-hidden shrink-0 flex items-center justify-center">
              {!portraitFailed ? (
                <img
                  src={WAHYU_SPRITE_URL}
                  alt="Pak Wahyu"
                  referrerPolicy="no-referrer"
                  onError={() => setPortraitFailed(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <Home className="w-6 h-6 text-sky-300" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="font-display text-base sm:text-lg font-bold text-stone-100 leading-tight truncate">
                  Pak Wahyu · Pemilik Tambak Mina Jaya
                </h2>
                <NpcRelationBadge level={relationshipLevel} showLabel={false} size="sm" />
              </div>
              <p className="text-xs text-stone-400 flex items-center gap-1.5 truncate mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="truncate">{locationLabel}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Pak Wahyu Contextual Greeting */}
          <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
              <UserCheck className="w-4 h-4 text-sky-400 shrink-0" />
              <span>
                Sapaan Pak Wahyu untuk {playerName} ({farmName})
              </span>
            </div>
            <p className="text-sm text-stone-200 leading-relaxed">{greeting}</p>
          </div>

          {/* 3 Pond Sections */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-300">
              <Fish className="w-4 h-4 text-teal-400 shrink-0" />
              <span>Kawasan Budidaya Tambak Mina Jaya</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {TAMBAK_PONDS.map((pond) => (
                <div
                  key={pond.name}
                  className={`bg-stone-950/85 border rounded-xl p-3.5 space-y-1.5 ${pond.accentClass}`}
                >
                  <div className="text-[11px] font-semibold opacity-80">{pond.zoneLabel}</div>
                  <div className="text-sm font-bold text-stone-100">{pond.name}</div>
                  <p className="text-xs text-stone-300 leading-relaxed">{pond.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Daily Schedule & Pier Note */}
          <div className="bg-stone-950/70 border border-stone-800 rounded-xl px-4 py-3 space-y-2 text-xs text-stone-300">
            <div className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <span>{scheduleSummary}</span>
            </div>
            <div className="flex items-start gap-2.5 text-stone-400">
              <div className="flex items-center gap-1.5 text-teal-400 shrink-0 mt-0.5">
                <Waves className="w-4 h-4" />
                <Anchor className="w-4 h-4" />
              </div>
              <span>
                Rumah Tambak Mina Jaya berdiri tepat di sisi kanan sungai saluran air tawar dan terhubung dengan dermaga kayu kecil di selatan tanggul.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
