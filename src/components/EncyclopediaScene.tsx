import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Clock,
  Compass,
  Cpu,
  MapPin,
  Package,
  Play,
  Search,
  Sprout,
  Trees,
  Users,
  X,
} from 'lucide-react';
import {
  ENCYCLOPEDIA_ASSETS,
  ENCYCLOPEDIA_CHARACTERS,
  ENCYCLOPEDIA_OTHER_ITEMS,
  ENCYCLOPEDIA_SECTIONS,
  ENCYCLOPEDIA_TMD_ITEMS,
  ENCYCLOPEDIA_WILD_PLANTS,
  PERTANIAN_ENTRIES,
  type DailyScheduleSlot,
  type EncyclopediaAssetEntry,
  type EncyclopediaCharacterEntry,
  type EncyclopediaOtherItemEntry,
  type EncyclopediaPertanianEntry,
  type EncyclopediaSectionId,
  type EncyclopediaTmdItemEntry,
  type EncyclopediaWildPlantEntry,
  type ItemBerburuSubgroup,
  type OtherItemSubgroup,
  type PertanianSubgroup,
  type ScheduleFilterSubgroup,
  type TmdItemSubgroup,
} from '../data/encyclopediaData';
import {
  getPlayerLevel,
  getPlayerLevelSpec,
} from '../data/cropsAndItems';
import {
  getCachedPakWandiPortraitUrl,
  preloadPakWandiAssets,
} from '../engine/pakWandiRenderer';
import {
  getCachedMaharaniPortraitUrl,
  getCachedRianaPortraitUrl,
  preloadMaharaniRianaAssets,
} from '../engine/maharaniRianaRenderer';
import type { RobotCareMode, SoldAssetsState } from '../types/game';
import { ItemIcon } from './ItemIcon';
import { NpcRelationBadge } from './NpcRelationBadge';

interface EncyclopediaSceneProps {
  playerName: string;
  farmName: string;
  xp: number;
  gold: number;
  robotOwned: boolean;
  robotRentedCareDaysLeft?: number;
  robotRentedCareMode?: RobotCareMode | null;
  robotBuildFarmDaysLeft?: number;
  expandedFarmBuilt?: boolean;
  soldAssets?: SoldAssetsState;
  initialSelectedId?: string;
  npcRelationships?: Record<string, number>;
  onBackToPause: () => void;
  onResumeGame: () => void;
}

const SECTION_ICONS: Record<EncyclopediaSectionId, React.ReactNode> = {
  WARGA: <Users className="w-4 h-4 shrink-0" />,
  JADWAL_RUTINITAS: <Clock className="w-4 h-4 shrink-0" />,
  ASET_WARGA: <Building2 className="w-4 h-4 shrink-0" />,
  PERTANIAN: <Sprout className="w-4 h-4 shrink-0" />,
  ITEM_BERBURU: <Trees className="w-4 h-4 shrink-0" />,
  ITEM_PT_TMD: <Cpu className="w-4 h-4 shrink-0" />,
  ITEM_LAINNYA: <Package className="w-4 h-4 shrink-0" />,
};

const ImageWithFallback: React.FC<{
  src?: string;
  alt: string;
  className?: string;
  fallback: React.ReactNode;
}> = ({ src, alt, className = 'w-full h-full object-cover', fallback }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

const CustomIllustration: React.FC<{
  kind:
    | 'PETERNAKAN_SENO'
    | 'TAMBAK_WAHYU'
    | 'POS_JAGA_4B'
    | 'KAFE_ALUN_ALUN'
    | 'LAHAN_KEMBAR_4B'
    | 'GUA_LEMBAH_4A'
    | 'RUMPUT_LIAR'
    | 'RANTING_KAYU'
    | 'TEMBAKAU_LOKAL'
    | 'KOPI_ARABIKA';
  size?: 'sm' | 'lg';
}> = ({ kind, size = 'sm' }) => {
  const iconCls = size === 'lg' ? 'w-20 h-20' : 'w-11 h-11';
  switch (kind) {
    case 'PETERNAKAN_SENO':
      return (
        <svg viewBox="0 0 64 64" className={iconCls} aria-hidden="true">
          <rect width="64" height="64" rx="12" fill="#1C2E22" />
          <rect x="8" y="42" width="48" height="14" fill="#365314" />
          <path d="M12 28 L32 14 L52 28 Z" fill="#92400E" />
          <rect x="16" y="28" width="32" height="18" fill="#78350F" />
          <rect x="10" y="40" width="44" height="3" fill="#D97706" />
          <rect x="14" y="36" width="3" height="12" fill="#B45309" />
          <rect x="30" y="36" width="3" height="12" fill="#B45309" />
          <rect x="46" y="36" width="3" height="12" fill="#B45309" />
          <circle cx="25" cy="39" r="3.5" fill="#F5F5F4" />
          <circle cx="39" cy="39" r="3.8" fill="#B45309" />
        </svg>
      );
    case 'TAMBAK_WAHYU':
      return (
        <svg viewBox="0 0 64 64" className={iconCls} aria-hidden="true">
          <rect width="64" height="64" rx="12" fill="#0C2431" />
          <rect x="8" y="24" width="48" height="28" rx="6" fill="#0369A1" />
          <path d="M14 33 Q22 29 30 33 T46 33" stroke="#7DD3FC" strokeWidth="2" fill="none" />
          <path d="M16 42 Q24 38 32 42 T48 42" stroke="#38BDF8" strokeWidth="2" fill="none" />
          <rect x="12" y="14" width="18" height="10" fill="#B45309" />
          <path d="M10 15 L21 7 L32 15 Z" fill="#D97706" />
          <circle cx="44" cy="37" r="4" fill="#F59E0B" />
        </svg>
      );
    case 'POS_JAGA_4B':
      return (
        <svg viewBox="0 0 64 64" className={iconCls} aria-hidden="true">
          <rect width="64" height="64" rx="12" fill="#18221D" />
          <path d="M14 26 L32 12 L50 26 Z" fill="#15803D" />
          <rect x="18" y="26" width="28" height="24" fill="#3F3F46" />
          <rect x="25" y="34" width="14" height="16" fill="#18181B" />
          <circle cx="32" cy="21" r="3" fill="#FACC15" />
        </svg>
      );
    case 'KAFE_ALUN_ALUN':
      return (
        <svg viewBox="0 0 64 64" className={iconCls} aria-hidden="true">
          <rect width="64" height="64" rx="12" fill="#291E18" />
          <path d="M12 24 L52 24 L48 14 L16 14 Z" fill="#B45309" />
          <rect x="16" y="24" width="32" height="26" fill="#44403C" />
          <rect x="22" y="32" width="20" height="10" rx="2" fill="#FDE68A" />
          <circle cx="32" cy="37" r="3.5" fill="#78350F" />
        </svg>
      );
    case 'LAHAN_KEMBAR_4B':
      return (
        <svg viewBox="0 0 64 64" className={iconCls} aria-hidden="true">
          <rect width="64" height="64" rx="12" fill="#19281D" />
          {/* Top 2-lane asphalt road */}
          <rect x="6" y="10" width="52" height="8" rx="2" fill="#27272A" />
          <path d="M10 14 H54" stroke="#E4E4E7" strokeWidth="1.2" strokeDasharray="4 3" />
          {/* Central dirt path */}
          <rect x="30" y="18" width="4" height="36" fill="#A16207" opacity="0.65" />
          {/* West 6x8 farm plot */}
          <rect x="9" y="23" width="19" height="28" rx="2" fill="#5C3A21" stroke="#D97706" strokeWidth="2" />
          <path d="M11 30 H26 M11 37 H26 M11 44 H26" stroke="#78492A" strokeWidth="1.5" />
          {/* East 6x8 farm plot */}
          <rect x="36" y="23" width="19" height="28" rx="2" fill="#5C3A21" stroke="#D97706" strokeWidth="2" />
          <path d="M38 30 H53 M38 37 H53 M38 44 H53" stroke="#78492A" strokeWidth="1.5" />
          {/* Top entry openings */}
          <rect x="16" y="21" width="5" height="3" fill="#A16207" />
          <rect x="43" y="21" width="5" height="3" fill="#A16207" />
        </svg>
      );
    case 'GUA_LEMBAH_4A':
      return (
        <svg viewBox="0 0 64 64" className={iconCls} aria-hidden="true">
          <rect width="64" height="64" rx="12" fill="#1B2228" />
          {/* Highland western river */}
          <rect x="8" y="6" width="8" height="52" fill="#0369A1" />
          <path d="M12 12 V52" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="4 4" />
          {/* Rugged cliff outcrop & cave opening */}
          <path d="M22 36 L26 14 L54 14 L58 36 Z" fill="#475569" />
          <path d="M26 36 L29 19 L51 19 L54 36 Z" fill="#334155" />
          <path d="M33 36 V26 A7 7 0 0 1 47 26 V36 Z" fill="#090D12" />
          {/* Moss clearing & stone trail */}
          <ellipse cx="27" cy="48" rx="6" ry="3.5" fill="#365314" />
          <path d="M40 36 V48 H28" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    case 'RUMPUT_LIAR':
      return (
        <svg viewBox="0 0 64 64" className={iconCls} aria-hidden="true">
          <rect width="64" height="64" rx="12" fill="#182818" />
          <path d="M18 48 L12 24 L25 40 L29 16 L34 40 L41 20 L42 41 L52 26 L46 48 Z" fill="#16A34A" />
          <path d="M22 48 L20 29 L30 43 L36 24 L40 44 L45 31 L43 48 Z" fill="#4ADE80" />
        </svg>
      );
    case 'RANTING_KAYU':
      return (
        <svg viewBox="0 0 64 64" className={iconCls} aria-hidden="true">
          <rect width="64" height="64" rx="12" fill="#231B15" />
          <path d="M14 44 L48 20" stroke="#92400E" strokeWidth="7" strokeLinecap="round" />
          <path d="M28 34 L22 18" stroke="#78350F" strokeWidth="5" strokeLinecap="round" />
          <path d="M36 28 L49 34" stroke="#B45309" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="22" cy="17" r="3" fill="#22C55E" />
        </svg>
      );
    case 'TEMBAKAU_LOKAL':
      return (
        <svg viewBox="0 0 64 64" className={iconCls} aria-hidden="true">
          <rect width="64" height="64" rx="12" fill="#182716" />
          <ellipse cx="32" cy="51" rx="18" ry="5" fill="#422006" />
          <path d="M32 50 V18" stroke="#3F6212" strokeWidth="3.2" strokeLinecap="round" />
          <ellipse cx="21" cy="39" rx="11" ry="5" transform="rotate(-22 21 39)" fill="#65A30D" />
          <ellipse cx="43" cy="39" rx="11" ry="5" transform="rotate(22 43 39)" fill="#4D7C0F" />
          <ellipse cx="23" cy="29" rx="9" ry="4.4" transform="rotate(-28 23 29)" fill="#84CC16" />
          <ellipse cx="41" cy="29" rx="9" ry="4.4" transform="rotate(28 41 29)" fill="#65A30D" />
          <circle cx="29" cy="15" r="2.6" fill="#FBCFE8" />
          <circle cx="35" cy="15" r="2.6" fill="#FCE7F3" />
          <circle cx="32" cy="12" r="2.8" fill="#FDF2F8" />
        </svg>
      );
    case 'KOPI_ARABIKA':
      return (
        <svg viewBox="0 0 64 64" className={iconCls} aria-hidden="true">
          <rect width="64" height="64" rx="12" fill="#15231D" />
          <ellipse cx="32" cy="51" rx="17" ry="5" fill="#422006" />
          <path d="M32 50 V28 M32 38 L22 24 M32 36 L42 23" stroke="#573B26" strokeWidth="3" strokeLinecap="round" />
          <circle cx="24" cy="29" r="9" fill="#14532D" />
          <circle cx="40" cy="29" r="9" fill="#166534" />
          <circle cx="32" cy="22" r="10" fill="#15803D" />
          <circle cx="24" cy="28" r="3" fill="#DC2626" />
          <circle cx="37" cy="26" r="3" fill="#B91C1C" />
          <circle cx="31" cy="18" r="2.8" fill="#DC2626" />
          <circle cx="41" cy="32" r="2.8" fill="#B91C1C" />
          <circle cx="28" cy="23" r="1.8" fill="#FEFCE8" />
        </svg>
      );
  }
};

function resolveInitialEncyclopediaSection(id: string): EncyclopediaSectionId {
  if (ENCYCLOPEDIA_ASSETS.some((a) => a.id === id)) return 'ASET_WARGA';
  if (ENCYCLOPEDIA_WILD_PLANTS.some((w) => w.id === id)) return 'ITEM_BERBURU';
  if (PERTANIAN_ENTRIES.some((p) => p.id === id)) return 'PERTANIAN';
  return 'WARGA';
}

export const EncyclopediaScene: React.FC<EncyclopediaSceneProps> = ({
  playerName,
  farmName,
  xp,
  gold,
  robotOwned,
  robotRentedCareDaysLeft = 0,
  robotRentedCareMode = null,
  robotBuildFarmDaysLeft = 0,
  expandedFarmBuilt = false,
  soldAssets,
  initialSelectedId = 'player',
  npcRelationships,
  onBackToPause,
  onResumeGame,
}) => {
  const [activeSection, setActiveSection] = useState<EncyclopediaSectionId>(() =>
    resolveInitialEncyclopediaSection(initialSelectedId)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [scheduleFilter, setScheduleFilter] = useState<ScheduleFilterSubgroup>('ALL');
  const [pertanianFilter, setPertanianFilter] = useState<PertanianSubgroup>('ALL');
  const [itemBerburuFilter, setItemBerburuFilter] = useState<ItemBerburuSubgroup>('ALL');
  const [tmdItemFilter, setTmdItemFilter] = useState<TmdItemSubgroup>('ALL');
  const [otherItemFilter, setOtherItemFilter] = useState<OtherItemSubgroup>('ALL');
  const [selectedId, setSelectedId] = useState<string>(initialSelectedId);
  const [pakWandiPortrait, setPakWandiPortrait] = useState<string | null>(() =>
    getCachedPakWandiPortraitUrl()
  );
  const [maharaniPortrait, setMaharaniPortrait] = useState<string | null>(() =>
    getCachedMaharaniPortraitUrl()
  );
  const [rianaPortrait, setRianaPortrait] = useState<string | null>(() =>
    getCachedRianaPortraitUrl()
  );

  useEffect(() => {
    if (!getCachedPakWandiPortraitUrl()) {
      void preloadPakWandiAssets().then(() => {
        const url = getCachedPakWandiPortraitUrl();
        if (url) setPakWandiPortrait(url);
      });
    }
    if (!getCachedMaharaniPortraitUrl() || !getCachedRianaPortraitUrl()) {
      void preloadMaharaniRianaAssets().then(() => {
        const mUrl = getCachedMaharaniPortraitUrl();
        const rUrl = getCachedRianaPortraitUrl();
        if (mUrl) setMaharaniPortrait(mUrl);
        if (rUrl) setRianaPortrait(rUrl);
      });
    }
  }, []);

  const playerLevel = getPlayerLevel(xp);
  const playerSpec = getPlayerLevelSpec(playerLevel);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const robotTanahStatusNote = useMemo(() => {
    if (robotOwned) {
      return 'Status Saat Ini: Sudah Direkrut Penuh (Menetap di Area 0 Kebun Kita)';
    }
    if (robotBuildFarmDaysLeft > 0) {
      return `Status Saat Ini: Kontrak Bangun Lahan Selatan 10x8 (${robotBuildFarmDaysLeft} hari tersisa)`;
    }
    if (robotRentedCareDaysLeft > 0) {
      const modeLabel = robotRentedCareMode === 'HARVEST' ? 'Panen Otomatis' : 'Siram Otomatis';
      return `Status Saat Ini: Kontrak Sewa ${modeLabel} (${robotRentedCareDaysLeft} hari tersisa)`;
    }
    return 'Status Saat Ini: Mode 1 · Penjaga Lab PT TMD (Area 1C) & Pencuri Malam';
  }, [robotOwned, robotBuildFarmDaysLeft, robotRentedCareDaysLeft, robotRentedCareMode]);

  // Dynamic character enrichment for player + robot
  const characters = useMemo<EncyclopediaCharacterEntry[]>(() => {
    return ENCYCLOPEDIA_CHARACTERS.map((entry) => {
      if (entry.isPlayer) {
        return {
          ...entry,
          name: `${playerName || 'Petani'} (${farmName || 'Kebun Nusantara'})`,
          role: `Level ${playerLevel} · ${playerSpec.title}`,
          specs: [
            { label: 'Pemilik & Kebun', value: `${playerName} · ${farmName}` },
            { label: 'Level & XP', value: `Lv.${playerLevel} (${xp.toLocaleString('id-ID')} XP)` },
            { label: 'Kapasitas Tas Saat Ini', value: `${playerSpec.bagSlots} slot (Max 33 slot)` },
            { label: 'Batas Max Health / Mood / Speed', value: `${playerSpec.maxStat} poin per status` },
            { label: 'Saldo Kas Saat Ini', value: `${gold.toLocaleString('id-ID')} EG` },
            { label: 'Fasilitas Dalam Rumah', value: 'Kasur, PC TaniNet, Kulkas 75 slot, Lemari 75 slot, Kamar Mandi & WC' },
          ],
        };
      }
      if (entry.id === 'robot_tanah') {
        const currentLoc = robotOwned
          ? 'Area 0 · Kebun Kita (Mitra Agraria Tetap)'
          : robotBuildFarmDaysLeft > 0 || robotRentedCareDaysLeft > 0
            ? 'Area 1C (Lab) -> Area 0 Kebun Kita (06.00–18.00)'
            : 'Area 1C · Pelataran Lab PT TMD (Penjaga & Patroli Malam)';
        const currentStatus = robotOwned
          ? 'Sudah Direkrut di Kebun Kita'
          : robotBuildFarmDaysLeft > 0
            ? `Kontrak Bangun Lahan Selatan (${robotBuildFarmDaysLeft} hari)`
            : robotRentedCareDaysLeft > 0
              ? `Kontrak Sewa Harian (${robotRentedCareDaysLeft} hari)`
              : 'Penjaga Lab PT TMD (Area 1C)';
        return {
          ...entry,
          location: currentLoc,
          specs: [
            { label: 'Status Saat Ini', value: currentStatus },
            ...entry.specs.slice(1),
          ],
        };
      }
      if (entry.id === 'pak_wandi' && pakWandiPortrait) {
        return {
          ...entry,
          spriteUrl: pakWandiPortrait,
        };
      }
      if (entry.id === 'maharani_cs' && maharaniPortrait) {
        return {
          ...entry,
          spriteUrl: maharaniPortrait,
        };
      }
      if (entry.id === 'riana_gm' && rianaPortrait) {
        return {
          ...entry,
          spriteUrl: rianaPortrait,
        };
      }
      return entry;
    });
  }, [
    playerName,
    farmName,
    playerLevel,
    playerSpec,
    xp,
    gold,
    robotOwned,
    robotBuildFarmDaysLeft,
    robotRentedCareDaysLeft,
    pakWandiPortrait,
    maharaniPortrait,
    rianaPortrait,
  ]);

  const scheduledCharacters = useMemo(() => {
    return characters.filter((c) => !c.isPlayer && (c.dailySchedule?.length ?? 0) > 0);
  }, [characters]);

  // Dynamic asset enrichment for outdoor player property & land plots
  const assets = useMemo<EncyclopediaAssetEntry[]>(() => {
    return ENCYCLOPEDIA_ASSETS.map((entry) => {
      if (entry.id === 'aset_rumah_kebun') {
        const southStatus = expandedFarmBuilt
          ? 'Terbangun (10x8 petak)'
          : 'Belum dibangun (bisa dibangun Robot Tanah)';
        const ownershipNote = soldAssets?.house
          ? 'Sebagian hak rumah bermitra dengan PT TMD'
          : `Milik penuh ${playerName || 'Pemain'}`;
        return {
          ...entry,
          name: `Rumah & Lahan ${farmName || 'Kebun Kita'}`,
          owner: ownershipNote,
          specs: [
            { label: 'Lahan Utama', value: 'Blok Utara (8x5 petak) & Blok Tengah (10x6 petak)' },
            { label: 'Blok Selatan (Ekspansi)', value: southStatus },
            { label: 'Lingkungan Luar', value: 'Pekarangan rumah, jembatan kayu & sungai irigasi timur' },
            { label: 'Akses Jalan', value: 'Jalan aspal 2 ruas menuju Alun-Alun & Pantai 3A' },
          ],
        };
      }
      return entry;
    });
  }, [playerName, farmName, expandedFarmBuilt, soldAssets]);

  const filteredCharacters = useMemo(() => {
    if (!normalizedQuery) return characters;
    return characters.filter(
      (c) =>
        c.name.toLowerCase().includes(normalizedQuery) ||
        c.role.toLowerCase().includes(normalizedQuery) ||
        c.location.toLowerCase().includes(normalizedQuery) ||
        c.summary.toLowerCase().includes(normalizedQuery)
    );
  }, [characters, normalizedQuery]);

  const filteredSchedules = useMemo(() => {
    return scheduledCharacters.filter((c) => {
      if (scheduleFilter === 'NPC' && c.isRobot) return false;
      if (scheduleFilter === 'ROBOT' && !c.isRobot) return false;
      if (!normalizedQuery) return true;
      const matchMeta =
        c.name.toLowerCase().includes(normalizedQuery) ||
        c.role.toLowerCase().includes(normalizedQuery) ||
        c.location.toLowerCase().includes(normalizedQuery) ||
        c.schedule.toLowerCase().includes(normalizedQuery);
      if (matchMeta) return true;
      return (c.dailySchedule ?? []).some(
        (slot) =>
          slot.timeRange.toLowerCase().includes(normalizedQuery) ||
          slot.location.toLowerCase().includes(normalizedQuery) ||
          slot.activity.toLowerCase().includes(normalizedQuery) ||
          (slot.modeGroup?.toLowerCase().includes(normalizedQuery) ?? false)
      );
    });
  }, [scheduledCharacters, scheduleFilter, normalizedQuery]);

  const filteredAssets = useMemo(() => {
    if (!normalizedQuery) return assets;
    return assets.filter(
      (a) =>
        a.name.toLowerCase().includes(normalizedQuery) ||
        a.owner.toLowerCase().includes(normalizedQuery) ||
        a.location.toLowerCase().includes(normalizedQuery) ||
        a.summary.toLowerCase().includes(normalizedQuery)
    );
  }, [assets, normalizedQuery]);

  const filteredPertanian = useMemo(() => {
    return PERTANIAN_ENTRIES.filter((p) => {
      if (pertanianFilter !== 'ALL' && p.subgroup !== pertanianFilter) return false;
      if (!normalizedQuery) return true;
      return (
        p.name.toLowerCase().includes(normalizedQuery) ||
        p.subgroupLabel.toLowerCase().includes(normalizedQuery) ||
        p.summary.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [pertanianFilter, normalizedQuery]);

  const filteredItemBerburu = useMemo(() => {
    return ENCYCLOPEDIA_WILD_PLANTS.filter((w) => {
      if (itemBerburuFilter !== 'ALL' && w.subgroup !== itemBerburuFilter) return false;
      if (!normalizedQuery) return true;
      return (
        w.name.toLowerCase().includes(normalizedQuery) ||
        w.subgroupLabel.toLowerCase().includes(normalizedQuery) ||
        w.location.toLowerCase().includes(normalizedQuery) ||
        w.summary.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [itemBerburuFilter, normalizedQuery]);

  const filteredTmdItems = useMemo(() => {
    return ENCYCLOPEDIA_TMD_ITEMS.filter((entry) => {
      if (tmdItemFilter !== 'ALL' && entry.subgroup !== tmdItemFilter) return false;
      if (!normalizedQuery) return true;
      return (
        entry.item.name.toLowerCase().includes(normalizedQuery) ||
        entry.subgroupLabel.toLowerCase().includes(normalizedQuery) ||
        entry.sourceLabel.toLowerCase().includes(normalizedQuery) ||
        entry.item.description.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [tmdItemFilter, normalizedQuery]);

  const filteredOtherItems = useMemo(() => {
    return ENCYCLOPEDIA_OTHER_ITEMS.filter((entry) => {
      if (otherItemFilter !== 'ALL' && entry.subgroup !== otherItemFilter) return false;
      if (!normalizedQuery) return true;
      return (
        entry.item.name.toLowerCase().includes(normalizedQuery) ||
        entry.subgroupLabel.toLowerCase().includes(normalizedQuery) ||
        entry.sourceLabel.toLowerCase().includes(normalizedQuery) ||
        entry.item.description.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [otherItemFilter, normalizedQuery]);

  // Keep selectedId valid whenever section or filter changes
  const activeIds = useMemo(() => {
    switch (activeSection) {
      case 'WARGA':
        return filteredCharacters.map((c) => c.id);
      case 'JADWAL_RUTINITAS':
        return filteredSchedules.map((c) => c.id);
      case 'ASET_WARGA':
        return filteredAssets.map((a) => a.id);
      case 'PERTANIAN':
        return filteredPertanian.map((p) => p.id);
      case 'ITEM_BERBURU':
        return filteredItemBerburu.map((w) => w.id);
      case 'ITEM_PT_TMD':
        return filteredTmdItems.map((t) => t.id);
      case 'ITEM_LAINNYA':
        return filteredOtherItems.map((i) => i.id);
    }
  }, [
    activeSection,
    filteredCharacters,
    filteredSchedules,
    filteredAssets,
    filteredPertanian,
    filteredItemBerburu,
    filteredTmdItems,
    filteredOtherItems,
  ]);

  useEffect(() => {
    if (activeIds.length > 0 && !activeIds.includes(selectedId)) {
      setSelectedId(activeIds[0]);
    }
  }, [activeIds, selectedId]);

  const sectionCounts: Record<EncyclopediaSectionId, number> = {
    WARGA: characters.length,
    JADWAL_RUTINITAS: scheduledCharacters.length,
    ASET_WARGA: assets.length,
    PERTANIAN: PERTANIAN_ENTRIES.length,
    ITEM_BERBURU: ENCYCLOPEDIA_WILD_PLANTS.length,
    ITEM_PT_TMD: ENCYCLOPEDIA_TMD_ITEMS.length,
    ITEM_LAINNYA: ENCYCLOPEDIA_OTHER_ITEMS.length,
  };

  const totalEntriesCount =
    characters.length +
    assets.length +
    PERTANIAN_ENTRIES.length +
    ENCYCLOPEDIA_WILD_PLANTS.length +
    ENCYCLOPEDIA_TMD_ITEMS.length +
    ENCYCLOPEDIA_OTHER_ITEMS.length;

  const selectedCharacter =
    activeSection === 'WARGA'
      ? filteredCharacters.find((c) => c.id === selectedId) ?? filteredCharacters[0] ?? null
      : null;
  const selectedSchedule =
    activeSection === 'JADWAL_RUTINITAS'
      ? filteredSchedules.find((c) => c.id === selectedId) ?? filteredSchedules[0] ?? null
      : null;
  const selectedAsset =
    activeSection === 'ASET_WARGA'
      ? filteredAssets.find((a) => a.id === selectedId) ?? filteredAssets[0] ?? null
      : null;
  const selectedPertanian =
    activeSection === 'PERTANIAN'
      ? filteredPertanian.find((p) => p.id === selectedId) ?? filteredPertanian[0] ?? null
      : null;
  const selectedItemBerburu =
    activeSection === 'ITEM_BERBURU'
      ? filteredItemBerburu.find((w) => w.id === selectedId) ?? filteredItemBerburu[0] ?? null
      : null;
  const selectedTmdItem =
    activeSection === 'ITEM_PT_TMD'
      ? filteredTmdItems.find((t) => t.id === selectedId) ?? filteredTmdItems[0] ?? null
      : null;
  const selectedOtherItem =
    activeSection === 'ITEM_LAINNYA'
      ? filteredOtherItems.find((i) => i.id === selectedId) ?? filteredOtherItems[0] ?? null
      : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950 text-stone-100 flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Ensiklopedia Desa Nusantara"
    >
      {/* Top Scene Navigation Bar */}
      <header className="shrink-0 bg-stone-900 border-b border-stone-800 px-4 sm:px-6 py-3 flex flex-wrap lg:flex-nowrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToPause}
            className="h-9 px-3 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>

          <div className="w-9 h-9 rounded-lg bg-emerald-950 border border-emerald-700/60 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5 text-emerald-400" />
          </div>

          <div className="min-w-0">
            <h1 className="font-display text-base sm:text-lg font-bold text-stone-100 truncate">
              Ensiklopedia Desa Nusantara
            </h1>
            <p className="text-[11px] text-stone-400 truncate tabular-nums">
              {totalEntriesCount} arsip lengkap warga, {scheduledCharacters.length} jadwal rutinitas, aset, pertanian, berburu &amp; PT TMD
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-72">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, lokasi, atau item..."
              className="w-full h-9 pl-9 pr-8 rounded-lg bg-stone-950 border border-stone-700 text-xs sm:text-sm text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-emerald-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-200 cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onResumeGame}
            className="h-9 px-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Lanjut Main</span>
          </button>
        </div>
      </header>

      {/* Main Full-Screen Scene Layout */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Navigation Menu (6 Categories: PT TMD placed before Item Lainnya) */}
        <aside className="shrink-0 lg:w-64 bg-stone-900/70 border-b lg:border-b-0 lg:border-r border-stone-800 p-3 sm:p-4 overflow-x-auto lg:overflow-y-auto">
          <div className="hidden lg:block px-2 pb-2 text-[11px] font-bold uppercase tracking-wider text-stone-400">
            Kategori Arsip
          </div>
          <nav
            className="flex lg:flex-col gap-1.5 min-w-max lg:min-w-0"
            aria-label="Menu Ensiklopedia"
          >
            {ENCYCLOPEDIA_SECTIONS.map((sec) => {
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`px-3.5 py-2.5 rounded-lg text-left transition-colors flex items-center justify-between gap-2.5 cursor-pointer shrink-0 whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-600 text-stone-950 font-bold'
                      : 'bg-stone-900 hover:bg-stone-800 text-stone-200 border border-stone-800'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {SECTION_ICONS[sec.id]}
                    <span className="text-xs sm:text-sm">{sec.label}</span>
                  </span>
                  <span
                    className={`text-xs tabular-nums font-semibold ${
                      isActive ? 'text-stone-950/80' : 'text-stone-400'
                    }`}
                  >
                    {sectionCounts[sec.id]}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="hidden lg:block mt-6 p-3.5 rounded-lg bg-stone-950 border border-stone-800 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>{ENCYCLOPEDIA_SECTIONS.find((s) => s.id === activeSection)?.label}</span>
            </div>
            <p className="text-xs text-stone-400 leading-relaxed">
              {ENCYCLOPEDIA_SECTIONS.find((s) => s.id === activeSection)?.shortDesc}
            </p>
          </div>
        </aside>

        {/* Center Collection Grid + Subfilters */}
        <main className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Sub-filter Toolbar when relevant */}
            {(activeSection === 'JADWAL_RUTINITAS' ||
              activeSection === 'PERTANIAN' ||
              activeSection === 'ITEM_BERBURU' ||
              activeSection === 'ITEM_PT_TMD' ||
              activeSection === 'ITEM_LAINNYA') && (
              <div className="shrink-0 px-4 sm:px-6 py-2.5 bg-stone-950 border-b border-stone-800 flex items-center gap-2 overflow-x-auto">
                {activeSection === 'JADWAL_RUTINITAS' && (
                  <>
                    {(
                      [
                        ['ALL', `Semua (${scheduledCharacters.length})`],
                        ['NPC', `Warga Desa (${scheduledCharacters.filter((c) => !c.isRobot).length})`],
                        ['ROBOT', `Unit Robot (${scheduledCharacters.filter((c) => c.isRobot).length})`],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setScheduleFilter(id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                          scheduleFilter === id
                            ? 'bg-amber-500 text-stone-950'
                            : 'bg-stone-900 hover:bg-stone-800 text-stone-300 border border-stone-800'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </>
                )}

                {activeSection === 'PERTANIAN' && (
                  <>
                    {(
                      [
                        ['ALL', 'Semua Pertanian'],
                        ['CROP', 'Tanaman Budidaya'],
                        ['SEED', 'Bibit & Pupuk'],
                        ['TOOL', 'Peralatan Tani (Tools)'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setPertanianFilter(id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                          pertanianFilter === id
                            ? 'bg-amber-500 text-stone-950'
                            : 'bg-stone-900 hover:bg-stone-800 text-stone-300 border border-stone-800'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </>
                )}

                {activeSection === 'ITEM_BERBURU' && (
                  <>
                    {(
                      [
                        ['ALL', 'Semua Item Berburu'],
                        ['FORAGE', 'Tanaman Foraging'],
                        ['PERENNIAL_FRUIT', 'Pohon Buah & Kalabas'],
                        ['TIMBER_FLORA', 'Pohon Kayu & Rumput'],
                        ['FISH', 'Tangkapan Ikan Sungai'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setItemBerburuFilter(id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                          itemBerburuFilter === id
                            ? 'bg-amber-500 text-stone-950'
                            : 'bg-stone-900 hover:bg-stone-800 text-stone-300 border border-stone-800'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </>
                )}

                {activeSection === 'ITEM_PT_TMD' && (
                  <>
                    {(
                      [
                        ['ALL', 'Semua Produk TMD'],
                        ['WEAPON', 'Senjata Lab Riset'],
                        ['VENDING_FOOD', 'Makanan Vending (A1–A5)'],
                        ['VENDING_DRINK', 'Minuman Vending (B1–B7)'],
                        ['VENDING_CIGARETTE', 'Rokok Putihan (C1–C6)'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setTmdItemFilter(id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                          tmdItemFilter === id
                            ? 'bg-amber-500 text-stone-950'
                            : 'bg-stone-900 hover:bg-stone-800 text-stone-300 border border-stone-800'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </>
                )}

                {activeSection === 'ITEM_LAINNYA' && (
                  <>
                    {(
                      [
                        ['ALL', 'Semua Material Alam'],
                        ['RESOURCE', 'Material Sumber Daya (Kayu & Batu)'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setOtherItemFilter(id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                          otherItemFilter === id
                            ? 'bg-amber-500 text-stone-950'
                            : 'bg-stone-900 hover:bg-stone-800 text-stone-300 border border-stone-800'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}

            {/* Scrollable Cards Grid */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
              {activeIds.length === 0 ? (
                <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center p-8 border border-dashed border-stone-800 rounded-xl bg-stone-900/40">
                  <Search className="w-8 h-8 text-stone-500 mb-2" />
                  <p className="text-sm font-semibold text-stone-300">
                    Tidak ada entri yang cocok dengan &ldquo;{searchQuery}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setScheduleFilter('ALL');
                      setPertanianFilter('ALL');
                      setItemBerburuFilter('ALL');
                      setTmdItemFilter('ALL');
                      setOtherItemFilter('ALL');
                    }}
                    className="mt-3 px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-semibold text-amber-300 cursor-pointer"
                  >
                    Tampilkan Semua
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                  {activeSection === 'WARGA' &&
                    filteredCharacters.map((char) => (
                      <CharacterCard
                        key={char.id}
                        entry={char}
                        relationLevel={npcRelationships?.[char.id] ?? 1}
                        selected={selectedCharacter?.id === char.id}
                        onSelect={() => setSelectedId(char.id)}
                      />
                    ))}

                  {activeSection === 'JADWAL_RUTINITAS' &&
                    filteredSchedules.map((char) => (
                      <ScheduleCard
                        key={char.id}
                        entry={char}
                        selected={selectedSchedule?.id === char.id}
                        onSelect={() => setSelectedId(char.id)}
                      />
                    ))}

                  {activeSection === 'ASET_WARGA' &&
                    filteredAssets.map((asset) => (
                      <AssetCard
                        key={asset.id}
                        entry={asset}
                        selected={selectedAsset?.id === asset.id}
                        onSelect={() => setSelectedId(asset.id)}
                      />
                    ))}

                  {activeSection === 'PERTANIAN' &&
                    filteredPertanian.map((pertanian) => (
                      <PertanianCard
                        key={pertanian.id}
                        entry={pertanian}
                        selected={selectedPertanian?.id === pertanian.id}
                        onSelect={() => setSelectedId(pertanian.id)}
                      />
                    ))}

                  {activeSection === 'ITEM_BERBURU' &&
                    filteredItemBerburu.map((wild) => (
                      <WildPlantCard
                        key={wild.id}
                        entry={wild}
                        selected={selectedItemBerburu?.id === wild.id}
                        onSelect={() => setSelectedId(wild.id)}
                      />
                    ))}

                  {activeSection === 'ITEM_PT_TMD' &&
                    filteredTmdItems.map((entry) => (
                      <TmdItemCard
                        key={entry.id}
                        entry={entry}
                        selected={selectedTmdItem?.id === entry.id}
                        onSelect={() => setSelectedId(entry.id)}
                      />
                    ))}

                  {activeSection === 'ITEM_LAINNYA' &&
                    filteredOtherItems.map((entry) => (
                      <OtherItemCard
                        key={entry.id}
                        entry={entry}
                        selected={selectedOtherItem?.id === entry.id}
                        onSelect={() => setSelectedId(entry.id)}
                      />
                    ))}
                </div>
              )}
            </div>
          </div>

          {/* Right / Bottom Inspector Detail Panel */}
          <aside className="shrink-0 lg:w-96 xl:w-[420px] max-h-[42vh] lg:max-h-none bg-stone-900 border-t lg:border-t-0 lg:border-l border-stone-800 overflow-y-auto p-4 sm:p-6">
            {selectedCharacter && (
              <CharacterInspector
                entry={selectedCharacter}
                relationLevel={npcRelationships?.[selectedCharacter.id] ?? 1}
                activeStatusNote={selectedCharacter.id === 'robot_tanah' ? robotTanahStatusNote : undefined}
              />
            )}
            {selectedSchedule && (
              <ScheduleInspector
                entry={selectedSchedule}
                activeStatusNote={selectedSchedule.id === 'robot_tanah' ? robotTanahStatusNote : undefined}
              />
            )}
            {selectedAsset && <AssetInspector entry={selectedAsset} />}
            {selectedPertanian && <PertanianInspector entry={selectedPertanian} />}
            {selectedItemBerburu && <WildPlantInspector entry={selectedItemBerburu} />}
            {selectedTmdItem && <TmdItemInspector entry={selectedTmdItem} />}
            {selectedOtherItem && <OtherItemInspector entry={selectedOtherItem} />}

            {!selectedCharacter &&
              !selectedSchedule &&
              !selectedAsset &&
              !selectedPertanian &&
              !selectedItemBerburu &&
              !selectedTmdItem &&
              !selectedOtherItem && (
                <div className="h-full flex items-center justify-center text-xs text-stone-500">
                  Pilih salah satu entri di sebelah kiri untuk melihat detail lengkap.
                </div>
              )}
          </aside>
        </main>
      </div>
    </div>
  );
};

// ---------------- CARDS & INSPECTORS ----------------

const CharacterCard: React.FC<{
  entry: EncyclopediaCharacterEntry;
  relationLevel: number;
  selected: boolean;
  onSelect: () => void;
}> = ({ entry, relationLevel, selected, onSelect }) => (
  <button
    type="button"
    onClick={onSelect}
    className={`text-left p-3.5 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer ${
      selected
        ? 'bg-stone-800 border-emerald-500'
        : 'bg-stone-900 hover:bg-stone-800/70 border-stone-800'
    }`}
  >
    <div className="w-14 h-14 rounded-lg bg-stone-950 border border-stone-700 overflow-hidden shrink-0 flex items-center justify-center">
      <ImageWithFallback
        src={entry.spriteUrl}
        alt={entry.name}
        className="w-full h-full object-cover object-top"
        fallback={<Users className="w-6 h-6 text-stone-500" />}
      />
    </div>
    <div className="min-w-0 flex-1 space-y-1">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400 truncate">
          {entry.isPlayer ? 'Pemain' : entry.isRobot ? 'Unit Robot' : 'Warga Desa'} · {entry.origin}
        </div>
        {!entry.isPlayer && <NpcRelationBadge level={relationLevel} size="sm" />}
      </div>
      <div className="text-sm font-bold text-stone-100 truncate">{entry.name}</div>
      <div className="text-xs text-stone-300 truncate">{entry.role}</div>
    </div>
  </button>
);

const ScheduleCard: React.FC<{
  entry: EncyclopediaCharacterEntry;
  selected: boolean;
  onSelect: () => void;
}> = ({ entry, selected, onSelect }) => {
  const slots = entry.dailySchedule ?? [];
  const previewSlots = slots.slice(0, 2);
  const remainingCount = Math.max(0, slots.length - previewSlots.length);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`text-left p-3.5 rounded-xl border transition-colors flex flex-col gap-3 cursor-pointer ${
        selected
          ? 'bg-stone-800 border-emerald-500'
          : 'bg-stone-900 hover:bg-stone-800/70 border-stone-800'
      }`}
    >
      <div className="flex items-start gap-3 w-full">
        <div className="w-12 h-12 rounded-lg bg-stone-950 border border-stone-700 overflow-hidden shrink-0 flex items-center justify-center">
          <ImageWithFallback
            src={entry.spriteUrl}
            alt={entry.name}
            className="w-full h-full object-cover object-top"
            fallback={<Users className="w-5 h-5 text-stone-500" />}
          />
        </div>
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400 truncate tabular-nums">
            {entry.isRobot ? 'Unit Robot' : 'Warga Desa'} · {slots.length} Blok Jadwal
          </div>
          <div className="text-sm font-bold text-stone-100 truncate">{entry.name}</div>
          <div className="text-xs font-medium text-emerald-300 truncate tabular-nums">
            {entry.schedule}
          </div>
        </div>
      </div>

      {previewSlots.length > 0 && (
        <div className="w-full pt-2.5 border-t border-stone-800/80 space-y-1.5">
          {previewSlots.map((slot, idx) => (
            <div key={`${entry.id}-prev-${idx}`} className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-mono text-[11px] font-semibold text-stone-300 shrink-0 tabular-nums">
                {slot.timeRange}
              </span>
              <span className="text-stone-400 truncate text-right">{slot.location}</span>
            </div>
          ))}
          {remainingCount > 0 && (
            <div className="text-[11px] text-stone-500 font-medium tabular-nums">
              +{remainingCount} rentang waktu lainnya
            </div>
          )}
        </div>
      )}
    </button>
  );
};

const AssetCard: React.FC<{
  entry: EncyclopediaAssetEntry;
  selected: boolean;
  onSelect: () => void;
}> = ({ entry, selected, onSelect }) => (
  <button
    type="button"
    onClick={onSelect}
    className={`text-left p-3.5 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer ${
      selected
        ? 'bg-stone-800 border-emerald-500'
        : 'bg-stone-900 hover:bg-stone-800/70 border-stone-800'
    }`}
  >
    <div className="w-14 h-14 rounded-lg bg-stone-950 border border-stone-700 overflow-hidden shrink-0 flex items-center justify-center">
      {entry.customArt ? (
        <CustomIllustration kind={entry.customArt} size="sm" />
      ) : (
        <ImageWithFallback
          src={entry.imageUrl}
          alt={entry.name}
          className="w-full h-full object-cover"
          fallback={<Building2 className="w-6 h-6 text-stone-500" />}
        />
      )}
    </div>
    <div className="min-w-0 flex-1 space-y-1">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-400 truncate">
        {entry.assetKind}
      </div>
      <div className="text-sm font-bold text-stone-100 truncate">{entry.name}</div>
      <div className="text-xs text-stone-300 truncate">{entry.owner}</div>
    </div>
  </button>
);

const PertanianCard: React.FC<{
  entry: EncyclopediaPertanianEntry;
  selected: boolean;
  onSelect: () => void;
}> = ({ entry, selected, onSelect }) => (
  <button
    type="button"
    onClick={onSelect}
    className={`text-left p-3.5 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer ${
      selected
        ? 'bg-stone-800 border-emerald-500'
        : 'bg-stone-900 hover:bg-stone-800/70 border-stone-800'
    }`}
  >
    <div className="w-14 h-14 rounded-lg bg-stone-950 border border-stone-700 shrink-0 flex items-center justify-center">
      {entry.cropDef ? (
        <ItemIcon itemId={entry.cropDef.harvestId} size={42} />
      ) : entry.itemDef ? (
        <ItemIcon itemId={entry.itemDef.id} size={42} />
      ) : (
        <Sprout className="w-6 h-6 text-emerald-400" />
      )}
    </div>
    <div className="min-w-0 flex-1 space-y-1">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400 truncate">
        {entry.subgroupLabel}
      </div>
      <div className="text-sm font-bold text-stone-100 truncate">{entry.name}</div>
      <div className="text-xs text-stone-300 tabular-nums">
        {entry.cropDef
          ? `Bibit ${entry.cropDef.seedPrice} EG · Jual ${entry.cropDef.sellPrice} EG`
          : entry.itemDef?.buyPrice
            ? `Beli ${entry.itemDef.buyPrice} EG`
            : entry.itemDef?.sellPrice
              ? `Jual ${entry.itemDef.sellPrice} EG`
              : 'Perlengkapan'}
      </div>
    </div>
  </button>
);

const WildPlantCard: React.FC<{
  entry: EncyclopediaWildPlantEntry;
  selected: boolean;
  onSelect: () => void;
}> = ({ entry, selected, onSelect }) => (
  <button
    type="button"
    onClick={onSelect}
    className={`text-left p-3.5 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer ${
      selected
        ? 'bg-stone-800 border-emerald-500'
        : 'bg-stone-900 hover:bg-stone-800/70 border-stone-800'
    }`}
  >
    <div className="w-14 h-14 rounded-lg bg-stone-950 border border-stone-700 overflow-hidden shrink-0 flex items-center justify-center">
      {entry.itemId ? (
        <ItemIcon itemId={entry.itemId} size={42} />
      ) : entry.customArt ? (
        <CustomIllustration kind={entry.customArt} size="sm" />
      ) : (
        <ImageWithFallback
          src={entry.imageUrl}
          alt={entry.name}
          className="w-full h-full object-cover"
          fallback={<Trees className="w-6 h-6 text-emerald-400" />}
        />
      )}
    </div>
    <div className="min-w-0 flex-1 space-y-1">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400 truncate">
        {entry.subgroupLabel}
      </div>
      <div className="text-sm font-bold text-stone-100 truncate">{entry.name}</div>
      <div className="text-xs text-stone-300 truncate tabular-nums">
        {entry.sellPrice ? `Jual ${entry.sellPrice} EG` : entry.harvestMethod}
      </div>
    </div>
  </button>
);

const TmdItemCard: React.FC<{
  entry: EncyclopediaTmdItemEntry;
  selected: boolean;
  onSelect: () => void;
}> = ({ entry, selected, onSelect }) => (
  <button
    type="button"
    onClick={onSelect}
    className={`text-left p-3.5 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer ${
      selected
        ? 'bg-stone-800 border-emerald-500'
        : 'bg-stone-900 hover:bg-stone-800/70 border-stone-800'
    }`}
  >
    <div className="w-14 h-14 rounded-lg bg-stone-950 border border-stone-700 shrink-0 flex items-center justify-center">
      <ItemIcon itemId={entry.id} size={42} />
    </div>
    <div className="min-w-0 flex-1 space-y-1">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400 truncate">
        {entry.vendingCode ? `Rak ${entry.vendingCode} · ` : ''}
        {entry.subgroupLabel}
      </div>
      <div className="text-sm font-bold text-stone-100 truncate">{entry.item.name}</div>
      <div className="text-xs text-stone-300 truncate tabular-nums">
        {entry.item.buyPrice
          ? `Beli ${entry.item.buyPrice.toLocaleString('id-ID')} EG`
          : entry.item.sellPrice
            ? `Jual ${entry.item.sellPrice.toLocaleString('id-ID')} EG`
            : entry.sourceLabel}
      </div>
    </div>
  </button>
);

const OtherItemCard: React.FC<{
  entry: EncyclopediaOtherItemEntry;
  selected: boolean;
  onSelect: () => void;
}> = ({ entry, selected, onSelect }) => (
  <button
    type="button"
    onClick={onSelect}
    className={`text-left p-3.5 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer ${
      selected
        ? 'bg-stone-800 border-emerald-500'
        : 'bg-stone-900 hover:bg-stone-800/70 border-stone-800'
    }`}
  >
    <div className="w-14 h-14 rounded-lg bg-stone-950 border border-stone-700 shrink-0 flex items-center justify-center">
      <ItemIcon itemId={entry.id} size={42} />
    </div>
    <div className="min-w-0 flex-1 space-y-1">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-400 truncate">
        {entry.subgroupLabel}
      </div>
      <div className="text-sm font-bold text-stone-100 truncate">{entry.item.name}</div>
      <div className="text-xs text-stone-300 truncate tabular-nums">
        {entry.item.sellPrice
          ? `Jual ${entry.item.sellPrice.toLocaleString('id-ID')} EG`
          : entry.sourceLabel}
      </div>
    </div>
  </button>
);

// ---------------- INSPECTORS ----------------

const SpecTable: React.FC<{ rows: Array<{ label: string; value: string }> }> = ({ rows }) => (
  <div className="bg-stone-950 border border-stone-800 rounded-xl divide-y divide-stone-800/80">
    {rows.map((row) => (
      <div key={row.label} className="px-3.5 py-2.5 flex items-start justify-between gap-4 text-xs">
        <span className="text-stone-400 shrink-0">{row.label}</span>
        <span className="text-stone-100 font-medium text-right tabular-nums">{row.value}</span>
      </div>
    ))}
  </div>
);

const DailyScheduleTimeline: React.FC<{
  slots: DailyScheduleSlot[];
  notes?: string[];
  activeStatusNote?: string;
}> = ({ slots, notes, activeStatusNote }) => {
  const groupedSections = useMemo(() => {
    const groups: Array<{ groupLabel?: string; items: DailyScheduleSlot[] }> = [];
    for (const slot of slots) {
      const last = groups[groups.length - 1];
      if (last && last.groupLabel === slot.modeGroup) {
        last.items.push(slot);
      } else {
        groups.push({ groupLabel: slot.modeGroup, items: [slot] });
      }
    }
    return groups;
  }, [slots]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>Jadwal Rutinitas Harian</span>
        </div>
        <span className="text-[11px] text-stone-400 tabular-nums">
          {slots.length} blok waktu
        </span>
      </div>

      {activeStatusNote && (
        <div className="bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-emerald-300">
          {activeStatusNote}
        </div>
      )}

      <div className="space-y-3">
        {groupedSections.map((group, gIdx) => (
          <div key={`${group.groupLabel ?? 'default'}-${gIdx}`} className="space-y-1.5">
            {group.groupLabel && (
              <div className="text-[11px] font-bold text-amber-300 px-0.5">
                {group.groupLabel}
              </div>
            )}
            <div className="bg-stone-950 border border-stone-800 rounded-xl divide-y divide-stone-800/80">
              {group.items.map((slot, idx) => (
                <div key={`${slot.timeRange}-${idx}`} className="p-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                    <span className="font-mono text-xs font-bold text-emerald-400 tabular-nums">
                      {slot.timeRange}
                    </span>
                    <span className="text-[11px] font-semibold text-stone-200 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-stone-400 shrink-0" />
                      <span>{slot.location}</span>
                    </span>
                  </div>
                  <p className="text-xs text-stone-400 leading-relaxed">{slot.activity}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {notes && notes.length > 0 && (
        <div className="bg-stone-950 border border-stone-800 rounded-xl p-3 space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
            Catatan Operasional
          </div>
          {notes.map((note, idx) => (
            <p key={idx} className="text-xs text-stone-300 leading-relaxed">
              {note}
            </p>
          ))}
        </div>
      )}
    </div>
  );
};

const CharacterInspector: React.FC<{
  entry: EncyclopediaCharacterEntry;
  relationLevel: number;
  activeStatusNote?: string;
}> = ({ entry, relationLevel, activeStatusNote }) => (
  <div className="space-y-4">
    <div className="flex items-start gap-4">
      <div className="w-24 h-24 rounded-xl bg-stone-950 border border-stone-700 overflow-hidden shrink-0 flex items-center justify-center">
        <ImageWithFallback
          src={entry.spriteUrl}
          alt={entry.name}
          className="w-full h-full object-cover object-top"
          fallback={<Users className="w-10 h-10 text-stone-500" />}
        />
      </div>
      <div className="min-w-0 space-y-1.5 flex-1">
        <div className="flex items-center justify-between gap-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
            {entry.isPlayer ? 'Karakter Utama' : entry.isRobot ? 'Mecha & Robot' : 'Penduduk Desa'}
          </div>
          {!entry.isPlayer && <NpcRelationBadge level={relationLevel} showLabel={true} size="sm" />}
        </div>
        <h2 className="font-display text-lg font-bold text-stone-100 leading-tight">
          {entry.name}
        </h2>
        <p className="text-xs font-medium text-emerald-300">{entry.role}</p>
        <p className="text-xs text-stone-400">{entry.origin}</p>
      </div>
    </div>

    <div className="bg-stone-950 border border-stone-800 rounded-xl p-3.5 space-y-2">
      <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">{entry.summary}</p>
      <p className="text-xs text-stone-400 leading-relaxed">{entry.bio}</p>
    </div>

    <SpecTable
      rows={[
        { label: 'Lokasi Utama', value: entry.location },
        { label: 'Jadwal Aktif', value: entry.schedule },
        ...entry.specs,
      ]}
    />

    {entry.dailySchedule && entry.dailySchedule.length > 0 && (
      <DailyScheduleTimeline
        slots={entry.dailySchedule}
        notes={entry.scheduleNotes}
        activeStatusNote={activeStatusNote}
      />
    )}
  </div>
);

const ScheduleInspector: React.FC<{
  entry: EncyclopediaCharacterEntry;
  activeStatusNote?: string;
}> = ({ entry, activeStatusNote }) => (
  <div className="space-y-4">
    <div className="flex items-start gap-4">
      <div className="w-20 h-20 rounded-xl bg-stone-950 border border-stone-700 overflow-hidden shrink-0 flex items-center justify-center">
        <ImageWithFallback
          src={entry.spriteUrl}
          alt={entry.name}
          className="w-full h-full object-cover object-top"
          fallback={<Users className="w-8 h-8 text-stone-500" />}
        />
      </div>
      <div className="min-w-0 space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
          {entry.isRobot ? 'Unit Robot' : 'Warga Desa'} · Rutinitas Harian
        </div>
        <h2 className="font-display text-lg font-bold text-stone-100 leading-tight">
          {entry.name}
        </h2>
        <p className="text-xs font-medium text-emerald-300">{entry.role}</p>
        <p className="text-xs text-stone-400 tabular-nums">{entry.schedule}</p>
      </div>
    </div>

    <SpecTable
      rows={[
        { label: 'Area Utama', value: entry.location },
        { label: 'Asal / Afiliasi', value: entry.origin },
      ]}
    />

    <DailyScheduleTimeline
      slots={entry.dailySchedule ?? []}
      notes={entry.scheduleNotes}
      activeStatusNote={activeStatusNote}
    />
  </div>
);

const AssetInspector: React.FC<{ entry: EncyclopediaAssetEntry }> = ({ entry }) => (
  <div className="space-y-4">
    <div className="space-y-2.5">
      <div className="w-full h-40 rounded-xl bg-stone-950 border border-stone-800 overflow-hidden flex items-center justify-center">
        {entry.customArt ? (
          <CustomIllustration kind={entry.customArt} size="lg" />
        ) : (
          <ImageWithFallback
            src={entry.imageUrl}
            alt={entry.name}
            className="w-full h-full object-contain p-2"
            fallback={<Building2 className="w-12 h-12 text-stone-500" />}
          />
        )}
      </div>
      {entry.secondaryImageUrl && (
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-stone-950 border border-stone-800">
          <div className="w-12 h-12 rounded-lg bg-stone-900 border border-stone-700 overflow-hidden shrink-0 flex items-center justify-center">
            <ImageWithFallback
              src={entry.secondaryImageUrl}
              alt={`${entry.name} aset pendamping`}
              className="w-full h-full object-contain p-1"
              fallback={<Building2 className="w-5 h-5 text-stone-500" />}
            />
          </div>
          <div className="text-xs text-stone-300">
            Bagian fasilitas terpadu dalam kompleks aset ini.
          </div>
        </div>
      )}
    </div>

    <div className="space-y-1">
      <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
        {entry.assetKind} · {entry.owner}
      </div>
      <h2 className="font-display text-lg font-bold text-stone-100 leading-tight">{entry.name}</h2>
      <p className="text-xs text-stone-400">{entry.location}</p>
    </div>

    <div className="bg-stone-950 border border-stone-800 rounded-xl p-3.5 space-y-2">
      <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">{entry.summary}</p>
      <p className="text-xs text-stone-400 leading-relaxed">{entry.details}</p>
    </div>

    <SpecTable rows={entry.specs} />
  </div>
);

const PertanianInspector: React.FC<{ entry: EncyclopediaPertanianEntry }> = ({ entry }) => (
  <div className="space-y-4">
    <div className="flex items-start gap-4">
      <div className="w-20 h-20 rounded-xl bg-stone-950 border border-stone-700 shrink-0 flex items-center justify-center">
        {entry.cropDef ? (
          <ItemIcon itemId={entry.cropDef.harvestId} size={56} />
        ) : entry.itemDef ? (
          <ItemIcon itemId={entry.itemDef.id} size={56} />
        ) : (
          <Sprout className="w-8 h-8 text-emerald-400" />
        )}
      </div>
      <div className="min-w-0 space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
          {entry.subgroupLabel}
        </div>
        <h2 className="font-display text-lg font-bold text-stone-100 leading-tight">
          {entry.name}
        </h2>
        <p className="text-xs text-stone-400">Sektor Pertanian &amp; Sarana Tani Desa Nusantara</p>
      </div>
    </div>

    <div className="bg-stone-950 border border-stone-800 rounded-xl p-3.5 space-y-2">
      <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">{entry.summary}</p>
      <p className="text-xs text-stone-400 leading-relaxed">{entry.details}</p>
    </div>

    <SpecTable rows={entry.specs} />
  </div>
);

const WildPlantInspector: React.FC<{ entry: EncyclopediaWildPlantEntry }> = ({ entry }) => (
  <div className="space-y-4">
    <div className="flex items-start gap-4">
      <div className="w-20 h-20 rounded-xl bg-stone-950 border border-stone-700 overflow-hidden shrink-0 flex items-center justify-center">
        {entry.itemId ? (
          <ItemIcon itemId={entry.itemId} size={56} />
        ) : entry.customArt ? (
          <CustomIllustration kind={entry.customArt} size="lg" />
        ) : (
          <ImageWithFallback
            src={entry.imageUrl}
            alt={entry.name}
            className="w-full h-full object-cover"
            fallback={<Trees className="w-9 h-9 text-emerald-400" />}
          />
        )}
      </div>
      <div className="min-w-0 space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
          {entry.subgroupLabel}
        </div>
        <h2 className="font-display text-lg font-bold text-stone-100 leading-tight">
          {entry.name}
        </h2>
        <p className="text-xs text-stone-400">{entry.location}</p>
      </div>
    </div>

    {entry.imageUrl && entry.itemId && (
      <div className="w-full h-36 rounded-xl bg-stone-950 border border-stone-800 overflow-hidden flex items-center justify-center">
        <ImageWithFallback
          src={entry.imageUrl}
          alt={`Pohon ${entry.name}`}
          className="w-full h-full object-contain p-2"
          fallback={<Trees className="w-10 h-10 text-emerald-400" />}
        />
      </div>
    )}

    <div className="bg-stone-950 border border-stone-800 rounded-xl p-3.5 space-y-2">
      <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">{entry.summary}</p>
      <p className="text-xs text-stone-400 leading-relaxed">{entry.details}</p>
    </div>

    <SpecTable rows={entry.specs} />
  </div>
);

const TmdItemInspector: React.FC<{ entry: EncyclopediaTmdItemEntry }> = ({ entry }) => (
  <div className="space-y-4">
    <div className="flex items-start gap-4">
      <div className="w-20 h-20 rounded-xl bg-stone-950 border border-stone-700 shrink-0 flex items-center justify-center">
        <ItemIcon itemId={entry.id} size={56} />
      </div>
      <div className="min-w-0 space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
          {entry.vendingCode ? `Vending Rak ${entry.vendingCode} · ` : ''}
          {entry.subgroupLabel}
        </div>
        <h2 className="font-display text-lg font-bold text-stone-100 leading-tight">
          {entry.item.name}
        </h2>
        <p className="text-xs text-stone-400">{entry.sourceLabel}</p>
      </div>
    </div>

    <div className="bg-stone-950 border border-stone-800 rounded-xl p-3.5">
      <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">{entry.item.description}</p>
    </div>

    <SpecTable rows={entry.specs} />
  </div>
);

const OtherItemInspector: React.FC<{ entry: EncyclopediaOtherItemEntry }> = ({ entry }) => (
  <div className="space-y-4">
    <div className="flex items-start gap-4">
      <div className="w-20 h-20 rounded-xl bg-stone-950 border border-stone-700 shrink-0 flex items-center justify-center">
        <ItemIcon itemId={entry.id} size={56} />
      </div>
      <div className="min-w-0 space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
          {entry.subgroupLabel}
        </div>
        <h2 className="font-display text-lg font-bold text-stone-100 leading-tight">
          {entry.item.name}
        </h2>
        <p className="text-xs text-stone-400">{entry.sourceLabel}</p>
      </div>
    </div>

    <div className="bg-stone-950 border border-stone-800 rounded-xl p-3.5">
      <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">{entry.item.description}</p>
    </div>

    <SpecTable rows={entry.specs} />
  </div>
);
