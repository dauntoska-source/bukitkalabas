import { DynamicCollider, NPC_COLLISION_RADIUS, canStandAtStatic, stepNpcTowardTarget } from './collision';
import { RUMAH_BLOK_BARAT_LAYOUT, TILE_SIZE } from './maps';
import { findNearestWalkableTile, Waypoint } from './pathfinding';
import type { FacingDir } from './renderer';
import { SceneId, WorldObject } from '../types/game';

export const MAHARANI_SPRITE_URL = '/assets/aistudio/maharani_cs_2569e45e.png';
export const RIANA_SPRITE_URL = '/assets/aistudio/riana_gm_c355cfcd.png';
const CHARACTER_TARGET_HEIGHT = TILE_SIZE * 2; // 96px — matching Player, Bu Nurwati, Joni, Pak Wandi

export const MAHARANI_RIANA_TIME_START = 390; // 06:30 — keluar dari Rumah Blok Barat di Area 2B
export const MAHARANI_RIANA_TIME_CANYON = 570; // 09:30 — survei tebing batu & ngarai Area 2B
export const MAHARANI_RIANA_TIME_EXCURSION_START = 720; // 12:00 — ekspedisi Hutan 2A (tiap 3 hari) / pelataran riset 2B
export const MAHARANI_RIANA_TIME_FOREST_ARRIVE = 732; // 12:12 — tiba di Area 2A Hutan & Sungai
export const MAHARANI_RIANA_TIME_FOREST_RETURN = 915; // 15:15 — perjalanan pulang ke Area 2B
export const MAHARANI_RIANA_TIME_EVENING_GARDEN = 930; // 15:30 — berkumpul di taman depan Rumah Blok Barat Area 2B
export const MAHARANI_RIANA_TIME_INDOORS = 1080; // 18:00 — masuk istirahat di dalam Rumah Blok Barat

export type MaharaniRianaPhaseKind =
  | 'INDOORS'
  | 'GARDEN_MORNING'
  | 'CANYON_SURVEY'
  | 'TO_FOREST'
  | 'FOREST_RESEARCH'
  | 'RETURN_CLIFF'
  | 'COURTYARD_REVIEW'
  | 'EVENING_GARDEN';

export interface MaharaniDrawParams {
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  elapsedTime: number;
}

export interface RianaDrawParams {
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  elapsedTime: number;
}

export interface MaharaniRuntimeState {
  visible: boolean;
  scene: SceneId;
  phase: MaharaniRianaPhaseKind;
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  patrolIdx: number;
  pauseTimer: number;
  path: Waypoint[];
  lastMinute: number;
  blockedTimer?: number;
  repathCooldown?: number;
}

export interface RianaRuntimeState {
  visible: boolean;
  scene: SceneId;
  phase: MaharaniRianaPhaseKind;
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  patrolIdx: number;
  pauseTimer: number;
  path: Waypoint[];
  lastMinute: number;
  blockedTimer?: number;
  repathCooldown?: number;
}

interface CharacterPatrolWaypoint {
  x: number;
  y: number;
  face: FacingDir;
  pauseSec: number;
}

const HOUSE_DOOR_POS = {
  x: RUMAH_BLOK_BARAT_LAYOUT.doorPos.x,
  y: RUMAH_BLOK_BARAT_LAYOUT.doorPos.y,
};

const CLIFF_WEST_PORTAL_EXIT = { x: 0.9, y: 21.0 };
const FOREST_EAST_SPAWN = { x: 40.2, y: 21.0 };
const FOREST_EAST_PORTAL_EXIT = { x: 40.8, y: 21.0 };
const CLIFF_WEST_SPAWN = { x: 1.5, y: 21.0 };

// 06:30–09:30 Maharani CS checking botanical & environmental sensors around Rumah Blok Barat garden
const MAHARANI_GARDEN_WAYPOINTS: CharacterPatrolWaypoint[] = [
  { x: 7.5, y: 17.5, face: 'DOWN', pauseSec: 2.2 },
  { x: 5.5, y: 18.6, face: 'LEFT', pauseSec: 2.4 },
  { x: 8.8, y: 18.8, face: 'RIGHT', pauseSec: 2.2 },
  { x: 10.6, y: 17.4, face: 'UP', pauseSec: 2.0 },
  { x: 7.4, y: 23.1, face: 'DOWN', pauseSec: 2.4 },
  { x: 9.2, y: 23.1, face: 'RIGHT', pauseSec: 2.1 },
  { x: 6.4, y: 20.8, face: 'UP', pauseSec: 1.8 },
];

// 06:30–09:30 Riana GM patrolling road perimeter, garden gate & KBT1 approach in CLIFF
const RIANA_GARDEN_PATROL_WAYPOINTS: CharacterPatrolWaypoint[] = [
  { x: 3.4, y: 21.0, face: 'LEFT', pauseSec: 2.0 },
  { x: 7.0, y: 19.6, face: 'UP', pauseSec: 2.2 },
  { x: 11.4, y: 20.6, face: 'RIGHT', pauseSec: 2.0 },
  { x: 14.5, y: 19.2, face: 'DOWN', pauseSec: 2.4 },
  { x: 12.2, y: 21.8, face: 'LEFT', pauseSec: 2.0 },
  { x: 6.2, y: 22.0, face: 'DOWN', pauseSec: 2.2 },
];

// 09:30–12:00 Maharani CS geologic & microclimate cliff survey across Area 2B
const MAHARANI_CANYON_WAYPOINTS: CharacterPatrolWaypoint[] = [
  { x: 14.5, y: 20.8, face: 'RIGHT', pauseSec: 2.2 },
  { x: 19.5, y: 15.8, face: 'UP', pauseSec: 2.6 },
  { x: 25.5, y: 15.2, face: 'RIGHT', pauseSec: 2.4 },
  { x: 31.2, y: 14.8, face: 'DOWN', pauseSec: 2.6 },
  { x: 26.8, y: 21.0, face: 'RIGHT', pauseSec: 2.2 },
  { x: 24.5, y: 26.5, face: 'DOWN', pauseSec: 2.5 },
  { x: 18.8, y: 27.5, face: 'LEFT', pauseSec: 2.3 },
];

// 09:30–12:00 Riana GM escorting & securing canyon flanks alongside Maharani CS
const RIANA_CANYON_WAYPOINTS: CharacterPatrolWaypoint[] = [
  { x: 13.0, y: 21.2, face: 'RIGHT', pauseSec: 2.0 },
  { x: 18.2, y: 16.8, face: 'UP', pauseSec: 2.4 },
  { x: 24.2, y: 16.4, face: 'RIGHT', pauseSec: 2.3 },
  { x: 30.0, y: 16.0, face: 'DOWN', pauseSec: 2.5 },
  { x: 25.5, y: 22.0, face: 'RIGHT', pauseSec: 2.1 },
  { x: 23.2, y: 27.2, face: 'DOWN', pauseSec: 2.4 },
  { x: 17.5, y: 26.5, face: 'LEFT', pauseSec: 2.2 },
];

// 12:12–15:15 Periodic Forest excursion (every 3 days: dayInSeason % 3 === 0)
const MAHARANI_FOREST_WAYPOINTS: CharacterPatrolWaypoint[] = [
  { x: 35.5, y: 21.0, face: 'LEFT', pauseSec: 2.3 },
  { x: 29.0, y: 21.0, face: 'UP', pauseSec: 2.4 },
  { x: 26.4, y: 19.0, face: 'RIGHT', pauseSec: 2.8 },
  { x: 22.8, y: 21.0, face: 'LEFT', pauseSec: 2.3 },
  { x: 19.2, y: 21.2, face: 'DOWN', pauseSec: 2.5 },
  { x: 19.2, y: 26.0, face: 'DOWN', pauseSec: 2.6 },
];

const RIANA_FOREST_WAYPOINTS: CharacterPatrolWaypoint[] = [
  { x: 37.0, y: 21.2, face: 'LEFT', pauseSec: 2.1 },
  { x: 31.2, y: 21.2, face: 'LEFT', pauseSec: 2.3 },
  { x: 27.2, y: 20.6, face: 'UP', pauseSec: 2.6 },
  { x: 24.0, y: 21.4, face: 'LEFT', pauseSec: 2.2 },
  { x: 20.4, y: 21.0, face: 'DOWN', pauseSec: 2.4 },
  { x: 20.2, y: 24.8, face: 'DOWN', pauseSec: 2.5 },
];

// 12:00–15:30 Non-excursion days: CLIFF courtyard & KBT1 logistics review
const MAHARANI_COURTYARD_REVIEW_WAYPOINTS: CharacterPatrolWaypoint[] = [
  { x: 12.8, y: 19.5, face: 'RIGHT', pauseSec: 2.5 },
  { x: 16.5, y: 20.5, face: 'RIGHT', pauseSec: 2.3 },
  { x: 10.2, y: 17.8, face: 'LEFT', pauseSec: 2.4 },
  { x: 7.4, y: 17.4, face: 'DOWN', pauseSec: 2.6 },
  { x: 6.8, y: 22.6, face: 'DOWN', pauseSec: 2.2 },
];

const RIANA_COURTYARD_REVIEW_WAYPOINTS: CharacterPatrolWaypoint[] = [
  { x: 15.2, y: 20.8, face: 'RIGHT', pauseSec: 2.4 },
  { x: 11.8, y: 21.6, face: 'DOWN', pauseSec: 2.2 },
  { x: 5.5, y: 21.0, face: 'LEFT', pauseSec: 2.4 },
  { x: 8.6, y: 18.2, face: 'DOWN', pauseSec: 2.4 },
  { x: 13.6, y: 19.2, face: 'UP', pauseSec: 2.2 },
];

// 15:30–18:00 Evening garden cooldown at Rumah Blok Barat front yard
const MAHARANI_EVENING_WAYPOINTS: CharacterPatrolWaypoint[] = [
  { x: 7.5, y: 17.35, face: 'DOWN', pauseSec: 2.8 },
  { x: 6.2, y: 18.2, face: 'RIGHT', pauseSec: 2.4 },
  { x: 8.4, y: 18.3, face: 'LEFT', pauseSec: 2.5 },
];

const RIANA_EVENING_WAYPOINTS: CharacterPatrolWaypoint[] = [
  { x: 9.2, y: 18.1, face: 'DOWN', pauseSec: 2.6 },
  { x: 6.4, y: 20.2, face: 'DOWN', pauseSec: 2.4 },
  { x: 8.0, y: 17.6, face: 'DOWN', pauseSec: 2.5 },
];

export function isMaharaniForestExcursionDay(dayInSeason: number): boolean {
  return Math.max(1, Math.floor(dayInSeason)) % 3 === 0;
}

export function getMaharaniRianaPhaseForTime(
  dayInSeason: number,
  timeMinutes: number
): MaharaniRianaPhaseKind {
  if (timeMinutes < MAHARANI_RIANA_TIME_START || timeMinutes >= MAHARANI_RIANA_TIME_INDOORS) {
    return 'INDOORS';
  }
  if (timeMinutes < MAHARANI_RIANA_TIME_CANYON) return 'GARDEN_MORNING';
  if (timeMinutes < MAHARANI_RIANA_TIME_EXCURSION_START) return 'CANYON_SURVEY';
  if (timeMinutes < MAHARANI_RIANA_TIME_EVENING_GARDEN) {
    if (isMaharaniForestExcursionDay(dayInSeason)) {
      if (timeMinutes < MAHARANI_RIANA_TIME_FOREST_ARRIVE) return 'TO_FOREST';
      if (timeMinutes < MAHARANI_RIANA_TIME_FOREST_RETURN) return 'FOREST_RESEARCH';
      return 'RETURN_CLIFF';
    }
    return 'COURTYARD_REVIEW';
  }
  return 'EVENING_GARDEN';
}

export function createInitialMaharaniRuntime(): MaharaniRuntimeState {
  return {
    visible: false,
    scene: 'CLIFF',
    phase: 'INDOORS',
    x: HOUSE_DOOR_POS.x,
    y: HOUSE_DOOR_POS.y,
    facingDir: 'DOWN',
    isMoving: false,
    walkCycle: 0,
    patrolIdx: 0,
    pauseTimer: 1.5,
    path: [],
    lastMinute: -1,
    blockedTimer: 0,
    repathCooldown: 0,
  };
}

export function createInitialRianaRuntime(): RianaRuntimeState {
  return {
    visible: false,
    scene: 'CLIFF',
    phase: 'INDOORS',
    x: HOUSE_DOOR_POS.x + 1.0,
    y: HOUSE_DOOR_POS.y + 0.5,
    facingDir: 'DOWN',
    isMoving: false,
    walkCycle: 0,
    patrolIdx: 0,
    pauseTimer: 1.5,
    path: [],
    lastMinute: -1,
    blockedTimer: 0,
    repathCooldown: 0,
  };
}

export function getMaharaniScheduleInfo(
  playerName: string,
  farmName: string,
  dayInSeason: number,
  timeMinutes: number,
  phase: MaharaniRianaPhaseKind,
  scene: SceneId
): {
  locationLabel: string;
  statusHeadline: string;
  researchNote: string;
  scheduleSummary: string;
  greeting: string;
} {
  const name = playerName.trim() || 'Petani';
  const farm = farmName.trim() || 'Kebun Nusantara';
  const excursionToday = isMaharaniForestExcursionDay(dayInSeason);
  const scheduleSummary = excursionToday
    ? 'Hari ini (kelipatan 3 hari): 06.30 Taman Rumah 2B → 09.30 Survei Tebing 2B → 12.00 Ekspedisi Hutan 2A → 15.30 Taman 2B → 18.00 Istirahat.'
    : 'Jadwal normal: 06.30 Taman Rumah 2B → 09.30 Survei Tebing 2B → 12.00 Evaluasi Data & Lab Area 2B → 15.30 Taman 2B → 18.00 Istirahat.';

  if (phase === 'INDOORS') {
    return {
      locationLabel: 'Area 2B · Di Dalam Rumah Blok Barat',
      statusHeadline: 'Menyusun Laporan Riset di Dalam Rumah Blok Barat (18.00 – 06.30)',
      researchNote:
        'Sedang mengkalibrasi data sensor lingkungan Future Technology Corp dari dalam Rumah Blok Barat bersama Riana GM yang berjaga.',
      scheduleSummary,
      greeting:
        timeMinutes >= MAHARANI_RIANA_TIME_INDOORS
          ? `Guten Abend, ${name}. Tugas lapangan hari ini selesai—saya sedang merangkum catatan riset lingkungan untuk dikirim ke kantor Future Technology Corp sambil beristirahat bersama Riana di Rumah Blok Barat.`
          : `Guten Morgen, ${name}! Pagi sekali sudah sampai Area 2B. Pukul 06.30 nanti saya dan Riana akan keluar dari Rumah Blok Barat memulai pengukuran taman dan bebatuan tebing.`,
    };
  }

  if (phase === 'GARDEN_MORNING') {
    return {
      locationLabel: 'Area 2B · Taman Hijau Rumah Blok Barat',
      statusHeadline: 'Kalibrasi Sensor Taman & Vegetasi (06.30 – 09.30)',
      researchNote:
        'Memeriksa kelembapan oase rumput hijau, pohon teduh, dan tanaman hias di pekarangan Rumah Blok Barat sebelum beranjak menyurvei tebing Area 2B.',
      scheduleSummary,
      greeting: `Guten Morgen, ${name}! Udara pagi di halaman taman Rumah Blok Barat sangat membantu kalibrasi sensor ekologis kami. Bagaimana perkembangan ${farm} pagi ini?`,
    };
  }

  if (phase === 'CANYON_SURVEY') {
    return {
      locationLabel: 'Area 2B · Ngarai & Tebing Batu Timur–Selatan',
      statusHeadline: 'Survei Mineral Tebing & Mikroklimat Area 2B (09.30 – 12.00)',
      researchNote:
        'Mengambil sampel batuan bukit Area 2B sambil berkoordinasi dengan hasil riset Lab PT TMD di Bukit Kalabas.',
      scheduleSummary,
      greeting: `Halo ${name}! Saya dan Riana sedang memetakan struktur batuan di ngarai Area 2B. Menarik melihat bagaimana ekosistem desa di sini berpadu dengan teknologi dari Future Technology Corp dan Lab PT TMD.`,
    };
  }

  if (phase === 'TO_FOREST' || phase === 'FOREST_RESEARCH' || phase === 'RETURN_CLIFF' || scene === 'FOREST') {
    return {
      locationLabel: 'Area 2A · Hutan & Sungai (Ekspedisi Tiga Harian)',
      statusHeadline: 'Ekspedisi Riset Sungai & Ekologi Hutan 2A (12.00 – 15.30)',
      researchNote:
        'Setiap kelipatan 3 hari, Maharani CS dan Riana GM turun meneliti aliran sungai dan vegetasi Area 2A sebelum kembali ke Rumah Blok Barat pukul 15.30.',
      scheduleSummary,
      greeting: `Pas sekali bertemu di Area 2A, ${name}! Setiap tiga hari sekali saya turun dari Area 2B meneliti debit air sungai dan keragaman hayati hutan ditemani Riana sebagai pengawal.`,
    };
  }

  if (phase === 'COURTYARD_REVIEW') {
    return {
      locationLabel: 'Area 2B · Pelataran Rumah Blok Barat & Jalur KBT1',
      statusHeadline: 'Evaluasi Data Riset & Koordinasi KBT1 (12.00 – 15.30)',
      researchNote:
        'Meninjau catatan telemetri antara Area 2B dan fasilitas Lab PT TMD, serta memeriksa kesiapan jalur akses KBT1.',
      scheduleSummary,
      greeting: `Siang, ${name}! Hari ini saya fokus merapikan data lapangan di sekitar pelataran Rumah Blok Barat dan jalur menuju KBT1 sebelum jadwal ekspedisi hutan besok-besok.`,
    };
  }

  return {
    locationLabel: 'Area 2B · Halaman Depan Rumah Blok Barat',
    statusHeadline: 'Sesi Sore di Taman Rumah Blok Barat (15.30 – 18.00)',
    researchNote:
      'Menyegarkan pikiran di antara rumpun bunga dan rumput hias depan Rumah Blok Barat sebelum masuk beristirahat pukul 18.00.',
    scheduleSummary,
    greeting: `Selamat sore, ${name}! Senang melihat Anda mampir ke taman kami di Rumah Blok Barat Area 2B. Sebentar lagi pukul 18.00 saya dan Riana akan masuk ke rumah untuk mengarsipkan data hari ini.`,
  };
}

export function getRianaScheduleInfo(
  playerName: string,
  farmName: string,
  dayInSeason: number,
  timeMinutes: number,
  phase: MaharaniRianaPhaseKind,
  scene: SceneId
): {
  locationLabel: string;
  statusHeadline: string;
  securityNote: string;
  scheduleSummary: string;
  greeting: string;
} {
  const name = playerName.trim() || 'Petani';
  const farm = farmName.trim() || 'Kebun Nusantara';
  const excursionToday = isMaharaniForestExcursionDay(dayInSeason);
  const scheduleSummary = excursionToday
    ? 'Tugas pengawalan hari ini: 06.30 Patroli Taman Blok Barat → 09.30 Kawal Survei Tebing 2B → 12.00 Pengawalan Hutan 2A → 15.30 Jaga Taman 2B → 18.00 Siaga Dalam Rumah.'
    : 'Tugas pengawalan normal: 06.30 Patroli Taman Blok Barat → 09.30 Kawal Survei Tebing 2B → 12.00 Pengamanan Jalur KBT1 2B → 15.30 Jaga Taman 2B → 18.00 Siaga Dalam Rumah.';

  if (phase === 'INDOORS') {
    return {
      locationLabel: 'Area 2B · Pos Dalam Rumah Blok Barat',
      statusHeadline: 'Jaga Malam di Dalam Rumah Blok Barat (18.00 – 06.30)',
      securityNote:
        'Menjalankan jadwal jaga malam dalam masa wajib militer (wamil) di Rumah Blok Barat guna memastikan keamanan penuh ilmuwan Future Technology Corp.',
      scheduleSummary,
      greeting:
        timeMinutes >= MAHARANI_RIANA_TIME_INDOORS
          ? `Selamat malam, ${name}. Area taman Rumah Blok Barat sudah aman terkunci—saya berjaga di dalam mendampingi Maharani menyelesaikan catatan riset malam ini.`
          : `Selamat pagi buta, ${name}. Saya Riana GM. Sebentar lagi pukul 06.30 kami mulai patroli pagi di pekarangan luar Rumah Blok Barat dan jalur KBT1.`,
    };
  }

  if (phase === 'GARDEN_MORNING') {
    return {
      locationLabel: 'Area 2B · Perimeter Taman & Gerbang Barat',
      statusHeadline: 'Patroli Pagi & Pengamanan Taman (06.30 – 09.30)',
      securityNote:
        'Menyisir akses jalan dari Area 2A, lingkungan Rumah Blok Barat, dan sekitar jalur menuju KBT1 sebelum kegiatan lapangan.',
      scheduleSummary,
      greeting: `Siap pagi, ${name}! Saya Riana GM—sedang menjalani tugas wajib militer sekaligus mengawal dan mendampingi Maharani CS. Jangan khawatir, jalur dari ${farm} menuju Area 2B aman terkendali.`,
    };
  }

  if (phase === 'CANYON_SURVEY') {
    return {
      locationLabel: 'Area 2B · Kawal Survei Ngarai & Tebing Batu',
      statusHeadline: 'Pengawalan Survei Geologi Tebing (09.30 – 12.00)',
      securityNote:
        'Menjaga jarak aman di sisi Maharani CS saat meninjau tebing curam timur dan celah selatan menuju Area 3B.',
      scheduleSummary,
      greeting: `Halo ${name}. Medan batu di Area 2B lumayan licin di beberapa sudut, jadi saya selalu memastikan Maharani aman saat mengambil sampel lapangan.`,
    };
  }

  if (phase === 'TO_FOREST' || phase === 'FOREST_RESEARCH' || phase === 'RETURN_CLIFF' || scene === 'FOREST') {
    return {
      locationLabel: 'Area 2A · Hutan & Sungai (Pengawalan Ekspedisi)',
      statusHeadline: 'Kawal Ekspedisi Hutan & Sungai Area 2A (12.00 – 15.30)',
      securityNote:
        'Mengamankan jalur tepi sungai dan hutan rimbun Area 2A selama misi riset tiga harian bersama Maharani CS.',
      scheduleSummary,
      greeting: `Hormat, ${name}! Hari ini giliran kami turun ekspedisi ke Area 2A. Selain menjaga Maharani dari bahaya hutan, ikut menemani riset seperti ini membuat tugas wamil saya terasa sangat berkesan.`,
    };
  }

  if (phase === 'COURTYARD_REVIEW') {
    return {
      locationLabel: 'Area 2B · Jalur Jalan Masuk & Sekitar KBT1',
      statusHeadline: 'Patroli Perimeter Jalan & Halte KBT1 (12.00 – 15.30)',
      securityNote:
        'Memantau lalu lintas pejalan dan akses Halte KBT1 sembari Maharani meninjau data pelataran.',
      scheduleSummary,
      greeting: `Selamat siang, ${name}! Saya berjaga di poros jalan antara Rumah Blok Barat dan KBT1. Walau kadang kangen suasana kampung halaman, suasana desa ini selalu bikin tenang.`,
    };
  }

  return {
    locationLabel: 'Area 2B · Halaman Depan Rumah Blok Barat',
    statusHeadline: 'Siaga Sore Sebelum Jam Istirahat (15.30 – 18.00)',
    securityNote:
      'Menutup ronda sore di sekitar taman bunga Rumah Blok Barat dan memastikan seluruh perlengkapan aman sebelum pukul 18.00.',
    scheduleSummary,
    greeting: `Sore, ${name}! Menjelang pukul 18.00 kami kembali bersiap masuk Rumah Blok Barat. Kalau butuh informasi kondisi sekitar Area 2B atau Area 2A, kabari saja saya atau Maharani.`,
  };
}

function clampWalkable(
  scene: SceneId,
  x: number,
  y: number,
  worldObjects: WorldObject[]
): { x: number; y: number } {
  if (canStandAtStatic(scene, x, y, worldObjects, NPC_COLLISION_RADIUS)) {
    return { x, y };
  }
  const safe = findNearestWalkableTile(scene, x, y, worldObjects, 3, true);
  return safe ? { x: safe.tx + 0.5, y: safe.ty + 0.5 } : { x, y };
}

function sampleRoutePoint(
  pts: Array<{ x: number; y: number }>,
  frac: number
): { x: number; y: number; face: FacingDir } {
  const f = Math.max(0, Math.min(1, frac));
  let totalLen = 0;
  const segLens: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    segLens.push(l);
    totalLen += l;
  }
  if (totalLen <= 0.001) {
    return { x: pts[0].x, y: pts[0].y, face: 'DOWN' };
  }
  let target = f * totalLen;
  for (let i = 0; i < segLens.length; i++) {
    const l = segLens[i];
    if (target <= l || i === segLens.length - 1) {
      const t = l > 0.001 ? target / l : 0;
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const face: FacingDir =
        Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
      return {
        x: a.x + dx * t,
        y: a.y + dy * t,
        face,
      };
    }
    target -= l;
  }
  const last = pts[pts.length - 1];
  return { x: last.x, y: last.y, face: 'DOWN' };
}

function syncActorToTime(
  actor: MaharaniRuntimeState | RianaRuntimeState,
  role: 'MAHARANI' | 'RIANA',
  dayInSeason: number,
  timeMinutes: number,
  worldObjects: WorldObject[]
): void {
  const phase = getMaharaniRianaPhaseForTime(dayInSeason, timeMinutes);
  actor.phase = phase;
  actor.lastMinute = timeMinutes;
  actor.path = [];
  actor.isMoving = false;
  actor.pauseTimer = 0;
  actor.blockedTimer = 0;
  actor.repathCooldown = 0;

  if (phase === 'INDOORS') {
    actor.visible = false;
    actor.scene = 'CLIFF';
    actor.x = role === 'MAHARANI' ? HOUSE_DOOR_POS.x : HOUSE_DOOR_POS.x + 1.0;
    actor.y = HOUSE_DOOR_POS.y;
    actor.facingDir = 'DOWN';
    actor.patrolIdx = 0;
    return;
  }

  actor.visible = true;

  if (phase === 'GARDEN_MORNING') {
    actor.scene = 'CLIFF';
    const wps = role === 'MAHARANI' ? MAHARANI_GARDEN_WAYPOINTS : RIANA_GARDEN_PATROL_WAYPOINTS;
    const progress = (timeMinutes - MAHARANI_RIANA_TIME_START) / 180;
    const idx = Math.floor(((progress * 3.5) % 1) * wps.length);
    const wp = wps[idx] ?? wps[0];
    const safe = clampWalkable('CLIFF', wp.x, wp.y, worldObjects);
    actor.x = safe.x;
    actor.y = safe.y;
    actor.facingDir = wp.face;
    actor.patrolIdx = (idx + 1) % wps.length;
    return;
  }

  if (phase === 'CANYON_SURVEY') {
    actor.scene = 'CLIFF';
    const wps = role === 'MAHARANI' ? MAHARANI_CANYON_WAYPOINTS : RIANA_CANYON_WAYPOINTS;
    const progress = (timeMinutes - MAHARANI_RIANA_TIME_CANYON) / 150;
    const idx = Math.floor(((progress * 2.5) % 1) * wps.length);
    const wp = wps[idx] ?? wps[0];
    const safe = clampWalkable('CLIFF', wp.x, wp.y, worldObjects);
    actor.x = safe.x;
    actor.y = safe.y;
    actor.facingDir = wp.face;
    actor.patrolIdx = (idx + 1) % wps.length;
    return;
  }

  if (phase === 'TO_FOREST') {
    if (timeMinutes < 726) {
      actor.scene = 'CLIFF';
      const frac = (timeMinutes - MAHARANI_RIANA_TIME_EXCURSION_START) / 6;
      const pt = sampleRoutePoint(
        [
          { x: role === 'MAHARANI' ? 14.5 : 13.0, y: 21.0 },
          { x: 6.5, y: 21.0 },
          CLIFF_WEST_PORTAL_EXIT,
        ],
        frac
      );
      const safe = clampWalkable('CLIFF', pt.x, pt.y, worldObjects);
      actor.x = safe.x;
      actor.y = safe.y;
      actor.facingDir = pt.face;
    } else {
      actor.scene = 'FOREST';
      const frac = (timeMinutes - 726) / 6;
      const pt = sampleRoutePoint(
        [
          FOREST_EAST_SPAWN,
          { x: role === 'MAHARANI' ? 35.5 : 37.0, y: 21.0 },
        ],
        frac
      );
      const safe = clampWalkable('FOREST', pt.x, pt.y, worldObjects);
      actor.x = safe.x;
      actor.y = safe.y;
      actor.facingDir = pt.face;
    }
    return;
  }

  if (phase === 'FOREST_RESEARCH') {
    actor.scene = 'FOREST';
    const wps = role === 'MAHARANI' ? MAHARANI_FOREST_WAYPOINTS : RIANA_FOREST_WAYPOINTS;
    const progress =
      (timeMinutes - MAHARANI_RIANA_TIME_FOREST_ARRIVE) /
      (MAHARANI_RIANA_TIME_FOREST_RETURN - MAHARANI_RIANA_TIME_FOREST_ARRIVE);
    const idx = Math.floor(((progress * 2.5) % 1) * wps.length);
    const wp = wps[idx] ?? wps[0];
    const safe = clampWalkable('FOREST', wp.x, wp.y, worldObjects);
    actor.x = safe.x;
    actor.y = safe.y;
    actor.facingDir = wp.face;
    actor.patrolIdx = (idx + 1) % wps.length;
    return;
  }

  if (phase === 'RETURN_CLIFF') {
    if (timeMinutes < 923) {
      actor.scene = 'FOREST';
      const frac = (timeMinutes - MAHARANI_RIANA_TIME_FOREST_RETURN) / 8;
      const pt = sampleRoutePoint(
        [
          { x: 26.5, y: 21.0 },
          { x: 34.0, y: 21.0 },
          FOREST_EAST_PORTAL_EXIT,
        ],
        frac
      );
      const safe = clampWalkable('FOREST', pt.x, pt.y, worldObjects);
      actor.x = safe.x;
      actor.y = safe.y;
      actor.facingDir = pt.face;
    } else {
      actor.scene = 'CLIFF';
      const frac = (timeMinutes - 923) / 7;
      const pt = sampleRoutePoint(
        [
          CLIFF_WEST_SPAWN,
          { x: 7.5, y: 20.8 },
          { x: role === 'MAHARANI' ? 7.5 : 9.2, y: role === 'MAHARANI' ? 17.5 : 18.2 },
        ],
        frac
      );
      const safe = clampWalkable('CLIFF', pt.x, pt.y, worldObjects);
      actor.x = safe.x;
      actor.y = safe.y;
      actor.facingDir = pt.face;
    }
    return;
  }

  if (phase === 'COURTYARD_REVIEW') {
    actor.scene = 'CLIFF';
    const wps =
      role === 'MAHARANI' ? MAHARANI_COURTYARD_REVIEW_WAYPOINTS : RIANA_COURTYARD_REVIEW_WAYPOINTS;
    const progress = (timeMinutes - MAHARANI_RIANA_TIME_EXCURSION_START) / 210;
    const idx = Math.floor(((progress * 3.0) % 1) * wps.length);
    const wp = wps[idx] ?? wps[0];
    const safe = clampWalkable('CLIFF', wp.x, wp.y, worldObjects);
    actor.x = safe.x;
    actor.y = safe.y;
    actor.facingDir = wp.face;
    actor.patrolIdx = (idx + 1) % wps.length;
    return;
  }

  // EVENING_GARDEN (15:30 - 18:00)
  actor.scene = 'CLIFF';
  const wps = role === 'MAHARANI' ? MAHARANI_EVENING_WAYPOINTS : RIANA_EVENING_WAYPOINTS;
  const progress = (timeMinutes - MAHARANI_RIANA_TIME_EVENING_GARDEN) / 150;
  const idx = Math.floor(((progress * 2.5) % 1) * wps.length);
  const wp = wps[idx] ?? wps[0];
  const safe = clampWalkable('CLIFF', wp.x, wp.y, worldObjects);
  actor.x = safe.x;
  actor.y = safe.y;
  actor.facingDir = wp.face;
  actor.patrolIdx = (idx + 1) % wps.length;
}

function stepActorRuntime(
  actor: MaharaniRuntimeState | RianaRuntimeState,
  role: 'MAHARANI' | 'RIANA',
  colliderId: string,
  dayInSeason: number,
  timeMinutes: number,
  worldDt: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[],
  freezeForTalk: boolean
): void {
  const nextPhase = getMaharaniRianaPhaseForTime(dayInSeason, timeMinutes);
  if (nextPhase === 'INDOORS') {
    actor.visible = false;
    actor.phase = 'INDOORS';
    actor.scene = 'CLIFF';
    actor.isMoving = false;
    actor.path = [];
    actor.blockedTimer = 0;
    actor.lastMinute = timeMinutes;
    return;
  }

  if (freezeForTalk && actor.visible) {
    actor.isMoving = false;
    actor.lastMinute = timeMinutes;
    return;
  }

  const largeJump = actor.lastMinute >= 0 && Math.abs(timeMinutes - actor.lastMinute) > 15;
  if (!actor.visible || largeJump) {
    syncActorToTime(actor, role, dayInSeason, timeMinutes, worldObjects);
    return;
  }
  actor.lastMinute = timeMinutes;

  const moveToward = (target: { x: number; y: number }, speedTiles: number): boolean =>
    stepNpcTowardTarget(actor.scene, colliderId, actor, target, speedTiles, worldDt, worldObjects, colliders, {
      arriveDist: 0.22,
      radius: NPC_COLLISION_RADIUS,
      walkCycleFactor: 6.2,
    });

  const stepPatrol = (waypoints: CharacterPatrolWaypoint[], speedTiles: number) => {
    if (actor.pauseTimer > 0) {
      actor.pauseTimer = Math.max(0, actor.pauseTimer - worldDt);
      actor.isMoving = false;
      if (actor.pauseTimer <= 0) {
        actor.patrolIdx = (actor.patrolIdx + 1) % waypoints.length;
        actor.path = [];
      }
      return;
    }
    const wp = waypoints[actor.patrolIdx % waypoints.length];
    const arrived = moveToward({ x: wp.x, y: wp.y }, speedTiles);
    if (arrived) {
      actor.facingDir = wp.face;
      actor.isMoving = false;
      actor.path = [];
      actor.pauseTimer = wp.pauseSec;
    }
  };

  if (nextPhase === 'GARDEN_MORNING') {
    if (actor.scene !== 'CLIFF') {
      syncActorToTime(actor, role, dayInSeason, timeMinutes, worldObjects);
      return;
    }
    actor.phase = 'GARDEN_MORNING';
    const wps = role === 'MAHARANI' ? MAHARANI_GARDEN_WAYPOINTS : RIANA_GARDEN_PATROL_WAYPOINTS;
    stepPatrol(wps, role === 'RIANA' ? 1.85 : 1.65);
    return;
  }

  if (nextPhase === 'CANYON_SURVEY') {
    if (actor.scene !== 'CLIFF') {
      syncActorToTime(actor, role, dayInSeason, timeMinutes, worldObjects);
      return;
    }
    actor.phase = 'CANYON_SURVEY';
    const wps = role === 'MAHARANI' ? MAHARANI_CANYON_WAYPOINTS : RIANA_CANYON_WAYPOINTS;
    stepPatrol(wps, role === 'RIANA' ? 1.85 : 1.7);
    return;
  }

  if (nextPhase === 'TO_FOREST') {
    actor.phase = 'TO_FOREST';
    actor.pauseTimer = 0;
    if (actor.scene === 'CLIFF') {
      const dist = Math.hypot(CLIFF_WEST_PORTAL_EXIT.x - actor.x, CLIFF_WEST_PORTAL_EXIT.y - actor.y);
      const secsLeft = Math.max(0.5, (MAHARANI_RIANA_TIME_FOREST_ARRIVE - timeMinutes) / 2);
      const speed = Math.max(2.3, Math.min(7.5, (dist * 1.1) / secsLeft));
      if (moveToward(CLIFF_WEST_PORTAL_EXIT, speed)) {
        actor.scene = 'FOREST';
        const offsetX = role === 'RIANA' ? 0.9 : 0;
        const safe = clampWalkable('FOREST', FOREST_EAST_SPAWN.x - offsetX, FOREST_EAST_SPAWN.y, worldObjects);
        actor.x = safe.x;
        actor.y = safe.y;
        actor.facingDir = 'LEFT';
        actor.path = [];
        actor.patrolIdx = 0;
      }
    } else if (actor.scene === 'FOREST') {
      const firstWp = role === 'MAHARANI' ? MAHARANI_FOREST_WAYPOINTS[0] : RIANA_FOREST_WAYPOINTS[0];
      moveToward({ x: firstWp.x, y: firstWp.y }, 2.1);
    }
    return;
  }

  if (nextPhase === 'FOREST_RESEARCH') {
    if (actor.scene !== 'FOREST') {
      syncActorToTime(actor, role, dayInSeason, timeMinutes, worldObjects);
      return;
    }
    actor.phase = 'FOREST_RESEARCH';
    const wps = role === 'MAHARANI' ? MAHARANI_FOREST_WAYPOINTS : RIANA_FOREST_WAYPOINTS;
    stepPatrol(wps, role === 'RIANA' ? 1.85 : 1.7);
    return;
  }

  if (nextPhase === 'RETURN_CLIFF') {
    actor.phase = 'RETURN_CLIFF';
    actor.pauseTimer = 0;
    if (actor.scene === 'FOREST') {
      const dist = Math.hypot(FOREST_EAST_PORTAL_EXIT.x - actor.x, FOREST_EAST_PORTAL_EXIT.y - actor.y);
      const secsLeft = Math.max(0.5, (MAHARANI_RIANA_TIME_EVENING_GARDEN - timeMinutes) / 2);
      const speed = Math.max(2.3, Math.min(7.5, (dist * 1.1) / secsLeft));
      if (moveToward(FOREST_EAST_PORTAL_EXIT, speed)) {
        actor.scene = 'CLIFF';
        const offsetX = role === 'RIANA' ? 0.9 : 0;
        const safe = clampWalkable('CLIFF', CLIFF_WEST_SPAWN.x + offsetX, CLIFF_WEST_SPAWN.y, worldObjects);
        actor.x = safe.x;
        actor.y = safe.y;
        actor.facingDir = 'RIGHT';
        actor.path = [];
        actor.patrolIdx = 0;
      }
    } else if (actor.scene === 'CLIFF') {
      const target = role === 'MAHARANI' ? MAHARANI_EVENING_WAYPOINTS[0] : RIANA_EVENING_WAYPOINTS[0];
      moveToward({ x: target.x, y: target.y }, 2.2);
    }
    return;
  }

  if (nextPhase === 'COURTYARD_REVIEW') {
    if (actor.scene !== 'CLIFF') {
      syncActorToTime(actor, role, dayInSeason, timeMinutes, worldObjects);
      return;
    }
    actor.phase = 'COURTYARD_REVIEW';
    const wps =
      role === 'MAHARANI' ? MAHARANI_COURTYARD_REVIEW_WAYPOINTS : RIANA_COURTYARD_REVIEW_WAYPOINTS;
    stepPatrol(wps, role === 'RIANA' ? 1.85 : 1.65);
    return;
  }

  // EVENING_GARDEN (15:30 - 18:00)
  if (actor.scene !== 'CLIFF') {
    syncActorToTime(actor, role, dayInSeason, timeMinutes, worldObjects);
    return;
  }
  actor.phase = 'EVENING_GARDEN';
  if (timeMinutes >= MAHARANI_RIANA_TIME_INDOORS - 10) {
    actor.pauseTimer = 0;
    const doorTarget =
      role === 'MAHARANI' ? HOUSE_DOOR_POS : { x: HOUSE_DOOR_POS.x + 0.85, y: HOUSE_DOOR_POS.y };
    if (moveToward(doorTarget, 2.0)) {
      actor.visible = false;
      actor.phase = 'INDOORS';
    }
    return;
  }
  const wps = role === 'MAHARANI' ? MAHARANI_EVENING_WAYPOINTS : RIANA_EVENING_WAYPOINTS;
  stepPatrol(wps, 1.55);
}

export function syncMaharaniRuntimeToTime(
  mr: MaharaniRuntimeState,
  dayInSeason: number,
  timeMinutes: number,
  worldObjects: WorldObject[]
): void {
  syncActorToTime(mr, 'MAHARANI', dayInSeason, timeMinutes, worldObjects);
}

export function syncRianaRuntimeToTime(
  rr: RianaRuntimeState,
  dayInSeason: number,
  timeMinutes: number,
  worldObjects: WorldObject[]
): void {
  syncActorToTime(rr, 'RIANA', dayInSeason, timeMinutes, worldObjects);
}

export function stepMaharaniRuntime(
  mr: MaharaniRuntimeState,
  dayInSeason: number,
  timeMinutes: number,
  worldDt: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[] = [],
  freezeForTalk = false
): void {
  stepActorRuntime(mr, 'MAHARANI', 'maharani_cs', dayInSeason, timeMinutes, worldDt, worldObjects, colliders, freezeForTalk);
}

export function stepRianaRuntime(
  rr: RianaRuntimeState,
  dayInSeason: number,
  timeMinutes: number,
  worldDt: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[] = [],
  freezeForTalk = false
): void {
  stepActorRuntime(rr, 'RIANA', 'riana_gm', dayInSeason, timeMinutes, worldDt, worldObjects, colliders, freezeForTalk);
}

// ============================================================================
// 4-DIRECTION SPRITE RIG EXTRACTION FOR MAHARANI CS & RIANA GM
// ============================================================================

interface TurnaroundRigBundle {
  down: HTMLCanvasElement;
  left: HTMLCanvasElement;
  up: HTMLCanvasElement;
  right: HTMLCanvasElement;
}

let cachedMaharaniRig: TurnaroundRigBundle | null = null;
let cachedRianaRig: TurnaroundRigBundle | null = null;
let cachedMaharaniPortraitDataUrl: string | null = null;
let cachedRianaPortraitDataUrl: string | null = null;
let maharaniLoadingPromise: Promise<void> | null = null;
let rianaLoadingPromise: Promise<void> | null = null;

function stripExteriorWhiteBackdropOnlyIfOpaque(canvas: HTMLCanvasElement): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx || w < 4 || h < 4) return;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // If corners are already transparent, preserve interior white clothing/lab-coat pixels untouched
  const cornerAlphas = [
    d[3],
    d[(w - 1) * 4 + 3],
    d[((h - 1) * w) * 4 + 3],
    d[(h * w - 1) * 4 + 3],
  ];
  if (cornerAlphas.every((a) => a < 16)) {
    return;
  }

  const isBg = (p: number) => {
    const a = d[p + 3];
    if (a <= 14) return true;
    const r = d[p];
    const g = d[p + 1];
    const b = d[p + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    return maxC >= 242 && maxC - minC <= 18;
  };

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const pushIfBg = (x: number, y: number) => {
    const idx = y * w + x;
    if (visited[idx]) return;
    if (isBg(idx * 4)) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    pushIfBg(0, y);
    pushIfBg(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    d[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) pushIfBg(x - 1, y);
    if (x < w - 1) pushIfBg(x + 1, y);
    if (y > 0) pushIfBg(x, y - 1);
    if (y < h - 1) pushIfBg(x, y + 1);
  }

  ctx.putImageData(imgData, 0, 0);
}

function cropCanvasByAlpha(srcCanvas: HTMLCanvasElement): HTMLCanvasElement {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  const ctx = srcCanvas.getContext('2d');
  if (!ctx || w < 2 || h < 2) return srcCanvas;
  const d = ctx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 16) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return srcCanvas;
  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  const oCtx = out.getContext('2d');
  if (oCtx) {
    oCtx.imageSmoothingEnabled = false;
    oCtx.drawImage(srcCanvas, minX, minY, cw, ch, 0, 0, cw, ch);
  }
  return out;
}

function extractFourColumnTurnaroundPoses(img: HTMLImageElement): HTMLCanvasElement[] {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const temp = document.createElement('canvas');
  temp.width = w;
  temp.height = h;
  const tCtx = temp.getContext('2d');
  if (!tCtx) return [];

  tCtx.drawImage(img, 0, 0);
  stripExteriorWhiteBackdropOnlyIfOpaque(temp);

  const d = tCtx.getImageData(0, 0, w, h).data;
  const runs: Array<[number, number]> = [];
  let runStart: number | null = null;

  for (let x = 0; x < w; x++) {
    let any = false;
    for (let y = 0; y < h; y++) {
      if (d[(y * w + x) * 4 + 3] > 18) {
        any = true;
        break;
      }
    }
    if (any && runStart === null) {
      runStart = x;
    } else if (!any && runStart !== null) {
      if (x - 1 - runStart >= 14) runs.push([runStart, x - 1]);
      runStart = null;
    }
  }
  if (runStart !== null && w - 1 - runStart >= 14) {
    runs.push([runStart, w - 1]);
  }

  const slices =
    runs.length >= 4
      ? [...runs]
          .sort((a, b) => b[1] - b[0] - (a[1] - a[0]))
          .slice(0, 4)
          .sort((a, b) => a[0] - b[0])
      : [
          [0, Math.round(w * 0.24)],
          [Math.round(w * 0.25), Math.round(w * 0.49)],
          [Math.round(w * 0.5), Math.round(w * 0.74)],
          [Math.round(w * 0.75), w - 1],
        ];

  const poses: HTMLCanvasElement[] = [];
  for (const [x1, x2] of slices) {
    const sw = Math.max(1, x2 - x1 + 1);
    const sub = document.createElement('canvas');
    sub.width = sw;
    sub.height = h;
    const sCtx = sub.getContext('2d');
    if (sCtx) {
      sCtx.imageSmoothingEnabled = false;
      sCtx.drawImage(temp, x1, 0, sw, h, 0, 0, sw, h);
    }
    poses.push(cropCanvasByAlpha(sub));
    sub.width = 0;
    sub.height = 0;
  }

  temp.width = 0;
  temp.height = 0;
  return poses;
}

export function getCachedMaharaniPortraitUrl(): string | null {
  return cachedMaharaniPortraitDataUrl;
}

export function getCachedRianaPortraitUrl(): string | null {
  return cachedRianaPortraitDataUrl;
}

export function preloadMaharaniAssets(): Promise<void> {
  if (cachedMaharaniRig) return Promise.resolve();
  if (maharaniLoadingPromise) return maharaniLoadingPromise;

  maharaniLoadingPromise = new Promise<void>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const poses = extractFourColumnTurnaroundPoses(img);
        if (poses.length >= 4) {
          // Verified sheet layout: [0] Front (DOWN), [1] Left Profile (LEFT), [2] Back (UP), [3] Right Profile (RIGHT)
          cachedMaharaniRig = {
            down: poses[0],
            left: poses[1],
            up: poses[2],
            right: poses[3],
          };
          try {
            cachedMaharaniPortraitDataUrl = poses[0].toDataURL('image/png');
          } catch {
            // Fallback gracefully
          }
        }
      } catch {
        // Fallback gracefully
      }
      resolve();
    };
    img.onerror = () => resolve();
    img.src = MAHARANI_SPRITE_URL;
  });

  return maharaniLoadingPromise;
}

export function preloadRianaAssets(): Promise<void> {
  if (cachedRianaRig) return Promise.resolve();
  if (rianaLoadingPromise) return rianaLoadingPromise;

  rianaLoadingPromise = new Promise<void>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const poses = extractFourColumnTurnaroundPoses(img);
        if (poses.length >= 4) {
          // Verified sheet layout: [0] Front (DOWN), [1] Left Profile (LEFT), [2] Back (UP), [3] Right Profile (RIGHT)
          cachedRianaRig = {
            down: poses[0],
            left: poses[1],
            up: poses[2],
            right: poses[3],
          };
          try {
            cachedRianaPortraitDataUrl = poses[0].toDataURL('image/png');
          } catch {
            // Fallback gracefully
          }
        }
      } catch {
        // Fallback gracefully
      }
      resolve();
    };
    img.onerror = () => resolve();
    img.src = RIANA_SPRITE_URL;
  });

  return rianaLoadingPromise;
}

export function preloadMaharaniRianaAssets(): Promise<void> {
  return Promise.all([preloadMaharaniAssets(), preloadRianaAssets()]).then(() => undefined);
}

function drawTurnaroundNpc(
  ctx: CanvasRenderingContext2D,
  rig: TurnaroundRigBundle | null,
  params: {
    x: number;
    y: number;
    facingDir: FacingDir;
    isMoving: boolean;
    walkCycle: number;
    elapsedTime: number;
  },
  style: {
    label: string;
    borderStroke: string;
    dotFill: string;
    fallbackHeadColor: string;
    fallbackTorsoColor: string;
    fallbackLegColor: string;
    blinkPhaseOffset: number;
    eyeColorHex: string;
    skinToneHex: string;
    eyeRowRatio: number;
    eyeSpread: [number, number];
  }
): void {
  const px = params.x * TILE_SIZE;
  const py = params.y * TILE_SIZE;
  const facingDir = params.facingDir ?? 'DOWN';
  const isMoving = Boolean(params.isMoving);
  const walkCycle = params.walkCycle ?? 0;
  const elapsedTime = params.elapsedTime ?? 0;

  const isSettling = !isMoving && Math.abs(Math.sin(walkCycle)) > 0.015;
  const isWalkingActive = isMoving || isSettling;

  // Dynamic ground contact shadow
  ctx.save();
  const contactPhase = isWalkingActive ? Math.abs(Math.cos(walkCycle)) : 0;
  const isSide = facingDir === 'LEFT' || facingDir === 'RIGHT';
  const shadowStretch = isWalkingActive ? Math.abs(Math.sin(walkCycle)) * (isSide ? 2.6 : 1.1) : 0;
  const shadowWidth = (isSide ? 13.0 : 14.5) + shadowStretch;
  const shadowHeight = 5.5 * (1 - (isWalkingActive ? Math.abs(Math.sin(walkCycle)) * 0.16 : 0));
  const shadowOpacity = 0.30 + contactPhase * 0.08;
  ctx.fillStyle = `rgba(0,0,0,${shadowOpacity.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(px, py + 2, shadowWidth, shadowHeight, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (rig) {
    let spriteCanvas: HTMLCanvasElement = rig.down;
    if (facingDir === 'UP') {
      spriteCanvas = rig.up;
    } else if (facingDir === 'LEFT') {
      spriteCanvas = rig.left;
    } else if (facingDir === 'RIGHT') {
      spriteCanvas = rig.right;
    }

    const drawH = CHARACTER_TARGET_HEIGHT;
    const drawW = (spriteCanvas.width / Math.max(1, spriteCanvas.height)) * drawH;
    const walkBounce = isWalkingActive
      ? -Math.abs(Math.sin(walkCycle)) * 2.6
      : Math.sin(elapsedTime * 2.0 + style.blinkPhaseOffset) * 0.45;
    const sway = isWalkingActive
      ? Math.sin(walkCycle) * 0.036
      : Math.sin(elapsedTime * 1.6 + style.blinkPhaseOffset) * 0.005;
    const forwardLean = isWalkingActive
      ? facingDir === 'LEFT'
        ? -0.042
        : facingDir === 'RIGHT'
          ? 0.042
          : facingDir === 'UP'
            ? -0.02
            : 0.02
      : 0;

    const squash = isWalkingActive ? (Math.abs(Math.cos(walkCycle)) - 0.5) * 0.028 : 0;
    const scaleX = 1 + squash;
    const scaleY = 1 - squash;

    ctx.save();
    ctx.translate(px, py + 2 + walkBounce);
    ctx.rotate(sway + forwardLean);
    ctx.scale(scaleX, scaleY);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.drawImage(spriteCanvas, -drawW * 0.5, -drawH, drawW, drawH);

    // Subtle eye blink on front facing view
    if (facingDir === 'DOWN') {
      const blinkWindow = (elapsedTime + style.blinkPhaseOffset) % 4.7;
      if (blinkWindow > 4.54) {
        const ey = -drawH + drawH * style.eyeRowRatio;
        const lx = -drawW * 0.5 + drawW * style.eyeSpread[0];
        const rx = -drawW * 0.5 + drawW * style.eyeSpread[1];
        ctx.fillStyle = style.skinToneHex;
        ctx.fillRect(lx - 2.2, ey - 1.0, 4.4, 2.0);
        ctx.fillRect(rx - 2.2, ey - 1.0, 4.4, 2.0);
        ctx.fillStyle = style.eyeColorHex;
        ctx.fillRect(lx - 2.0, ey + 0.1, 4.0, 1.0);
        ctx.fillRect(rx - 2.0, ey + 0.1, 4.0, 1.0);
      }
    }

    ctx.restore();
  } else {
    ctx.save();
    ctx.fillStyle = style.fallbackHeadColor;
    ctx.beginPath();
    ctx.arc(px, py - 58, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = style.fallbackTorsoColor;
    ctx.fillRect(px - 10, py - 46, 20, 26);
    ctx.fillStyle = style.fallbackLegColor;
    ctx.fillRect(px - 8, py - 20, 16, 20);
    ctx.restore();
  }

  // Crisp floating nameplate
  ctx.save();
  ctx.font = 'bold 10px sans-serif';
  const lw = ctx.measureText(style.label).width;
  const lx = px - lw / 2 - 7;
  const ly = py - 98;
  ctx.fillStyle = 'rgba(24, 24, 27, 0.86)';
  ctx.beginPath();
  ctx.roundRect(lx, ly, lw + 14, 18, 4);
  ctx.fill();
  ctx.strokeStyle = style.borderStroke;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = style.dotFill;
  ctx.beginPath();
  ctx.arc(lx + 6, ly + 9, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F5F5F4';
  ctx.fillText(style.label, lx + 12, ly + 13);
  ctx.restore();
}

export function drawMaharaniCharacter(ctx: CanvasRenderingContext2D, params: MaharaniDrawParams): void {
  if (!cachedMaharaniRig) {
    void preloadMaharaniAssets();
  }
  drawTurnaroundNpc(ctx, cachedMaharaniRig, params, {
    label: 'Maharani CS',
    borderStroke: 'rgba(56, 189, 248, 0.65)',
    dotFill: '#38BDF8',
    fallbackHeadColor: '#5C4033',
    fallbackTorsoColor: '#E2E8F0',
    fallbackLegColor: '#7C543A',
    blinkPhaseOffset: 0.7,
    skinToneHex: '#EDC6A6',
    eyeColorHex: '#2C1B12',
    eyeRowRatio: 0.118,
    eyeSpread: [0.39, 0.61],
  });
}

export function drawRianaCharacter(ctx: CanvasRenderingContext2D, params: RianaDrawParams): void {
  if (!cachedRianaRig) {
    void preloadRianaAssets();
  }
  drawTurnaroundNpc(ctx, cachedRianaRig, params, {
    label: 'Riana GM',
    borderStroke: 'rgba(132, 204, 22, 0.65)',
    dotFill: '#84CC16',
    fallbackHeadColor: '#4A3728',
    fallbackTorsoColor: '#6B7745',
    fallbackLegColor: '#586238',
    blinkPhaseOffset: 2.3,
    skinToneHex: '#EDC6A6',
    eyeColorHex: '#2C1B12',
    eyeRowRatio: 0.114,
    eyeSpread: [0.39, 0.61],
  });
}
