import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Clock,
  FlaskConical,
  MapPin,
  Shield,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import {
  getCachedMaharaniPortraitUrl,
  getCachedRianaPortraitUrl,
  MAHARANI_SPRITE_URL,
  preloadMaharaniRianaAssets,
  RIANA_SPRITE_URL,
} from '../engine/maharaniRianaRenderer';
import { NpcRelationBadge } from './NpcRelationBadge';

interface MaharaniModalProps {
  playerName?: string;
  farmName?: string;
  locationLabel: string;
  statusHeadline: string;
  researchNote: string;
  scheduleSummary: string;
  greeting: string;
  excursionToday: boolean;
  relationshipLevel?: number;
  onOpenEncyclopedia?: () => void;
  onClose: () => void;
}

interface RianaModalProps {
  playerName?: string;
  farmName?: string;
  locationLabel: string;
  statusHeadline: string;
  securityNote: string;
  scheduleSummary: string;
  greeting: string;
  excursionToday: boolean;
  relationshipLevel?: number;
  onOpenEncyclopedia?: () => void;
  onClose: () => void;
}

const MAHARANI_SCHEDULE_CARDS = [
  {
    window: '06.30 – 09.30',
    sector: 'Taman Rumah Area 2B',
    detail: 'Memeriksa kelembapan vegetasi taman, bunga, rumput hias, dan pohon teduh di depan rumah.',
  },
  {
    window: '09.30 – 12.00',
    sector: 'Survei Tebing & Ngarai Area 2B',
    detail: 'Mengukur sampel mineral batuan tebing dan koordinasi data mikroklimat menuju Lab PT TMD.',
  },
  {
    window: '12.00 – 15.30',
    sector: 'Ekspedisi Area 2A (Tiap 3 Hari) / Pelataran 2B',
    detail: 'Setiap kelipatan 3 hari turun ke Hutan & Sungai Area 2A; hari biasa mengevaluasi data di Area 2B.',
  },
  {
    window: '15.30 – 06.30',
    sector: 'Taman Sore & Istirahat Malam',
    detail: 'Bersantai di halaman taman bunga pukul 15.30–18.00 lalu beristirahat di dalam rumah hingga pagi.',
  },
];

const RIANA_SCHEDULE_CARDS = [
  {
    window: '06.30 – 09.30',
    sector: 'Perimeter Rumah & Jalur KBT1',
    detail: 'Menyisir akses jalan dari gerbang barat Area 2A, halaman rumah, serta sekitar halte KBT1.',
  },
  {
    window: '09.30 – 12.00',
    sector: 'Pengawalan Survei Tebing 2B',
    detail: 'Mendampingi di sisi Maharani CS saat menyurvei lereng tebing batu timur dan celah selatan.',
  },
  {
    window: '12.00 – 15.30',
    sector: 'Kawal Hutan 2A (Tiap 3 Hari) / Patroli 2B',
    detail: 'Mengawal misi lapangan ke Area 2A pada hari kelipatan 3, atau berjaga di poros jalan menuju KBT1.',
  },
  {
    window: '15.30 – 06.30',
    sector: 'Siaga Sore & Jaga Malam Dalam Rumah',
    detail: 'Patroli penutup di taman depan hingga 18.00 sebelum bertugas jaga malam di dalam Rumah Blok Barat.',
  },
];

export const MaharaniModal: React.FC<MaharaniModalProps> = ({
  playerName = 'Petani',
  farmName = 'Kebun Nusantara',
  locationLabel,
  statusHeadline,
  researchNote,
  scheduleSummary,
  greeting,
  excursionToday,
  relationshipLevel = 1,
  onOpenEncyclopedia,
  onClose,
}) => {
  const [portraitUrl, setPortraitUrl] = useState<string | null>(() => getCachedMaharaniPortraitUrl());
  const [portraitFailed, setPortraitFailed] = useState(false);

  useEffect(() => {
    if (!getCachedMaharaniPortraitUrl()) {
      void preloadMaharaniRianaAssets().then(() => {
        const url = getCachedMaharaniPortraitUrl();
        if (url) setPortraitUrl(url);
      });
    }
  }, []);

  return (
    <div
      className="fixed inset-0 z-40 bg-stone-950/80 flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop w-full max-w-2xl max-h-[90vh] bg-stone-900 border border-stone-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-stone-950 border-b border-stone-800">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-sky-900/45 to-slate-950/70 border border-sky-500/45 overflow-hidden shrink-0 flex items-center justify-center">
              {!portraitFailed ? (
                <img
                  src={portraitUrl ?? MAHARANI_SPRITE_URL}
                  alt="Maharani CS"
                  referrerPolicy="no-referrer"
                  onError={() => setPortraitFailed(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <FlaskConical className="w-6 h-6 text-sky-400" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="font-display text-base sm:text-lg font-bold text-stone-100 leading-tight truncate">
                  Maharani CS · Ilmuwan Future Technology Corp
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

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
              <UserCheck className="w-4 h-4 text-sky-400 shrink-0" />
              <span>
                Catatan Maharani CS untuk {playerName} ({farmName})
              </span>
            </div>
            <p className="text-sm text-stone-200 leading-relaxed">{greeting}</p>
          </div>

          <div className="bg-stone-950/85 border border-sky-500/35 rounded-xl p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
                <FlaskConical className="w-4 h-4 text-sky-400 shrink-0" />
                <span>{statusHeadline}</span>
              </div>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-sky-950/70 text-sky-200 border border-sky-500/30">
                {excursionToday ? 'Ekspedisi Area 2A Hari Ini' : 'Riset Kawasan Area 2B'}
              </span>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">{researchNote}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {MAHARANI_SCHEDULE_CARDS.map((item) => (
              <div
                key={item.window}
                className="bg-stone-950/80 border border-stone-800 rounded-xl p-3.5 space-y-1"
              >
                <div className="text-[11px] font-mono-num font-semibold text-sky-300">
                  {item.window}
                </div>
                <div className="text-sm font-bold text-stone-100">{item.sector}</div>
                <p className="text-xs text-stone-300 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="bg-stone-950/70 border border-stone-800 rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-stone-300">
            <Clock className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <span>{scheduleSummary}</span>
          </div>

          {onOpenEncyclopedia && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onOpenEncyclopedia}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-stone-950 font-semibold text-xs sm:text-sm flex items-center gap-2 transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>Lihat di Ensiklopedia Warga</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const RianaModal: React.FC<RianaModalProps> = ({
  playerName = 'Petani',
  farmName = 'Kebun Nusantara',
  locationLabel,
  statusHeadline,
  securityNote,
  scheduleSummary,
  greeting,
  excursionToday,
  relationshipLevel = 1,
  onOpenEncyclopedia,
  onClose,
}) => {
  const [portraitUrl, setPortraitUrl] = useState<string | null>(() => getCachedRianaPortraitUrl());
  const [portraitFailed, setPortraitFailed] = useState(false);

  useEffect(() => {
    if (!getCachedRianaPortraitUrl()) {
      void preloadMaharaniRianaAssets().then(() => {
        const url = getCachedRianaPortraitUrl();
        if (url) setPortraitUrl(url);
      });
    }
  }, []);

  return (
    <div
      className="fixed inset-0 z-40 bg-stone-950/80 flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop w-full max-w-2xl max-h-[90vh] bg-stone-900 border border-stone-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-stone-950 border-b border-stone-800">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-lime-900/45 to-emerald-950/70 border border-lime-500/45 overflow-hidden shrink-0 flex items-center justify-center">
              {!portraitFailed ? (
                <img
                  src={portraitUrl ?? RIANA_SPRITE_URL}
                  alt="Riana GM"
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
                  Riana GM · Tentara Wamil & Pengawal Maharani CS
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

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-lime-300">
              <UserCheck className="w-4 h-4 text-lime-400 shrink-0" />
              <span>
                Laporan Riana GM untuk {playerName} ({farmName})
              </span>
            </div>
            <p className="text-sm text-stone-200 leading-relaxed">{greeting}</p>
          </div>

          <div className="bg-stone-950/85 border border-lime-500/35 rounded-xl p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-semibold text-lime-300">
                <ShieldCheck className="w-4 h-4 text-lime-400 shrink-0" />
                <span>{statusHeadline}</span>
              </div>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-lime-950/70 text-lime-200 border border-lime-500/30">
                {excursionToday ? 'Pengawalan Hutan Area 2A' : 'Siaga Sektor Area 2B'}
              </span>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">{securityNote}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {RIANA_SCHEDULE_CARDS.map((item) => (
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

          <div className="bg-stone-950/70 border border-stone-800 rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-stone-300">
            <Clock className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
            <span>{scheduleSummary}</span>
          </div>

          {onOpenEncyclopedia && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onOpenEncyclopedia}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-lime-500 hover:bg-lime-400 text-stone-950 font-semibold text-xs sm:text-sm flex items-center gap-2 transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>Lihat di Ensiklopedia Warga</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
