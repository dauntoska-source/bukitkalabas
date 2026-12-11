import type { CropDef, ItemDef, Season, WeatherType } from '../types/game.ts';

export const SEASON_ORDER: Season[] = ['MARENG', 'KEMARAU', 'LABUH', 'PENGHUJAN'];
export const DAYS_PER_SEASON = 28;
export const REAL_SECONDS_PER_DAY = 720; // 1 hari penuh 24 jam (06:00..06:00) = 12 menit waktu nyata (2 menit game/detik)
export const DAY_START_MINUTES = 360;    // 06:00
export const DAY_MAX_MINUTES = 1800;     // 06:00 pagi berikutnya (siklus 24 jam penuh)

export const MAX_PLAYER_LEVEL = 9;
const BASE_BAG_SLOTS = 9;
export const SLOTS_PER_BAG_UPGRADE = 3;
export const XP_SPEED_BONUS_MAX_PCT = 3;

interface PlayerLevelSpec {
  level: number;
  title: string;
  minXp: number;
  maxXp: number | null;
  maxStat: number;
  bagSlots: number;
  levelSpeedBonusPct: number;
}

export const PLAYER_LEVEL_SPECS: PlayerLevelSpec[] = [
  { level: 1, title: 'Petani Pemula', minXp: 0, maxXp: 199, maxStat: 100, bagSlots: 9, levelSpeedBonusPct: 0 },
  { level: 2, title: 'Penggarap Terampil', minXp: 200, maxXp: 299, maxStat: 125, bagSlots: 12, levelSpeedBonusPct: 4 },
  { level: 3, title: 'Peladang Ulet', minXp: 300, maxXp: 399, maxStat: 150, bagSlots: 15, levelSpeedBonusPct: 8 },
  { level: 4, title: 'Penanam Andalan', minXp: 400, maxXp: 499, maxStat: 175, bagSlots: 18, levelSpeedBonusPct: 12 },
  { level: 5, title: 'Mandor Kebun', minXp: 500, maxXp: 599, maxStat: 200, bagSlots: 21, levelSpeedBonusPct: 16 },
  { level: 6, title: 'Perintis Tani', minXp: 600, maxXp: 699, maxStat: 225, bagSlots: 24, levelSpeedBonusPct: 20 },
  { level: 7, title: 'Ahli Agraria', minXp: 700, maxXp: 799, maxStat: 250, bagSlots: 27, levelSpeedBonusPct: 25 },
  { level: 8, title: 'Empu Nusantara', minXp: 800, maxXp: 899, maxStat: 275, bagSlots: 30, levelSpeedBonusPct: 30 },
  { level: 9, title: 'Master Agraria', minXp: 900, maxXp: null, maxStat: 300, bagSlots: 33, levelSpeedBonusPct: 36 },
];

export function getPlayerLevel(xp: number): number {
  if (xp < 200) return 1;
  return Math.min(MAX_PLAYER_LEVEL, Math.floor(xp / 100));
}

export function getPlayerLevelSpec(level: number): PlayerLevelSpec {
  const clamped = Math.max(1, Math.min(MAX_PLAYER_LEVEL, Math.floor(level)));
  return PLAYER_LEVEL_SPECS[clamped - 1];
}

export function getLevelMinXp(level: number): number {
  return getPlayerLevelSpec(level).minXp;
}

export function getNextLevelXp(level: number): number | null {
  const clamped = Math.max(1, Math.min(MAX_PLAYER_LEVEL, Math.floor(level)));
  if (clamped >= MAX_PLAYER_LEVEL) return null;
  return getPlayerLevelSpec(clamped + 1).minXp;
}

export function getBagCapacity(bagLevel: number): number {
  const clamped = Math.max(1, Math.min(MAX_PLAYER_LEVEL, bagLevel));
  return BASE_BAG_SLOTS + (clamped - 1) * SLOTS_PER_BAG_UPGRADE;
}

export function getMaxPlayerStat(level: number): number {
  return getPlayerLevelSpec(level).maxStat;
}

function getXpProgressInLevel(xp: number): number {
  const safeXp = Math.max(0, Number.isFinite(xp) ? xp : 0);
  const level = getPlayerLevel(safeXp);
  const minXp = getLevelMinXp(level);
  const nextXp = getNextLevelXp(level);
  if (nextXp === null || nextXp <= minXp) return 1;
  return Math.max(0, Math.min(1, (safeXp - minXp) / (nextXp - minXp)));
}

export function getXpSpeedBonusPct(xp: number): number {
  return getXpProgressInLevel(xp) * XP_SPEED_BONUS_MAX_PCT;
}

/**
 * Calibrated movement speed in tiles/sec:
 * - Level 1 max stat (Speed 100, 0 XP bonus): (3.2 + 2.1) * 1.2 = 6.36 tiles/sec (exact 0.6x of 10.6 tiles/sec)
 * - Scales proportionally for any Speed stat, plus per-level bonus (+0%..+36%) & in-level XP progress (+0%..+3%).
 */
export function getPlayerMoveSpeedTiles(statsSpeed: number, xp: number): number {
  const safeSpeed = Math.max(0, Number.isFinite(statsSpeed) ? statsSpeed : 0);
  const baseScaled = (3.2 + (safeSpeed / 100) * 2.1) * 1.2;
  const spec = getPlayerLevelSpec(getPlayerLevel(xp));
  const totalBonusPct = spec.levelSpeedBonusPct + getXpSpeedBonusPct(xp);
  return baseScaled * (1 + totalBonusPct / 100);
}

export function roundUpToFive(value: number): number {
  if (value === 0) return 0;
  return value > 0 ? Math.ceil(value / 5) * 5 : -Math.ceil(Math.abs(value) / 5) * 5;
}

interface SeasonMeta {
  id: Season;
  name: string;
  subtitle: string;
  description: string;
  rainfallRange: string;
  accentHex: string;
  tintHex: string;
  weatherWeights: Record<WeatherType, number>;
}

export const SEASONS: Record<Season, SeasonMeta> = {
  MARENG: {
    id: 'MARENG',
    name: 'Mareng',
    subtitle: 'Peralihan Hujan ke Kemarau',
    description: 'Angin sejuk berhembus dari timur, curah hujan mulai berkurang bertahap. Tanah masih menyimpan kelembapan sisa hujan.',
    rainfallRange: 'Curah hujan sedang (15–35 mm/hari)',
    accentHex: '#D97706',
    tintHex: 'rgba(217, 119, 6, 0.06)',
    weatherWeights: { CERAH: 35, BERAWAN: 30, GERIMIS: 25, HUJAN_DERAS: 10 },
  },
  KEMARAU: {
    id: 'KEMARAU',
    name: 'Kemarau',
    subtitle: 'Musim Panas & Kering',
    description: 'Matahari bersinar terik sepanjang hari dan hujan sangat jarang turun. Penyiraman rutin wajib dilakukan agar tanaman tidak layu.',
    rainfallRange: 'Curah hujan sangat rendah (0–5 mm/hari)',
    accentHex: '#EA580C',
    tintHex: 'rgba(234, 88, 12, 0.08)',
    weatherWeights: { CERAH: 72, BERAWAN: 20, GERIMIS: 7, HUJAN_DERAS: 1 },
  },
  LABUH: {
    id: 'LABUH',
    name: 'Labuh',
    subtitle: 'Peralihan Kemarau ke Hujan',
    description: 'Awan mendung mulai menyelimuti langit Nusantara. Hujan rintik turun berkala menyuburkan kembali tanah yang kering.',
    rainfallRange: 'Curah hujan meningkat (20–45 mm/hari)',
    accentHex: '#0D9488',
    tintHex: 'rgba(13, 148, 136, 0.06)',
    weatherWeights: { CERAH: 22, BERAWAN: 28, GERIMIS: 35, HUJAN_DERAS: 15 },
  },
  PENGHUJAN: {
    id: 'PENGHUJAN',
    name: 'Penghujan',
    subtitle: 'Musim Hujan Lebat',
    description: 'Curah hujan lokal tinggi menyirami seluruh ladang hampir setiap hari. Tanaman sawah dan air tumbuh sangat cepat.',
    rainfallRange: 'Curah hujan tinggi (45–90 mm/hari)',
    accentHex: '#0284C7',
    tintHex: 'rgba(2, 132, 199, 0.08)',
    weatherWeights: { CERAH: 10, BERAWAN: 15, GERIMIS: 35, HUJAN_DERAS: 40 },
  },
};

export const WEATHER_LABELS: Record<WeatherType, { label: string; mmRange: [number, number]; watersCrops: boolean }> = {
  CERAH: { label: 'Cerah Terik', mmRange: [0, 0], watersCrops: false },
  BERAWAN: { label: 'Berawan', mmRange: [0, 3], watersCrops: false },
  GERIMIS: { label: 'Gerimis', mmRange: [12, 26], watersCrops: true },
  HUJAN_DERAS: { label: 'Hujan Deras', mmRange: [45, 88], watersCrops: true },
};

// 12 Seasonal Crops (3 per Indonesian season)
export const CROPS: Record<string, CropDef> = {
  // === MARENG (3 tanaman) ===
  cabai_rawit: {
    id: 'cabai_rawit',
    seedId: 'bibit_cabai_rawit',
    harvestId: 'panen_cabai_rawit',
    name: 'Cabai',
    season: 'MARENG',
    growthDays: 4,
    regrowDays: 2,
    rainPreference: 'SEDANG',
    seedPrice: 70,
    sellPrice: 95,
    description: 'Dapat dipanen berulang setiap 2 hari! Pedas dan sangat dicari pasar online.',
    colors: { sprout: '#4D7C0F', leaf: '#15803D', fruit: '#EF4444' },
  },
  bawang_merah: {
    id: 'bawang_merah',
    seedId: 'bibit_bawang_merah',
    harvestId: 'panen_bawang_merah',
    name: 'Bawang Merah',
    season: 'MARENG',
    growthDays: 3,
    rainPreference: 'RENDAH',
    seedPrice: 65,
    sellPrice: 185,
    description: 'Primadona musim Mareng! Nilai jual tinggi jika disiram rutin di cuaca cerah.',
    colors: { sprout: '#65A30D', leaf: '#166534', fruit: '#A21CAF' },
  },
  bawang_putih: {
    id: 'bawang_putih',
    seedId: 'bibit_bawang_putih',
    harvestId: 'panen_bawang_putih',
    name: 'Bawang Putih',
    season: 'MARENG',
    growthDays: 3,
    rainPreference: 'SEDANG',
    seedPrice: 60,
    sellPrice: 175,
    description: 'Bawang aromatik yang tumbuh baik di musim Mareng dan bernilai jual tinggi.',
    colors: { sprout: '#84CC16', leaf: '#4D7C0F', fruit: '#F5F5DC' },
  },

  // === KEMARAU (3 tanaman) ===
  jagung_manis: {
    id: 'jagung_manis',
    seedId: 'bibit_jagung_manis',
    harvestId: 'panen_jagung_manis',
    name: 'Jagung',
    season: 'KEMARAU',
    growthDays: 3,
    rainPreference: 'SEDANG',
    seedPrice: 40,
    sellPrice: 105,
    description: 'Tumbuh kokoh di musim Kemarau. Tumbuh optimal dengan penyiraman rutin.',
    colors: { sprout: '#65A30D', leaf: '#2E7D32', fruit: '#FACC15' },
  },
  kedelai: {
    id: 'kedelai',
    seedId: 'bibit_kedelai',
    harvestId: 'panen_kedelai',
    name: 'Kedelai',
    season: 'KEMARAU',
    growthDays: 2,
    rainPreference: 'RENDAH',
    seedPrice: 25,
    sellPrice: 65,
    description: 'Cepat panen dalam 2 hari dan cocok untuk musim Kemarau.',
    colors: { sprout: '#84CC16', leaf: '#4D7C0F', fruit: '#D97706' },
  },
  singkong: {
    id: 'singkong',
    seedId: 'bibit_singkong',
    harvestId: 'panen_singkong',
    name: 'Singkong',
    season: 'KEMARAU',
    growthDays: 3,
    rainPreference: 'RENDAH',
    droughtResistant: true,
    seedPrice: 20,
    sellPrice: 70,
    description: 'Tahan banting! Tidak akan layu meski lupa disiram saat Kemarau terik.',
    colors: { sprout: '#84CC16', leaf: '#3F6212', fruit: '#92400E' },
  },

  // === LABUH (3 tanaman) ===
  kacang_tanah: {
    id: 'kacang_tanah',
    seedId: 'bibit_kacang_tanah',
    harvestId: 'panen_kacang_tanah',
    name: 'Kacang',
    season: 'LABUH',
    growthDays: 3,
    rainPreference: 'SEDANG',
    seedPrice: 45,
    sellPrice: 120,
    description: 'Cocok ditanam saat hujan awal Labuh membasahi tanah gembur.',
    colors: { sprout: '#65A30D', leaf: '#16A34A', fruit: '#B45309' },
  },
  tomat_lokal: {
    id: 'tomat_lokal',
    seedId: 'bibit_tomat_lokal',
    harvestId: 'panen_tomat_lokal',
    name: 'Tomat',
    season: 'LABUH',
    growthDays: 4,
    regrowDays: 2,
    rainPreference: 'SEDANG',
    seedPrice: 75,
    sellPrice: 105,
    description: 'Berbuah terus-menerus setiap 2 hari setelah panen pertama.',
    colors: { sprout: '#4D7C0F', leaf: '#15803D', fruit: '#DC2626' },
  },
  terong_ungu: {
    id: 'terong_ungu',
    seedId: 'bibit_terong_ungu',
    harvestId: 'panen_terong_ungu',
    name: 'Terong',
    season: 'LABUH',
    growthDays: 3,
    rainPreference: 'SEDANG',
    seedPrice: 55,
    sellPrice: 150,
    description: 'Tumbuh subur dengan curah hujan gerimis musim Labuh.',
    colors: { sprout: '#65A30D', leaf: '#14532D', fruit: '#7E22CE' },
  },

  // === PENGHUJAN (3 tanaman) ===
  padi_sawah: {
    id: 'padi_sawah',
    seedId: 'bibit_padi_sawah',
    harvestId: 'panen_padi_sawah',
    name: 'Padi',
    season: 'PENGHUJAN',
    growthDays: 4,
    rainPreference: 'TINGGI',
    waterLover: true,
    seedPrice: 50,
    sellPrice: 165,
    description: 'Padi unggulan! Tumbuh lebih cepat saat turun hujan deras.',
    colors: { sprout: '#4ADE80', leaf: '#16A34A', fruit: '#EAB308' },
  },
  kangkung: {
    id: 'kangkung',
    seedId: 'bibit_kangkung',
    harvestId: 'panen_kangkung',
    name: 'Kangkung',
    season: 'PENGHUJAN',
    growthDays: 2,
    rainPreference: 'TINGGI',
    waterLover: true,
    seedPrice: 25,
    sellPrice: 70,
    description: 'Sayuran super cepat panen yang sangat menyukai limpahan air hujan.',
    colors: { sprout: '#34D399', leaf: '#059669', fruit: '#10B981' },
  },
  talas: {
    id: 'talas',
    seedId: 'bibit_talas',
    harvestId: 'panen_talas',
    name: 'Talas',
    season: 'PENGHUJAN',
    growthDays: 4,
    rainPreference: 'TINGGI',
    waterLover: true,
    seedPrice: 85,
    sellPrice: 270,
    description: 'Umbi berdaun lebar bernilai jual tinggi di puncak musim Penghujan.',
    colors: { sprout: '#22C55E', leaf: '#047857', fruit: '#7C3AED' },
  },
};

export const ITEMS: Record<string, ItemDef> = {
  // Tools (Slots 1-4)
  tool_hoe: {
    id: 'tool_hoe',
    name: 'Cangkul',
    category: 'TOOL',
    toolKind: 'HOE',
    description: 'Menggemburkan tanah kebun untuk ditanami bibit.',
    iconColor: '#94A3B8',
    accentColor: '#78350F',
  },
  tool_watering_can: {
    id: 'tool_watering_can',
    name: 'Ember Siram',
    category: 'TOOL',
    toolKind: 'WATERING_CAN',
    description: 'Menyiram tanah & tanaman. Isi ulang di Sumur atau Sungai Hutan.',
    iconColor: '#38BDF8',
    accentColor: '#0284C7',
  },
  tool_axe: {
    id: 'tool_axe',
    name: 'Kapak',
    category: 'TOOL',
    toolKind: 'AXE',
    description: 'Menebang pohon kayu di Hutan & membersihkan ranting.',
    iconColor: '#CBD5E1',
    accentColor: '#92400E',
  },
  tool_scythe: {
    id: 'tool_scythe',
    name: 'Sabit',
    category: 'TOOL',
    toolKind: 'SCYTHE',
    description: 'Memanen tanaman siap panen & membabat rumput liar.',
    iconColor: '#E2E8F0',
    accentColor: '#B45309',
  },

  // Resources & Forageables
  kayu_hutan: {
    id: 'kayu_hutan',
    name: 'Kayu',
    category: 'RESOURCE',
    sellPrice: 25,
    description: 'Kayu keras hasil tebangan dari Hutan sebelah kanan.',
    iconColor: '#92400E',
    accentColor: '#D97706',
  },
  batu_alam: {
    id: 'batu_alam',
    name: 'Batu',
    category: 'RESOURCE',
    sellPrice: 20,
    description: 'Batu kali dari ladang dan tepi hutan.',
    iconColor: '#64748B',
    accentColor: '#94A3B8',
  },
  jamur_liar: {
    id: 'jamur_liar',
    name: 'Jamur',
    category: 'FORAGE',
    sellPrice: 65,
    restoreHealth: 25,
    restoreMood: 15,
    description: 'Jamur segar dari Hutan. Bisa dimakan atau dijual online.',
    iconColor: '#FDE68A',
    accentColor: '#B45309',
  },
  daun_herbal: {
    id: 'daun_herbal',
    name: 'Daun Herbal',
    category: 'FORAGE',
    sellPrice: 90,
    restoreHealth: 40,
    restoreMood: 20,
    description: 'Tanaman obat hutan tropis berkhasiat memulihkan stamina.',
    iconColor: '#34D399',
    accentColor: '#065F46',
  },
  akar_ginseng: {
    id: 'akar_ginseng',
    name: 'Akar Ginseng Jawa',
    category: 'FORAGE',
    sellPrice: 280,
    restoreHealth: 75,
    restoreMood: 35,
    boostSpeed: 25,
    description: 'Temuan langka di dalam Hutan! Bernilai tinggi di Pasar Online.',
    iconColor: '#FBBF24',
    accentColor: '#78350F',
  },

  // Area 1D — Kebun PT TMD Orchard Fruits
  buah_mangga: {
    id: 'buah_mangga',
    name: 'Mangga',
    category: 'CROP',
    sellPrice: 450,
    restoreHealth: 40,
    restoreMood: 35,
    description: 'Mangga premium dari pohon abadi di Area 1D (Kebun PT TMD).',
    iconColor: '#F59E0B',
    accentColor: '#16A34A',
  },
  buah_durian: {
    id: 'buah_durian',
    name: 'Durian',
    category: 'CROP',
    sellPrice: 1200,
    restoreHealth: 80,
    restoreMood: 55,
    description: 'Raja buah dari Area 1D (Kebun PT TMD)! Harga jual sangat tinggi di pasar online.',
    iconColor: '#CA8A04',
    accentColor: '#713F12',
  },
  kelapa_gading: {
    id: 'kelapa_gading',
    name: 'Kelapa',
    category: 'CROP',
    sellPrice: 380,
    restoreHealth: 35,
    restoreMood: 35,
    boostSpeed: 30,
    description: 'Kelapa muda menyegarkan dari Area 1D (Kebun PT TMD).',
    iconColor: '#FACC15',
    accentColor: '#15803D',
  },
  buah_kalabas: {
    id: 'buah_kalabas',
    name: 'Buah Kalabas',
    category: 'CROP',
    sellPrice: 10,
    description: 'Buah keras dari pohon kalabas tua di Area 1C milik PT TMD (tidak dapat dimakan).',
    iconColor: '#4D7C0F',
    accentColor: '#BEF264',
  },

  // Pinggiran Kali Fish (hanya 3 jenis: wader paling murah, lele sedang, tomang paling mahal)
  ikan_wader: {
    id: 'ikan_wader',
    name: 'Ikan Wader',
    category: 'FISH',
    sellPrice: 85,
    restoreHealth: 20,
    restoreMood: 15,
    description: 'Ikan kecil lincah yang hanyut di arus sungai Pinggiran Kali. Harga jual paling terjangkau.',
    iconColor: '#94A3B8',
    accentColor: '#E2E8F0',
  },
  ikan_lele: {
    id: 'ikan_lele',
    name: 'Ikan Lele',
    category: 'FISH',
    sellPrice: 240,
    restoreHealth: 40,
    restoreMood: 25,
    description: 'Ikan berkumis khas sungai Nusantara dengan nilai jual menengah di TaniNet.',
    iconColor: '#334155',
    accentColor: '#64748B',
  },
  ikan_tomang: {
    id: 'ikan_tomang',
    name: 'Ikan Tomang',
    category: 'FISH',
    sellPrice: 680,
    restoreHealth: 70,
    restoreMood: 40,
    description: 'Ikan predator sungai besar bercorak loreng. Ikan tangkapan paling mahal dari Pinggiran Kali!',
    iconColor: '#0F766E',
    accentColor: '#F59E0B',
  },

  // Anti-Robot Lab Weapons (Rewards from defeating the Brown Robot)
  weapon_sword: {
    id: 'weapon_sword',
    name: 'Pedang Baja Lab',
    category: 'WEAPON',
    weaponKind: 'SWORD',
    sellPrice: 50_000,
    description: 'Pedang tajam peninggalan laboratorium penelitian. Memberikan tebasan kuat (38 Dmg) untuk mengalahkan Robot Coklat.',
    iconColor: '#38BDF8',
    accentColor: '#F59E0B',
  },
  weapon_rifle: {
    id: 'weapon_rifle',
    name: 'Senapan Energi Lab',
    category: 'WEAPON',
    weaponKind: 'RIFLE',
    sellPrice: 75_000,
    description: 'Senapan jarak jauh peninggalan laboratorium penelitian. Menembakkan peluru energi (45 Dmg) ke Robot Coklat dari jauh.',
    iconColor: '#F59E0B',
    accentColor: '#92400E',
  },

  pupuk_kompos: {
    id: 'pupuk_kompos',
    name: 'Pupuk Organik',
    category: 'CONSUMABLE',
    buyPrice: 35,
    sellPrice: 15,
    description: 'Taburkan di tanah cangkulan agar nilai jual panen berlipat 1.5x!',
    iconColor: '#78350F',
    accentColor: '#84CC16',
  },

  // Vending Machine TMD — Makanan (banyak +Health, minor Mood/Speed)
  // Konversi harga ritel Indonesia terkini: 1.000 IDR = 5 EG
  roti_tawar: {
    id: 'roti_tawar',
    name: 'Roti Tawar',
    category: 'CONSUMABLE',
    buyPrice: 80,
    sellPrice: 40,
    restoreHealth: 35,
    restoreMood: 5,
    description: 'Roti tawar lembut bergizi (~Rp16.000). Cepat mengisi tenaga dasar saat bertani.',
    iconColor: '#F59E0B',
    accentColor: '#FEF3C7',
  },
  kebab_turki: {
    id: 'kebab_turki',
    name: 'Kebab',
    category: 'CONSUMABLE',
    buyPrice: 120,
    sellPrice: 60,
    restoreHealth: 50,
    restoreMood: 5,
    boostSpeed: 5,
    description: 'Tortilla panggang isi daging sapi berbumbu dan sayuran segar (~Rp24.000).',
    iconColor: '#D97706',
    accentColor: '#EF4444',
  },
  hamburger_beef: {
    id: 'hamburger_beef',
    name: 'Hamburger',
    category: 'CONSUMABLE',
    buyPrice: 175,
    sellPrice: 85,
    restoreHealth: 65,
    restoreMood: 10,
    boostSpeed: 5,
    description: 'Burger daging sapi panggang lengkap dengan keju leleh dan selada (~Rp35.000).',
    iconColor: '#EA580C',
    accentColor: '#FACC15',
  },
  sushi_roll: {
    id: 'sushi_roll',
    name: 'Sushi',
    category: 'CONSUMABLE',
    buyPrice: 210,
    sellPrice: 105,
    restoreHealth: 75,
    restoreMood: 15,
    boostSpeed: 5,
    description: 'Paket sushi roll salmon segar gulung nori dan nasi pulen (~Rp42.000).',
    iconColor: '#F97316',
    accentColor: '#1E293B',
  },
  ramen_hangat: {
    id: 'ramen_hangat',
    name: 'Ramen',
    category: 'CONSUMABLE',
    buyPrice: 275,
    sellPrice: 135,
    restoreHealth: 95,
    restoreMood: 15,
    boostSpeed: 5,
    description: 'Semangkuk ramen kuah kaldu gurih dengan telur rebus & chashu (~Rp55.000).',
    iconColor: '#DC2626',
    accentColor: '#FDE047',
  },

  // Vending Machine TMD — Minuman (banyak +Speed, minor Health/Mood)
  chocolatos_boba: {
    id: 'chocolatos_boba',
    name: 'Chocolatos Boba',
    category: 'CONSUMABLE',
    buyPrice: 70,
    sellPrice: 35,
    restoreHealth: 10,
    restoreMood: 10,
    boostSpeed: 30,
    description: 'Minuman cokelat pekat dingin dengan mutiara boba kenyal (~Rp14.000).',
    iconColor: '#78350F',
    accentColor: '#F59E0B',
  },
  hot_espresso: {
    id: 'hot_espresso',
    name: 'Hot Espresso',
    category: 'CONSUMABLE',
    buyPrice: 90,
    sellPrice: 45,
    restoreHealth: 5,
    restoreMood: 5,
    boostSpeed: 40,
    description: 'Ekstrak kopi hitam panas pekat (~Rp18.000). Seketika memacu kecepatan kerja.',
    iconColor: '#451A03',
    accentColor: '#D97706',
  },
  iced_americano: {
    id: 'iced_americano',
    name: 'Iced Americano',
    category: 'CONSUMABLE',
    buyPrice: 110,
    sellPrice: 55,
    restoreHealth: 5,
    restoreMood: 10,
    boostSpeed: 50,
    description: 'Espresso dingin segar dengan es batu bening (~Rp22.000) penambah fokus.',
    iconColor: '#292524',
    accentColor: '#38BDF8',
  },
  milkshake_segar: {
    id: 'milkshake_segar',
    name: 'Milkshake',
    category: 'CONSUMABLE',
    buyPrice: 125,
    sellPrice: 60,
    restoreHealth: 15,
    restoreMood: 15,
    boostSpeed: 45,
    description: 'Susu kocok lembut dingin berbusa krim vanila-stroberi (~Rp25.000).',
    iconColor: '#F472B6',
    accentColor: '#FDF2F8',
  },
  hot_cappuccino: {
    id: 'hot_cappuccino',
    name: 'Hot Cappuccino',
    category: 'CONSUMABLE',
    buyPrice: 140,
    sellPrice: 70,
    restoreHealth: 10,
    restoreMood: 10,
    boostSpeed: 60,
    description: 'Kopi panas berbusa susu tebal bertabur kayu manis (~Rp28.000).',
    iconColor: '#92400E',
    accentColor: '#FEF3C7',
  },
  iced_matcha: {
    id: 'iced_matcha',
    name: 'Iced Matcha',
    category: 'CONSUMABLE',
    buyPrice: 150,
    sellPrice: 75,
    restoreHealth: 10,
    restoreMood: 15,
    boostSpeed: 65,
    description: 'Teh hijau matcha Jepang dingin dengan susu segar (~Rp30.000) tinggi energi.',
    iconColor: '#16A34A',
    accentColor: '#BBF7D0',
  },
  hot_mocca: {
    id: 'hot_mocca',
    name: 'Hot Mocca',
    category: 'CONSUMABLE',
    buyPrice: 170,
    sellPrice: 85,
    restoreHealth: 10,
    restoreMood: 15,
    boostSpeed: 75,
    description: 'Perpaduan espresso panas, cokelat premium, dan susu hangat (~Rp34.000).',
    iconColor: '#7C2D12',
    accentColor: '#FDE68A',
  },

  // Vending Machine TMD — Rokok Putihan (KHUSUS +Mood saja)
  rokok_camel: {
    id: 'rokok_camel',
    name: 'Camel',
    category: 'CONSUMABLE',
    buyPrice: 165,
    sellPrice: 80,
    restoreMood: 45,
    description: 'Rokok putihan klasik beraroma khas (~Rp33.000). Hanya memulihkan Mood.',
    iconColor: '#EAB308',
    accentColor: '#FEF08A',
  },
  rokok_dunhill: {
    id: 'rokok_dunhill',
    name: 'Dunhill',
    category: 'CONSUMABLE',
    buyPrice: 175,
    sellPrice: 85,
    restoreMood: 50,
    description: 'Rokok putihan potongan halus kemasan merah elegan (~Rp35.000). Hanya menambah Mood.',
    iconColor: '#B91C1C',
    accentColor: '#F8FAFC',
  },
  rokok_lucky_strike: {
    id: 'rokok_lucky_strike',
    name: 'Lucky Strike',
    category: 'CONSUMABLE',
    buyPrice: 180,
    sellPrice: 90,
    restoreMood: 55,
    description: 'Rokok putihan panggang klasik bermotif lingkaran merah (~Rp36.000). Hanya menambah Mood.',
    iconColor: '#DC2626',
    accentColor: '#F1F5F9',
  },
  rokok_esse: {
    id: 'rokok_esse',
    name: 'Esse',
    category: 'CONSUMABLE',
    buyPrice: 210,
    sellPrice: 105,
    restoreMood: 65,
    description: 'Rokok putihan batang ramping ringan menyegarkan (~Rp42.000). Hanya menambah Mood.',
    iconColor: '#0284C7',
    accentColor: '#E0F2FE',
  },
  rokok_mild_seven: {
    id: 'rokok_mild_seven',
    name: 'Mild Seven',
    category: 'CONSUMABLE',
    buyPrice: 250,
    sellPrice: 125,
    restoreMood: 80,
    description: 'Rokok putihan impor filter arang halus (~Rp50.000). Hanya memulihkan Mood tinggi.',
    iconColor: '#1D4ED8',
    accentColor: '#DBEAFE',
  },
  rokok_marlboro: {
    id: 'rokok_marlboro',
    name: 'Marlboro',
    category: 'CONSUMABLE',
    buyPrice: 280,
    sellPrice: 140,
    restoreMood: 95,
    description: 'Rokok putihan premium favorit kelas atas (~Rp56.000). Pemulih Mood maksimal.',
    iconColor: '#EF4444',
    accentColor: '#FFFFFF',
  },
};

// Dynamically register all 12 seeds and 12 harvested crops into ITEMS
Object.values(CROPS).forEach((crop) => {
  ITEMS[crop.seedId] = {
    id: crop.seedId,
    name: `Bibit ${crop.name}`,
    category: 'SEED',
    cropId: crop.id,
    buyPrice: crop.seedPrice,
    sellPrice: Math.floor(crop.seedPrice * 0.5),
    description: `Musim ${SEASONS[crop.season].name} · Panen ${crop.growthDays} hari${crop.regrowDays ? ` (panen ulang ${crop.regrowDays}h)` : ''}.`,
    iconColor: crop.colors.leaf,
    accentColor: crop.colors.fruit,
  };

  ITEMS[crop.harvestId] = {
    id: crop.harvestId,
    name: crop.name,
    category: 'CROP',
    cropId: crop.id,
    sellPrice: crop.sellPrice,
    restoreHealth: 20,
    restoreMood: 15,
    description: `Hasil panen ${crop.name} berkualitas dari ladang Nusantara.`,
    iconColor: crop.colors.fruit,
    accentColor: crop.colors.leaf,
  };
});

ITEMS.panen_kopi_arabika = {
  id: 'panen_kopi_arabika',
  name: 'Biji Kopi Arabika',
  category: 'CROP',
  cropId: 'kopi_arabika',
  buyPrice: 185,
  sellPrice: 245,
  restoreHealth: 15,
  restoreMood: 40,
  boostSpeed: 20,
  description:
    'Biji ceri Kopi Arabika harum dari kebun abadi 6×6 Pak Wandi di Area 2A. Dipanen setiap 2 hari pada musim Labuh.',
  iconColor: '#78350F',
  accentColor: '#DC2626',
};

ITEMS.panen_tembakau_lokal = {
  id: 'panen_tembakau_lokal',
  name: 'Daun Tembakau Lokal',
  category: 'CROP',
  cropId: 'tembakau_lokal',
  buyPrice: 340,
  sellPrice: 460,
  description:
    'Daun Tembakau Lokal pilihan dari kebun 6×6 Pak Wandi di Area 2A. Ditanam musim Mareng & Kemarau (12 hari panen satu kali).',
  iconColor: '#65A30D',
  accentColor: '#FDE68A',
};

const ONLINE_TAX_RATE = 0.15;

export function getOnlineBuyPrice(baseBuyPrice: number): number {
  if (baseBuyPrice <= 0) return 0;
  return Math.round(baseBuyPrice * (1 + ONLINE_TAX_RATE));
}

export function getOnlineSellPrice(baseSellPrice: number): number {
  if (baseSellPrice <= 0) return 0;
  return Math.max(1, Math.round(baseSellPrice * (1 - ONLINE_TAX_RATE)));
}

export function isVidiaUnlocked(_year: number, _season: Season): boolean {
  return true;
}

export function isVidiaBuyableItem(itemId: string): boolean {
  const def = ITEMS[itemId];
  return Boolean(def && def.category !== 'TOOL' && (def.sellPrice ?? 0) > 0);
}

export function rollWeatherForSeason(season: Season): { weather: WeatherType; rainfallMm: number } {
  const weights = SEASONS[season].weatherWeights;
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  let picked: WeatherType = 'CERAH';
  for (const [w, weight] of Object.entries(weights) as [WeatherType, number][]) {
    r -= weight;
    if (r <= 0) {
      picked = w;
      break;
    }
  }
  const [minMm, maxMm] = WEATHER_LABELS[picked].mmRange;
  const rainfallMm = minMm === maxMm ? minMm : Math.round(minMm + Math.random() * (maxMm - minMm));
  return { weather: picked, rainfallMm };
}
