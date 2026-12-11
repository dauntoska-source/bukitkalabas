import React from 'react';
import { Building2, Landmark, MapPin, Shield, UserCheck, X } from 'lucide-react';
import { NIDYA_SPRITE_URL, ROBOT_API_SPRITE_URL } from '../engine/nidyaRenderer';
import { NpcRelationBadge } from './NpcRelationBadge';

interface NidyaModalProps {
  playerName?: string;
  locationLabel: string;
  greeting: string;
  relationshipLevel?: number;
  onClose: () => void;
}

export const NidyaModal: React.FC<NidyaModalProps> = ({
  playerName = 'Petani',
  locationLabel,
  greeting,
  relationshipLevel = 1,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-40 bg-stone-950/80 flex items-center justify-center p-3 sm:p-6">
      <div className="animate-modal-pop w-full max-w-2xl max-h-[90vh] bg-stone-900 border border-stone-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-stone-950 border-b border-stone-800">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-violet-100 to-purple-50 border border-purple-400/50 overflow-hidden shrink-0 flex items-center justify-center">
              <img
                src={NIDYA_SPRITE_URL}
                alt="Nidya"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="font-display text-base sm:text-lg font-bold text-stone-100 leading-tight">
                  Nidya · Calon CEO PT TMD
                </h2>
                <NpcRelationBadge level={relationshipLevel} showLabel={false} size="sm" />
              </div>
              <p className="text-xs text-stone-400 flex items-center gap-1.5 truncate mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                <span className="truncate">{locationLabel}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Contextual Greeting */}
          <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-1.5">
            <div className="text-xs font-semibold text-violet-300">
              Sapaan Nidya untuk {playerName}
            </div>
            <p className="text-sm text-stone-200 leading-relaxed">{greeting}</p>
          </div>

          {/* Official Profile & Family Shareholding */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-stone-950/80 border border-stone-800 rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <UserCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Jabatan & Peran</span>
              </div>
              <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                Nidya merupakan <strong className="text-stone-100">calon CEO PT TMD</strong> yang rutin meninjau langsung fasilitas riset Lab PT TMD serta operasional kawasan bisnis di Area 1A pada sore hingga malam hari.
              </p>
            </div>

            <div className="bg-stone-950/80 border border-stone-800 rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <Landmark className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Kepemilikan Saham Keluarga</span>
              </div>
              <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                Keluarganya termasuk pemilik saham <strong className="text-stone-100">PT TMD</strong> melalui <strong className="text-stone-100">CV Agraria Boga Utara</strong>, perusahaan yang didirikan oleh <strong className="text-stone-100">kakeknya</strong>.
              </p>
            </div>
          </div>

          {/* Bodyguard Card */}
          <div className="bg-stone-950/90 border border-red-900/50 rounded-xl p-4 flex items-center gap-4">
            <div className="w-16 h-14 rounded-xl bg-stone-900 border border-red-500/40 overflow-hidden shrink-0 flex items-center justify-center p-1">
              <img
                src={ROBOT_API_SPRITE_URL}
                alt="Robot Api"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-red-300">
                <Shield className="w-4 h-4 text-red-400 shrink-0" />
                <span>Pengawal Pribadi: Robot Api</span>
              </div>
              <p className="text-xs text-stone-300 leading-relaxed">
                Unit pelindung berpelindung berat dengan kokpit ganda dan pendorong plasma ungu yang selalu mengawal di belakang Nidya dari pukul 16.00 hingga 22.00.
              </p>
            </div>
          </div>

          {/* Daily Route Summary */}
          <div className="bg-stone-950/60 border border-stone-800 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs text-stone-400">
            <Building2 className="w-4 h-4 text-violet-400 shrink-0" />
            <span>
              Jadwal Harian (Musim Labuh+): 16.00 Lab PT TMD → 16.30 berjalan ke Vending Machine &amp; Arcade AVG by TMD sampai 22.00.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
