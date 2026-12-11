import React, { useState } from 'react';
import { Fence, Home, MapPin, Sprout, UserCheck, X } from 'lucide-react';
import { PAK_SENO_SPRITE_URL } from '../engine/senoRanch';
import { NpcRelationBadge } from './NpcRelationBadge';

interface SenoModalProps {
  playerName?: string;
  farmName?: string;
  locationLabel: string;
  greeting: string;
  relationshipLevel?: number;
  onClose: () => void;
}

const RANCH_LIVESTOCK_CARDS = [
  {
    name: 'Kambing Jawa',
    penLabel: 'Petak Kandang Utara',
    accentClass: 'text-amber-300 border-amber-500/30',
    description:
      'Empat ekor kambing lokal bertanduk kecil dengan bulu cokelat-krim yang aktif bergerak lincah di petak utara.',
  },
  {
    name: 'Kambing Gembel (Domba)',
    penLabel: 'Petak Kandang Tengah',
    accentClass: 'text-stone-200 border-stone-500/40',
    description:
      'Empat ekor domba berbulu wol tebal hangat dan berwajah gelap yang tenang merumput di petak tengah.',
  },
  {
    name: 'Sapi Lokal (Sapiloka)',
    penLabel: 'Petak Kandang Selatan',
    accentClass: 'text-orange-300 border-orange-500/35',
    description:
      'Tiga ekor sapi lokal kekar berkelir cokelat kemerahan yang beristirahat dan mengunyah jerami di petak selatan.',
  },
];

export const SenoModal: React.FC<SenoModalProps> = ({
  playerName = 'Petani',
  farmName = 'Kebun Nusantara',
  locationLabel,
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
            <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-amber-200/20 to-amber-900/30 border border-amber-500/45 overflow-hidden shrink-0 flex items-center justify-center">
              {!portraitFailed ? (
                <img
                  src={PAK_SENO_SPRITE_URL}
                  alt="Pak Seno"
                  referrerPolicy="no-referrer"
                  onError={() => setPortraitFailed(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <Home className="w-6 h-6 text-amber-300" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="font-display text-base sm:text-lg font-bold text-stone-100 leading-tight truncate">
                  Pak Seno · Peternak Ternak Seno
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
            className="w-9 h-9 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Pak Seno Greeting */}
          <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <UserCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Obrolan Pak Seno untuk {playerName} ({farmName})
              </span>
            </div>
            <p className="text-sm text-stone-200 leading-relaxed">{greeting}</p>
          </div>

          {/* 3-Paddock Kandang Info */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-300">
              <Fence className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Kandang Memanjang di Sebelah Kiri Rumah (3 Sekat Terpisah)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {RANCH_LIVESTOCK_CARDS.map((card) => (
                <div
                  key={card.name}
                  className={`bg-stone-950/85 border rounded-xl p-3.5 space-y-1.5 ${card.accentClass}`}
                >
                  <div className="text-[11px] font-semibold opacity-80">{card.penLabel}</div>
                  <div className="text-sm font-bold text-stone-100">{card.name}</div>
                  <p className="text-xs text-stone-300 leading-relaxed">{card.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Meadow Tip */}
          <div className="bg-stone-950/70 border border-stone-800 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs text-stone-300">
            <Sprout className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Petak rumput liar yang lebat di sekeliling kandang dapat dibabat menggunakan{' '}
              <strong className="text-emerald-300">Sabit</strong>, dan hewan di dalam kandang bisa disentuh untuk mendengar suaranya.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
