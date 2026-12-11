import React, { useState } from 'react';
import { Clock, MapPin, Shield, ShieldCheck, UserCheck, X } from 'lucide-react';
import { BANG_DWI_SPRITE_URL } from '../engine/bangDwiRenderer';
import { NpcRelationBadge } from './NpcRelationBadge';

interface BangDwiModalProps {
  playerName?: string;
  farmName?: string;
  locationLabel: string;
  scheduleSummary: string;
  securityReport: string;
  greeting: string;
  activeOnPatrol: boolean;
  relationshipLevel?: number;
  onClose: () => void;
}

const PATROL_SECTORS = [
  {
    window: '18.00 – 19.15',
    sector: 'Pos 4B & Lembah Barat',
    detail: 'Apel berangkat dari Pos Jaga Area 4B, menyisir lembah Area 4A, lalu naik ke gerbang barat Alun-Alun.',
  },
  {
    window: '19.15 – 23.45',
    sector: 'Bukit Kalabas & Seluruh Area',
    detail: 'Pengamanan penuh Bukit Kalabas (Area 1C), perbukitan utara, Kebun Kita, Pantai Area 3A, Hutan, hingga Area 3B.',
  },
  {
    window: '00.00 – 01.00',
    sector: 'Alun-Alun Desa (Area 1A)',
    detail: 'Siaga penuh di pusat Alun-Alun menjaga Balai Desa, Swalayan, serta persimpangan utama tengah malam.',
  },
  {
    window: '01.00 – 06.00',
    sector: 'Dini Hari & Pulang ke 4B',
    detail: 'Patroli ulang Bukit Kalabas dan Hutan Timur sebelum kembali ke Pos Jaga Area 4B tepat pukul 06.00.',
  },
];

export const BangDwiModal: React.FC<BangDwiModalProps> = ({
  playerName = 'Petani',
  farmName = 'Kebun Nusantara',
  locationLabel,
  scheduleSummary,
  securityReport,
  greeting,
  activeOnPatrol,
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
            <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-lime-900/40 to-emerald-950/60 border border-lime-500/45 overflow-hidden shrink-0 flex items-center justify-center">
              {!portraitFailed ? (
                <img
                  src={BANG_DWI_SPRITE_URL}
                  alt="Bang Dwi"
                  referrerPolicy="no-referrer"
                  onError={() => setPortraitFailed(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <Shield className="w-6 h-6 text-lime-400" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="font-display text-base sm:text-lg font-bold text-stone-100 leading-tight truncate">
                  Bang Dwi · Penjaga Malam Bukit Kalabas
                </h2>
                <NpcRelationBadge level={relationshipLevel} showLabel={false} size="sm" />
              </div>
              <p className="text-xs text-stone-400 flex items-center gap-1.5 truncate mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-lime-400 shrink-0" />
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
          {/* Greeting */}
          <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-lime-300">
              <UserCheck className="w-4 h-4 text-lime-400 shrink-0" />
              <span>
                Laporan Bang Dwi untuk {playerName} ({farmName})
              </span>
            </div>
            <p className="text-sm text-stone-200 leading-relaxed">{greeting}</p>
          </div>

          {/* Security Report */}
          <div className="bg-stone-950/85 border border-emerald-500/35 rounded-xl p-3.5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                {activeOnPatrol ? 'Status Keamanan Lapangan · Siaga Malam' : 'Status Piket · Pos Jaga Area 4B'}
              </span>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">{securityReport}</p>
          </div>

          {/* Patrol Schedule Sectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PATROL_SECTORS.map((item) => (
              <div
                key={item.window}
                className="bg-stone-950/80 border border-stone-800 rounded-xl p-3.5 space-y-1"
              >
                <div className="text-[11px] font-mono-num font-semibold text-lime-300">
                  {item.window}
                </div>
                <div className="text-sm font-bold text-stone-100">{item.sector}</div>
                <p className="text-xs text-stone-300 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>

          {/* Full Schedule Note */}
          <div className="bg-stone-950/70 border border-stone-800 rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-stone-300">
            <Clock className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
            <span>{scheduleSummary}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
