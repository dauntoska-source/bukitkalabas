import { CROPS, DAYS_PER_SEASON, SEASON_ORDER } from '../data/cropsAndItems';
import { PlotState, SceneId, Season, WorldObject } from '../types/game';
import { PAK_WAHYU_AREA0_PLOT_LAYOUT, TILE_SIZE } from './maps';
import { DynamicCollider, stepNpcTowardTarget } from './collision';
import { findNearestWalkableTile, Waypoint } from './pathfinding';
import type { FacingDir } from './renderer';

export const WAHYU_SPRITE_URL = '/assets/aistudio/pak_wahyu_1_0bcd4e27.png';
const WAHYU_SHEET_URL = '/assets/aistudio/pak_wahyu_3_03671875.png';
const WAHYU_TARGET_HEIGHT = TILE_SIZE * 2; // 96px — exact 1:1 match with Player, Vidia & Nidya

const WAHYU_TIME_MORNING_START = 360; // 06:00 keluar rumah Tambak Mina Jaya
const WAHYU_TIME_BEACH_START = 540; // 09:00 patroli pantai barat, muara, hingga dermaga
const WAHYU_TIME_AFTERNOON_START = 720; // 12:00 ke Hutan Timur (hari ke-3/6/9...) atau patroli tambak siang
const WAHYU_TIME_FOREST_RETURN_START = 920; // 15:20 mulai jalan pulang dari Hutan ke Area 3A
const WAHYU_TIME_EVENING_START = 960; // 16:00 beres-beres jaring & perahu di halaman/dermaga Tambak Mina Jaya
const WAHYU_TIME_RETURN_DOOR = 1072; // 17:52 melangkah ke depan pintu rumah Tambak Mina Jaya
const WAHYU_TIME_INDOORS = 1080; // 18:00 masuk ke dalam rumah untuk istirahat hingga 06:00

const WAHYU_HOME_POS = { x: 81.5, y: 6.85 };
const WAHYU_DOOR_POS = { x: 81.5, y: 6.15 };

type WahyuPhaseKind =
  | 'INDOORS'
  | 'TAMBAK_PATROL'
  | 'BEACH_PATROL'
  | 'AFTERNOON_PATROL'
  | 'TO_AREA0_PLOT'
  | 'AREA0_PLOT_CARE'
  | 'RETURN_FROM_AREA0_PLOT'
  | 'TO_FOREST'
  | 'FOREST_STROLL'
  | 'RETURN_FROM_FOREST'
  | 'EVENING_YARD';

export interface WahyuDrawParams {
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  elapsedTime: number;
}

export interface WahyuRuntimeState {
  visible: boolean;
  scene: SceneId;
  phase: WahyuPhaseKind;
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  patrolIdx: number;
  pauseTimer: number;
  path: Waypoint[];
  lastMinute: number;
  lastDayStamp: number;
  blockedTimer?: number;
  repathCooldown?: number;
}

interface PatrolWaypoint {
  x: number;
  y: number;
  face: FacingDir;
  pauseSec: number;
}

const TAMBAK_WAYPOINTS: PatrolWaypoint[] = [
  { x: 81.5, y: 7.2, face: 'DOWN', pauseSec: 1.6 },
  { x: 77.5, y: 8.5, face: 'LEFT', pauseSec: 2.0 },
  { x: 77.5, y: 12.5, face: 'LEFT', pauseSec: 2.4 },
  { x: 77.5, y: 17.2, face: 'UP', pauseSec: 2.2 },
  { x: 65.5, y: 17.2, face: 'UP', pauseSec: 1.4 },
  { x: 61.5, y: 15.5, face: 'UP', pauseSec: 2.4 },
  { x: 48.0, y: 15.5, face: 'RIGHT', pauseSec: 2.2 },
  { x: 48.0, y: 8.5, face: 'RIGHT', pauseSec: 1.5 },
  { x: 65.5, y: 8.5, face: 'DOWN', pauseSec: 1.4 },
  { x: 77.5, y: 8.5, face: 'RIGHT', pauseSec: 1.6 },
];

const BEACH_WAYPOINTS: PatrolWaypoint[] = [
  { x: 42.0, y: 8.5, face: 'DOWN', pauseSec: 1.6 },
  { x: 35.5, y: 9.5, face: 'DOWN', pauseSec: 2.5 },
  { x: 31.5, y: 16.5, face: 'DOWN', pauseSec: 2.8 },
  { x: 26.5, y: 9.5, face: 'DOWN', pauseSec: 2.4 },
  { x: 17.5, y: 8.5, face: 'LEFT', pauseSec: 2.2 },
  { x: 8.5, y: 7.5, face: 'DOWN', pauseSec: 2.5 },
  { x: 17.5, y: 8.5, face: 'RIGHT', pauseSec: 1.0 },
  { x: 42.0, y: 8.5, face: 'RIGHT', pauseSec: 1.2 },
  { x: 65.5, y: 19.6, face: 'DOWN', pauseSec: 2.6 },
  { x: 80.5, y: 19.5, face: 'RIGHT', pauseSec: 2.8 },
];

const AFTERNOON_AREA3A_WAYPOINTS: PatrolWaypoint[] = [
  { x: 80.5, y: 19.5, face: 'DOWN', pauseSec: 2.2 },
  { x: 77.5, y: 17.2, face: 'LEFT', pauseSec: 2.0 },
  { x: 77.5, y: 12.5, face: 'LEFT', pauseSec: 2.2 },
  { x: 65.5, y: 15.5, face: 'LEFT', pauseSec: 2.0 },
  { x: 56.5, y: 15.5, face: 'UP', pauseSec: 2.4 },
  { x: 48.0, y: 8.5, face: 'LEFT', pauseSec: 1.4 },
  { x: 31.5, y: 15.5, face: 'DOWN', pauseSec: 2.5 },
  { x: 35.5, y: 9.5, face: 'DOWN', pauseSec: 2.0 },
  { x: 65.5, y: 8.5, face: 'RIGHT', pauseSec: 1.5 },
];

const FOREST_WAYPOINTS: PatrolWaypoint[] = [
  { x: 6.5, y: 21.0, face: 'RIGHT', pauseSec: 1.6 },
  { x: 18.5, y: 21.0, face: 'UP', pauseSec: 1.8 },
  { x: 18.5, y: 15.5, face: 'LEFT', pauseSec: 2.6 },
  { x: 18.5, y: 25.0, face: 'DOWN', pauseSec: 2.4 },
  { x: 26.5, y: 21.0, face: 'UP', pauseSec: 2.8 },
  { x: 34.5, y: 21.0, face: 'RIGHT', pauseSec: 2.4 },
  { x: 26.5, y: 21.0, face: 'LEFT', pauseSec: 1.4 },
  { x: 12.5, y: 21.0, face: 'UP', pauseSec: 2.0 },
];

const EVENING_YARD_WAYPOINTS: PatrolWaypoint[] = [
  { x: 80.5, y: 19.5, face: 'RIGHT', pauseSec: 2.4 },
  { x: 80.5, y: 17.2, face: 'UP', pauseSec: 1.4 },
  { x: 83.5, y: 7.2, face: 'UP', pauseSec: 2.4 },
  { x: 79.8, y: 7.0, face: 'UP', pauseSec: 2.5 },
  { x: 81.5, y: 6.85, face: 'DOWN', pauseSec: 2.6 },
];

const AREA0_PLOT_WAYPOINTS: PatrolWaypoint[] = [
  { x: 24.5, y: 35.5, face: 'RIGHT', pauseSec: 2.0 },
  { x: 24.5, y: 33.5, face: 'RIGHT', pauseSec: 2.4 },
  { x: 26.5, y: 32.5, face: 'DOWN', pauseSec: 2.6 },
  { x: 31.5, y: 32.5, face: 'DOWN', pauseSec: 2.6 },
  { x: 36.5, y: 32.5, face: 'DOWN', pauseSec: 2.4 },
  { x: 37.5, y: 35.5, face: 'LEFT', pauseSec: 2.5 },
  { x: 36.5, y: 38.4, face: 'UP', pauseSec: 2.6 },
  { x: 31.5, y: 38.4, face: 'UP', pauseSec: 2.6 },
  { x: 26.5, y: 38.4, face: 'UP', pauseSec: 2.4 },
  { x: 24.5, y: 37.5, face: 'RIGHT', pauseSec: 2.2 },
];

export function isWahyuArea0PlantingSeason(season: Season): boolean {
  return season === 'LABUH' || season === 'PENGHUJAN';
}

export function buildArea0PakWahyuPlots(season: Season, dayInSeason: number): PlotState[] {
  const safeDay = Math.max(1, Math.min(DAYS_PER_SEASON, Math.floor(dayInSeason)));
  const isPlanting = isWahyuArea0PlantingSeason(season);
  const plots: PlotState[] = [];
  const { tx1, ty1, tx2, ty2 } = PAK_WAHYU_AREA0_PLOT_LAYOUT;

  for (let ty = ty1; ty <= ty2; ty++) {
    const rowIdx = ty - ty1; // 0..4
    // Rows 0..2 (36 plots): Padi Sawah, Rows 3..4 (24 plots): Kangkung
    const cropId = rowIdx < 3 ? 'padi_sawah' : 'kangkung';
    const crop = CROPS[cropId];
    const gDays = crop?.growthDays ?? 4;
    const readyToHarvest = isPlanting && safeDay % gDays === 0;
    const growthProgress = !isPlanting
      ? 0
      : readyToHarvest
        ? gDays
        : (safeDay - 1) % gDays;

    for (let tx = tx1; tx <= tx2; tx++) {
      plots.push({
        key: `AREA0_WAHYU:${tx}:${ty}`,
        scene: 'FARM',
        tx,
        ty,
        tilled: true,
        watered: isPlanting,
        fertilized: false,
        dryDays: 0,
        cropId: isPlanting ? cropId : null,
        growthProgress: isPlanting ? growthProgress : 0,
        readyToHarvest: isPlanting ? readyToHarvest : false,
        wilted: false,
      });
    }
  }

  return plots;
}

export function getPakWahyuArea0PlotStatusText(season: Season, dayInSeason: number): string {
  const safeDay = Math.max(1, Math.min(DAYS_PER_SEASON, Math.floor(dayInSeason)));
  if (!isWahyuArea0PlantingSeason(season)) {
    return 'Lahan 12×5 Pak Wahyu (Bera Musim Kering): Sedang diistirahatkan di musim Mareng/Kemarau agar Pak Wahyu fokus mengurusi Tambak Mina Jaya.';
  }
  const padiReady = safeDay % (CROPS.padi_sawah?.growthDays ?? 4) === 0;
  const kangkungReady = safeDay % (CROPS.kangkung?.growthDays ?? 2) === 0;
  if (padiReady && kangkungReady) {
    return 'Lahan 12×5 Pak Wahyu (Musim Basah): Padi Sawah & Kangkung sedang rimbun siap panen hari ini!';
  }
  if (kangkungReady) {
    return 'Lahan 12×5 Pak Wahyu (Musim Basah): Kangkung siap petik hari ini, sementara Padi Sawah tumbuh subur.';
  }
  return `Lahan 12×5 Pak Wahyu (${season === 'LABUH' ? 'Musim Labuh' : 'Musim Penghujan'}): Padi Sawah & Kangkung tumbuh subur dari aliran sungai selatan.`;
}

function getTotalDayNumber(year: number, season: Season, dayInSeason: number): number {
  const seasonIdx = Math.max(0, SEASON_ORDER.indexOf(season));
  return Math.max(1, (Math.max(1, year) - 1) * SEASON_ORDER.length * DAYS_PER_SEASON + seasonIdx * DAYS_PER_SEASON + dayInSeason);
}

function isWahyuForestDay(year: number, season: Season, dayInSeason: number): boolean {
  return getTotalDayNumber(year, season, dayInSeason) % 3 === 0;
}

export function getWahyuScheduleInfo(
  year: number,
  season: Season,
  dayInSeason: number,
  timeMinutes: number,
  activeScene?: SceneId,
  playerName = 'Petani',
  farmName = 'Kebun Nusantara'
): {
  phase: WahyuPhaseKind;
  isForestDay: boolean;
  activeOutdoors: boolean;
  locationLabel: string;
  scheduleSummary: string;
  greeting: string;
} {
  const name = playerName.trim() || 'Petani';
  const farm = farmName.trim() || 'Kebun Nusantara';
  const forestDay = isWahyuForestDay(year, season, dayInSeason);
  const plantingSeason = isWahyuArea0PlantingSeason(season);
  const scheduleSummary = plantingSeason
    ? 'Jadwal Musim Labuh & Penghujan (06.00–18.00): 06.00 Patroli Tambak → 09.00 Pantai & Dermaga → 12.00 Merawat Lahan Padi & Kangkung 12×5 di Area 0 (atau Hutan Timur tiap 3 hari sekali) → 16.00 Beres-Beres Rumah.'
    : 'Jadwal Musim Mareng & Kemarau (06.00–18.00): Fokus penuh mengurusi Tambak Mina Jaya & Pesisir Area 3A (06.00 Tambak → 09.00 Pantai → 12.00 Tambak/Hutan Timur → 16.00 Rumah).';

  if (timeMinutes < WAHYU_TIME_MORNING_START || timeMinutes >= WAHYU_TIME_INDOORS) {
    const eveningNote =
      timeMinutes >= WAHYU_TIME_INDOORS
        ? `Selamat malam, ${name}. Aktivitas luar ruangan hari ini sudah selesai pukul 18.00. Aku sedang beristirahat di dalam rumah Tambak Mina Jaya sambil menyiapkan tenaga untuk esok pagi.`
        : `Masih dini hari, ${name}. Sebentar lagi pukul 06.00 aku keluar rumah untuk mulai memeriksa kincir dan kolam Tambak Mina Jaya.`;
    return {
      phase: 'INDOORS',
      isForestDay: forestDay,
      activeOutdoors: false,
      locationLabel: 'Di Dalam Rumah Tambak Mina Jaya · Istirahat (18.00–06.00)',
      scheduleSummary,
      greeting: eveningNote,
    };
  }

  if (timeMinutes < WAHYU_TIME_BEACH_START) {
    return {
      phase: 'TAMBAK_PATROL',
      isForestDay: forestDay,
      activeOutdoors: true,
      locationLabel: 'Kawasan Tambak Area 3A · Patroli Pagi (06.00–09.00)',
      scheduleSummary,
      greeting: `Selamat pagi, ${name}! Sejak pukul 06.00 aku berkeliling mengecek kincir kolam ikan, pintu air, serta tambak udang dan lobster supaya sirkulasi air tawar dari sungai selalu segar.`,
    };
  }

  if (timeMinutes < WAHYU_TIME_AFTERNOON_START) {
    return {
      phase: 'BEACH_PATROL',
      isForestDay: forestDay,
      activeOutdoors: true,
      locationLabel: 'Pantai & Dermaga Area 3A · Patroli Pesisir (09.00–12.00)',
      scheduleSummary,
      greeting: `Menjelang siang, ${name}! Aku sedang menyusuri pantai pasir barat hingga muara dan mengecek tali tambatan sampan di dermaga kayu sebelum ombak siang naik.`,
    };
  }

  if (timeMinutes < WAHYU_TIME_EVENING_START) {
    if (forestDay) {
      if (timeMinutes >= WAHYU_TIME_FOREST_RETURN_START || activeScene === 'FARM' || activeScene === 'AREA_3A') {
        if (activeScene === 'FOREST') {
          return {
            phase: 'FOREST_STROLL',
            isForestDay: true,
            activeOutdoors: true,
            locationLabel: 'Hutan Timur · Area 2A · Kunjungan Berkala (12.00–16.00)',
            scheduleSummary,
            greeting: `Halo, ${name}! Sesekali setiap tiga hari sekali aku menyempatkan diri berjalan ke Hutan Timur untuk melihat kayu pasak tanggul, bambu bubu, dan udara sejuk di tepi sungai.`,
          };
        }
        return {
          phase: activeScene === 'FARM' ? 'TO_FOREST' : 'RETURN_FROM_FOREST',
          isForestDay: true,
          activeOutdoors: true,
          locationLabel:
            activeScene === 'FARM'
              ? `Melintasi Jalan ${farm} · Rute Menuju/Dari Hutan`
              : 'Area 3A · Perjalanan Hutan Timur (12.00–16.00)',
          scheduleSummary,
          greeting: `Siang, ${name}! Hari ini jadwalnya aku berjalan ke Hutan Timur untuk mencari bambu ikat jaring dan meninjau hulu aliran air, lalu kembali lagi ke Tambak Mina Jaya sebelum pukul 16.00.`,
        };
      }
      return {
        phase: 'FOREST_STROLL',
        isForestDay: true,
        activeOutdoors: true,
        locationLabel: 'Hutan Timur · Area 2A · Kunjungan Berkala (12.00–16.00)',
        scheduleSummary,
        greeting: `Halo, ${name}! Sesekali aku menyusuri jalan setapak Hutan Timur seperti hari ini untuk mengecek bahan kayu penyangga dermaga sebelum kembali ke tambak sore nanti.`,
      };
    }

    if (plantingSeason) {
      return {
        phase: activeScene === 'FARM' ? 'AREA0_PLOT_CARE' : 'TO_AREA0_PLOT',
        isForestDay: false,
        activeOutdoors: true,
        locationLabel: `Area 0 · Merawat Lahan 12×5 Padi & Kangkung (12.00–16.00)`,
        scheduleSummary,
        greeting: `Halo, ${name}! Karena sekarang musim basah, aku naik ke sisi bawah kanan sungai ${farm} untuk merawat petak 12×5 Padi Sawah dan Kangkung. Nanti saat Mareng dan Kemarau datang, lahan kuistirahatkan supaya bisa fokus penuh di tambak.`,
      };
    }

    return {
      phase: 'AFTERNOON_PATROL',
      isForestDay: false,
      activeOutdoors: true,
      locationLabel: 'Tambak & Pesisir Area 3A · Fokus Tambak Siang (12.00–16.00)',
      scheduleSummary,
      greeting: `Siang, ${name}! Di musim ${season === 'MARENG' ? 'Mareng' : 'Kemarau'} ini petak 12×5 di ${farm} sedang kuistirahatkan, jadi aku bisa fokus penuh merawat tambak ikan, udang, dan lobster di Area 3A.`,
    };
  }

  return {
    phase: 'EVENING_YARD',
    isForestDay: forestDay,
    activeOutdoors: true,
    locationLabel: 'Halaman Tambak Mina Jaya & Dermaga · Sore (16.00–18.00)',
    scheduleSummary,
    greeting: `Selamat sore, ${name}! Sebentar lagi pukul 18.00, aku sedang merapikan jaring di rak, menata keranjang tangkapan, dan mengecek sampan sebelum masuk rumah untuk beristirahat.`,
  };
}

export function createInitialWahyuRuntime(): WahyuRuntimeState {
  return {
    visible: false,
    scene: 'AREA_3A',
    phase: 'INDOORS',
    x: WAHYU_HOME_POS.x,
    y: WAHYU_HOME_POS.y,
    facingDir: 'DOWN',
    isMoving: false,
    walkCycle: 0,
    patrolIdx: 0,
    pauseTimer: 0,
    path: [],
    lastMinute: -1,
    lastDayStamp: -1,
    blockedTimer: 0,
    repathCooldown: 0,
  };
}

function sampleRoutePoint(
  pts: Array<{ x: number; y: number }>,
  frac: number
): { x: number; y: number; face: FacingDir } {
  const clamped = Math.max(0, Math.min(1, frac));
  let totalLen = 0;
  const segLens: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    segLens.push(l);
    totalLen += l;
  }
  let target = clamped * totalLen;
  for (let i = 0; i < segLens.length; i++) {
    const l = segLens[i];
    if (target <= l || i === segLens.length - 1) {
      const t = l > 0.001 ? Math.min(1, target / l) : 1;
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const face: FacingDir =
        Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
      return { x: a.x + dx * t, y: a.y + dy * t, face };
    }
    target -= l;
  }
  const last = pts[pts.length - 1];
  return { x: last.x, y: last.y, face: 'DOWN' };
}

export function syncWahyuRuntimeToTime(
  wr: WahyuRuntimeState,
  year: number,
  season: Season,
  dayInSeason: number,
  timeMinutes: number,
  worldObjects: WorldObject[]
): void {
  const dayStamp = getTotalDayNumber(year, season, dayInSeason);
  const forestDay = isWahyuForestDay(year, season, dayInSeason);
  wr.path = [];
  wr.blockedTimer = 0;
  wr.repathCooldown = 0;
  wr.isMoving = false;
  wr.pauseTimer = 0;
  wr.lastMinute = timeMinutes;
  wr.lastDayStamp = dayStamp;

  if (timeMinutes < WAHYU_TIME_MORNING_START || timeMinutes >= WAHYU_TIME_INDOORS) {
    wr.visible = false;
    wr.phase = 'INDOORS';
    wr.scene = 'AREA_3A';
    wr.x = WAHYU_HOME_POS.x;
    wr.y = WAHYU_HOME_POS.y;
    wr.facingDir = 'DOWN';
    wr.patrolIdx = 0;
    return;
  }

  wr.visible = true;

  if (timeMinutes < WAHYU_TIME_BEACH_START) {
    wr.phase = 'TAMBAK_PATROL';
    wr.scene = 'AREA_3A';
    const wp = TAMBAK_WAYPOINTS[0];
    const safe = findNearestWalkableTile('AREA_3A', wp.x, wp.y, worldObjects, 3, true);
    wr.x = safe ? safe.tx + 0.5 : wp.x;
    wr.y = safe ? safe.ty + 0.5 : wp.y;
    wr.facingDir = wp.face;
    wr.patrolIdx = 1;
    return;
  }

  if (timeMinutes < WAHYU_TIME_AFTERNOON_START) {
    wr.phase = 'BEACH_PATROL';
    wr.scene = 'AREA_3A';
    const wp = BEACH_WAYPOINTS[1];
    const safe = findNearestWalkableTile('AREA_3A', wp.x, wp.y, worldObjects, 3, true);
    wr.x = safe ? safe.tx + 0.5 : wp.x;
    wr.y = safe ? safe.ty + 0.5 : wp.y;
    wr.facingDir = wp.face;
    wr.patrolIdx = 2;
    return;
  }

  if (timeMinutes < WAHYU_TIME_EVENING_START) {
    const plantingSeason = isWahyuArea0PlantingSeason(season);
    if (!forestDay && plantingSeason) {
      // Wet season afternoon (12:00..16:00): walk up from AREA_3A to tend 12x5 plot in Area 0 FARM
      if (timeMinutes < 738) {
        const frac = (timeMinutes - WAHYU_TIME_AFTERNOON_START) / 18;
        const pt = sampleRoutePoint(
          [
            { x: 65.5, y: 12.0 },
            { x: 65.5, y: 1.2 },
          ],
          frac
        );
        wr.phase = 'TO_AREA0_PLOT';
        wr.scene = 'AREA_3A';
        const safePt = findNearestWalkableTile('AREA_3A', pt.x, pt.y, worldObjects, 3, true);
        wr.x = safePt ? safePt.tx + 0.5 : pt.x;
        wr.y = safePt ? safePt.ty + 0.5 : pt.y;
        wr.facingDir = pt.face;
        return;
      }
      if (timeMinutes < 942) {
        wr.phase = 'AREA0_PLOT_CARE';
        wr.scene = 'FARM';
        const wp = AREA0_PLOT_WAYPOINTS[0];
        const safe = findNearestWalkableTile('FARM', wp.x, wp.y, worldObjects, 3, true);
        wr.x = safe ? safe.tx + 0.5 : wp.x;
        wr.y = safe ? safe.ty + 0.5 : wp.y;
        wr.facingDir = wp.face;
        wr.patrolIdx = 1;
        return;
      }
      const frac = (timeMinutes - 942) / 18;
      const pt = sampleRoutePoint(
        [
          { x: 65.5, y: 1.5 },
          { x: 65.5, y: 8.5 },
        ],
        frac
      );
      wr.phase = 'RETURN_FROM_AREA0_PLOT';
      wr.scene = 'AREA_3A';
      const safePt = findNearestWalkableTile('AREA_3A', pt.x, pt.y, worldObjects, 3, true);
      wr.x = safePt ? safePt.tx + 0.5 : pt.x;
      wr.y = safePt ? safePt.ty + 0.5 : pt.y;
      wr.facingDir = 'DOWN';
      return;
    }

    if (!forestDay) {
      wr.phase = 'AFTERNOON_PATROL';
      wr.scene = 'AREA_3A';
      const wp = AFTERNOON_AREA3A_WAYPOINTS[0];
      const safe = findNearestWalkableTile('AREA_3A', wp.x, wp.y, worldObjects, 3, true);
      wr.x = safe ? safe.tx + 0.5 : wp.x;
      wr.y = safe ? safe.ty + 0.5 : wp.y;
      wr.facingDir = wp.face;
      wr.patrolIdx = 1;
      return;
    }

    // Forest day 12:00..16:00 (720..960)
    // 12:00..12:18 (720..738) walk north in AREA_3A toward FARM portal
    if (timeMinutes < 738) {
      const frac = (timeMinutes - WAHYU_TIME_AFTERNOON_START) / 18;
      const pt = sampleRoutePoint(
        [
          { x: 65.5, y: 12.0 },
          { x: 65.5, y: 1.2 },
        ],
        frac
      );
      wr.phase = 'TO_FOREST';
      wr.scene = 'AREA_3A';
      const safePt = findNearestWalkableTile('AREA_3A', pt.x, pt.y, worldObjects, 3, true);
      wr.x = safePt ? safePt.tx + 0.5 : pt.x;
      wr.y = safePt ? safePt.ty + 0.5 : pt.y;
      wr.facingDir = pt.face;
      return;
    }

    // 12:18..12:45 (738..765) walk across FARM paths toward FOREST portal
    if (timeMinutes < 765) {
      const frac = (timeMinutes - 738) / 27;
      const pt = sampleRoutePoint(
        [
          { x: 15.0, y: 40.5 },
          { x: 15.0, y: 14.0 },
          { x: 29.5, y: 14.0 },
          { x: 29.5, y: 21.0 },
          { x: 41.0, y: 21.0 },
        ],
        frac
      );
      wr.phase = 'TO_FOREST';
      wr.scene = 'FARM';
      const safePt = findNearestWalkableTile('FARM', pt.x, pt.y, worldObjects, 3, true);
      wr.x = safePt ? safePt.tx + 0.5 : pt.x;
      wr.y = safePt ? safePt.ty + 0.5 : pt.y;
      wr.facingDir = pt.face;
      return;
    }

    // 12:45..15:20 (765..920) stroll inside Area 2A FOREST
    if (timeMinutes < WAHYU_TIME_FOREST_RETURN_START) {
      wr.phase = 'FOREST_STROLL';
      wr.scene = 'FOREST';
      const wp = FOREST_WAYPOINTS[0];
      const safe = findNearestWalkableTile('FOREST', wp.x, wp.y, worldObjects, 3, true);
      wr.x = safe ? safe.tx + 0.5 : wp.x;
      wr.y = safe ? safe.ty + 0.5 : wp.y;
      wr.facingDir = wp.face;
      wr.patrolIdx = 1;
      return;
    }

    // 15:20..15:30 (920..930) walk west out of FOREST
    if (timeMinutes < 930) {
      const frac = (timeMinutes - WAHYU_TIME_FOREST_RETURN_START) / 10;
      const pt = sampleRoutePoint(
        [
          { x: 18.5, y: 21.0 },
          { x: 1.2, y: 21.0 },
        ],
        frac
      );
      wr.phase = 'RETURN_FROM_FOREST';
      wr.scene = 'FOREST';
      const safePt = findNearestWalkableTile('FOREST', pt.x, pt.y, worldObjects, 3, true);
      wr.x = safePt ? safePt.tx + 0.5 : pt.x;
      wr.y = safePt ? safePt.ty + 0.5 : pt.y;
      wr.facingDir = 'LEFT';
      return;
    }

    // 15:30..15:52 (930..952) walk back through FARM toward south AREA_3A portal
    if (timeMinutes < 952) {
      const frac = (timeMinutes - 930) / 22;
      const pt = sampleRoutePoint(
        [
          { x: 40.5, y: 21.0 },
          { x: 29.5, y: 21.0 },
          { x: 29.5, y: 14.0 },
          { x: 15.0, y: 14.0 },
          { x: 15.0, y: 40.8 },
        ],
        frac
      );
      wr.phase = 'RETURN_FROM_FOREST';
      wr.scene = 'FARM';
      const safePt = findNearestWalkableTile('FARM', pt.x, pt.y, worldObjects, 3, true);
      wr.x = safePt ? safePt.tx + 0.5 : pt.x;
      wr.y = safePt ? safePt.ty + 0.5 : pt.y;
      wr.facingDir = pt.face;
      return;
    }

    // 15:52..16:00 (952..960) arrive back in AREA_3A walking south from stairs
    const frac = (timeMinutes - 952) / 8;
    const pt = sampleRoutePoint(
      [
        { x: 65.5, y: 1.5 },
        { x: 65.5, y: 8.5 },
      ],
      frac
    );
    wr.phase = 'RETURN_FROM_FOREST';
    wr.scene = 'AREA_3A';
    const safePt = findNearestWalkableTile('AREA_3A', pt.x, pt.y, worldObjects, 3, true);
    wr.x = safePt ? safePt.tx + 0.5 : pt.x;
    wr.y = safePt ? safePt.ty + 0.5 : pt.y;
    wr.facingDir = 'DOWN';
    return;
  }

  // 16:00..18:00 EVENING_YARD at Tambak Mina Jaya & jetty
  wr.phase = 'EVENING_YARD';
  wr.scene = 'AREA_3A';
  const anchor = timeMinutes >= WAHYU_TIME_RETURN_DOOR ? WAHYU_DOOR_POS : WAHYU_HOME_POS;
  const safe = findNearestWalkableTile('AREA_3A', anchor.x, anchor.y, worldObjects, 2, true);
  wr.x = safe ? safe.tx + 0.5 : anchor.x;
  wr.y = safe ? safe.ty + 0.5 : anchor.y;
  wr.facingDir = timeMinutes >= WAHYU_TIME_RETURN_DOOR ? 'UP' : 'DOWN';
  wr.patrolIdx = 0;
}

export function stepWahyuRuntime(
  wr: WahyuRuntimeState,
  year: number,
  season: Season,
  dayInSeason: number,
  timeMinutes: number,
  worldDt: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[] = []
): void {
  const dayStamp = getTotalDayNumber(year, season, dayInSeason);
  const forestDay = isWahyuForestDay(year, season, dayInSeason);

  if (timeMinutes < WAHYU_TIME_MORNING_START || timeMinutes >= WAHYU_TIME_INDOORS) {
    wr.visible = false;
    wr.phase = 'INDOORS';
    wr.scene = 'AREA_3A';
    wr.isMoving = false;
    wr.path = [];
    wr.blockedTimer = 0;
    wr.lastMinute = timeMinutes;
    wr.lastDayStamp = dayStamp;
    return;
  }

  const largeJump =
    wr.lastMinute >= 0 && (Math.abs(timeMinutes - wr.lastMinute) > 15 || wr.lastDayStamp !== dayStamp);
  if (!wr.visible || largeJump) {
    syncWahyuRuntimeToTime(wr, year, season, dayInSeason, timeMinutes, worldObjects);
    return;
  }
  wr.lastMinute = timeMinutes;
  wr.lastDayStamp = dayStamp;

  const moveToward = (target: { x: number; y: number }, speedTiles: number): boolean =>
    stepNpcTowardTarget(wr.scene, 'wahyu', wr, target, speedTiles, worldDt, worldObjects, colliders, {
      arriveDist: 0.16,
      walkCycleFactor: 6.2,
    });

  const runPatrolList = (list: PatrolWaypoint[], speedTiles: number) => {
    if (wr.pauseTimer > 0) {
      wr.pauseTimer = Math.max(0, wr.pauseTimer - worldDt);
      wr.isMoving = false;
      return;
    }
    const wp = list[wr.patrolIdx % list.length];
    const arrived = moveToward(wp, speedTiles);
    if (arrived) {
      wr.isMoving = false;
      wr.facingDir = wp.face;
      wr.pauseTimer = wp.pauseSec;
      wr.patrolIdx = (wr.patrolIdx + 1) % list.length;
    }
  };

  // Phase 1: 06:00..09:00 Tambak patrol in AREA_3A
  if (timeMinutes < WAHYU_TIME_BEACH_START) {
    if (wr.phase !== 'TAMBAK_PATROL') {
      wr.phase = 'TAMBAK_PATROL';
      wr.path = [];
      wr.pauseTimer = 0;
      wr.patrolIdx = 1;
    }
    if (wr.scene !== 'AREA_3A') {
      syncWahyuRuntimeToTime(wr, year, season, dayInSeason, timeMinutes, worldObjects);
      return;
    }
    runPatrolList(TAMBAK_WAYPOINTS, 2.25);
    return;
  }

  // Phase 2: 09:00..12:00 Coastal beach & pier patrol in AREA_3A
  if (timeMinutes < WAHYU_TIME_AFTERNOON_START) {
    if (wr.phase !== 'BEACH_PATROL') {
      wr.phase = 'BEACH_PATROL';
      wr.path = [];
      wr.pauseTimer = 0;
      wr.patrolIdx = 0;
    }
    if (wr.scene !== 'AREA_3A') {
      syncWahyuRuntimeToTime(wr, year, season, dayInSeason, timeMinutes, worldObjects);
      return;
    }
    runPatrolList(BEACH_WAYPOINTS, 2.35);
    return;
  }

  // Phase 3: 12:00..16:00 Seasonal Area 0 12x5 plot care (Labuh & Penghujan), Forest trip (every 3 days), or Tambak focus (Mareng & Kemarau)
  if (timeMinutes < WAHYU_TIME_EVENING_START) {
    const plantingSeason = isWahyuArea0PlantingSeason(season);
    if (!forestDay && plantingSeason) {
      // 12:00..15:38 (720..938) head to Area 0 & tend 12x5 Padi & Kangkung plot
      if (timeMinutes < 938) {
        if (wr.scene === 'AREA_3A') {
          wr.phase = 'TO_AREA0_PLOT';
          const arrivedNorth = moveToward({ x: 65.5, y: 0.75 }, 2.9);
          if (arrivedNorth || timeMinutes >= 740) {
            wr.scene = 'FARM';
            wr.phase = 'AREA0_PLOT_CARE';
            wr.x = 15.0;
            wr.y = 40.2;
            wr.facingDir = 'UP';
            wr.path = [];
            wr.pauseTimer = 0;
            wr.patrolIdx = 0;
          }
          return;
        }
        if (wr.scene !== 'FARM') {
          syncWahyuRuntimeToTime(wr, year, season, dayInSeason, timeMinutes, worldObjects);
          return;
        }
        if (wr.phase !== 'AREA0_PLOT_CARE') {
          wr.phase = 'AREA0_PLOT_CARE';
          wr.path = [];
          wr.pauseTimer = 0;
          wr.patrolIdx = 0;
        }
        runPatrolList(AREA0_PLOT_WAYPOINTS, 2.15);
        return;
      }

      // 15:38..16:00 (938..960) return south across bridge & stairs back to AREA_3A
      wr.phase = 'RETURN_FROM_AREA0_PLOT';
      wr.pauseTimer = 0;
      if (wr.scene === 'FARM') {
        const arrivedSouth = moveToward({ x: 15.0, y: 40.9 }, 3.15);
        if (arrivedSouth || timeMinutes >= 952) {
          wr.scene = 'AREA_3A';
          wr.x = 65.5;
          wr.y = 1.5;
          wr.facingDir = 'DOWN';
          wr.path = [];
        }
        return;
      }
      if (wr.scene === 'AREA_3A') {
        const arrivedDike = moveToward({ x: 65.5, y: 8.5 }, 2.65);
        if (arrivedDike) {
          wr.isMoving = false;
          wr.facingDir = 'RIGHT';
        }
        return;
      }
      syncWahyuRuntimeToTime(wr, year, season, dayInSeason, timeMinutes, worldObjects);
      return;
    }

    if (!forestDay) {
      if (wr.phase !== 'AFTERNOON_PATROL') {
        wr.phase = 'AFTERNOON_PATROL';
        wr.path = [];
        wr.pauseTimer = 0;
        wr.patrolIdx = 0;
      }
      if (wr.scene !== 'AREA_3A') {
        syncWahyuRuntimeToTime(wr, year, season, dayInSeason, timeMinutes, worldObjects);
        return;
      }
      runPatrolList(AFTERNOON_AREA3A_WAYPOINTS, 2.25);
      return;
    }

    // Forest Day outbound & stroll: 12:00..15:20
    if (timeMinutes < WAHYU_TIME_FOREST_RETURN_START) {
      if (wr.scene === 'AREA_3A') {
        wr.phase = 'TO_FOREST';
        const arrivedNorth = moveToward({ x: 65.5, y: 0.75 }, 2.9);
        if (arrivedNorth || timeMinutes >= 742) {
          wr.scene = 'FARM';
          wr.x = 15.0;
          wr.y = 40.5;
          wr.facingDir = 'UP';
          wr.path = [];
          wr.pauseTimer = 0;
        }
        return;
      }
      if (wr.scene === 'FARM') {
        wr.phase = 'TO_FOREST';
        const arrivedEast = moveToward({ x: 41.0, y: 21.0 }, 2.95);
        if (arrivedEast || timeMinutes >= 770) {
          wr.scene = 'FOREST';
          wr.phase = 'FOREST_STROLL';
          wr.x = 1.5;
          wr.y = 21.0;
          wr.facingDir = 'RIGHT';
          wr.path = [];
          wr.pauseTimer = 0;
          wr.patrolIdx = 0;
        }
        return;
      }
      // Inside FOREST
      if (wr.phase !== 'FOREST_STROLL') {
        wr.phase = 'FOREST_STROLL';
        wr.path = [];
        wr.pauseTimer = 0;
        wr.patrolIdx = 0;
      }
      runPatrolList(FOREST_WAYPOINTS, 2.15);
      return;
    }

    // Forest Day return trip: 15:20..16:00 (920..960) back to AREA_3A
    wr.phase = 'RETURN_FROM_FOREST';
    wr.pauseTimer = 0;
    if (wr.scene === 'FOREST') {
      const arrivedWest = moveToward({ x: 0.85, y: 21.0 }, 3.15);
      if (arrivedWest || timeMinutes >= 932) {
        wr.scene = 'FARM';
        wr.x = 40.2;
        wr.y = 21.0;
        wr.facingDir = 'LEFT';
        wr.path = [];
      }
      return;
    }
    if (wr.scene === 'FARM') {
      const arrivedSouth = moveToward({ x: 15.0, y: 40.9 }, 3.15);
      if (arrivedSouth || timeMinutes >= 954) {
        wr.scene = 'AREA_3A';
        wr.x = 65.5;
        wr.y = 1.5;
        wr.facingDir = 'DOWN';
        wr.path = [];
      }
      return;
    }
    // Arrived back in AREA_3A before 16:00 -> head toward yard/dike
    const arrivedDike = moveToward({ x: 65.5, y: 8.5 }, 2.65);
    if (arrivedDike) {
      wr.isMoving = false;
      wr.facingDir = 'RIGHT';
    }
    return;
  }

  // Phase 4: 16:00..18:00 Evening yard/pier wrap-up, then walk to door at 17:52..18:00
  if (wr.scene !== 'AREA_3A') {
    syncWahyuRuntimeToTime(wr, year, season, dayInSeason, timeMinutes, worldObjects);
    return;
  }
  if (wr.phase !== 'EVENING_YARD') {
    wr.phase = 'EVENING_YARD';
    wr.path = [];
    wr.pauseTimer = 0;
    wr.patrolIdx = 2;
  }

  if (timeMinutes >= WAHYU_TIME_RETURN_DOOR) {
    wr.pauseTimer = 0;
    const dist = Math.hypot(WAHYU_DOOR_POS.x - wr.x, WAHYU_DOOR_POS.y - wr.y);
    const minsLeft = Math.max(0.5, WAHYU_TIME_INDOORS - timeMinutes);
    const secsLeft = minsLeft / 2;
    const reqSpeed = Math.max(2.6, Math.min(12, (dist * 1.35) / Math.max(0.3, secsLeft)));
    const arrivedDoor = moveToward(WAHYU_DOOR_POS, reqSpeed);
    if (arrivedDoor) {
      wr.isMoving = false;
      wr.facingDir = 'UP';
    }
    return;
  }

  runPatrolList(EVENING_YARD_WAYPOINTS, 2.2);
}

// -----------------------------------------------------------------------------
// Official Sprite Slicing & 4-Directional Articulated Rigging
// -----------------------------------------------------------------------------

interface WahyuFrontBackRig {
  torsoHead: HTMLCanvasElement;
  leftArm: HTMLCanvasElement;
  rightArm: HTMLCanvasElement;
  leftUpperLeg: HTMLCanvasElement;
  leftFoot: HTMLCanvasElement;
  rightUpperLeg: HTMLCanvasElement;
  rightFoot: HTMLCanvasElement;
  width: number;
  height: number;
  leftShoulderX: number;
  rightShoulderX: number;
  shoulderY: number;
  leftHipX: number;
  rightHipX: number;
  hipY: number;
  ankleY: number;
  eyeCenterY: number;
  leftEyeX: number;
  rightEyeX: number;
}

interface WahyuSideRig {
  torsoHead: HTMLCanvasElement;
  frontArm: HTMLCanvasElement;
  frontLeg: HTMLCanvasElement;
  backLeg: HTMLCanvasElement;
  width: number;
  height: number;
  isRight: boolean;
  frontShoulderX: number;
  frontShoulderY: number;
  hipX: number;
  hipY: number;
  eyeX: number;
  eyeY: number;
}

interface WahyuRigBundle {
  down: WahyuFrontBackRig;
  up: WahyuFrontBackRig | null;
  left: WahyuSideRig | null;
  right: WahyuSideRig | null;
}

let cachedWahyuRigs: WahyuRigBundle | null = null;
let wahyuLoadingPromise: Promise<WahyuRigBundle | null> | null = null;

function makePartCanvas(w: number, h: number, data: Uint8ClampedArray): HTMLCanvasElement {
  const safeW = Math.max(1, Math.floor(w));
  const safeH = Math.max(1, Math.floor(h));
  const c = document.createElement('canvas');
  c.width = safeW;
  c.height = safeH;
  const ctx = c.getContext('2d');
  if (ctx && data.length === safeW * safeH * 4) {
    const imgData = new ImageData(new Uint8ClampedArray(data), safeW, safeH);
    ctx.putImageData(imgData, 0, 0);
  }
  return c;
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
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
      if (d[(y * w + x) * 4 + 3] > 12) {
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

function extractTightCroppedCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const temp = document.createElement('canvas');
  temp.width = srcW;
  temp.height = srcH;
  const tCtx = temp.getContext('2d');
  if (!tCtx) return temp;
  tCtx.drawImage(img, 0, 0);
  const cropped = cropCanvasByAlpha(temp);
  temp.width = 0;
  temp.height = 0;
  return cropped;
}

/**
 * Slices the 3-pose sheet (`Left | Back | Right`) cleanly even when wide caping hat brims
 * brush across seams: locates the 3 body columns below hat height (y >= 0.30*h) and splits
 * along the minimum-alpha seam columns between them.
 */
function extractTurnaroundPoses(img: HTMLImageElement): HTMLCanvasElement[] {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const temp = document.createElement('canvas');
  temp.width = w;
  temp.height = h;
  const tCtx = temp.getContext('2d');
  if (!tCtx) return [];

  tCtx.drawImage(img, 0, 0);
  const d = tCtx.getImageData(0, 0, w, h).data;
  const bodyStartY = Math.round(h * 0.30);

  const bodyRuns: Array<[number, number]> = [];
  let runStart: number | null = null;
  for (let x = 0; x < w; x++) {
    let anyBody = false;
    for (let y = bodyStartY; y < h; y++) {
      if (d[(y * w + x) * 4 + 3] > 16) {
        anyBody = true;
        break;
      }
    }
    if (anyBody && runStart === null) {
      runStart = x;
    } else if (!anyBody && runStart !== null) {
      if (x - 1 - runStart >= 10) bodyRuns.push([runStart, x - 1]);
      runStart = null;
    }
  }
  if (runStart !== null && w - 1 - runStart >= 10) {
    bodyRuns.push([runStart, w - 1]);
  }

  let splitCols: number[] = [];
  if (bodyRuns.length >= 3) {
    // Pick the 3 widest body silhouettes (Left, Back, Right)
    const top3 = [...bodyRuns]
      .sort((a, b) => b[1] - b[0] - (a[1] - a[0]))
      .slice(0, 3)
      .sort((a, b) => a[0] - b[0]);

    for (let i = 0; i < 2; i++) {
      const gapStart = top3[i][1] + 1;
      const gapEnd = top3[i + 1][0] - 1;
      let bestCol = Math.floor((gapStart + gapEnd) / 2);
      let bestAlphaCount = Number.MAX_SAFE_INTEGER;
      for (let x = gapStart; x <= gapEnd; x++) {
        let cnt = 0;
        for (let y = 0; y < h; y++) {
          if (d[(y * w + x) * 4 + 3] > 16) cnt++;
        }
        if (cnt < bestAlphaCount) {
          bestAlphaCount = cnt;
          bestCol = x;
        }
      }
      splitCols.push(bestCol);
    }
  } else {
    splitCols = [Math.round(w * 0.31), Math.round(w * 0.69)];
  }

  const slices: Array<[number, number]> = [
    [0, splitCols[0]],
    [splitCols[0] + 1, splitCols[1]],
    [splitCols[1] + 1, w - 1],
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

function buildWahyuFrontBackRig(full: HTMLCanvasElement, isBack: boolean): WahyuFrontBackRig {
  const w = full.width;
  const h = full.height;
  const ctx = full.getContext('2d');
  if (!ctx || w < 16 || h < 32) {
    const empty = makePartCanvas(w, h, new Uint8ClampedArray(Math.max(1, w) * Math.max(1, h) * 4));
    return {
      torsoHead: full,
      leftArm: empty,
      rightArm: empty,
      leftUpperLeg: empty,
      leftFoot: empty,
      rightUpperLeg: empty,
      rightFoot: empty,
      width: w,
      height: h,
      leftShoulderX: 0.19,
      rightShoulderX: 0.81,
      shoulderY: 0.34,
      leftHipX: 0.33,
      rightHipX: 0.67,
      hipY: 0.54,
      ankleY: 0.915,
      eyeCenterY: 0.145,
      leftEyeX: 0.405,
      rightEyeX: 0.595,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const isOpaque = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 28;

  // 1. Crotch gap between navy trousers (~0.56..0.62 * h)
  let crotchY = Math.round(h * 0.59);
  let crotchX = Math.round(w * 0.5);
  const cxStart = Math.round(w * 0.44);
  const cxEnd = Math.round(w * 0.56);
  for (let y = Math.round(h * 0.53); y <= Math.round(h * 0.69); y++) {
    let gapRun = 0;
    let gapMid = crotchX;
    for (let x = cxStart; x <= cxEnd; x++) {
      if (!isOpaque(x, y)) {
        gapRun++;
        gapMid = x - Math.floor(gapRun / 2);
      } else {
        if (gapRun >= 2) break;
        gapRun = 0;
      }
    }
    if (gapRun >= 2) {
      crotchY = y;
      crotchX = gapMid;
      break;
    }
  }

  // 2. Waist transition (light-blue t-shirt -> dark navy trousers)
  let waistY = Math.round(h * 0.52);
  let seenShirt = false;
  for (let y = Math.round(h * 0.40); y < crotchY; y++) {
    let shirtVotes = 0;
    let navyVotes = 0;
    for (let x = Math.round(w * 0.36); x <= Math.round(w * 0.64); x++) {
      const p = (y * w + x) * 4;
      if (src[p + 3] > 100) {
        const r = src[p];
        const g = src[p + 1];
        const b = src[p + 2];
        if (r > 135 && g > 155 && b > 175) shirtVotes++;
        if (r < 90 && g < 105 && b < 135 && b >= r) navyVotes++;
      }
    }
    if (shirtVotes > 3) {
      seenShirt = true;
    } else if (seenShirt && navyVotes > 3) {
      waistY = y;
      break;
    }
  }

  // 3. Arm separation columns via transparent gap between arms and torso
  const findArmGapOuterX = (y: number, side: 'LEFT' | 'RIGHT'): number | null => {
    const step = side === 'LEFT' ? -1 : 1;
    let inTorso = false;
    let gapStart: number | null = null;
    for (let x = crotchX; x >= 0 && x < w; x += step) {
      const op = isOpaque(x, y);
      if (op) {
        if (gapStart !== null) {
          return Math.round((gapStart + x) / 2);
        }
        inTorso = true;
      } else if (inTorso && gapStart === null) {
        gapStart = x;
      }
    }
    return null;
  };

  const shoulderY = Math.round(h * 0.33);
  const leftSplitX = new Int32Array(h).fill(-1);
  const rightSplitX = new Int32Array(h).fill(w);
  let prevLeftGap = Math.round(w * 0.235);
  let prevRightGap = Math.round(w * 0.765);
  const initL = findArmGapOuterX(Math.round(h * 0.45), 'LEFT');
  if (initL !== null) prevLeftGap = initL;
  const initR = findArmGapOuterX(Math.round(h * 0.45), 'RIGHT');
  if (initR !== null) prevRightGap = initR;

  for (let y = shoulderY; y <= Math.round(h * 0.66); y++) {
    const lGap = findArmGapOuterX(y, 'LEFT');
    if (lGap !== null && lGap < Math.round(w * 0.31) && lGap > Math.round(w * 0.04)) {
      prevLeftGap = lGap;
    }
    leftSplitX[y] = prevLeftGap;

    const rGap = findArmGapOuterX(y, 'RIGHT');
    if (rGap !== null && rGap > Math.round(w * 0.69) && rGap < Math.round(w * 0.96)) {
      prevRightGap = rGap;
    }
    rightSplitX[y] = prevRightGap;
  }

  // 4. Barefoot ankle transition where dark navy trouser cuffs meet warm skin feet
  let ankleY = Math.round(h * 0.92);
  for (let y = Math.round(h * 0.87); y <= Math.round(h * 0.96); y++) {
    let skinPx = 0;
    for (let x = Math.round(w * 0.16); x <= Math.round(w * 0.84); x++) {
      if (isOpaque(x, y)) {
        const p = (y * w + x) * 4;
        if (src[p] > src[p + 2] + 22 && src[p] > 130) {
          skinPx++;
        }
      }
    }
    if (skinPx >= Math.max(4, Math.round(w * 0.08))) {
      ankleY = y;
      break;
    }
  }

  const torsoData = new Uint8ClampedArray(w * h * 4);
  const leftArmData = new Uint8ClampedArray(w * h * 4);
  const rightArmData = new Uint8ClampedArray(w * h * 4);
  const leftUpperLegData = new Uint8ClampedArray(w * h * 4);
  const leftFootData = new Uint8ClampedArray(w * h * 4);
  const rightUpperLegData = new Uint8ClampedArray(w * h * 4);
  const rightFootData = new Uint8ClampedArray(w * h * 4);

  const legTopY = waistY + 1;
  const torsoBottomY = waistY + Math.round(h * 0.015);
  const armMaxY = Math.round(h * 0.66);

  for (let y = 0; y < h; y++) {
    const lSplit = leftSplitX[y];
    const rSplit = rightSplitX[y];
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const a = src[p + 3];
      if (a === 0) continue;

      const copyTo = (dst: Uint8ClampedArray) => {
        dst[p] = src[p];
        dst[p + 1] = src[p + 1];
        dst[p + 2] = src[p + 2];
        dst[p + 3] = a;
      };

      const isLeftArm = y >= shoulderY && y <= armMaxY && lSplit >= 0 && x <= lSplit;
      const isRightArm = y >= shoulderY && y <= armMaxY && rSplit < w && x >= rSplit;

      if (isLeftArm) {
        copyTo(leftArmData);
      } else if (isRightArm) {
        copyTo(rightArmData);
      } else if (y < legTopY) {
        copyTo(torsoData);
      } else {
        if (y <= torsoBottomY) {
          copyTo(torsoData);
        }
        if (x < crotchX) {
          if (y <= ankleY + 2) copyTo(leftUpperLegData);
          if (y >= ankleY - 1) copyTo(leftFootData);
        } else {
          if (y <= ankleY + 2) copyTo(rightUpperLegData);
          if (y >= ankleY - 1) copyTo(rightFootData);
        }
      }
    }
  }

  const measureRowCenter = (limbData: Uint8ClampedArray, rowY: number, fallbackX: number) => {
    let minX = w;
    let maxX = -1;
    for (let y = Math.max(0, rowY - 3); y <= Math.min(h - 1, rowY + 3); y++) {
      for (let x = 0; x < w; x++) {
        if (limbData[(y * w + x) * 4 + 3] > 50) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
        }
      }
    }
    if (maxX < minX) return { x: fallbackX, r: Math.max(3, Math.round(w * 0.06)) };
    return { x: (minX + maxX) * 0.5, r: Math.max(3, (maxX - minX) * 0.5 + 0.8) };
  };

  const leftShoulderCenter = measureRowCenter(leftArmData, shoulderY + 6, Math.round(w * 0.18));
  const rightShoulderCenter = measureRowCenter(rightArmData, shoulderY + 6, Math.round(w * 0.82));
  const hipPivotY = waistY + Math.round(h * 0.028);
  const leftHipCenter = measureRowCenter(leftUpperLegData, hipPivotY + 4, Math.round(crotchX - w * 0.18));
  const rightHipCenter = measureRowCenter(rightUpperLegData, hipPivotY + 4, Math.round(crotchX + w * 0.18));

  const leftArmCanvas = makePartCanvas(w, h, leftArmData);
  const rightArmCanvas = makePartCanvas(w, h, rightArmData);
  for (const [armCanvas, cx, r] of [
    [leftArmCanvas, leftShoulderCenter.x, leftShoulderCenter.r],
    [rightArmCanvas, rightShoulderCenter.x, rightShoulderCenter.r],
  ] as const) {
    const aCtx = armCanvas.getContext('2d');
    if (aCtx) {
      aCtx.save();
      aCtx.globalCompositeOperation = 'destination-over';
      aCtx.fillStyle = '#B5D3E6';
      aCtx.beginPath();
      aCtx.ellipse(cx, shoulderY + h * 0.012, r * 0.9, h * 0.02, 0, 0, Math.PI * 2);
      aCtx.fill();
      aCtx.restore();
    }
  }

  const torsoCanvas = makePartCanvas(w, h, torsoData);
  const tCtx = torsoCanvas.getContext('2d');
  if (tCtx) {
    tCtx.save();
    tCtx.globalCompositeOperation = 'destination-over';
    tCtx.fillStyle = '#25354C';
    tCtx.beginPath();
    tCtx.ellipse(
      crotchX,
      hipPivotY + h * 0.012,
      w * 0.30,
      Math.max(3, crotchY - waistY + h * 0.012),
      0,
      0,
      Math.PI * 2
    );
    tCtx.fill();
    tCtx.fillStyle = '#B5D3E6';
    tCtx.beginPath();
    tCtx.ellipse(leftShoulderCenter.x + w * 0.03, shoulderY + h * 0.018, w * 0.08, h * 0.02, 0, 0, Math.PI * 2);
    tCtx.ellipse(rightShoulderCenter.x - w * 0.03, shoulderY + h * 0.018, w * 0.08, h * 0.02, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.restore();
  }

  return {
    torsoHead: torsoCanvas,
    leftArm: leftArmCanvas,
    rightArm: rightArmCanvas,
    leftUpperLeg: makePartCanvas(w, h, leftUpperLegData),
    leftFoot: makePartCanvas(w, h, leftFootData),
    rightUpperLeg: makePartCanvas(w, h, rightUpperLegData),
    rightFoot: makePartCanvas(w, h, rightFootData),
    width: w,
    height: h,
    leftShoulderX: leftShoulderCenter.x / w,
    rightShoulderX: rightShoulderCenter.x / w,
    shoulderY: shoulderY / h,
    leftHipX: leftHipCenter.x / w,
    rightHipX: rightHipCenter.x / w,
    hipY: hipPivotY / h,
    ankleY: ankleY / h,
    eyeCenterY: isBack ? 0.14 : 0.145,
    leftEyeX: 0.405,
    rightEyeX: 0.595,
  };
}

function buildWahyuSideRig(pose: HTMLCanvasElement, isRight: boolean): WahyuSideRig {
  const w = pose.width;
  const h = pose.height;
  const ctx = pose.getContext('2d');
  if (!ctx || w < 16 || h < 32) {
    const empty = makePartCanvas(w, h, new Uint8ClampedArray(Math.max(1, w) * Math.max(1, h) * 4));
    return {
      torsoHead: pose,
      frontArm: empty,
      frontLeg: empty,
      backLeg: empty,
      width: w,
      height: h,
      isRight,
      frontShoulderX: 0.5,
      frontShoulderY: 0.34,
      hipX: 0.5,
      hipY: 0.535,
      eyeX: isRight ? 0.67 : 0.33,
      eyeY: 0.142,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const torsoData = new Uint8ClampedArray(w * h * 4);
  const frontArmData = new Uint8ClampedArray(w * h * 4);
  const legData = new Uint8ClampedArray(w * h * 4);
  const backLegData = new Uint8ClampedArray(w * h * 4);

  const shoulderV = 0.32;
  const sleeveEndV = 0.455;
  const waistV = 0.528;
  const armEndV = 0.635;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const a = src[p + 3];
      if (a === 0) continue;

      const u = isRight ? 1 - x / w : x / w;
      const r = src[p];
      const b = src[p + 2];

      const copyTo = (dst: Uint8ClampedArray, dim = 1) => {
        dst[p] = Math.round(src[p] * dim);
        dst[p + 1] = Math.round(src[p + 1] * dim);
        dst[p + 2] = Math.round(src[p + 2] * dim);
        dst[p + 3] = a;
      };

      // Hanging arm in side view sits cleanly along u ~ 0.42..0.64:
      // - Upper sleeve (0.32..0.455) around center-back shoulder column
      // - Forearm/hand (0.455..0.635) warm skin pixels cleanly distinct against dark navy pants!
      let isFrontArm = false;
      if (v >= shoulderV && v < sleeveEndV) {
        isFrontArm = u >= 0.43 && u <= 0.64;
      } else if (v >= sleeveEndV && v <= armEndV) {
        const isSkin = r > b + 18 && r > 115;
        if (isSkin && u >= 0.38 && u <= 0.66) {
          isFrontArm = true;
        }
      }

      if (isFrontArm) {
        copyTo(frontArmData);
      } else if (v < waistV) {
        copyTo(torsoData);
      } else {
        if (v <= waistV + 0.015) {
          copyTo(torsoData);
        }
        copyTo(legData);
        copyTo(backLegData, 0.78);
      }
    }
  }

  const uToX = (u: number) => (isRight ? (1 - u) * w : u * w);

  const torsoCanvas = makePartCanvas(w, h, torsoData);
  const tCtx = torsoCanvas.getContext('2d');
  if (tCtx) {
    tCtx.save();
    tCtx.globalCompositeOperation = 'destination-over';
    tCtx.fillStyle = '#B7D4E7';
    tCtx.beginPath();
    tCtx.ellipse(uToX(0.52), h * 0.415, w * 0.14, h * 0.085, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.fillStyle = '#25354C';
    tCtx.beginPath();
    tCtx.ellipse(uToX(0.52), h * 0.538, w * 0.16, h * 0.032, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.restore();
  }

  const frontArmCanvas = makePartCanvas(w, h, frontArmData);
  const faCtx = frontArmCanvas.getContext('2d');
  if (faCtx) {
    faCtx.save();
    faCtx.globalCompositeOperation = 'destination-over';
    faCtx.fillStyle = '#B7D4E7';
    faCtx.beginPath();
    faCtx.ellipse(uToX(0.535), h * 0.35, w * 0.08, h * 0.025, 0, 0, Math.PI * 2);
    faCtx.fill();
    faCtx.restore();
  }

  const frontLegCanvas = makePartCanvas(w, h, legData);
  const backLegCanvas = makePartCanvas(w, h, backLegData);
  for (const legC of [frontLegCanvas, backLegCanvas]) {
    const lCtx = legC.getContext('2d');
    if (lCtx) {
      lCtx.save();
      lCtx.globalCompositeOperation = 'destination-over';
      lCtx.fillStyle = '#25354C';
      lCtx.beginPath();
      lCtx.ellipse(uToX(0.52), h * 0.535, w * 0.12, h * 0.024, 0, 0, Math.PI * 2);
      lCtx.fill();
      lCtx.restore();
    }
  }

  return {
    torsoHead: torsoCanvas,
    frontArm: frontArmCanvas,
    frontLeg: frontLegCanvas,
    backLeg: backLegCanvas,
    width: w,
    height: h,
    isRight,
    frontShoulderX: isRight ? 1 - 0.535 : 0.535,
    frontShoulderY: 0.35,
    hipX: isRight ? 1 - 0.52 : 0.52,
    hipY: 0.535,
    eyeX: isRight ? 1 - 0.33 : 0.33,
    eyeY: 0.142,
  };
}

export function preloadWahyuAssets(): Promise<WahyuRigBundle | null> {
  if (cachedWahyuRigs) return Promise.resolve(cachedWahyuRigs);
  if (wahyuLoadingPromise) return wahyuLoadingPromise;

  wahyuLoadingPromise = Promise.all([loadImage(WAHYU_SPRITE_URL), loadImage(WAHYU_SHEET_URL)])
    .then(([frontImg, sheetImg]) => {
      if (!frontImg) return null;
      const frontClean = extractTightCroppedCanvas(frontImg);
      const downRig = buildWahyuFrontBackRig(frontClean, false);

      let leftRig: WahyuSideRig | null = null;
      let upRig: WahyuFrontBackRig | null = null;
      let rightRig: WahyuSideRig | null = null;

      if (sheetImg) {
        // pak_wahyu_3_03671875.png pose order left->right: [0] Left profile, [1] Back view, [2] Right profile
        const poses = extractTurnaroundPoses(sheetImg);
        if (poses[0]) leftRig = buildWahyuSideRig(poses[0], false);
        if (poses[1]) upRig = buildWahyuFrontBackRig(poses[1], true);
        if (poses[2]) rightRig = buildWahyuSideRig(poses[2], true);
      }

      const bundle: WahyuRigBundle = {
        down: downRig,
        up: upRig,
        left: leftRig,
        right: rightRig,
      };
      cachedWahyuRigs = bundle;
      return bundle;
    })
    .catch(() => null);

  return wahyuLoadingPromise;
}

function drawRigPart(
  ctx: CanvasRenderingContext2D,
  part: HTMLCanvasElement,
  drawW: number,
  drawH: number,
  pivotNormX: number,
  pivotNormY: number,
  rot: number,
  offsetX = 0,
  offsetY = 0,
  scaleX = 1,
  scaleY = 1
) {
  const px = -drawW * 0.5 + pivotNormX * drawW;
  const py = -drawH + pivotNormY * drawH;
  ctx.save();
  ctx.translate(px + offsetX, py + offsetY);
  if (rot !== 0) ctx.rotate(rot);
  if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
  ctx.drawImage(part, -pivotNormX * drawW, -pivotNormY * drawH, drawW, drawH);
  ctx.restore();
}

function drawFrontBackWahyu(
  ctx: CanvasRenderingContext2D,
  rig: WahyuFrontBackRig,
  isUp: boolean,
  params: WahyuDrawParams,
  phase: number,
  idleBreath: number,
  isBlinking: boolean
) {
  const drawH = WAHYU_TARGET_HEIGHT;
  const drawW = drawH * (rig.width / Math.max(1, rig.height));

  let leftLift = 0;
  let rightLift = 0;
  let leftFwd = 0;
  let rightFwd = 0;
  let leftArmFwd = 0;
  let rightArmFwd = 0;
  let weightShiftX = 0;
  let bodyDropY = 0;
  let torsoSway = idleBreath * 0.005;

  const isSettling = !params.isMoving && Math.abs(Math.sin(phase)) > 0.015;
  const isWalkingActive = params.isMoving || isSettling;

  if (isWalkingActive) {
    const c = Math.cos(phase);
    const s = Math.sin(phase);
    leftLift = Math.pow(Math.max(0, c), 0.75);
    rightLift = Math.pow(Math.max(0, -c), 0.75);
    leftFwd = s;
    rightFwd = -s;
    leftArmFwd = -s;
    rightArmFwd = s;
    weightShiftX = c * 1.05;
    bodyDropY = (1 - Math.abs(c)) * 1.2;
    torsoSway = s * 0.02;
  }

  const leftArmInFront = isUp ? leftArmFwd < 0 : leftArmFwd >= 0;
  const rightArmInFront = isUp ? rightArmFwd < 0 : rightArmFwd >= 0;

  const getArmTransform = (fwd: number, sideSign: number) => {
    if (!isWalkingActive) {
      return {
        rot: sideSign * idleBreath * 0.012,
        offsetX: 0,
        offsetY: -idleBreath * 0.35,
        scaleX: 1,
        scaleY: 1,
      };
    }
    const f = Math.max(0, fwd);
    const b = Math.max(0, -fwd);
    return {
      rot: -sideSign * (f * 0.08 - b * 0.11),
      offsetX: -sideSign * (f * 0.4 + b * 0.7),
      offsetY: -f * 0.45,
      scaleX: 1 + f * 0.02 - b * 0.025,
      scaleY: 1 - f * 0.08 - b * 0.1,
    };
  };

  const lArmTx = getArmTransform(leftArmFwd, -1);
  const rArmTx = getArmTransform(rightArmFwd, 1);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(weightShiftX, bodyDropY);

  const hipAnchorY = -drawH * (1 - rig.hipY);
  const legLenPx = (rig.ankleY - rig.hipY) * drawH;

  ctx.save();
  ctx.translate(0, hipAnchorY);
  ctx.rotate(torsoSway);
  ctx.translate(0, -hipAnchorY);
  if (!leftArmInFront) {
    drawRigPart(
      ctx,
      rig.leftArm,
      drawW,
      drawH,
      rig.leftShoulderX,
      rig.shoulderY,
      lArmTx.rot,
      lArmTx.offsetX,
      lArmTx.offsetY,
      lArmTx.scaleX,
      lArmTx.scaleY
    );
  }
  if (!rightArmInFront) {
    drawRigPart(
      ctx,
      rig.rightArm,
      drawW,
      drawH,
      rig.rightShoulderX,
      rig.shoulderY,
      rArmTx.rot,
      rArmTx.offsetX,
      rArmTx.offsetY,
      rArmTx.scaleX,
      rArmTx.scaleY
    );
  }
  ctx.restore();

  const drawLeg = (
    upperPart: HTMLCanvasElement,
    footPart: HTMLCanvasElement,
    hipX: number,
    lift: number,
    fwd: number,
    sideSign: number
  ) => {
    const legCompress = 1 - lift * 0.13;
    const hipStepRot = sideSign * lift * 0.025;
    const pushDownY = Math.max(0, -fwd) * (1 - lift) * 0.5;
    const exactAnkleDeltaY = legLenPx * (legCompress - 1) + pushDownY;
    const exactAnkleShiftX = -Math.sin(hipStepRot) * legLenPx * legCompress;
    const footScale = 1 + fwd * 0.025;

    drawRigPart(ctx, upperPart, drawW, drawH, hipX, rig.hipY, hipStepRot, 0, pushDownY * 0.35, 1, legCompress);
    drawRigPart(
      ctx,
      footPart,
      drawW,
      drawH,
      hipX,
      rig.ankleY,
      hipStepRot * 0.4,
      exactAnkleShiftX,
      exactAnkleDeltaY,
      footScale,
      1
    );
  };

  const drawLeftFirst = isUp ? leftLift >= rightLift : leftLift <= rightLift;
  if (drawLeftFirst) {
    drawLeg(rig.leftUpperLeg, rig.leftFoot, rig.leftHipX, leftLift, leftFwd, -1);
    drawLeg(rig.rightUpperLeg, rig.rightFoot, rig.rightHipX, rightLift, rightFwd, 1);
  } else {
    drawLeg(rig.rightUpperLeg, rig.rightFoot, rig.rightHipX, rightLift, rightFwd, 1);
    drawLeg(rig.leftUpperLeg, rig.leftFoot, rig.leftHipX, leftLift, leftFwd, -1);
  }

  ctx.save();
  ctx.translate(0, hipAnchorY);
  ctx.rotate(torsoSway);
  ctx.translate(0, -hipAnchorY);

  const idleTorsoY = !params.isMoving ? -idleBreath * 0.35 : 0;
  drawRigPart(ctx, rig.torsoHead, drawW, drawH, 0.5, rig.hipY, 0, 0, idleTorsoY, 1, 1);

  if (!isUp && isBlinking) {
    const eyeY = -drawH + rig.eyeCenterY * drawH + idleTorsoY;
    const lx = -drawW * 0.5 + rig.leftEyeX * drawW;
    const rx = -drawW * 0.5 + rig.rightEyeX * drawW;
    ctx.save();
    ctx.fillStyle = '#C78858';
    ctx.beginPath();
    ctx.ellipse(lx, eyeY, 2.2, 1.4, 0, 0, Math.PI * 2);
    ctx.ellipse(rx, eyeY, 2.2, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3B2314';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(lx - 1.8, eyeY + 0.1);
    ctx.quadraticCurveTo(lx, eyeY + 0.95, lx + 1.8, eyeY + 0.1);
    ctx.moveTo(rx - 1.8, eyeY + 0.1);
    ctx.quadraticCurveTo(rx, eyeY + 0.95, rx + 1.8, eyeY + 0.1);
    ctx.stroke();
    ctx.restore();
  }

  if (leftArmInFront) {
    drawRigPart(
      ctx,
      rig.leftArm,
      drawW,
      drawH,
      rig.leftShoulderX,
      rig.shoulderY,
      lArmTx.rot,
      lArmTx.offsetX,
      lArmTx.offsetY,
      lArmTx.scaleX,
      lArmTx.scaleY
    );
  }
  if (rightArmInFront) {
    drawRigPart(
      ctx,
      rig.rightArm,
      drawW,
      drawH,
      rig.rightShoulderX,
      rig.shoulderY,
      rArmTx.rot,
      rArmTx.offsetX,
      rArmTx.offsetY,
      rArmTx.scaleX,
      rArmTx.scaleY
    );
  }

  ctx.restore();
  ctx.restore();
}

function drawSideSpriteWahyu(
  ctx: CanvasRenderingContext2D,
  rig: WahyuSideRig,
  params: WahyuDrawParams,
  phase: number,
  idleBreath: number,
  isBlinking: boolean
) {
  const drawH = WAHYU_TARGET_HEIGHT;
  const drawW = drawH * (rig.width / Math.max(1, rig.height));
  const dirSign = rig.isRight ? -1 : 1;

  let frontLegRel = 0;
  let backLegRel = 0;
  let frontArmRel = 0;
  let torsoLean = idleBreath * 0.008;
  let bodyBobY = -idleBreath * 0.35;

  const isSettling = !params.isMoving && Math.abs(Math.sin(phase)) > 0.015;
  const isWalkingActive = params.isMoving || isSettling;

  if (isWalkingActive) {
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    frontLegRel = s * 0.25;
    backLegRel = -s * 0.25;
    frontArmRel = -s * 0.24;
    torsoLean = 0.03 + Math.abs(s) * 0.018;
    bodyBobY = -Math.abs(c) * 1.1;
  }

  const legLenPx = (1 - rig.hipY) * drawH;
  const lowestDrop = Math.max(Math.cos(frontLegRel), Math.cos(backLegRel)) * legLenPx;
  const groundFixY = legLenPx - lowestDrop;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(0, groundFixY + bodyBobY);

  // Back leg & front leg scissoring cleanly around upright stance
  if (isWalkingActive) {
    const frontInFront = Math.sin(phase) >= -0.2;
    if (frontInFront) {
      drawRigPart(ctx, rig.backLeg, drawW, drawH, rig.hipX, rig.hipY, dirSign * backLegRel);
      drawRigPart(ctx, rig.frontLeg, drawW, drawH, rig.hipX, rig.hipY, dirSign * frontLegRel);
    } else {
      drawRigPart(ctx, rig.frontLeg, drawW, drawH, rig.hipX, rig.hipY, dirSign * frontLegRel);
      drawRigPart(ctx, rig.backLeg, drawW, drawH, rig.hipX, rig.hipY, dirSign * backLegRel);
    }
  } else {
    drawRigPart(ctx, rig.frontLeg, drawW, drawH, rig.hipX, rig.hipY, 0);
  }

  ctx.save();
  const hipAnchorY = -drawH * (1 - rig.hipY);
  ctx.translate(0, hipAnchorY);
  ctx.rotate(dirSign * torsoLean);
  ctx.translate(0, -hipAnchorY);

  drawRigPart(ctx, rig.torsoHead, drawW, drawH, rig.hipX, rig.hipY, 0);

  if (isBlinking) {
    const ex = -drawW * 0.5 + rig.eyeX * drawW;
    const ey = -drawH + rig.eyeY * drawH;
    ctx.save();
    ctx.fillStyle = '#C78858';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 1.9, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3B2314';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(ex - 1.6, ey + 0.1);
    ctx.quadraticCurveTo(ex, ey + 0.85, ex + 1.6, ey + 0.1);
    ctx.stroke();
    ctx.restore();
  }

  drawRigPart(
    ctx,
    rig.frontArm,
    drawW,
    drawH,
    rig.frontShoulderX,
    rig.frontShoulderY,
    dirSign * frontArmRel,
    0,
    0,
    1,
    1
  );

  ctx.restore();
  ctx.restore();
}

export function drawWahyuCharacter(ctx: CanvasRenderingContext2D, params: WahyuDrawParams): void {
  if (!cachedWahyuRigs && !wahyuLoadingPromise) {
    void preloadWahyuAssets();
  }

  const px = params.x * TILE_SIZE;
  const py = params.y * TILE_SIZE;
  const drawH = WAHYU_TARGET_HEIGHT;

  const phase = params.walkCycle;
  const isSettling = !params.isMoving && Math.abs(Math.sin(phase)) > 0.015;
  const isWalkingActive = params.isMoving || isSettling;
  const stride = isWalkingActive ? Math.sin(phase) : 0;
  const idleBreath = !isWalkingActive ? Math.sin(params.elapsedTime * 2.15) : 0;
  const blinkMod = (params.elapsedTime + 0.9) % 4.1;
  const isBlinking = blinkMod > 3.96;

  const isSide = params.facingDir === 'LEFT' || params.facingDir === 'RIGHT';

  ctx.save();
  ctx.translate(px, py);

  // Ground contact shadow matched 1:1 to Player / Vidia / Nidya
  const shadowY = 1.2;
  const shadowShiftX = isWalkingActive && !isSide ? Math.cos(phase) * 1.1 : 0;
  const strideStretch = isWalkingActive ? Math.abs(stride) * (isSide ? 4.0 : 1.0) : 0;
  const shadowRx = (isSide ? 14.5 : 16.0) + strideStretch;
  const shadowRy = 5.4;
  const shadowGrad = ctx.createRadialGradient(shadowShiftX, shadowY, 2.2, shadowShiftX, shadowY, shadowRx + 2);
  shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.36)');
  shadowGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.16)');
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(shadowShiftX, shadowY, Math.max(8, shadowRx), shadowRy, 0, 0, Math.PI * 2);
  ctx.fill();

  if (cachedWahyuRigs) {
    if (params.facingDir === 'LEFT' && cachedWahyuRigs.left) {
      drawSideSpriteWahyu(ctx, cachedWahyuRigs.left, params, phase, idleBreath, isBlinking);
    } else if (params.facingDir === 'RIGHT' && cachedWahyuRigs.right) {
      drawSideSpriteWahyu(ctx, cachedWahyuRigs.right, params, phase, idleBreath, isBlinking);
    } else if (params.facingDir === 'UP' && cachedWahyuRigs.up) {
      drawFrontBackWahyu(ctx, cachedWahyuRigs.up, true, params, phase, idleBreath, false);
    } else {
      drawFrontBackWahyu(ctx, cachedWahyuRigs.down, false, params, phase, idleBreath, isBlinking);
    }
  } else {
    // 96px-proportional fallback silhouette matching Pak Wahyu's caping, sky-blue shirt, & navy pants
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.moveTo(-19, -76);
    ctx.lineTo(0, -94);
    ctx.lineTo(19, -76);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#B7D4E7';
    ctx.beginPath();
    ctx.roundRect(-11, -64, 22, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#25354C';
    ctx.beginPath();
    ctx.roundRect(-9, -40, 8, 36, 3);
    ctx.roundRect(1, -40, 8, 36, 3);
    ctx.fill();
  }

  // Readable name label cleanly above Pak Wahyu's 96px caping crown
  const labelOffset = params.isMoving ? -Math.abs(Math.cos(phase)) * 1.0 : -idleBreath * 0.35;
  ctx.save();
  ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const labelY = -drawH - 6 + labelOffset;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(12, 10, 9, 0.86)';
  ctx.strokeText('Pak Wahyu', 0, labelY);
  ctx.fillStyle = '#BAE6FD';
  ctx.fillText('Pak Wahyu', 0, labelY);
  ctx.restore();

  ctx.restore();
}
