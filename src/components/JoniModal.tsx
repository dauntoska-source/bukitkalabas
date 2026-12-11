import React, { useState } from 'react';
import { BookOpen, CalendarClock, Home, MapPin, UserCheck, X } from 'lucide-react';
import { JONI_PORTRAIT_URL } from '../data/npcDialogues';
import { BU_NURWATI_SPRITE_URL } from '../engine/buNurwatiRenderer';
import { RUMAH_JONI_IMAGE_URL } from '../utils/spriteLoader';
import { NpcRelationBadge } from './NpcRelationBadge';

interface JoniModalProps {
  playerName?: string;
  farmName?: string;
  locationLabel: string;
  relationshipLevel?: number;
  buNurwatiRelationshipLevel?: number;
  onOpenEncyclopedia: () => void;
  onClose: () => void;
}

export const JoniModal: React.FC<JoniModalProps> = ({
  playerName = 'Petani',
  farmName = 'Kebun Kita',
  locationLabel,
  relationshipLevel = 1,
  buNurwatiRelationshipLevel = 1,
  onOpenEncyclopedia,
  onClose,
}) => {
  const [houseImgFailed, setHouseImgFailed] = useState(false);
  const [nurwatiFailed, setNurwatiFailed] = useState(false);

  return (
    <div
      className="fixed inset-0 z-40 bg-stone-950/80 flex items-center justify-center p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Info Rumah Bu Nurwati & Joni"
    >
      <div className="animate-modal-pop w-full max-w-2xl max-h-[90vh] bg-stone-900 border border-stone-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-stone-950 border-b border-stone-800">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-teal-950 to-stone-900 border border-teal-500/45 overflow-hidden shrink-0 flex items-center justify-center">
              <img
                src={JONI_PORTRAIT_URL}
                alt="Joni"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="font-display text-base sm:text-lg font-bold text-stone-100 leading-tight truncate">
                  Rumah Bu Nurwati &amp; Joni
                </h2>
                <NpcRelationBadge level={relationshipLevel} showLabel={false} size="sm" />
              </div>
              <p className="text-xs text-stone-400 flex items-center gap-1.5 truncate mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                <span className="truncate">{locationLabel}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Exterior Showcase Card */}
          <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 flex flex-col sm:flex-row items-center gap-4">
            <div className="w-full sm:w-44 h-36 rounded-lg bg-stone-900 border border-stone-800 overflow-hidden shrink-0 flex items-center justify-center">
              {houseImgFailed ? (
                <Home className="w-10 h-10 text-teal-400" />
              ) : (
                <img
                  src={RUMAH_JONI_IMAGE_URL}
                  alt="Rumah Bu Nurwati dan Joni"
                  onError={() => setHouseImgFailed(true)}
                  className="w-full h-full object-contain p-1.5"
                />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="text-xs font-semibold text-teal-300">
                Kediaman Keluarga · Area 1B Pra-Tikungan
              </div>
              <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">
                Hunian bata ekspos dan plester abu beratap genteng terakota milik{' '}
                <strong className="text-stone-100">Bu Nurwati</strong> dan putranya{' '}
                <strong className="text-stone-100">Joni</strong>. Berdiri di sisi timur jalan tepat sebelum tikungan barat Area 1B untuk menyambut hangat kunjungan dari{' '}
                <span className="text-amber-300 font-medium">{farmName}</span>.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                <div className="bg-stone-900 border border-stone-800 rounded-lg px-2.5 py-1.5">
                  <div className="text-[11px] text-stone-400">Skala Bangunan</div>
                  <div className="font-semibold text-stone-100 tabular-nums">1,25× Rumah Pemain</div>
                </div>
                <div className="bg-stone-900 border border-stone-800 rounded-lg px-2.5 py-1.5">
                  <div className="text-[11px] text-stone-400">Penghuni Tetap</div>
                  <div className="font-semibold text-stone-100">Bu Nurwati &amp; Joni</div>
                </div>
              </div>
            </div>
          </div>

          {/* Family Connection Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-stone-950/80 border border-stone-800 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-teal-300">
                  <Home className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>Joni (Mahasiswa &amp; Peneliti)</span>
                </div>
                <NpcRelationBadge level={relationshipLevel} size="sm" />
              </div>
              <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                Mahasiswa semester akhir ahli teknologi dan pemrograman, penerima beasiswa penuh PT TMD berkat dedikasi ibunya. Mengembangkan node sensor telemetri di Bukit Kalabas, {playerName}.
              </p>
            </div>

            <div className="bg-stone-950/80 border border-stone-800 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-rose-300">
                  <UserCheck className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>Bu Nurwati (Ibu)</span>
                </div>
                <NpcRelationBadge level={buNurwatiRelationshipLevel} size="sm" />
              </div>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-b from-rose-100 to-stone-200 border border-rose-400/40 overflow-hidden shrink-0 flex items-center justify-center">
                  {nurwatiFailed ? (
                    <UserCheck className="w-4 h-4 text-rose-700" />
                  ) : (
                    <img
                      src={BU_NURWATI_SPRITE_URL}
                      alt="Bu Nurwati"
                      referrerPolicy="no-referrer"
                      onError={() => setNurwatiFailed(true)}
                      className="w-full h-full object-cover object-top"
                    />
                  )}
                </div>
                <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                  Bertugas sebagai Admin Umum PT TMD pukul{' '}
                  <span className="tabular-nums text-stone-100 font-medium">06.00–12.00</span> &amp;{' '}
                  <span className="tabular-nums text-stone-100 font-medium">15.00–18.00</span>, lalu pulang ke rumah Area 1B pukul <span className="tabular-nums text-stone-100 font-medium">18.00</span>.
                </p>
              </div>
            </div>
          </div>

          {/* Home Schedule Summary */}
          <div className="bg-stone-950/60 border border-stone-800 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs text-stone-300">
            <CalendarClock className="w-4 h-4 text-teal-400 shrink-0" />
            <span className="tabular-nums leading-relaxed">
              Jadwal Joni: 10.00–16.00 Riset Luar Ruangan di Bukit Kalabas (Area 1C) · 16.00–10.00 Pulang &amp; Istirahat di Rumah Area 1B bersama Bu Nurwati.
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-stone-950 border-t border-stone-800 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onOpenEncyclopedia}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-stone-950 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Buka Ensiklopedia</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
