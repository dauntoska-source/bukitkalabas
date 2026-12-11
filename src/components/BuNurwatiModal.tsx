import React, { useState } from 'react';
import { BookOpen, Building2, CalendarClock, MapPin, UserCheck, X } from 'lucide-react';
import { BU_NURWATI_SPRITE_URL } from '../engine/buNurwatiRenderer';
import { NIDYA_SPRITE_URL } from '../engine/nidyaRenderer';
import { NpcRelationBadge } from './NpcRelationBadge';

interface BuNurwatiModalProps {
  playerName?: string;
  locationLabel: string;
  statusHeadline: string;
  greeting: string;
  relationshipLevel?: number;
  onOpenEncyclopedia: () => void;
  onClose: () => void;
}

export const BuNurwatiModal: React.FC<BuNurwatiModalProps> = ({
  playerName = 'Petani',
  locationLabel,
  statusHeadline,
  greeting,
  relationshipLevel = 1,
  onOpenEncyclopedia,
  onClose,
}) => {
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [nidyaPortraitFailed, setNidyaPortraitFailed] = useState(false);

  return (
    <div
      className="fixed inset-0 z-40 bg-stone-950/80 flex items-center justify-center p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-pop w-full max-w-2xl max-h-[90vh] bg-stone-900 border border-stone-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-stone-950 border-b border-stone-800">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-rose-100 to-stone-200 border border-rose-400/50 overflow-hidden shrink-0 flex items-center justify-center">
              {portraitFailed ? (
                <UserCheck className="w-6 h-6 text-rose-700" />
              ) : (
                <img
                  src={BU_NURWATI_SPRITE_URL}
                  alt="Bu Nurwati"
                  referrerPolicy="no-referrer"
                  onError={() => setPortraitFailed(true)}
                  className="w-full h-full object-cover object-top"
                />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="font-display text-base sm:text-lg font-bold text-stone-100 leading-tight truncate">
                  Bu Nurwati · Admin Umum PT TMD
                </h2>
                <NpcRelationBadge level={relationshipLevel} showLabel={false} size="sm" />
              </div>
              <p className="text-xs text-stone-400 flex items-center gap-1.5 truncate mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span className="truncate">{locationLabel}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-10 h-10 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Contextual Greeting */}
          <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-1.5">
            <div className="text-xs font-semibold text-rose-300">
              {statusHeadline} · Sapaan untuk {playerName}
            </div>
            <p className="text-sm text-stone-200 leading-relaxed">{greeting}</p>
          </div>

          {/* Operational & Assistant Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-stone-950/80 border border-stone-800 rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <Building2 className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Operasional PT TMD</span>
              </div>
              <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                Mengelola administrasi umum serta memantau aset PT TMD di desa: <strong className="text-stone-100">Lab PT TMD (Area 1C)</strong>, <strong className="text-stone-100">Kebun 1D</strong>, halte <strong className="text-stone-100">KBT1/KBT2</strong>, <strong className="text-stone-100">Vending TMD</strong>, hingga arena <strong className="text-stone-100">AVG by TMD</strong>.
              </p>
            </div>

            <div className="bg-stone-950/80 border border-stone-800 rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-violet-300">
                <UserCheck className="w-4 h-4 text-violet-400 shrink-0" />
                <span>Asisten Pribadi Nidya</span>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-b from-violet-100 to-purple-50 border border-violet-400/40 overflow-hidden shrink-0 flex items-center justify-center">
                  {nidyaPortraitFailed ? (
                    <UserCheck className="w-4 h-4 text-violet-700" />
                  ) : (
                    <img
                      src={NIDYA_SPRITE_URL}
                      alt="Nidya"
                      referrerPolicy="no-referrer"
                      onError={() => setNidyaPortraitFailed(true)}
                      className="w-full h-full object-cover object-top"
                    />
                  )}
                </div>
                <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                  Jadwal <strong className="text-stone-100">Nidya</strong> (Musim Labuh+): <span className="tabular-nums text-stone-100 font-medium">16.00</span> di Lab PT TMD Area 1C, lalu <span className="tabular-nums text-stone-100 font-medium">16.30–22.00</span> di Vending &amp; AVG by TMD Area 1A bersama Robot Api.
                </p>
              </div>
            </div>
          </div>

          {/* Daily Patrol Summary */}
          <div className="bg-stone-950/60 border border-stone-800 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs text-stone-300">
            <CalendarClock className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="tabular-nums leading-relaxed">
              Jadwal Harian Bu Nurwati: 06.00–09.00 Lab PT TMD (1C) · 09.00–12.00 Kebun 1D &amp; Alun-Alun (1A) · 12.00–15.00 Istirahat · 15.00–18.00 Kembali ke Lab PT TMD (1C).
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-stone-950 border-t border-stone-800 flex items-center justify-end gap-3">
          <button
            onClick={onOpenEncyclopedia}
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Buka Ensiklopedia</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
