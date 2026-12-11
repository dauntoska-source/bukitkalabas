import { CROPS, getOnlineSellPrice, ITEMS, SEASONS } from './cropsAndItems';
import { VENDING_CATALOG, type VendingSection } from './vendingItems';
import {
  ARCADE_BUILDING_IMAGE_URL,
  BALAI_DESA_IMAGE_URL,
  FARMER_IMAGE_URL,
  FRUIT_TREE_IMAGE_URL,
  JATI_TREE_IMAGE_URL,
  KALABAS_TREE_IMAGE_URL,
  KBT1_IMAGE_URL,
  KBT2_IMAGE_URL,
  LAB_BUILDING_IMAGE_URL,
  PLAYER_HOUSE_IMAGE_URL,
  PT3_BUILDING_IMAGE_URL,
  RUMAH_BLOK_BARAT_IMAGE_URL,
  RUMAH_JONI_IMAGE_URL,
  RUMAH_KOSONG_01_IMAGE_URL,
  RUMAH_PAK_WANDI_IMAGE_URL,
  SWALAYAN_DESA_IMAGE_URL,
  VENDING_MACHINE_IMAGE_URL,
  WELL_IMAGE_URL,
} from '../utils/spriteLoader';
import { JONI_PORTRAIT_URL, PAK_WANDI_PORTRAIT_URL } from './npcDialogues';
import { VIDIA_SPRITE_URL } from '../engine/vidiaRenderer';
import { NIDYA_SPRITE_URL, ROBOT_API_SPRITE_URL } from '../engine/nidyaRenderer';
import { WAHYU_SPRITE_URL } from '../engine/wahyuRenderer';
import { BANG_DWI_SPRITE_URL } from '../engine/bangDwiRenderer';
import { TETEH_TINA_SPRITE_URL } from '../engine/tetehTinaRenderer';
import { BU_RINI_SPRITE_URL, PAK_HARTO_SPRITE_URL } from '../engine/hartoRiniRenderer';
import { ROBOT_TANAH_SPRITE_URL } from '../engine/robotRenderer';
import { PAK_SENO_SPRITE_URL } from '../engine/senoRanch';
import { BU_NURWATI_SPRITE_URL } from '../engine/buNurwatiRenderer';
import { MAHARANI_SPRITE_URL, RIANA_SPRITE_URL } from '../engine/maharaniRianaRenderer';
import type { CropDef, ItemDef } from '../types/game';

export type EncyclopediaSectionId =
  | 'WARGA'
  | 'JADWAL_RUTINITAS'
  | 'ASET_WARGA'
  | 'PERTANIAN'
  | 'ITEM_BERBURU'
  | 'ITEM_PT_TMD'
  | 'ITEM_LAINNYA';

export type ScheduleFilterSubgroup = 'ALL' | 'NPC' | 'ROBOT';
export type PertanianSubgroup = 'ALL' | 'CROP' | 'SEED' | 'TOOL';
export type ItemBerburuSubgroup = 'ALL' | 'FORAGE' | 'PERENNIAL_FRUIT' | 'TIMBER_FLORA' | 'FISH';
export type TmdItemSubgroup = 'ALL' | 'WEAPON' | 'VENDING_FOOD' | 'VENDING_DRINK' | 'VENDING_CIGARETTE';
export type OtherItemSubgroup = 'ALL' | 'RESOURCE';

interface EncyclopediaSpecRow {
  label: string;
  value: string;
}

export interface DailyScheduleSlot {
  timeRange: string;
  location: string;
  activity: string;
  modeGroup?: string;
}

export interface EncyclopediaCharacterEntry {
  id: string;
  name: string;
  role: string;
  origin: string;
  schedule: string;
  location: string;
  spriteUrl?: string;
  summary: string;
  bio: string;
  specs: EncyclopediaSpecRow[];
  dailySchedule?: DailyScheduleSlot[];
  scheduleNotes?: string[];
  isPlayer?: boolean;
  isRobot?: boolean;
}

export interface EncyclopediaAssetEntry {
  id: string;
  name: string;
  owner: string;
  assetKind: string;
  location: string;
  imageUrl?: string;
  secondaryImageUrl?: string;
  customArt?:
    | 'PETERNAKAN_SENO'
    | 'TAMBAK_WAHYU'
    | 'POS_JAGA_4B'
    | 'KAFE_ALUN_ALUN'
    | 'LAHAN_KEMBAR_4B'
    | 'GUA_LEMBAH_4A';
  summary: string;
  details: string;
  specs: EncyclopediaSpecRow[];
}

export interface EncyclopediaPertanianEntry {
  id: string;
  name: string;
  subgroup: Exclude<PertanianSubgroup, 'ALL'>;
  subgroupLabel: string;
  cropDef?: CropDef;
  itemDef?: ItemDef;
  summary: string;
  details: string;
  specs: EncyclopediaSpecRow[];
}

export interface EncyclopediaWildPlantEntry {
  id: string;
  name: string;
  subgroup: Exclude<ItemBerburuSubgroup, 'ALL'>;
  subgroupLabel: string;
  location: string;
  itemId?: string;
  imageUrl?: string;
  customArt?: 'RUMPUT_LIAR' | 'RANTING_KAYU' | 'TEMBAKAU_LOKAL' | 'KOPI_ARABIKA';
  harvestMethod: string;
  sellPrice?: number;
  restoreHealth?: number;
  restoreMood?: number;
  boostSpeed?: number;
  summary: string;
  details: string;
  specs: EncyclopediaSpecRow[];
}

export interface EncyclopediaTmdItemEntry {
  id: string;
  item: ItemDef;
  subgroup: Exclude<TmdItemSubgroup, 'ALL'>;
  subgroupLabel: string;
  sourceLabel: string;
  vendingCode?: string;
  vendingSection?: VendingSection;
  specs: EncyclopediaSpecRow[];
}

export interface EncyclopediaOtherItemEntry {
  id: string;
  item: ItemDef;
  subgroup: Exclude<OtherItemSubgroup, 'ALL'>;
  subgroupLabel: string;
  sourceLabel: string;
  specs: EncyclopediaSpecRow[];
}

export const ENCYCLOPEDIA_SECTIONS: Array<{
  id: EncyclopediaSectionId;
  label: string;
  shortDesc: string;
}> = [
  {
    id: 'WARGA',
    label: 'Warga',
    shortDesc: 'Pemain, penduduk desa, & unit robot (Robot Tanah & Robot Api)',
  },
  {
    id: 'JADWAL_RUTINITAS',
    label: 'Jadwal Rutinitas',
    shortDesc: 'Jadwal aktif harian 9 NPC warga desa & 2 unit robot tiap jam & area',
  },
  {
    id: 'ASET_WARGA',
    label: 'Aset Warga',
    shortDesc: 'Bangunan luar ruangan, lahan kebun, sumur, ternak, tambak & landmark desa',
  },
  {
    id: 'PERTANIAN',
    label: 'Pertanian',
    shortDesc: 'Tanaman budidaya 4 musim, bibit, pupuk, & tools',
  },
  {
    id: 'ITEM_BERBURU',
    label: 'Item Berburu',
    shortDesc: 'Hasil foraging hutan, buah pohon & tangkapan ikan sungai',
  },
  {
    id: 'ITEM_PT_TMD',
    label: 'Item PT TMD',
    shortDesc: 'Senjata lab riset & 18 produk Vending Machine TMD 24 Jam',
  },
  {
    id: 'ITEM_LAINNYA',
    label: 'Item Lainnya',
    shortDesc: 'Material dasar sumber daya alam (kayu hutan, batu ladang)',
  },
];

export const ENCYCLOPEDIA_CHARACTERS: EncyclopediaCharacterEntry[] = [
  {
    id: 'player',
    name: 'Kamu (Petani Utama)',
    role: 'Pemilik & Pengelola Kebun Nusantara',
    origin: 'Perintis Tani Area 0',
    schedule: '06.00 – 06.00 (Siklus harian aktif)',
    location: 'Area 0 · Rumah & Kebun Kita',
    spriteUrl: FARMER_IMAGE_URL,
    isPlayer: true,
    summary:
      'Petani ulet yang merintis lahan keluarga dari nol hingga mampu berjualan di pasar TaniNet, menyelidiki Lab PT TMD, serta menjalin kerja sama dengan warga desa.',
    bio: 'Setiap hari dimulai pukul 06.00 dari rumah di Area 0. Kamu bisa mencangkul hingga puluhan petak lahan (Utara, Tengah, dan Selatan), menyiram, memupuk dengan kompos, memanen, memancing di Sungai Kali, mengumpulkan flora liar di Hutan, bertani bersama Robot Tanah, serta ikut menjaga keseimbangan ekonomi desa lewat Yayasan PT3 dan Balai Desa.',
    specs: [
      { label: 'Peralatan Awal', value: 'Cangkul, Ember Siram, Kapak, Sabit' },
      { label: 'Batas Level', value: 'Level 1 – Level 9 (Master Agraria)' },
      { label: 'Kapasitas Tas', value: '9 – 33 slot (sesuai Level)' },
      { label: 'Fasilitas Rumah', value: 'Kulkas (75 slot), Lemari (75 slot), PC TaniNet, Kamar Mandi & WC' },
    ],
  },
  {
    id: 'vidia',
    name: 'Vidia',
    role: 'Pembeli Hasil Desa · Swalayan Desa',
    origin: 'Putri Pak Harto (Kepala Desa) & Bu Rini',
    schedule: 'Mulai Musim Labuh+ · 16.00 – 21.20',
    location: 'Area 1A · Swalayan Desa, Plaza Alun-Alun, Tepi Sungai & Halte KBT2',
    spriteUrl: VIDIA_SPRITE_URL,
    summary:
      'Petugas pengadaan hasil bumi Swalayan Desa yang membeli hasil panen, foraging, ikan, maupun barang milik pemain setiap sore hingga malam.',
    bio: 'Vidia mulai bertugas aktif sejak Musim Labuh tahun pertama (dan seterusnya). Pukul 16.00 ia berdiri menerima barang di depan Swalayan Desa (tanpa potongan pajak online 15%), pukul 17.00 berjalan santai antara Swalayan dan Balai Desa sambil tetap melayani jual-beli, pukul 18.00 menyusuri tepi sungai timur–selatan Area 1A, lalu menunggu KBT terakhir di Halte KBT2 hingga pulang pukul 21.20.',
    specs: [
      { label: 'Kehadiran Musim', value: 'Musim Labuh, Penghujan, dan Tahun 2+' },
      { label: 'Jam Terima Barang', value: '16.00 – 18.00 (Swalayan – Balai Desa)' },
      { label: 'Layanan', value: 'Beli panen, forage, ikan, kayu, batu & barang non-tool' },
      { label: 'Keunggulan', value: 'Bebas pajak TaniNet 15%' },
    ],
    dailySchedule: [
      {
        timeRange: '16.00 – 17.00',
        location: 'Depan Swalayan Desa (Area 1A)',
        activity: 'Membuka layanan pembelian langsung hasil panen, foraging, ikan & sumber daya bebas pajak 15%.',
      },
      {
        timeRange: '17.00 – 18.00',
        location: 'Swalayan – Balai Desa (Area 1A)',
        activity: 'Berjalan santai menyusuri plaza antara Swalayan dan Balai Desa sambil tetap melayani jual-beli.',
      },
      {
        timeRange: '18.00 – 21.00',
        location: 'Pinggiran Sungai Area 1A',
        activity: 'Berjalan santai menyusuri jalur tepi sungai bagian utara hingga timur–selatan Alun-Alun.',
      },
      {
        timeRange: '21.00 – 21.20',
        location: 'Halte KBT2 Area 1A',
        activity: 'Menunggu angkutan KBT terakhir dan berangkat pulang tepat pukul 21.20.',
      },
      {
        timeRange: '21.20 – 16.00',
        location: 'Di Luar Desa',
        activity: 'Beristirahat & mempersiapkan stok Swalayan untuk hari berikutnya.',
      },
    ],
    scheduleNotes: [
      'Baru hadir di desa mulai Musim Labuh Tahun 1 dan terus aktif pada musim-musim berikutnya.',
    ],
  },
  {
    id: 'nidya',
    name: 'Nidya',
    role: 'Calon CEO PT TMD · Peneliti & Pemilik Saham Keluarga',
    origin: 'CV Agraria Boga Utara · Tim Riset PT TMD',
    schedule: 'Mulai Musim Labuh+ · 16.00 – 22.00',
    location: 'Area 1C (Lab PT TMD) & Area 1A (Vending & AVG by TMD)',
    spriteUrl: NIDYA_SPRITE_URL,
    summary:
      'Putri pemilik saham utama PT TMD yang membidangi riset Lab Kalabas, jaringan halte KBT, Vending Machine TMD, hingga arena AVG by TMD bersama Robot Api.',
    bio: 'Didampingi pengawal mecha Robot Api, Nidya mulai hadir rutin sejak Musim Labuh Tahun 1. Setiap pukul 16.00 ia memeriksa pelataran Lab PT TMD di puncak Area 1C, lalu menuruni jalan aspal melewati Kebun Buah 1D menuju Area 1A untuk mengecek Vending Machine dan memantau operasional Arcade AVG by TMD hingga pulang pukul 22.00.',
    specs: [
      { label: 'Pengawal', value: 'Robot Api (Mecha plasma PT TMD)' },
      { label: 'Unit Bisnis', value: 'Lab PT TMD, Kebun 1D, KBT1/KBT2, Vending TMD, AVG by TMD' },
      { label: 'Lokasi Sore', value: 'Area 1C Lab (16.00) -> Area 1A (18.10–22.00)' },
      { label: 'Layanan', value: 'Informasi aset PT TMD & transaksi properti/kemitraan' },
    ],
    dailySchedule: [
      {
        timeRange: '16.00 – 16.30',
        location: 'Pelataran Lab PT TMD (Area 1C)',
        activity: 'Inspeksi harian riset Buah Kalabas dan fasilitas teknologi Lab bersama Robot Api.',
      },
      {
        timeRange: '16.30 – 18.10',
        location: 'Rute Lab 1C → Kebun Buah 1D → Area 1A',
        activity: 'Berjalan turun menyusuri jalan aspal Bukit Kalabas menuju kawasan niaga Alun-Alun.',
      },
      {
        timeRange: '18.10 – 18.45',
        location: 'Vending Machine TMD (Area 1A)',
        activity: 'Mengecek pasokan serta operasional 18 produk mesin ritel otomatis 24 jam.',
      },
      {
        timeRange: '18.45 – 22.00',
        location: 'Vending Machine & Arcade AVG by TMD (Area 1A)',
        activity: 'Memantau arena arcade dan melayani konsultasi kemitraan properti sebelum pulang pukul 22.00.',
      },
      {
        timeRange: '22.00 – 16.00',
        location: 'Di Luar Desa',
        activity: 'Kembali ke kantor pusat / kediaman keluarga pemegang saham PT TMD.',
      },
    ],
    scheduleNotes: [
      'Aktif muncul mulai Musim Labuh Tahun 1+ dan selalu dikawal ketat oleh unit Robot Api.',
    ],
  },
  {
    id: 'bu_nurwati',
    name: 'Bu Nurwati',
    role: 'Admin Umum PT TMD · Asisten Pribadi Nidya',
    origin: 'PT TMD · Divisi Administrasi & Operasional Lapangan',
    schedule: '06.00–12.00 & 15.00–18.00 (Setiap Hari)',
    location: 'Area 1C (Lab PT TMD), Area 1D (Kebun TMD) & Area 1A (Alun-Alun)',
    spriteUrl: BU_NURWATI_SPRITE_URL,
    summary:
      'Admin umum PT TMD sekaligus asisten kepercayaan Nidya yang rutin memantau operasional Lab Kalabas sejak pagi, turun memeriksa kawasan Kebun 1D dan Alun-Alun sebelum siang, lalu kembali bertugas ke Lab pukul 15.00.',
    bio: 'Bu Nurwati menjadi penghubung harian antara tim riset Lab PT TMD di puncak Area 1C dengan aktivitas usaha PT TMD di kawasan bawah (Kebun 1D, Vending Machine TMD, Halte KBT2, dan AVG by TMD di Area 1A). Selain mengecek kelancaran operasional sejak pukul 06.00 pagi, ia juga membantu mempersiapkan laporan serta agenda kunjungan sore Bu Nidya di Lab.',
    specs: [
      { label: 'Jabatan', value: 'Admin Umum PT TMD & Asisten Nidya' },
      { label: 'Patroli Pagi', value: '06.00 – 09.00 di Lab PT TMD (Area 1C)' },
      { label: 'Patroli Siang', value: '09.00 – 12.00 di Kebun 1D & Alun-Alun 1A (Vending/AVG)' },
      { label: 'Shift Sore', value: '12.00 – 15.00 Istirahat · 15.00 – 18.00 Kembali di Lab PT TMD' },
    ],
    dailySchedule: [
      {
        timeRange: '06.00 – 09.00',
        location: 'Lab PT TMD & Kebun Kalabas (Area 1C)',
        activity: 'Patroli pagi membuka operasional, memeriksa gerbang serta kompleks riset Lab PT TMD.',
      },
      {
        timeRange: '09.00 – 10.25',
        location: 'Kebun Buah PT TMD (Area 1D)',
        activity: 'Turun memantau lahan vulkanik dan kondisi pohon Mangga, Durian, serta Kelapa Gading.',
      },
      {
        timeRange: '10.25 – 12.00',
        location: 'Area 1A Alun-Alun (Vending, KBT2 & AVG)',
        activity: 'Memeriksa aset ritel PT TMD di kawasan Alun-Alun sebelum waktu istirahat siang.',
      },
      {
        timeRange: '12.00 – 15.00',
        location: 'Istirahat Siang (Di Luar Lapangan)',
        activity: 'Jeda istirahat tengah hari setelah meninjau seluruh unit lapangan PT TMD.',
      },
      {
        timeRange: '15.00 – 18.00',
        location: 'Lab PT TMD (Area 1C)',
        activity: 'Shift sore menyusun laporan operasional & menyiapkan agenda kunjungan sore Nidya.',
      },
      {
        timeRange: '18.00 – 06.00',
        location: 'Rumah Keluarga di Area 1B (Sisi Timur Jalan)',
        activity: 'Pulang ke rumah menemani putranya Joni beristirahat dan makan malam bersama.',
      },
    ],
  },
  {
    id: 'joni',
    name: 'Joni',
    role: 'Anak Bu Nurwati · Mahasiswa Teknologi & Riset Bukit Kalabas',
    origin: 'Area 1B (Rumah Keluarga) & Area 1C (Bukit Kalabas)',
    schedule: '10.00 – 16.00 Riset Bukit Kalabas · 16.00 – 10.00 Rumah Area 1B',
    location: 'Area 1C (Pelataran Lab PT TMD) & Area 1B (Rumah Pra-Tikungan)',
    spriteUrl: JONI_PORTRAIT_URL,
    summary:
      'Mahasiswa semester akhir ahli teknologi dan pemrograman yang meraih beasiswa penuh PT TMD atas dedikasi Bu Nurwati, rutin melakukan riset sensor dan komputasi botani di Bukit Kalabas setiap pukul 10.00–16.00.',
    bio: 'Sebagai calon ilmuwan teknologi muda yang dibesarkan oleh Bu Nurwati, Joni dipercaya oleh PT TMD untuk meneliti konduktivitas tanah vulkanik dan mikroklimat Buah Kalabas di puncak Area 1C. Setiap hari pukul 10.00 ia keluar dari rumah di Area 1B menyusuri jalan aspal menuju kompleks Lab PT TMD membawa perlengkapan sensor dan komputasi lapangan, lalu kembali pulang pada pukul 16.00 untuk beristirahat dan makan malam bersama ibunya.',
    specs: [
      { label: 'Hubungan Keluarga', value: 'Putra kandung Bu Nurwati' },
      { label: 'Status Akademik', value: 'Mahasiswa Semester Akhir (Beasiswa Penuh PT TMD)' },
      { label: 'Bidang Keahlian', value: 'Teknologi Sensor, Pemrograman & Telemetri Botani' },
      { label: 'Lokasi Riset', value: 'Bukit Kalabas & Pelataran Lab PT TMD (Area 1C)' },
      { label: 'Jadwal Riset Luar', value: '10.00 – 16.00 (Aktif di Peta Bukit Kalabas & 1B)' },
    ],
    dailySchedule: [
      {
        timeRange: '06.00 – 10.00',
        location: 'Rumah Bu Nurwati & Joni (Area 1B)',
        activity: 'Belajar mandiri, menguji script pemrograman, dan menyiapkan modul sensor di rumah.',
      },
      {
        timeRange: '10.00 – 10.25',
        location: 'Area 1B ➔ Bukit Kalabas',
        activity: 'Berjalan keluar dari rumah menyusuri jalan aspal menuju area riset Bukit Kalabas.',
      },
      {
        timeRange: '10.25 – 15.35',
        location: 'Pelataran Lab PT TMD (Area 1C Bukit Kalabas)',
        activity: 'Mengambil data telemetri tanah vulkanik, kalibrasi sensor kelembapan, dan analisis siklus Buah Kalabas.',
      },
      {
        timeRange: '15.35 – 16.00',
        location: 'Bukit Kalabas ➔ Area 1B',
        activity: 'Menyimpan data riset ke cloud dan berjalan pulang menuju rumah di Area 1B.',
      },
      {
        timeRange: '16.00 – 06.00',
        location: 'Rumah Keluarga (Area 1B)',
        activity: 'Beristirahat di rumah, makan malam bersama Bu Nurwati, dan menganalisis hasil riset harian.',
      },
    ],
  },
  {
    id: 'pak_wandi',
    name: 'Pak Wandi',
    role: 'Kakak Ayah Pemain (Pakde) · Petani Kopi & Tembakau Area 2A',
    origin: 'Area 2A · Pelataran Selatan Hutan & Sungai',
    schedule: '06.00 – 17.00 (Bertani di Kebun 6×6 Area 2A)',
    location: 'Area 2A · Seberang Jembatan Sungai Selatan',
    spriteUrl: PAK_WANDI_PORTRAIT_URL,
    summary:
      'Kakak kandung ayah pemain (Pakde) yang aktif bertani dari pukul 06.00 hingga 17.00 di pelataran selatan Area 2A, merawat lahan 6×6 Kopi Arabika dan 6×6 Tembakau Lokal serta menjual hasil panen segarnya.',
    bio: 'Pak Wandi adalah saudara tua ayah pemain yang tekun mengelola perkebunan keluarga di seberang jembatan selatan Area 2A. Di sebelah kanan rumah berdiri 36 pohon Kopi Arabika yang terus tumbuh sepanjang tahun dan dipanen 2 hari sekali selama musim Labuh. Di sebelah kiri rumah, Pak Wandi menanam Tembakau Lokal sekali panen (12 hari tumbuh) saat Mareng & Kemarau, lalu menanam tanaman musiman desa saat Labuh dan Penghujan.',
    specs: [
      { label: 'Hubungan Keluarga', value: 'Kakak Kandung Ayah Pemain (Pakde)' },
      { label: 'Aktivitas Harian', value: '06.00–17.00 Bertani di Kebun · 17.00–06.00 Di Rumah' },
      { label: 'Lahan Kanan (6×6)', value: 'Kopi Arabika · Tumbuh sepanjang tahun, panen q2 hari saat Labuh' },
      { label: 'Lahan Kiri (6×6)', value: 'Tembakau Lokal (12 hari, Mareng/Kemarau) & rotasi Labuh/Penghujan' },
    ],
    dailySchedule: [
      {
        timeRange: '06.00 – 17.00',
        location: 'Pelataran & Kebun 6×6 Kanan–Kiri (Area 2A)',
        activity: 'Berjalan merawat daun Tembakau Lokal/tanaman rotasi di kiri dan pohon Kopi Arabika di kanan rumah.',
      },
      {
        timeRange: '17.00 – 06.00',
        location: 'Di Dalam Rumah Hijau Pak Wandi (Area 2A)',
        activity: 'Beristirahat, menjemur daun tembakau pilihan, menyangrai kopi arabika, dan menerima kunjungan keponakan.',
      },
    ],
    scheduleNotes: [
      'Saat di kebun (06.00–17.00) sapalah Pak Wandi secara langsung; setelah 17.00 ketuk pintu rumah hijaunya.',
      'Pemain dapat membeli Biji Kopi Arabika, Daun Tembakau Lokal, maupun hasil panen rotasi langsung dari kios Pak Wandi saat musim panen tiba.',
    ],
  },
  {
    id: 'pak_seno',
    name: 'Pak Seno',
    role: 'Peternak Lokal · Pemilik Ternak Seno',
    origin: 'Lembah Barat Area 4B',
    schedule: '06.00 – 06.00 (Siaga penuh di Area 4B)',
    location: 'Area 4B · Peternakan Ternak Seno (Lembah Barat)',
    spriteUrl: PAK_SENO_SPRITE_URL,
    summary:
      'Peternak berpengalaman di Lembah Barat yang memelihara Kambing Jawa, Domba (Kambing Gembel), dan Sapi Lokal dalam kandang tiga sekat terpadu.',
    bio: 'Pak Seno tinggal di rumah peternakannya di ujung barat desa (Area 4B). Dengan dedikasi tinggi ia menjaga kebersihan kandang dan kesegaran pakan hijauan alami. Ia akrab berbincang soal teknik perawatan ternak, pakan rumput liar, serta sinergi sektor pertanian dan peternakan lewat Paguyuban PT3.',
    specs: [
      { label: 'Aset Utama', value: 'Rumah Peternak & Kandang 3 Sekat' },
      { label: 'Hewan Ternak', value: '4 Kambing Jawa · 4 Domba Gembel · 3 Sapiloka' },
      { label: 'Jalur Akses', value: 'Barat dari Area 4A Lembah Misteri atau Halte KBT1 Area 4B' },
      { label: 'Interaksi', value: 'Dialog peternakan & sentuh ternak di kandang' },
    ],
    dailySchedule: [
      {
        timeRange: '06.00 – 06.00 (Sepanjang Hari)',
        location: 'Kompleks Ternak Seno (Area 4B)',
        activity:
          'Berpatroli di halaman rumah peternak dan mengecek tiga petak kandang (4 Kambing Jawa, 4 Domba Gembel, 3 Sapiloka) serta padang rumput sekitar.',
      },
    ],
    scheduleNotes: [
      'Pak Seno tidak berpindah area dan selalu dapat ditemui di sekitar rumah serta kandang Area 4B sepanjang hari.',
    ],
  },
  {
    id: 'pak_wahyu',
    name: 'Pak Wahyu',
    role: 'Pengusaha Perikanan · Pemilik Tambak Mina Jaya',
    origin: 'Pesisir Selatan Area 3A',
    schedule: '06.00 – 18.00 Tambak 3A, Lahan Area 0 (Labuh/Penghujan), & Hutan',
    location: 'Area 3A (Tambak) · Area 0 Bawah-Kanan (Lahan 12×5 Musim Basah)',
    spriteUrl: WAHYU_SPRITE_URL,
    summary:
      'Ahli budidaya air payau pemilik Tambak Mina Jaya yang juga menggarap lahan basah 12×5 petak (Padi Sawah & Kangkung) di Area 0 sisi bawah-kanan khusus pada musim Labuh dan Penghujan.',
    bio: 'Setiap pagi pukul 06.00 Pak Wahyu memeriksa kincir oksigen dan tanggul tambak di Area 3A, berlanjut ke pantai dan dermaga pukul 09.00. Memasuki siang (12.00–16.00) di musim Labuh dan Penghujan ia naik ke Area 0 merawat lahan 12×5 miliknya di sebelah kanan sungai, sedangkan di musim Mareng dan Kemarau ia fokus penuh mengurusi tambaknya (plus patroli Hutan Timur tiap 3 hari sekali) hingga pulang beristirahat pukul 18.00.',
    specs: [
      { label: 'Jadwal Pagi', value: '06.00 Patroli Tambak · 09.00 Pantai & Dermaga' },
      { label: 'Jadwal Siang', value: '12.00 Lahan Area 0 (Labuh/Penghujan) · Tambak (Mareng/Kemarau)' },
      { label: 'Aset Utama', value: 'Tambak Mina Jaya (3A) & Lahan 12×5 Area 0 (Padi & Kangkung)' },
      { label: 'Jam Istirahat', value: '18.00 – 06.00 di dalam Rumah Tambak' },
    ],
    dailySchedule: [
      {
        timeRange: '06.00 – 09.00',
        location: 'Kawasan Tambak Mina Jaya (Area 3A)',
        activity: 'Memeriksa kincir oksigen, tanggul, pintu air, serta kolam Ikan, Udang, dan Lobster.',
      },
      {
        timeRange: '09.00 – 12.00',
        location: 'Pantai Barat & Dermaga Sampan (Area 3A)',
        activity: 'Berpatroli menyusuri garis pantai selatan dan memeriksa tali tambatan sampan di dermaga.',
      },
      {
        timeRange: '12.00 – 16.00',
        location: 'Lahan 12×5 Area 0 (Labuh & Penghujan) / Tambak 3A (Mareng & Kemarau)',
        activity:
          'Pada musim Labuh & Penghujan, berjalan naik ke sisi bawah-kanan Area 0 merawat 12×5 petak Padi Sawah & Kangkung. Di musim Mareng & Kemarau lahan dibiarkan bera sehingga Pak Wahyu fokus penuh di Tambak 3A (serta mengecek hulu air di Hutan Timur tiap 3 hari sekali).',
      },
      {
        timeRange: '16.00 – 18.00',
        location: 'Halaman Rumah Tambak & Dermaga (Area 3A)',
        activity: 'Merapikan jaring, peralatan tambak, dan keranjang tangkapan sebelum masuk rumah.',
      },
      {
        timeRange: '18.00 – 06.00',
        location: 'Di Dalam Rumah Tambak Mina Jaya (Area 3A)',
        activity: 'Beristirahat malam di dalam rumah tambak hingga esok pagi.',
      },
    ],
    scheduleNotes: [
      'Lahan 12×5 petak milik Pak Wahyu di sebelah kanan sungai bawah Area 0 hanya ditanami Padi Sawah & Kangkung saat musim Labuh dan Penghujan; di musim Mareng dan Kemarau petakannya beristirahat bera tanpa tanaman.',
      'Setiap kelipatan 3 hari, jadwal siang (12.00–16.00) Pak Wahyu berpindah rute menuju Hutan Timur (Area 2A) melalui Area 0.',
    ],
  },
  {
    id: 'bang_dwi',
    name: 'Bang Dwi',
    role: 'Kepala Keamanan Malam · Penjaga Bukit Kalabas',
    origin: 'Pos Jaga Area 4B · Lembah Barat',
    schedule: '18.00 – 06.00 Patroli Malam Seluruh Desa',
    location: 'Pos Jaga Area 4B (Siang) · Rute Patroli Desa (Malam)',
    spriteUrl: BANG_DWI_SPRITE_URL,
    summary:
      'Penjaga malam tangguh berseragam keamanan desa yang berpatroli dari Lembah Barat hingga Bukit Kalabas dan Alun-Alun dari senja hingga fajar.',
    bio: 'Bang Dwi beristirahat di Pos Jaga 4B pada siang hari, lalu tepat pukul 18.00 memulai apel patroli malam menyisir Area 4A, gerbang barat Alun-Alun, Bukit Kalabas Area 1C, Kebun Kita, Pantai 3A, Hutan 2A, serta berjaga di pusat Alun-Alun saat tengah malam (00.00–01.00) sebelum pulang ke Pos Jaga pukul 06.00.',
    specs: [
      { label: 'Shift Jaga', value: '18.00 – 06.00 (12 jam penuh malam)' },
      { label: 'Titik Tengah Malam', value: '00.00 – 01.00 Alun-Alun Desa (Area 1A)' },
      { label: 'Fokus Area', value: 'Pos 4B, Area 1C Bukit Kalabas, Kebun Kita, Pantai 3A' },
      { label: 'Layanan', value: 'Laporan keamanan malam seluruh sektor desa' },
    ],
    dailySchedule: [
      {
        timeRange: '06.00 – 18.00',
        location: 'Pos Jaga Area 4B',
        activity: 'Beristirahat piket siang di Pos Jaga setelah menyelesaikan rute patroli fajar.',
      },
      {
        timeRange: '18.00 – 21.00',
        location: 'Pos 4B → Area 4A → Alun-Alun 1A → Bukit Kalabas (1C/1D)',
        activity: 'Apel berangkat ronda senja menyisir sektor barat hingga puncak Bukit Kalabas & Lab PT TMD.',
      },
      {
        timeRange: '21.00 – 00.00',
        location: 'Kebun Area 0 → Tambak 3A → Hutan 2A → Tebing 2B/3B',
        activity: 'Patroli lingkar selatan dan timur menjaga kawasan kebun warga, pesisir tambak, dan hutan.',
      },
      {
        timeRange: '00.00 – 01.00',
        location: 'Pusat Alun-Alun Desa (Area 1A)',
        activity: 'Berdiri siaga di pusat persimpangan utama Alun-Alun memantau keamanan tengah malam.',
      },
      {
        timeRange: '01.00 – 06.00',
        location: 'Bukit Kalabas (1C) → Area 1B → Pos Jaga Area 4B',
        activity: 'Patroli penyisiran dini hari sebelum kembali ke Pos Jaga tepat pukul 06.00 pagi.',
      },
    ],
  },
  {
    id: 'teteh_tina',
    name: 'Teteh Tina',
    role: 'Wirausaha Kuliner · Pemilik Kafe Bawah Alun-Alun',
    origin: 'Warga Area 1A · Alun-Alun Desa',
    schedule: '12.00 – 19.00 Survei Lokasi Kafe Alun-Alun',
    location: 'Area 1A · Sisi Kiri, Pelataran Bawah & Taman Selatan Alun-Alun',
    spriteUrl: TETEH_TINA_SPRITE_URL,
    summary:
      'Pengusaha kafe rumahan ramah yang sedang menyurvei lahan strategis di bagian bawah Alun-Alun Desa untuk menyajikan kopi serta olahan panen warga.',
    bio: 'Teteh Tina berkeliling memetakan titik paling pas untuk Kafe Bawah Alun-Alun: sisi kiri barat untuk pengendara dan pejalan kaki, pelataran selatan yang ramai arus petani, serta taman selatan yang tenang di sore hari. Ia juga kerap berbagi cerita hangat soal keluarganya dan cita-cita kuliner desa.',
    specs: [
      { label: 'Rencana Usaha', value: 'Kafe Bawah Alun-Alun (Kopi & Kuliner Panen)' },
      { label: 'Titik Survei', value: 'Sisi Kiri · Pelataran Bawah · Taman Selatan Alun-Alun' },
      { label: 'Bidang', value: 'Pengolahan kopi lokal & jajanan segar hasil tani' },
      { label: 'Karakter', value: 'Ramah, komunikatif, dekat dengan komunitas petani' },
    ],
    dailySchedule: [
      {
        timeRange: '06.00 – 12.00',
        location: 'Di Rumah (Di Luar Alun-Alun)',
        activity: 'Mengurus keluarga dan menyiapkan catatan survei menu serta konsep kafe.',
      },
      {
        timeRange: '12.00 – 14.30',
        location: 'Sisi Kiri Alun-Alun (Area 1A)',
        activity: 'Meninjau arah angin, sudut teduh pohon, dan akses masuk calon teras Kafe Bawah Alun-Alun.',
      },
      {
        timeRange: '14.30 – 17.30',
        location: 'Pelataran & Jalan Bawah Alun-Alun (Area 1A)',
        activity: 'Menghitung lalu-lalang petani dari gerbang barat dan jalur Kebun Kita.',
      },
      {
        timeRange: '17.30 – 19.00',
        location: 'Taman Selatan Alun-Alun → Pulang',
        activity: 'Mengamati suasana senja Alun-Alun sebelum beranjak pulang tepat pukul 19.00.',
      },
      {
        timeRange: '19.00 – 06.00',
        location: 'Di Rumah',
        activity: 'Beristirahat malam bersama keluarga.',
      },
    ],
  },
  {
    id: 'pak_harto',
    name: 'Pak Harto',
    role: 'Kepala Desa · Pimpinan Balai Desa Nusantara',
    origin: 'Balai Desa Area 1A · Ayah Vidia',
    schedule: '05.00–07.00 & 15.00–16.00 Keliling · Jam Kerja di Balai Desa',
    location: 'Area 1A · Balai Desa & Plaza Alun-Alun',
    spriteUrl: PAK_HARTO_SPRITE_URL,
    summary:
      'Kepala Desa berwibawa yang mengayomi pembangunan desa, mendampingi aktivitas warga di Alun-Alun, serta menjadi ayah dari Vidia.',
    bio: 'Pak Harto memimpin pemerintahan Desa Nusantara dari Balai Desa di sisi utara Alun-Alun. Bersama istrinya Bu Rini, ia rutin berjalan meninjau tata ruang Alun-Alun pada pagi (05.00–07.00) dan sore (15.00–16.00), serta mengelola administrasi di dalam Balai Desa pada jam kerja.',
    specs: [
      { label: 'Jabatan', value: 'Kepala Desa Nusantara' },
      { label: 'Kantor Resmi', value: 'Balai Desa (Utara Alun-Alun Area 1A)' },
      { label: 'Pasangan & Keluarga', value: 'Suami Bu Rini · Ayah dari Vidia' },
      { label: 'Peran', value: 'Koordinasi pemerintahan, tata desa, dan pembinaan warga' },
    ],
    dailySchedule: [
      {
        timeRange: '05.00 – 07.00',
        location: 'Plaza & Penjuru Area 1A',
        activity: 'Keliling pagi bersama Bu Rini menyapa warga & memeriksa ketertiban Alun-Alun sebelum kembali ke Balai Desa.',
      },
      {
        timeRange: '07.00 – 15.00',
        location: 'Di Dalam Balai Desa (Area 1A)',
        activity: 'Jam kerja pemerintahan, administrasi desa, serta penyusunan agenda pembangunan warga.',
      },
      {
        timeRange: '15.00 – 16.00',
        location: 'Plaza & Area Swalayan (Area 1A)',
        activity: 'Keliling sore bersama Bu Rini meninjau taman & kesiapan niaga menjelang Vidia membuka meja Swalayan.',
      },
      {
        timeRange: '16.00 – 05.00',
        location: 'Di Dalam Balai Desa (Area 1A)',
        activity: 'Menyelesaikan laporan harian pemerintahan dan beristirahat hingga esok pagi.',
      },
    ],
  },
  {
    id: 'bu_rini',
    name: 'Bu Rini',
    role: 'Ibu Kepala Desa · Penggerak Komunitas Desa',
    origin: 'Balai Desa Area 1A · Ibu Vidia',
    schedule: '05.00–07.00 & 15.00–16.00 Keliling Bersama Pak Harto',
    location: 'Area 1A · Balai Desa & Plaza Alun-Alun',
    spriteUrl: BU_RINI_SPRITE_URL,
    summary:
      'Ibu Kepala Desa yang penuh perhatian kepada seluruh warga, mendampingi Pak Harto berpatroli santai, sekaligus membimbing putrinya Vidia.',
    bio: 'Bu Rini selalu mendampingi Pak Harto berjalan pagi dan sore mengelilingi Area 1A sambil menyapa petani dan memantau perkembangan desa. Di luar jam keliling, ia berada di Balai Desa mengurus kegiatan komunitas serta laporan harian keluarga desa.',
    specs: [
      { label: 'Peran Sosial', value: 'Pendamping Kepala Desa & Penggerak PKK Desa' },
      { label: 'Pasangan & Keluarga', value: 'Istri Pak Harto · Ibu dari Vidia' },
      { label: 'Lokasi Aktif', value: 'Balai Desa & Pelataran Alun-Alun Area 1A' },
      { label: 'Karakter', value: 'Hangat, peduli kesejahteraan petani & keluarga desa' },
    ],
    dailySchedule: [
      {
        timeRange: '05.00 – 07.00',
        location: 'Plaza & Penjuru Area 1A',
        activity: 'Keliling pagi bersama Pak Harto menyapa warga & meninjau kebersihan area Alun-Alun.',
      },
      {
        timeRange: '07.00 – 15.00',
        location: 'Di Dalam Balai Desa (Area 1A)',
        activity: 'Mengurus administrasi PKK, kegiatan komunitas warga, dan persiapan kebutuhan rumah tangga Balai Desa.',
      },
      {
        timeRange: '15.00 – 16.00',
        location: 'Plaza & Area Swalayan (Area 1A)',
        activity: 'Keliling sore bersama Pak Harto meninjau taman desa & kesiapan kawasan Swalayan sebelum Vidia hadir.',
      },
      {
        timeRange: '16.00 – 05.00',
        location: 'Di Dalam Balai Desa (Area 1A)',
        activity: 'Merapikan catatan komunitas harian dan beristirahat malam.',
      },
    ],
  },
  {
    id: 'maharani_cs',
    name: 'Maharani CS',
    role: 'Ilmuwan Muda Jerman · Future Technology Corp',
    origin: 'Penugasan Luar Negeri · Future Technology Corp',
    schedule: '06.30–18.00 Riset Area 2B & Ekspedisi Hutan 2A (Tiap 3 Hari)',
    location: 'Area 2B · Rumah Blok Barat, Taman & Tebing Batu (Area 2A tiap 3 hari)',
    spriteUrl: MAHARANI_SPRITE_URL,
    summary:
      'Ilmuwan muda asal Jerman dari Future Technology Corp yang meneliti mikroklimat tebing Area 2B dan ekosistem hutan-sungai Area 2A, didampingi pengawal Riana GM.',
    bio: 'Maharani CS tinggal di Rumah Blok Barat berpekarangan taman asri tepat sebelum Halte KBT1 di Area 2B sebagai basis penugasan luar negeri Future Technology Corp. Pagi hari ia mengecek vegetasi taman rumah (06.30–09.30), berlanjut survei batuan tebing Area 2B (09.30–12.00). Setiap kelipatan 3 hari di siang hari (12.00–15.30) ia berekspedisi ke Area 2A bersama Riana GM sebelum kembali ke taman rumah hingga pukul 18.00.',
    specs: [
      { label: 'Afiliasi', value: 'Future Technology Corp (Jerman)' },
      { label: 'Kediaman', value: 'Rumah Blok Barat · Oase Taman Area 2B' },
      { label: 'Rekan Pengawal', value: 'Riana GM (Tentara Wamil & Rekan Pendamping)' },
      { label: 'Ekspedisi', value: 'Setiap kelipatan 3 hari ke Area 2A (12.00–15.30)' },
    ],
    dailySchedule: [
      {
        timeRange: '06.30 – 09.30',
        location: 'Taman Hijau Rumah Blok Barat (Area 2B)',
        activity: 'Mengkalibrasi sensor kelembapan tanah, bunga hias, dan kanopi pohon peneduh di pekarangan rumah.',
      },
      {
        timeRange: '09.30 – 12.00',
        location: 'Ngarai & Tebing Batu Area 2B',
        activity: 'Survei formasi batuan dan mikroklimat tebing timur–selatan Area 2B bersama Riana GM.',
      },
      {
        timeRange: '12.00 – 15.30',
        location: 'Hutan & Sungai Area 2A (Tiap 3 Hari) / Pelataran 2B (Hari Biasa)',
        activity: 'Pada kelipatan 3 hari berjalan meneliti sungai & hutan Area 2A; pada hari lain mengevaluasi data di Area 2B.',
      },
      {
        timeRange: '15.30 – 18.00',
        location: 'Halaman Depan Rumah Blok Barat (Area 2B)',
        activity: 'Sesi sore merawat tanaman bunga dan berinteraksi di taman rumah sebelum masuk pukul 18.00.',
      },
      {
        timeRange: '18.00 – 06.30',
        location: 'Di Dalam Rumah Blok Barat (Area 2B)',
        activity: 'Menyusun laporan ilmiah untuk Future Technology Corp dan beristirahat malam.',
      },
    ],
    scheduleNotes: [
      'Setiap kelipatan hari ke-3 di siang hari (12.00–15.30), Maharani CS berjalan melintasi gerbang barat Area 2B menuju Hutan & Sungai Area 2A bersama Riana GM.',
    ],
  },
  {
    id: 'riana_gm',
    name: 'Riana GM',
    role: 'Tentara Wamil · Penjaga & Rekan Maharani CS',
    origin: 'Penugasan Wajib Militer · Keamanan Riset Luar Negeri',
    schedule: '06.30–18.00 Pengawalan & Patroli Area 2B / Area 2A (Tiap 3 Hari)',
    location: 'Area 2B · Sekitar Rumah Blok Barat, Tebing & Jalur KBT1',
    spriteUrl: RIANA_SPRITE_URL,
    summary:
      'Prajurit wanita tangguh yang sedang menjalani tugas wajib militer sebagai pengawal pribadi sekaligus rekan pendamping ilmuwan Maharani CS.',
    bio: 'Riana GM tinggal bersama Maharani CS di kawasan Rumah Blok Barat Area 2B. Pagi hari (06.30–09.30) ia berpatroli mengamankan jalan masuk dari Area 2A hingga sekitar Halte KBT1, lalu mengawal ketat survei geologi Maharani di tebing Area 2B dan ekspedisi Hutan 2A setiap 3 hari sekali sebelum jaga malam di dalam rumah mulai pukul 18.00.',
    specs: [
      { label: 'Status Dinas', value: 'Wajib Militer (Wamil) · Pengawal Khusus' },
      { label: 'Personel Dijaga', value: 'Maharani CS (Future Technology Corp)' },
      { label: 'Pos Kediaman', value: 'Rumah Blok Barat (Area 2B Sebelum KBT1)' },
      { label: 'Sektor Patroli', value: 'Taman Blok Barat · Jalan KBT1 · Tebing 2B · Hutan 2A' },
    ],
    dailySchedule: [
      {
        timeRange: '06.30 – 09.30',
        location: 'Perimeter Taman Blok Barat & Jalur KBT1 (Area 2B)',
        activity: 'Menyisir gerbang barat dari Area 2A, halaman Rumah Blok Barat, serta jalur akses menuju Halte KBT1.',
      },
      {
        timeRange: '09.30 – 12.00',
        location: 'Ngarai & Tebing Batu Area 2B',
        activity: 'Mengawal ketat Maharani CS saat mengambil sampel geologi di lereng dan cekungan tebing Area 2B.',
      },
      {
        timeRange: '12.00 – 15.30',
        location: 'Hutan & Sungai Area 2A (Tiap 3 Hari) / Poros Jalan 2B (Hari Biasa)',
        activity: 'Mengawal ekspedisi tiga harian ke Area 2A, atau melakukan penjagaan perimeter jalan & halte KBT1.',
      },
      {
        timeRange: '15.30 – 18.00',
        location: 'Halaman Rumah Blok Barat (Area 2B)',
        activity: 'Patroli penutup sore di taman rumah sambil mendampingi Maharani CS sebelum masuk rumah pukul 18.00.',
      },
      {
        timeRange: '18.00 – 06.30',
        location: 'Di Dalam Rumah Blok Barat (Area 2B)',
        activity: 'Melaksanakan tugas jaga malam dan pengamanan di dalam kediaman hingga pukul 06.30 pagi.',
      },
    ],
    scheduleNotes: [
      'Riana GM selalu bergerak selaras dengan fase jadwal Maharani CS dan menjaga jarak aman pengawalan selama di Area 2B maupun Area 2A.',
    ],
  },
  {
    id: 'robot_tanah',
    name: 'Robot Tanah',
    role: 'Mecha Penjaga Lab & Mitra Agraria Kebun Kita',
    origin: 'Unit Mecha Kuno · Lab Area 1C / Area 4A',
    schedule: '3 Mode Operasional (Penjaga Lab · Sewa Harian · Mitra Tetap)',
    location: 'Area 1C (Lab PT TMD) -> Area 0 Kebun Kita (jika disewa / direkrut)',
    spriteUrl: ROBOT_TANAH_SPRITE_URL,
    isRobot: true,
    summary:
      'Robot tempur dan kerja pertanian berat setinggi tiga kali manusia yang menjaga gerbang Lab PT TMD, memanen Kalabas di malam hari, serta dapat disewa atau direkrut penuh menjadi mitra agraria di Kebun Kita.',
    bio: 'Aktivitas Robot Tanah berubah mengikuti status kontraknya: saat belum direkrut maupun disewa, ia berjaga di gerbang Lab PT TMD pada siang hari lalu turun memetik Buah Kalabas dan menyusup ke Kebun Kita pada malam hari. Jika disewa harian (siram, panen, atau bangun Lahan Selatan 10x8), ia bekerja di Kebun Kita pukul 06.00–18.00 lalu kembali ke Lab. Setelah direkrut permanen, ia menetap 24 jam di Area 0 Kebun Kita.',
    specs: [
      { label: 'Ukuran Unit', value: '3x tinggi manusia · Mecha 4 arah animasi' },
      { label: 'HP Tempur Awal', value: '300 HP' },
      { label: 'Kemampuan Mitra', value: 'Buka Gerbang Puncak, Siram/Panen Otomatis, Bangun Kebun Selatan' },
      { label: 'Hadiah Pertama Kalah', value: 'Pedang Baja Lab & Senapan Energi Lab' },
    ],
    dailySchedule: [
      {
        modeGroup: 'Mode 1 · Penjaga Lab (Belum Direkrut & Tidak Disewa)',
        timeRange: '06.00 – 21.00',
        location: 'Pelataran Luar Gerbang Lab PT TMD (Area 1C)',
        activity: 'Berdiri siaga menjaga gerbang Lab PT TMD dalam mode pertahanan tempur (300 HP).',
      },
      {
        modeGroup: 'Mode 1 · Penjaga Lab (Belum Direkrut & Tidak Disewa)',
        timeRange: '21.00 – 06.00',
        location: 'Area 1C → Area 1D → Kebun Kita (Area 0)',
        activity:
          'Memetik Buah Kalabas matang/jatuh di Area 1C & 1D, lalu menyusup ke Kebun Kita mencuri maks. 1 tanaman siap panen (atau 3 tanaman muda) sebelum kembali ke Lab.',
      },
      {
        modeGroup: 'Mode 2 · Kontrak Kerja Sewa Harian (Siram / Panen / Bangun Kebun Selatan)',
        timeRange: '06.00 – 18.00',
        location: 'Berangkat dari Lab ke Area 0 Kebun Kita',
        activity:
          'Menyiram lahan kering otomatis, memanen hasil ke tas/kulkas, atau membangun Lahan Selatan 10x8 petak sesuai kontrak aktif.',
      },
      {
        modeGroup: 'Mode 2 · Kontrak Kerja Sewa Harian (Siram / Panen / Bangun Kebun Selatan)',
        timeRange: '18.00 – 06.00',
        location: 'Pelataran Lab PT TMD (Area 1C)',
        activity: 'Kembali ke kompleks Lab PT TMD untuk isi ulang daya dan beristirahat hingga shift pukul 06.00 esok hari.',
      },
      {
        modeGroup: 'Mode 3 · Sudah Direkrut Penuh (Mitra Tetap)',
        timeRange: '06.00 – 06.00 (Setiap Hari)',
        location: 'Menetap di Area 0 Kebun Kita',
        activity:
          'Menetap permanen di Kebun Kita sebagai mitra agraria yang otomatis menyiram lahan, membuka akses Puncak Gunung, dan siap disewa membangun lahan ekspansi.',
      },
    ],
    scheduleNotes: [
      'Jadwal Robot Tanah otomatis mengikuti apakah unit masih berstatus Penjaga Lab, sedang dalam Kontrak Sewa Harian, atau Sudah Direkrut Penuh.',
    ],
  },
  {
    id: 'robot_api',
    name: 'Robot Api',
    role: 'Pengawal Mecha Pribadi Nidya · PT TMD',
    origin: 'Divisi Keamanan Teknologi PT TMD',
    schedule: 'Mulai Musim Labuh+ · 16.00 – 22.00 (Mengawal Nidya)',
    location: 'Mengikuti rute Nidya (Lab Area 1C → Kebun 1D → Vending/AVG Area 1A)',
    spriteUrl: ROBOT_API_SPRITE_URL,
    isRobot: true,
    summary:
      'Unit robot pengawal lapis baja merah dengan pendorong plasma milik PT TMD yang setia menjaga Nidya dalam setiap kunjungan lapangan.',
    bio: 'Berbeda dengan Robot Tanah, Robot Api diprogram khusus oleh insinyur PT TMD sebagai pengawal eksklusif Nidya sejak Musim Labuh Tahun 1+. Berbekal pelindung dada bersegel termal dan mesin pendorong belakang, ia berjalan sigap menjaga jarak sekitar 2 petak di belakang Nidya dari Lab 1C hingga Arcade AVG by TMD.',
    specs: [
      { label: 'Afiliasi', value: 'Divisi Keamanan PT TMD' },
      { label: 'Tugas Utama', value: 'Pengawalan Nidya di Area 1C & Area 1A (16.00–22.00)' },
      { label: 'Perlengkapan', value: 'Perisai Termal Plasma & Sistem Pendorong Berat' },
      { label: 'Status Tempur', value: 'Pengawal non-agresif di lapangan · Lawan utama Arena Arcade' },
    ],
    dailySchedule: [
      {
        timeRange: '06.00 – 16.00',
        location: 'Markas Keamanan PT TMD',
        activity: 'Siaga di luar peta dan menjalani pemeliharaan pendorong plasma bersama agenda Nidya.',
      },
      {
        timeRange: '16.00 – 16.30',
        location: 'Pelataran Lab PT TMD (Area 1C)',
        activity: 'Mengawal tepat ~2 petak di belakang Nidya selama inspeksi fasilitas riset Lab.',
      },
      {
        timeRange: '16.30 – 18.10',
        location: 'Rute Lab 1C → Kebun 1D → Area 1A',
        activity: 'Mengikuti jejak langkah Nidya menuruni jalan aspal Bukit Kalabas menuju Alun-Alun.',
      },
      {
        timeRange: '18.10 – 22.00',
        location: 'Vending Machine & Arcade AVG by TMD (Area 1A)',
        activity: 'Mengamankan area ritel & arcade di sekitar Nidya hingga kembali pulang tepat pukul 22.00.',
      },
    ],
    scheduleNotes: [
      'Aktif mengikuti jadwal kehadiran Nidya mulai Musim Labuh Tahun 1+; juga tersedia sebagai lawan tanding di Arena Arcade AVG by TMD.',
    ],
  },
];

export const ENCYCLOPEDIA_ASSETS: EncyclopediaAssetEntry[] = [
  {
    id: 'aset_rumah_kebun',
    name: 'Rumah & Lahan Kebun Kita',
    owner: 'Milik Pemain (Petani Utama)',
    assetKind: 'Properti Luar & Lahan Produksi',
    location: 'Area 0 · Halaman & Lahan Kebun Kita',
    imageUrl: PLAYER_HOUSE_IMAGE_URL,
    summary:
      'Bangunan rumah kayu panggung di bagian utara kebun beserta pekarangan depan, jembatan aliran irigasi timur, dan tiga blok lahan budidaya subur.',
    details:
      'Di luar bangunan rumah terhampar lahan Kebun Kita yang terbagi menjadi Blok Utara, Blok Tengah, serta Blok Selatan (10x8 petak) yang dapat dibuka dan dibangun oleh Robot Tanah. Pemain juga bisa mempercayakan penyiraman atau panen harian kepada Robot Tanah maupun menjalin kemitraan properti bersama Nidya.',
    specs: [
      { label: 'Lahan Utama', value: 'Blok Utara (8x5 petak) & Blok Tengah (10x6 petak)' },
      { label: 'Blok Selatan (Ekspansi)', value: '10x8 petak (dibangun oleh Robot Tanah)' },
      { label: 'Lingkungan Luar', value: 'Pekarangan rumah, jembatan kayu & sungai irigasi timur' },
      { label: 'Akses Jalan', value: 'Terhubung jalan aspal 2 ruas ke Alun-Alun (utara) & Pantai 3A (selatan)' },
    ],
  },
  {
    id: 'aset_sumur_kebun',
    name: 'Sumur Kebun Kita',
    owner: 'Milik Pemain (Petani Utama)',
    assetKind: 'Sumber Air Luar Ruangan',
    location: 'Area 0 · Sisi Timur Halaman Rumah Kebun Kita',
    imageUrl: WELL_IMAGE_URL,
    summary:
      'Sumur batu beratap kayu di halaman luar sebelah timur rumah yang menjadi titik pengisian ulang air ember siram secara cepat dan tak terbatas.',
    details:
      'Letaknya tepat di antara teras rumah dan tepi jalan aspal Kebun Kita sehingga sangat efisien dijangkau sebelum menyiram petak Utara, Tengah, maupun Blok Selatan tanpa perlu berjalan jauh ke sungai.',
    specs: [
      { label: 'Lokasi', value: 'Halaman luar timur Rumah Kebun Kita (Area 0)' },
      { label: 'Kapasitas Air', value: 'Tak terbatas (isi ulang penuh Ember Siram)' },
      { label: 'Fungsi Utama', value: 'Pasokan irigasi manual seluruh petak lahan kebun' },
    ],
  },
  {
    id: 'aset_rumah_nurwati_joni',
    name: 'Rumah Bu Nurwati & Joni',
    owner: 'Keluarga Bu Nurwati & Joni',
    assetKind: 'Rumah Tinggal Warga Desa',
    location: 'Area 1B · Sisi Timur Jalan Sebelum Tikungan',
    imageUrl: RUMAH_JONI_IMAGE_URL,
    summary:
      'Rumah hunian berdinding bata ekspos dan plester abu dengan atap genteng terakota serta antena parabola di sisi kanan jalan Area 1B sebelum tikungan.',
    details:
      'Dibangun kokoh dengan tinggi bangunan 1,25× rumah pemain agar terasa lapang untuk keluarga kecil Bu Nurwati dan putranya Joni. Terletak strategis tepat di selatan Halte KBT1 Area 1B dan terhubung jalur setapak langsung ke jalan aspal utama.',
    specs: [
      { label: 'Penghuni', value: 'Bu Nurwati & Joni (Anak)' },
      { label: 'Skala Bangunan', value: '1,25× tinggi rumah pemain · Tapak 6×4 petak' },
      { label: 'Letak Area 1B', value: 'Sisi kanan (timur) jalan aspal sebelum tikungan barat' },
      { label: 'Interaksi', value: 'Ketuk pintu / klik bangunan untuk obrolan keluarga' },
    ],
  },
  {
    id: 'aset_balai_desa',
    name: 'Balai Desa Nusantara',
    owner: 'Pemerintah Desa (Pak Harto & Bu Rini)',
    assetKind: 'Fasilitas Pemerintahan Desa',
    location: 'Area 1A · Sisi Utara Alun-Alun Desa',
    imageUrl: BALAI_DESA_IMAGE_URL,
    summary:
      'Pendopo utama pusat administrasi desa, musyawarah warga, dan tempat berkoordinasi dengan Kepala Desa Pak Harto serta Bu Rini.',
    details:
      'Terletak strategis di sebelah utara plaza Alun-Alun, Balai Desa menjadi simbol persatuan warga Nusantara sekaligus titik laporan kondisi keamanan serta perkembangan pertanian desa.',
    specs: [
      { label: 'Pengelola', value: 'Pak Harto (Kepala Desa) & Bu Rini' },
      { label: 'Letak', value: 'Utara Plaza Alun-Alun (Area 1A)' },
      { label: 'Fungsi', value: 'Pusat pemerintahan desa, koordinasi warga & agenda desa' },
    ],
  },
  {
    id: 'aset_swalayan_desa',
    name: 'Swalayan Desa',
    owner: 'Aset Niaga Desa (Dikelola Vidia)',
    assetKind: 'Pasar & Toko Hasil Bumi',
    location: 'Area 1A · Timur Laut Alun-Alun Desa',
    imageUrl: SWALAYAN_DESA_IMAGE_URL,
    summary:
      'Pusat jual-beli hasil tani dan kebutuhan lokal tempat Vidia melayani pembelian langsung hasil panen, foraging, ikan, serta komoditas warga.',
    details:
      'Mulai Musim Labuh, Vidia berdiri di pelataran Swalayan Desa setiap pukul 16.00 hingga 18.00 untuk menerima setoran hasil kebun dengan harga penuh tanpa potongan pajak 15%.',
    specs: [
      { label: 'Petugas Aktif', value: 'Vidia (16.00 – 18.00, Labuh+)' },
      { label: 'Keunggulan Transaksi', value: 'Harga jual penuh (0% pajak platform online)' },
      { label: 'Komoditas', value: 'Panen musiman, buah pohon, jamur/herbal, ikan & kayu' },
    ],
  },
  {
    id: 'aset_pt3',
    name: 'Gedung PT3 (Paguyuban Tani Ternak & Tambak)',
    owner: 'Yayasan Swadaya Warga Desa',
    assetKind: 'Yayasan Gotong Royong Desa',
    location: 'Area 1A · Barat Daya Alun-Alun Desa',
    imageUrl: PT3_BUILDING_IMAGE_URL,
    summary:
      'Wadah persatuan tiga pilar ekonomi desa — Petani, Peternak, dan Petambak — tempat warga berdonasi dana maupun hasil bumi demi kemakmuran bersama.',
    details:
      'Gedung PT3 membuka program kontribusi sukarela bagi para penggerak ekonomi lokal (seperti Pak Seno di sektor ternak, Pak Wahyu di sektor tambak, serta pemain di sektor tani). Setiap sumbangan dicatat di papan kontribusi resmi dan mempererat solidaritas desa.',
    specs: [
      { label: 'Tiga Sektor', value: 'Tani · Ternak · Tambak' },
      { label: 'Kontributor Utama', value: 'Pemain, Pak Seno, Pak Wahyu & Warga' },
      { label: 'Mekanisme', value: 'Donasi Gold atau item panen/forage/ikan' },
    ],
  },
  {
    id: 'aset_avg_tmd',
    name: 'Arcade AVG by TMD',
    owner: 'PT TMD (Dikelola Nidya)',
    assetKind: 'Pusat Hiburan Arcade & Properti',
    location: 'Area 1A · Tenggara Alun-Alun Desa',
    imageUrl: ARCADE_BUILDING_IMAGE_URL,
    summary:
      'Gedung hiburan modern milik PT TMD berisi arena pertandingan interaktif berhadiah serta meja konsultasi properti bersama Nidya.',
    details:
      'Dikelilingi pohon hias pendek dan rumput taman di sudut tenggara Alun-Alun, AVG by TMD buka sepanjang waktu untuk tantangan arcade serta menjadi tempat Nidya berdiskusi soal peluang bisnis pada sore hingga malam hari.',
    specs: [
      { label: 'Pemilik', value: 'PT TMD · Pengawas: Nidya' },
      { label: 'Fitur', value: 'Arena Pertandingan Arcade & Layanan Bisnis Properti' },
      { label: 'Area', value: 'Tenggara Alun-Alun Desa (Area 1A)' },
    ],
  },
  {
    id: 'aset_vending_tmd',
    name: 'Vending Machine TMD',
    owner: 'PT TMD',
    assetKind: 'Mesin Ritel Otomatis 24 Jam',
    location: 'Area 1A · Selatan Jalan Timur Alun-Alun',
    imageUrl: VENDING_MACHINE_IMAGE_URL,
    summary:
      'Mesin penjual otomatis 24 jam milik PT TMD yang menyediakan 18 jenis makanan pemulih Health, minuman pendorong Speed, serta rokok putihan pemulih Mood.',
    details:
      'Terpasang tepat di samping Halte KBT2 Alun-Alun, mesin ini menawarkan 5 makanan utama (Roti Tawar s.d. Ramen), 7 minuman kopi/boba/matcha, dan 6 varian rokok putihan dengan harga ritel konversi Nusantara.',
    specs: [
      { label: 'Total Katalog', value: '18 Produk (5 Makanan · 7 Minuman · 6 Rokok)' },
      { label: 'Jam Operasi', value: '24 Jam penuh setiap hari' },
      { label: 'Kode Rak', value: 'A1–A5 Makanan · B1–B7 Minuman · C1–C6 Rokok' },
    ],
  },
  {
    id: 'aset_kbt_tmd',
    name: 'Jaringan Halte KBT1 & KBT2 by TMD',
    owner: 'PT TMD',
    assetKind: 'Infrastruktur Transportasi Cepat Desa',
    location: 'Tersebar di 11 Area Luar Ruangan Desa Nusantara',
    imageUrl: KBT1_IMAGE_URL,
    secondaryImageUrl: KBT2_IMAGE_URL,
    summary:
      'Dua tipe halte angkutan cepat (KBT1 standar dan KBT2 koridor utama) yang menghubungkan seluruh kawasan dari Lembah Barat hingga Puncak Gunung.',
    details:
      'Dengan tarif perjalanan 750 EG per rute, pemain dapat berpindah instan ke Kebun Kita (Area 0), Alun-Alun (1A), Hamparan Hijau (1B), Lab (1C), Kebun Buah (1D), Hutan (2A), Tambak & Pantai (3A), Hutan Timur (3B), Lembah Misteri (4A), Peternakan Seno (4B), hingga Tebing Barat (3A Barat).',
    specs: [
      { label: 'Tarif Perjalanan', value: '750 EG per sekali naik' },
      { label: 'Jangkauan Rute', value: '11 Halte Aktif lintas seluruh area' },
      { label: 'Varian Halte', value: 'KBT1 by TMD & KBT2 by TMD' },
    ],
  },
  {
    id: 'aset_lab_tmd',
    name: 'Laboratorium PT TMD',
    owner: 'PT TMD (Riset oleh Nidya)',
    assetKind: 'Fasilitas Riset Botani & Teknologi',
    location: 'Area 1C · Bukit Kalabas',
    imageUrl: LAB_BUILDING_IMAGE_URL,
    summary:
      'Kompleks laboratorium riset tinggi di Bukit Kalabas tempat penelitian buah Kalabas kuno serta pengembangan teknologi senjata & mecha PT TMD.',
    details:
      'Berdiri di ketinggian Tingkat +4 dengan penjagaan teknologi tinggi. Pukul 16.00 setiap hari Nidya melakukan inspeksi langsung ke Lab PT TMD sebelum turun menuju Alun-Alun Desa.',
    specs: [
      { label: 'Lokasi', value: 'Area 1C · Bukit Kalabas (Tingkat +4)' },
      { label: 'Penanggung Jawab', value: 'Divisi Riset PT TMD & Nidya' },
      { label: 'Koneksi Lahan', value: 'Kebun Pohon Kalabas Tua di lereng Area 1C' },
    ],
  },
  {
    id: 'aset_kebun_kalabas_tmd',
    name: 'Kebun Buah & Kalabas PT TMD',
    owner: 'PT TMD',
    assetKind: 'Perkebunan Pohon Abadi & Kalabas',
    location: 'Area 1C (Kalabas) & Area 1D (Kebun Buah PT TMD)',
    imageUrl: FRUIT_TREE_IMAGE_URL,
    secondaryImageUrl: KALABAS_TREE_IMAGE_URL,
    summary:
      'Dua kawasan perkebunan pohon tahunan milik PT TMD: kebun pohon Kalabas tua di Area 1C serta kebun Mangga, Durian, dan Kelapa Gading di Area 1D.',
    details:
      'Di Area 1D, pohon Mangga, Durian, dan Kelapa Gading berbuah abadi dengan nilai ekonomi sangat tinggi. Sementara di Area 1C, pohon Kalabas tua menjatuhkan Buah Kalabas tiap siklus berkala dan menjadi objek penelitian utama Lab.',
    specs: [
      { label: 'Area 1D', value: 'Pohon Mangga, Durian & Kelapa Gading' },
      { label: 'Area 1C', value: 'Pohon Kalabas Tua (jatuhan buah berkala)' },
      { label: 'Status Lahan', value: 'Kawasan perkebunan resmi PT TMD' },
    ],
  },
  {
    id: 'aset_rumah_pak_wandi',
    name: 'Rumah & Kebun Kopi–Tembakau Pak Wandi',
    owner: 'Milik Pak Wandi (Kakak Ayah Pemain)',
    assetKind: 'Rumah Tinggal & Perkebunan Kembar 6×6',
    location: 'Area 2A · Pelataran Selatan Hutan & Sungai',
    imageUrl: RUMAH_PAK_WANDI_IMAGE_URL,
    summary:
      'Kediaman berdinding hijau sejuk beratap genteng terakota milik Pak Wandi, diapit kebun 6×6 Tembakau Lokal di sisi kiri dan 6×6 Kopi Arabika di sisi kanan.',
    details:
      'Dapat diakses dari persimpangan jalan tanah utama Area 2A melewati jembatan kayu selatan yang membentang di atas aliran sungai. Pada petang hari, enam jendela simetris dan pintu kayu ganda di tengah rumah memancarkan cahaya hangat.',
    specs: [
      { label: 'Pemilik', value: 'Pak Wandi (Pakde / Kakak Ayah Pemain)' },
      { label: 'Lahan Sisi Kiri', value: '6×6 Tembakau Lokal (36 petak)' },
      { label: 'Lahan Sisi Kanan', value: '6×6 Kopi Arabika (36 petak)' },
      { label: 'Jalur Akses', value: 'Jembatan kayu selatan jalan tanah utama Area 2A' },
    ],
  },
  {
    id: 'aset_rumah_blok_barat',
    name: 'Rumah Blok Barat',
    owner: 'Ditempati Maharani CS & Riana GM (Future Technology Corp)',
    assetKind: 'Kediaman Modern & Oase Taman Area 2B',
    location: 'Area 2B · Sisi Utara Sebelum Halte KBT1',
    imageUrl: RUMAH_BLOK_BARAT_IMAGE_URL,
    summary:
      'Bangunan plester biru langit beratap genteng terakota lengkap dengan jendela berdaun kayu biru dan pemanas air tenaga surya di atap, dikelilingi oase taman asri tepat sebelum Halte KBT1 Area 2B.',
    details:
      'Menjadi pos tinggal sekaligus ruang penyusunan laporan ilmiah Maharani CS (ilmuwan muda Jerman dari Future Technology Corp) dan rekan pengawalnya Riana GM. Halaman rumput hijaunya ditata dengan pohon peneduh berkanopi rimbun, pohon hias pendek, rumpun bunga warna-warni, dan rumput hiasan variegata.',
    specs: [
      { label: 'Penghuni', value: 'Maharani CS (Ilmuwan Jerman) & Riana GM (Pengawal Wamil)' },
      { label: 'Lokasi', value: 'Utara jalan masuk Area 2B, tepat di sebelah barat KBT1' },
      { label: 'Arsitektur', value: 'Dinding biru langit, daun jendela biru, panel surya atap & pot zaitun' },
      { label: 'Pencahayaan', value: 'Pendar hangat dari jendela & pintu utama saat senja dan malam' },
    ],
  },
  {
    id: 'aset_rumah_kosong_01',
    name: 'Rumah Kosong 01',
    owner: 'Belum Berpenghuni · Kawasan Barat Alun-Alun',
    assetKind: 'Rumah Tinggal Kosong & Halaman Batu',
    location: 'Area 1A · Sisi Utara Jalan Aspal Barat Alun-Alun',
    imageUrl: RUMAH_KOSONG_01_IMAGE_URL,
    summary:
      'Rumah berdinding krem hangat dengan atap genteng terakota dan pintu kayu ganda di tepi barat Alun-Alun Area 1A, saat ini berstatus properti kosong tanpa penghuni.',
    details:
      'Dipindahkan ke koridor barat laut Area 1A tepat di utara jalan aspal penghubung Area 4B. Dilengkapi pelataran batu di muka pintu dan papan informasi resmi di sisi kanan teras, serta dua pohon peneduh alami di belakang bangunan.',
    specs: [
      { label: 'Status', value: 'Properti kosong (belum ditempati warga maupun pendatang)' },
      { label: 'Lokasi', value: 'Sisi utara jalan aspal barat Alun-Alun Area 1A (koridor Area 4B)' },
      { label: 'Fasilitas Luar', value: 'Apron jalan batu, papan informasi teras & pepohonan latar' },
      { label: 'Pencahayaan', value: 'Lampu dalam padam pada malam hari (rumah tidak berpenghuni)' },
    ],
  },
  {
    id: 'aset_peternakan_seno',
    name: 'Peternakan Ternak Seno',
    owner: 'Milik Pak Seno',
    assetKind: 'Rumah Peternak & Kandang 3 Sekat',
    location: 'Area 4B · Lembah Barat',
    customArt: 'PETERNAKAN_SENO',
    summary:
      'Kompleks peternakan rakyat di Lembah Barat berupa rumah tinggal Pak Seno dan kandang kayu memanjang berisi 11 ekor ternak dari 3 ras unggulan.',
    details:
      'Kandang terbagi rapi menjadi Petak Utara (4 ekor Kambing Jawa lincah), Petak Tengah (4 ekor Domba/Kambing Gembel berbulu tebal), dan Petak Selatan (3 ekor Sapi Lokal/Sapiloka). Dikelilingi padang rumput liar hijau yang bisa dibabat dengan Sabit.',
    specs: [
      { label: 'Petak Utara', value: '4 ekor Kambing Jawa' },
      { label: 'Petak Tengah', value: '4 ekor Kambing Gembel (Domba)' },
      { label: 'Petak Selatan', value: '3 ekor Sapi Lokal (Sapiloka)' },
      { label: 'Aset Bangunan', value: 'Rumah Peternak Pak Seno + Kandang Pagar Kayu' },
    ],
  },
  {
    id: 'aset_lahan_pertanian_4b',
    name: 'Dua Lahan Pertanian Area 4B (6x8 Kembar)',
    owner: 'Kawasan Agraria Lembah Barat',
    assetKind: 'Lahan Pertanian Luar Ruangan',
    location: 'Area 4B · Selatan Jalan Aspal Lembah Barat',
    customArt: 'LAHAN_KEMBAR_4B',
    summary:
      'Dua petak lahan pertanian berpagar kayu berukuran masing-masing 6x8 petak di sisi selatan jalan aspal utama Lembah Barat, dekat Pos Jaga dan Ternak Seno.',
    details:
      'Blok Barat (6x8) dan Blok Timur (6x8) dipisahkan oleh lorong jalan setapak inspeksi di tengah dengan bukaan gerbang langsung dari jalan aspal serta gerbang penghubung antarblok, dikelilingi pepohonan peneduh lembah.',
    specs: [
      { label: 'Ukuran Blok', value: '2 Blok × (6x8 petak) = 96 petak lahan luar' },
      { label: 'Akses Masuk', value: 'Gerbang utara langsung dari jalan aspal Area 4B' },
      { label: 'Lingkungan Sekitar', value: 'Selatan Pos Jaga 4B & kawasan Ternak Seno' },
    ],
  },
  {
    id: 'aset_tambak_wahyu',
    name: 'Tambak Mina Jaya',
    owner: 'Milik Pak Wahyu',
    assetKind: 'Kompleks Budidaya Perikanan & Dermaga',
    location: 'Area 3A · Pantai & Tambak Selatan',
    customArt: 'TAMBAK_WAHYU',
    summary:
      'Kawasan budidaya perikanan pesisir milik Pak Wahyu terdiri atas rumah tambak, 3 kolam tambak terpisah (Ikan, Udang, Lobster), dan dermaga laut.',
    details:
      'Kolam Tanggul Barat dilengkapi kincir kayu pengaduk oksigen untuk Ikan, Kolam Timur Atas memiliki pancang bambu jaring untuk Udang, dan Kolam Timur Bawah dipasangi deretan bubu untuk Lobster yang tersambung ke dermaga sampan pantai selatan.',
    specs: [
      { label: 'Kolam Tanggul Barat', value: 'Tambak Ikan (dengan kincir kayu)' },
      { label: 'Kolam Timur Atas', value: 'Tambak Udang (jaring pancang bambu)' },
      { label: 'Kolam Timur Bawah', value: 'Tambak Lobster (deretan bubu anyaman)' },
      { label: 'Fasilitas Pendukung', value: 'Rumah Tambak Pak Wahyu & Dermaga Sampan Pantai' },
    ],
  },
  {
    id: 'aset_pos_jaga_4b',
    name: 'Pos Jaga Malam Bukit Kalabas',
    owner: 'Keamanan Desa (Bang Dwi)',
    assetKind: 'Pos Kamling & Keamanan',
    location: 'Area 4B · Lembah Barat',
    customArt: 'POS_JAGA_4B',
    summary:
      'Pos tugas siang sekaligus markas pemberangkatan patroli malam Bang Dwi menjaga keamanan Lembah Barat, Bukit Kalabas, dan pusat desa.',
    details:
      'Setiap pukul 06.00 pagi Bang Dwi kembali ke pos ini setelah menyelesaikan tugas malam sepanjang 12 jam, dan tepat pukul 18.00 ia berangkat lagi memulai ronda keliling desa.',
    specs: [
      { label: 'Petugas', value: 'Bang Dwi' },
      { label: 'Jam Siaga Pos', value: '06.00 – 18.00 (Siang hari)' },
      { label: 'Jam Patroli Luar', value: '18.00 – 06.00 (Keliling desa)' },
    ],
  },
  {
    id: 'aset_gua_misterius_4a',
    name: 'Gua Misterius & Lembah Barat',
    owner: 'Landmark Alam Desa Nusantara',
    assetKind: 'Gua Tebing & Landmark Alam',
    location: 'Area 4A · Lembah Misteri (Selatan Area 4B)',
    customArt: 'GUA_LEMBAH_4A',
    summary:
      'Mulut gua batu kuno yang tertanam di tebing utara-timur dataran berlumut Area 4A, berdampingan dengan aliran sungai pegunungan ke selatan.',
    details:
      'Terletak di ujung selatan jalur setapak dari Area 4B Lembah Barat, kawasan tebing berbatu ini menjadi titik orientasi alam penting di sektor barat desa serta jalur lintasan patroli malam Bang Dwi.',
    specs: [
      { label: 'Letak', value: 'Dataran tinggi berbatu Area 4A Lembah Misteri' },
      { label: 'Jalur Akses', value: 'Jalan tanah ke selatan dari Area 4B Lembah Barat' },
      { label: 'Fitur Sekitar', value: 'Tebing batu tinggi, padang lumut & aliran sungai barat' },
    ],
  },
  {
    id: 'aset_kafe_alun_alun',
    name: 'Lahan & Konsep Kafe Bawah Alun-Alun',
    owner: 'Milik Teteh Tina',
    assetKind: 'Rintisan Usaha Kuliner Warga',
    location: 'Area 1A · Pelataran Selatan & Sisi Barat Alun-Alun',
    customArt: 'KAFE_ALUN_ALUN',
    summary:
      'Proyek usaha kafe kopi dan kuliner hasil panen lokal yang tengah disurvei Teteh Tina di zona bawah Alun-Alun Desa.',
    details:
      'Teteh Tina meninjau tiga titik potensial: sisi kiri persimpangan barat yang teduh, pelataran selatan tempat hilir-mudik petani, serta taman selatan yang nyaman untuk bersantai di sore hari.',
    specs: [
      { label: 'Pemilik', value: 'Teteh Tina' },
      { label: 'Konsep', value: 'Kafe kopi rumahan & sajian olahan panen segar' },
      { label: 'Lokasi Survei', value: '3 Titik strategis sisi barat & selatan Area 1A' },
    ],
  },
];

function buildPertanianEntries(): EncyclopediaPertanianEntry[] {
  const result: EncyclopediaPertanianEntry[] = [];

  for (const crop of Object.values(CROPS)) {
    const seasonMeta = SEASONS[crop.season];
    result.push({
      id: `crop_${crop.id}`,
      name: crop.name,
      subgroup: 'CROP',
      subgroupLabel: `Tanaman Budidaya (${seasonMeta.name})`,
      cropDef: crop,
      summary: crop.description,
      details: `Masa tumbuh ${crop.growthDays} hari. ${crop.regrowDays ? `Panen ulang tiap ${crop.regrowDays} hari.` : ''} Kebutuhan air: ${crop.rainPreference}.`,
      specs: [
        { label: 'Musim Tanam', value: seasonMeta.name },
        { label: 'Durasi Tumbuh', value: `${crop.growthDays} hari` },
        { label: 'Harga Bibit (Dasar)', value: `${crop.seedPrice} EG` },
        { label: 'Harga Panen (Dasar)', value: `${crop.sellPrice} EG` },
        { label: 'Ketahanan Khusus', value: crop.droughtResistant ? 'Tahan Kemarau' : crop.waterLover ? 'Suka Air' : 'Normal' },
      ],
    });
  }

  for (const item of Object.values(ITEMS)) {
    if (item.category === 'SEED' || item.id === 'pupuk_kompos') {
      const isSeed = item.category === 'SEED';
      result.push({
        id: item.id,
        name: item.name,
        subgroup: 'SEED',
        subgroupLabel: isSeed ? 'Bibit Tanaman' : 'Pupuk Pertanian',
        itemDef: item,
        summary: item.description,
        details: isSeed
          ? 'Bibit tanaman pilihan yang dapat ditabur di lahan petak gembur Area 0.'
          : 'Pupuk kompos organik bernutrisi tinggi untuk meningkatkan kualitas dan melipatgandakan hasil panen sebesar 1.5×.',
        specs: [
          { label: 'Kategori', value: isSeed ? 'Bibit Unggul' : 'Pupuk Organik' },
          ...(item.buyPrice ? [{ label: 'Harga Beli', value: `${item.buyPrice} EG` }] : []),
          ...(item.sellPrice ? [{ label: 'Harga Jual', value: `${item.sellPrice} EG` }] : []),
        ],
      });
    } else if (item.category === 'TOOL') {
      result.push({
        id: item.id,
        name: item.name,
        subgroup: 'TOOL',
        subgroupLabel: 'Peralatan Tani (Tools)',
        itemDef: item,
        summary: item.description,
        details: 'Perlengkapan utama kerja pertanian untuk mencangkul, menyiram, membabat rumput, menebang pohon, dan memancing.',
        specs: [
          { label: 'Kategori', value: 'Peralatan Kerja Lapangan' },
          { label: 'Fungsi Utama', value: item.description },
        ],
      });
    }
  }

  return result;
}

export const PERTANIAN_ENTRIES: EncyclopediaPertanianEntry[] = buildPertanianEntries();

export const ENCYCLOPEDIA_WILD_PLANTS: EncyclopediaWildPlantEntry[] = [
  {
    id: 'jamur_liar',
    name: 'Jamur Hutan (Jamur Liar)',
    subgroup: 'FORAGE',
    subgroupLabel: 'Tanaman Foraging Hutan',
    location: 'Area 2A · Hutan & Sungai (serta belukar lembap)',
    itemId: 'jamur_liar',
    harvestMethod: 'Dipetik langsung dengan tangan / interaksi di lantai hutan',
    sellPrice: ITEMS.jamur_liar.sellPrice,
    restoreHealth: ITEMS.jamur_liar.restoreHealth,
    restoreMood: ITEMS.jamur_liar.restoreMood,
    summary:
      'Jamur liar segar yang tumbuh alami di bawah kanopi lembap Area 2A Hutan. Dapat langsung dikonsumsi atau dijual untuk pemasukan awal.',
    details:
      'Memulihkan Health +25 dan Mood +15 saat dimakan langsung, atau dijual ke Pasar TaniNet dan Vidia (harga dasar 65 EG).',
    specs: [
      { label: 'Asal Tumbuh', value: 'Lantai Hutan Tropis Area 2A' },
      { label: 'Harga Jual Dasar', value: `${ITEMS.jamur_liar.sellPrice ?? 0} EG` },
      { label: 'Efek Konsumsi', value: 'Health +25 · Mood +15' },
      { label: 'Cara Ambil', value: 'Petik langsung (Foraging)' },
    ],
  },
  {
    id: 'daun_herbal',
    name: 'Daun Herbal',
    subgroup: 'FORAGE',
    subgroupLabel: 'Tanaman Foraging Hutan',
    location: 'Area 2A · Hutan & Sungai',
    itemId: 'daun_herbal',
    harvestMethod: 'Dipetik langsung saat menjelajah hutan',
    sellPrice: ITEMS.daun_herbal.sellPrice,
    restoreHealth: ITEMS.daun_herbal.restoreHealth,
    restoreMood: ITEMS.daun_herbal.restoreMood,
    summary:
      'Daun tanaman obat alami hutan Nusantara berkhasiat memulihkan stamina kerja petani setelah mencangkul seharian.',
    details:
      'Salah satu hasil foraging andalan di Hutan Timur/Area 2A. Memulihkan Health +40 dan Mood +20, atau dijual dengan harga dasar 90 EG.',
    specs: [
      { label: 'Asal Tumbuh', value: 'Area 2A Hutan' },
      { label: 'Harga Jual Dasar', value: `${ITEMS.daun_herbal.sellPrice ?? 0} EG` },
      { label: 'Efek Konsumsi', value: 'Health +40 · Mood +20' },
      { label: 'Cara Ambil', value: 'Petik langsung (Foraging)' },
    ],
  },
  {
    id: 'akar_ginseng',
    name: 'Akar Ginseng Jawa',
    subgroup: 'FORAGE',
    subgroupLabel: 'Tanaman Foraging Langka',
    location: 'Area 2A · Pedalaman Hutan',
    itemId: 'akar_ginseng',
    harvestMethod: 'Foraging langka di dalam Hutan Area 2A',
    sellPrice: ITEMS.akar_ginseng.sellPrice,
    restoreHealth: ITEMS.akar_ginseng.restoreHealth,
    restoreMood: ITEMS.akar_ginseng.restoreMood,
    boostSpeed: ITEMS.akar_ginseng.boostSpeed,
    summary:
      'Temuan herbal langka bernilai tinggi di pedalaman Hutan! Sekaligus meningkatkan Health, Mood, dan Speed sekaligus.',
    details:
      'Akar Ginseng Jawa adalah item foraging paling berharga di hutan: memulihkan Health +75, Mood +35, dan Speed +25, atau dijual dengan harga dasar 280 EG.',
    specs: [
      { label: 'Kelangkaan', value: 'Langka · Pedalaman Hutan Area 2A' },
      { label: 'Harga Jual Dasar', value: `${ITEMS.akar_ginseng.sellPrice ?? 0} EG` },
      { label: 'Efek Konsumsi', value: 'Health +75 · Mood +35 · Speed +25' },
      { label: 'Cara Ambil', value: 'Petik langsung (Foraging)' },
    ],
  },
  {
    id: 'buah_mangga',
    name: 'Pohon & Buah Mangga',
    subgroup: 'PERENNIAL_FRUIT',
    subgroupLabel: 'Pohon Buah Abadi',
    location: 'Area 1D · Kebun PT TMD',
    itemId: 'buah_mangga',
    imageUrl: FRUIT_TREE_IMAGE_URL,
    harvestMethod: 'Panen langsung dari pohon buah matang di Area 1D',
    sellPrice: ITEMS.buah_mangga.sellPrice,
    restoreHealth: ITEMS.buah_mangga.restoreHealth,
    restoreMood: ITEMS.buah_mangga.restoreMood,
    summary:
      'Mangga harum manis dari pohon abadi kawasan Kebun PT TMD Area 1D. Bernilai jual tinggi dan menyegarkan stamina.',
    details:
      'Tidak perlu ditanam ulang setelah dipetik; buah akan tumbuh kembali pada siklus pohon di Area 1D. Harga jual dasar mencapai 450 EG per buah.',
    specs: [
      { label: 'Lokasi Pohon', value: 'Area 1D · Kebun PT TMD' },
      { label: 'Harga Jual Dasar', value: `${ITEMS.buah_mangga.sellPrice ?? 0} EG` },
      { label: 'Efek Konsumsi', value: 'Health +40 · Mood +35' },
      { label: 'Sifat Pohon', value: 'Pohon abadi (berbuah berkala)' },
    ],
  },
  {
    id: 'buah_durian',
    name: 'Pohon & Buah Durian',
    subgroup: 'PERENNIAL_FRUIT',
    subgroupLabel: 'Pohon Buah Abadi Premium',
    location: 'Area 1D · Kebun PT TMD',
    itemId: 'buah_durian',
    imageUrl: FRUIT_TREE_IMAGE_URL,
    harvestMethod: 'Panen dari pohon durian matang di Area 1D',
    sellPrice: ITEMS.buah_durian.sellPrice,
    restoreHealth: ITEMS.buah_durian.restoreHealth,
    restoreMood: ITEMS.buah_durian.restoreMood,
    summary:
      'Raja buah Nusantara dengan harga jual tertinggi di antara hasil kebun buah Area 1D dan pemulih energi luar biasa.',
    details:
      'Satu buah Durian memiliki harga jual dasar 1.200 EG (dan tetap menguntungkan dijual ke Vidia maupun TaniNet), atau dimakan untuk memulihkan Health +80 dan Mood +55.',
    specs: [
      { label: 'Lokasi Pohon', value: 'Area 1D · Kebun PT TMD' },
      { label: 'Harga Jual Dasar', value: `${ITEMS.buah_durian.sellPrice ?? 0} EG` },
      { label: 'Efek Konsumsi', value: 'Health +80 · Mood +55' },
      { label: 'Sifat Pohon', value: 'Pohon abadi bernilai tinggi' },
    ],
  },
  {
    id: 'kelapa_gading',
    name: 'Pohon & Kelapa Gading',
    subgroup: 'PERENNIAL_FRUIT',
    subgroupLabel: 'Pohon Buah Abadi',
    location: 'Area 1D · Kebun PT TMD',
    itemId: 'kelapa_gading',
    imageUrl: FRUIT_TREE_IMAGE_URL,
    harvestMethod: 'Petik langsung dari pohon kelapa di Area 1D',
    sellPrice: ITEMS.kelapa_gading.sellPrice,
    restoreHealth: ITEMS.kelapa_gading.restoreHealth,
    restoreMood: ITEMS.kelapa_gading.restoreMood,
    boostSpeed: ITEMS.kelapa_gading.boostSpeed,
    summary:
      'Kelapa muda segar penyuplai elektrolit alami yang menambah Health, Mood, dan Speed sekaligus.',
    details:
      'Sangat cocok dibawa saat bekerja maraton di ladang karena menambah Health +35, Mood +35, dan Speed +30, serta bernilai dasar 380 EG.',
    specs: [
      { label: 'Lokasi Pohon', value: 'Area 1D · Kebun PT TMD' },
      { label: 'Harga Jual Dasar', value: `${ITEMS.kelapa_gading.sellPrice ?? 0} EG` },
      { label: 'Efek Konsumsi', value: 'Health +35 · Mood +35 · Speed +30' },
      { label: 'Sifat Pohon', value: 'Pohon abadi (berbuah berkala)' },
    ],
  },
  {
    id: 'buah_kalabas',
    name: 'Pohon & Buah Kalabas Tua',
    subgroup: 'PERENNIAL_FRUIT',
    subgroupLabel: 'Flora Endemik Bukit Kalabas',
    location: 'Area 1C · Lereng Bukit Kalabas & Sekitar Lab PT TMD',
    itemId: 'buah_kalabas',
    imageUrl: KALABAS_TREE_IMAGE_URL,
    harvestMethod: 'Pungut buah jatuh di tanah atau petik dari pohon berbuah (3 hari sekali)',
    sellPrice: ITEMS.buah_kalabas.sellPrice,
    summary:
      'Buah berkulit keras ikonik dari pohon Kalabas tua di Bukit Kalabas milik PT TMD. Tidak untuk dimakan, melainkan bahan riset & pengumpulan XP.',
    details:
      'Setiap 2 hari pohon Kalabas tua menjatuhkan buah di tanah sekitar (isi 3 buah per tumpukan) dan setiap 3 hari separuh pohon berbuah langsung di cabang. Mengumpulkan Kalabas turut memberikan progres XP pemain.',
    specs: [
      { label: 'Lokasi', value: 'Area 1C · Bukit Kalabas' },
      { label: 'Harga Jual Dasar', value: `${ITEMS.buah_kalabas.sellPrice ?? 0} EG` },
      { label: 'Konsumsi', value: 'Tidak dapat dimakan (buah riset berkulit keras)' },
      { label: 'Siklus Alam', value: 'Jatuh di tanah tiap 2 hari · Berbuah cabang tiap 3 hari' },
    ],
  },
  {
    id: 'pohon_kayu_jati',
    name: 'Pohon Kayu Jati Liar',
    subgroup: 'TIMBER_FLORA',
    subgroupLabel: 'Pohon Hutan & Flora Liar',
    location: 'Area 2A (Hutan), Area 3B (Hutan Timur), Area 4A/4B',
    imageUrl: JATI_TREE_IMAGE_URL,
    harvestMethod: 'Tebang menggunakan Kapak untuk memperoleh Kayu Hutan',
    sellPrice: ITEMS.kayu_hutan.sellPrice,
    summary:
      'Pohon kayu keras berkanopi rindang yang tumbuh alami di seluruh hutan, perbukitan, serta sisi bangunan desa.',
    details:
      'Selain menjadi peneduh alami di Area 1A, Hutan 2A, dan perbukitan, pohon kayu di zona tebang dapat ditebang memakai Kapak untuk menghasilkan sumber daya Kayu Hutan.',
    specs: [
      { label: 'Hasil Tebangan', value: 'Kayu Hutan (25 EG dasar)' },
      { label: 'Alat Diperlukan', value: 'Kapak' },
      { label: 'Persebaran', value: 'Hutan 2A, Hutan Timur 3B, & area terbuka desa' },
    ],
  },
  {
    id: 'rumput_liar',
    name: 'Rumput Liar & Semak',
    subgroup: 'TIMBER_FLORA',
    subgroupLabel: 'Flora Penutup Tanah Liar',
    location: 'Area 0 (Lahan Kebun), Area 1B, Area 2A, Area 4B (Sekitar Kandang Seno)',
    customArt: 'RUMPUT_LIAR',
    harvestMethod: 'Babat bersih dengan Sabit',
    summary:
      'Semak rumput liar berdaun lebat yang tumbuh alami menutupi lahan kosong di Kebun Kita, Hamparan Hijau, serta padang sekitar Peternakan Pak Seno.',
    details:
      'Di Kebun Kita, membabat rumput liar dengan Sabit membuka petak bersih yang siap dicangkul untuk ditanami bibit musiman.',
    specs: [
      { label: 'Alat Pembersih', value: 'Sabit' },
      { label: 'Persebaran', value: 'Kebun Kita, Hamparan Hijau 1B, Hutan 2A, Lembah Barat 4B' },
      { label: 'Fungsi', value: 'Membuka petak tanam & merapikan area padang rumput' },
    ],
  },
  {
    id: 'ranting_kayu',
    name: 'Ranting Kayu Liar',
    subgroup: 'TIMBER_FLORA',
    subgroupLabel: 'Serpihan Hutan & Ladang',
    location: 'Area 0 Kebun Kita & Tepi Hutan 2A',
    customArt: 'RANTING_KAYU',
    harvestMethod: 'Pecahkan menggunakan Kapak menjadi Kayu',
    sellPrice: ITEMS.kayu_hutan.sellPrice,
    summary:
      'Potongan dahan dan ranting pohon jatuh yang berserakan di lahan belum tergarap maupun tepi hutan.',
    details:
      'Membelah ranting dengan Kapak membersihkan lahan agar dapat dicangkul sekaligus memberikan bahan Kayu.',
    specs: [
      { label: 'Alat Pembersih', value: 'Kapak' },
      { label: 'Hasil', value: 'Kayu Hutan' },
      { label: 'Lokasi', value: 'Lahan belum tergarap Area 0 & Hutan 2A' },
    ],
  },
  {
    id: 'tembakau_lokal',
    name: 'Tembakau Lokal (Daun Panen)',
    subgroup: 'TIMBER_FLORA',
    subgroupLabel: 'Komoditas Kebun Pak Wandi',
    location: 'Area 2A · Lahan 6×6 Sisi Kiri Rumah Pak Wandi',
    itemId: 'panen_tembakau_lokal',
    customArt: 'TEMBAKAU_LOKAL',
    harvestMethod: 'Sekali panen (12 hari) di musim Mareng & Kemarau; dibeli di kios Pak Wandi',
    sellPrice: ITEMS.panen_tembakau_lokal.sellPrice,
    summary:
      'Tanaman Tembakau Lokal berdaun lebar kehijauan yang ditanam Pak Wandi pada blok 6×6 sisi kiri rumah saat musim Mareng dan Kemarau.',
    details:
      'Memerlukan waktu tumbuh 12 hari untuk sekali panen per gelombang tanam. Saat memasuki musim Labuh dan Penghujan, lahan kiri Pak Wandi beralih ditanami komoditas musiman seperti petani lainnya. Daun panen dapat dibeli dari Pak Wandi dan dijual kembali ke Vidia atau TaniNet.',
    specs: [
      { label: 'Musim Tanam', value: 'Mareng & Kemarau (rotasi sayur/padi saat Labuh & Penghujan)' },
      { label: 'Waktu Tumbuh', value: '12 hari (Sekali Panen per gelombang)' },
      { label: 'Harga Beli (Pak Wandi)', value: `${ITEMS.panen_tembakau_lokal.buyPrice} EG` },
      { label: 'Harga Jual (Vidia / TaniNet)', value: `${ITEMS.panen_tembakau_lokal.sellPrice} EG / ${getOnlineSellPrice(ITEMS.panen_tembakau_lokal.sellPrice ?? 0)} EG` },
    ],
  },
  {
    id: 'kopi_arabika',
    name: 'Kopi Arabika (Biji Panen)',
    subgroup: 'TIMBER_FLORA',
    subgroupLabel: 'Komoditas Kebun Pak Wandi',
    location: 'Area 2A · Lahan 6×6 Sisi Kanan Rumah Pak Wandi',
    itemId: 'panen_kopi_arabika',
    customArt: 'KOPI_ARABIKA',
    harvestMethod: 'Pohon abadi sepanjang tahun; panen tiap 2 hari saat musim Labuh',
    sellPrice: ITEMS.panen_kopi_arabika.sellPrice,
    restoreHealth: ITEMS.panen_kopi_arabika.restoreHealth,
    restoreMood: ITEMS.panen_kopi_arabika.restoreMood,
    summary:
      'Perdu Kopi Arabika dataran sejuk di blok 6×6 sisi kanan rumah Pak Wandi yang terus tumbuh sepanjang tahun.',
    details:
      'Pohon kopi tetap rindang sepanjang 4 musim dan selalu berbuah ceri merah siap petik setiap 2 hari sekali sepanjang musim Labuh. Biji Kopi Arabika dapat dibeli dari Pak Wandi saat panen Labuh untuk dinikmati langsung (+Mood/+Speed) atau dijual kembali ke Vidia & TaniNet.',
    specs: [
      { label: 'Siklus Pohon', value: 'Abadi sepanjang tahun · Panen setiap 2 hari di musim Labuh' },
      { label: 'Harga Beli (Pak Wandi)', value: `${ITEMS.panen_kopi_arabika.buyPrice} EG` },
      { label: 'Harga Jual (Vidia / TaniNet)', value: `${ITEMS.panen_kopi_arabika.sellPrice} EG / ${getOnlineSellPrice(ITEMS.panen_kopi_arabika.sellPrice ?? 0)} EG` },
      { label: 'Efek Konsumsi', value: '+15 Health, +40 Mood, +20 Speed' },
    ],
  },
  {
    id: 'ikan_wader',
    name: 'Ikan Wader',
    subgroup: 'FISH',
    subgroupLabel: 'Tangkapan Ikan Sungai',
    location: 'Area 2A & Area 3A · Sungai Pinggiran Kali',
    itemId: 'ikan_wader',
    harvestMethod: 'Memancing menggunakan Pancing di perairan sungai',
    sellPrice: ITEMS.ikan_wader.sellPrice,
    restoreHealth: ITEMS.ikan_wader.restoreHealth,
    restoreMood: ITEMS.ikan_wader.restoreMood,
    summary:
      'Ikan kecil lincah yang hidup berlimpah di arus sungai Pinggiran Kali. Tangkapan pancing paling terjangkau.',
    details:
      'Memulihkan Health +20 dan Mood +15 saat dikonsumsi, atau dijual dengan harga dasar 85 EG ke TaniNet / Vidia.',
    specs: [
      { label: 'Lokasi Tangkapan', value: 'Perairan Sungai Pinggiran Kali' },
      { label: 'Harga Jual Dasar', value: `${ITEMS.ikan_wader.sellPrice ?? 0} EG` },
      { label: 'Efek Konsumsi', value: 'Health +20 · Mood +15' },
    ],
  },
  {
    id: 'ikan_lele',
    name: 'Ikan Lele',
    subgroup: 'FISH',
    subgroupLabel: 'Tangkapan Ikan Sungai',
    location: 'Area 2A & Area 3A · Sungai & Muara',
    itemId: 'ikan_lele',
    harvestMethod: 'Memancing di perairan keruh sungai',
    sellPrice: ITEMS.ikan_lele.sellPrice,
    restoreHealth: ITEMS.ikan_lele.restoreHealth,
    restoreMood: ITEMS.ikan_lele.restoreMood,
    summary:
      'Ikan berkumis khas sungai Nusantara dengan nilai jual menengah di TaniNet.',
    details:
      'Memulihkan Health +40 dan Mood +25, atau dijual dengan harga dasar 240 EG.',
    specs: [
      { label: 'Lokasi Tangkapan', value: 'Perairan Sungai / Muara' },
      { label: 'Harga Jual Dasar', value: `${ITEMS.ikan_lele.sellPrice ?? 0} EG` },
      { label: 'Efek Konsumsi', value: 'Health +40 · Mood +25' },
    ],
  },
  {
    id: 'ikan_tomang',
    name: 'Ikan Tomang',
    subgroup: 'FISH',
    subgroupLabel: 'Tangkapan Ikan Langka',
    location: 'Area 3A · Sungai Dalam & Pesisir',
    itemId: 'ikan_tomang',
    harvestMethod: 'Memancing tangkapan langka di perairan dalam',
    sellPrice: ITEMS.ikan_tomang.sellPrice,
    restoreHealth: ITEMS.ikan_tomang.restoreHealth,
    restoreMood: ITEMS.ikan_tomang.restoreMood,
    summary:
      'Ikan predator sungai besar bercorak loreng. Tangkapan pancing paling berharga dan mahal dari Pinggiran Kali!',
    details:
      'Memulihkan Health +70 dan Mood +40, atau dijual dengan harga dasar 680 EG.',
    specs: [
      { label: 'Lokasi Tangkapan', value: 'Sungai Dalam / Area 3A' },
      { label: 'Harga Jual Dasar', value: `${ITEMS.ikan_tomang.sellPrice ?? 0} EG` },
      { label: 'Efek Konsumsi', value: 'Health +70 · Mood +40' },
    ],
  },
];

const VENDING_BY_ID = new Map(VENDING_CATALOG.map((v) => [v.id, v]));

function buildTmdItemEntries(): EncyclopediaTmdItemEntry[] {
  const result: EncyclopediaTmdItemEntry[] = [];

  for (const item of Object.values(ITEMS)) {
    if (item.category === 'WEAPON') {
      const specs: EncyclopediaSpecRow[] = [
        { label: 'Kategori', value: 'Senjata Laboratorium PT TMD' },
        ...(item.sellPrice ? [{ label: 'Harga Jual Dasar', value: `${item.sellPrice.toLocaleString('id-ID')} EG` }] : []),
        { label: 'Cara Memperoleh', value: 'Hadiah mengalahkan Robot Tanah di Area 4A' },
      ];
      result.push({
        id: item.id,
        item,
        subgroup: 'WEAPON',
        subgroupLabel: 'Senjata Lab PT TMD',
        sourceLabel: 'Area 4A · Hadiah Robot Tanah',
        specs,
      });
      continue;
    }

    if (item.category === 'CONSUMABLE') {
      const vendingMeta = VENDING_BY_ID.get(item.id);
      const subgroup: Exclude<TmdItemSubgroup, 'ALL'> =
        vendingMeta?.section === 'MAKANAN'
          ? 'VENDING_FOOD'
          : vendingMeta?.section === 'MINUMAN'
            ? 'VENDING_DRINK'
            : 'VENDING_CIGARETTE';
      const sectionLabel =
        vendingMeta?.section === 'MAKANAN'
          ? 'Makanan Vending TMD'
          : vendingMeta?.section === 'MINUMAN'
            ? 'Minuman Vending TMD'
            : 'Rokok Putihan Vending TMD';
      const specs: EncyclopediaSpecRow[] = [
        ...(vendingMeta ? [{ label: 'Kode Rak Vending', value: `${vendingMeta.code} · ${vendingMeta.tag}` }] : []),
        { label: 'Harga Vending', value: `${item.buyPrice ?? 0} EG` },
        { label: 'Harga Jual Dasar', value: `${item.sellPrice ?? 0} EG` },
        ...(item.restoreHealth ? [{ label: 'Pemulih Health', value: `+${item.restoreHealth}` }] : []),
        ...(item.restoreMood ? [{ label: 'Pemulih Mood', value: `+${item.restoreMood}` }] : []),
        ...(item.boostSpeed ? [{ label: 'Tambah Speed', value: `+${item.boostSpeed}` }] : []),
      ];
      result.push({
        id: item.id,
        item,
        subgroup,
        subgroupLabel: sectionLabel,
        sourceLabel: 'Vending Machine TMD (Area 1A · 24 Jam)',
        vendingCode: vendingMeta?.code,
        vendingSection: vendingMeta?.section,
        specs,
      });
    }
  }

  return result;
}

export const ENCYCLOPEDIA_TMD_ITEMS: EncyclopediaTmdItemEntry[] = buildTmdItemEntries();

function buildOtherItemEntries(): EncyclopediaOtherItemEntry[] {
  const result: EncyclopediaOtherItemEntry[] = [];

  for (const item of Object.values(ITEMS)) {
    if (item.category === 'RESOURCE') {
      const specs: EncyclopediaSpecRow[] = [
        { label: 'Kategori', value: 'Sumber Daya Alam / Material' },
        { label: 'Harga Jual Dasar', value: `${item.sellPrice ?? 0} EG` },
        {
          label: 'Cara Memperoleh',
          value:
            item.id === 'kayu_hutan'
              ? 'Tebang pohon atau ranting kayu di ladang/hutan (Kapak)'
              : 'Pecahkan bongkahan batu di ladang atau tebing (Kapak)',
        },
      ];
      result.push({
        id: item.id,
        item,
        subgroup: 'RESOURCE',
        subgroupLabel: 'Material Dasar Alam',
        sourceLabel:
          item.id === 'kayu_hutan'
            ? 'Tebang Pohon / Ranting (Kapak)'
            : 'Pecah Batu Ladang / Tepi Hutan',
        specs,
      });
    }
  }

  return result;
}

export const ENCYCLOPEDIA_OTHER_ITEMS: EncyclopediaOtherItemEntry[] = buildOtherItemEntries();
