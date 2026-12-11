import { CROPS, DAYS_PER_SEASON } from '../data/cropsAndItems';
import { PlotState, SceneId, Season, WorldObject } from '../types/game';
import { DynamicCollider, NPC_COLLISION_RADIUS, canStandAtStatic, stepNpcTowardTarget } from './collision';
import { RUMAH_PAK_WANDI_LAYOUT, TILE_SIZE } from './maps';
import { findNearestWalkableTile, Waypoint } from './pathfinding';
import type { FacingDir } from './renderer';

export const PAK_WANDI_SPRITE_URL = '/assets/aistudio/pak_wandi_15e056a1.png';
const PAK_WANDI_TARGET_HEIGHT = TILE_SIZE * 2; // 96px standard character scale

export const PAK_WANDI_TIME_OUT_START = 360; // 06:00 — keluar merawat kebun Area 2A
export const PAK_WANDI_TIME_INDOORS = 1020;  // 17:00 — masuk istirahat di dalam rumah

export type PakWandiPhaseKind = 'FARM_WORK' | 'INDOORS';

export interface PakWandiDrawParams {
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  elapsedTime: number;
}

export interface PakWandiRuntimeState {
  visible: boolean;
  scene: SceneId;
  phase: PakWandiPhaseKind;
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

export interface PakWandiStockItem {
  itemId: string;
  name: string;
  readyNow: boolean;
  stockMax: number;
  unitPrice: number;
  note: string;
}

export interface PakWandiEstateCycleInfo {
  season: Season;
  dayInSeason: number;
  coffee: {
    stage: 'PERENNIAL_GROWING' | 'BUDDING_LABUH' | 'RIPE_HARVEST';
    isHarvestSeason: boolean;
    isHarvestDay: boolean;
    daysUntilNextHarvest: number;
    statusLabel: string;
    stockAvailable: number;
    unitPrice: number;
  };
  leftField: {
    mode: 'TEMBAKAU' | 'SEASONAL_ROTATION';
    primaryCropId: string;
    primaryCropName: string;
    rowCropIds: [string, string, string];
    rowCropNames: [string, string, string];
    growthDay: number;
    cycleLengthDays: number;
    isHarvestDay: boolean;
    isStallStockOpen: boolean;
    daysUntilNextHarvest: number;
    statusLabel: string;
    stockItems: PakWandiStockItem[];
  };
}

interface PakWandiWaypoint {
  x: number;
  y: number;
  face: FacingDir;
  pauseSec: number;
}

const YARD_DOOR_POS = {
  x: RUMAH_PAK_WANDI_LAYOUT.talkPos.x,
  y: RUMAH_PAK_WANDI_LAYOUT.talkPos.y,
};

// Obstacle-free patrol waypoints along Pak Wandi's front terrace & twin 6x6 plots in Area 2A (FOREST)
const PAK_WANDI_FARM_WAYPOINTS: PakWandiWaypoint[] = [
  { x: 20.0, y: 39.8, face: 'DOWN', pauseSec: 2.6 },
  { x: 14.8, y: 39.6, face: 'LEFT', pauseSec: 3.4 },
  { x: 14.8, y: 36.2, face: 'LEFT', pauseSec: 3.8 },
  { x: 12.2, y: 41.6, face: 'UP', pauseSec: 3.5 },
  { x: 14.8, y: 33.2, face: 'DOWN', pauseSec: 2.2 },
  { x: 24.8, y: 33.2, face: 'DOWN', pauseSec: 2.0 },
  { x: 24.8, y: 36.2, face: 'RIGHT', pauseSec: 4.0 },
  { x: 27.8, y: 41.6, face: 'UP', pauseSec: 3.6 },
  { x: 24.8, y: 39.6, face: 'RIGHT', pauseSec: 3.0 },
];

// ============================================================================
// SEASONAL COFFEE, TOBACCO & WET-SEASON ROTATION CYCLE ENGINE
// ============================================================================

export function getPakWandiEstateCycleInfo(
  season: Season,
  dayInSeason: number
): PakWandiEstateCycleInfo {
  const safeDay = Math.max(1, Math.min(DAYS_PER_SEASON, Math.floor(dayInSeason)));

  // 1. RIGHT 6x6: Kopi Arabika — perennial evergreen tree all year, harvested every 2 days during LABUH
  const isCoffeeSeason = season === 'LABUH';
  const isCoffeeHarvestDay = isCoffeeSeason && safeDay % 2 === 1;
  let daysUntilNextCoffee = 0;
  if (isCoffeeSeason) {
    daysUntilNextCoffee = isCoffeeHarvestDay ? 0 : 1;
  } else if (season === 'MARENG') {
    daysUntilNextCoffee = DAYS_PER_SEASON - safeDay + 1 + DAYS_PER_SEASON;
  } else if (season === 'KEMARAU') {
    daysUntilNextCoffee = DAYS_PER_SEASON - safeDay + 1;
  } else {
    // PENGHUJAN -> MARENG -> KEMARAU -> LABUH
    daysUntilNextCoffee = DAYS_PER_SEASON - safeDay + 1 + DAYS_PER_SEASON * 2;
  }

  const coffeeStage: PakWandiEstateCycleInfo['coffee']['stage'] = !isCoffeeSeason
    ? 'PERENNIAL_GROWING'
    : isCoffeeHarvestDay
      ? 'RIPE_HARVEST'
      : 'BUDDING_LABUH';

  const coffeeStatusLabel = isCoffeeHarvestDay
    ? 'Panen Ceri Kopi Merah Hari Ini (Setiap 2 Hari Selama Labuh)'
    : isCoffeeSeason
      ? 'Ceri Kopi Memerah · Siap Petik Besok (1 Hari Lagi)'
      : `Pohon Kopi Abadi Terus Tumbuh · Panen Berikutnya di Musim Labuh (${daysUntilNextCoffee} hari lagi)`;

  // 2. LEFT 6x6: Tembakau Lokal in MARENG/KEMARAU (12 days single harvest), Village Seasonal Rotation in LABUH/PENGHUJAN
  if (season === 'MARENG' || season === 'KEMARAU') {
    const cycleLen = 12;
    let growthDay = safeDay;
    if (safeDay <= 12) {
      growthDay = safeDay;
    } else if (safeDay <= 24) {
      growthDay = safeDay - 12;
    } else {
      growthDay = safeDay - 24;
    }

    const isFieldHarvestDay = safeDay === 12 || safeDay === 24;
    // Keep freshly cured leaves available at Pakde's stall on harvest day and the following day
    const isStallStockOpen = safeDay === 12 || safeDay === 13 || safeDay === 24 || safeDay === 25;

    let daysUntilTobaccoHarvest = 0;
    if (safeDay < 12) {
      daysUntilTobaccoHarvest = 12 - safeDay;
    } else if (safeDay === 12) {
      daysUntilTobaccoHarvest = 0;
    } else if (safeDay < 24) {
      daysUntilTobaccoHarvest = 24 - safeDay;
    } else if (safeDay === 24) {
      daysUntilTobaccoHarvest = 0;
    } else {
      // Day 25..28
      daysUntilTobaccoHarvest =
        season === 'MARENG' ? DAYS_PER_SEASON - safeDay + 12 : DAYS_PER_SEASON - safeDay + 1;
    }

    const tobaccoStatusLabel = isFieldHarvestDay
      ? `Panen Sekali Petik Tembakau Lokal Hari Ke-12!`
      : safeDay > 24
        ? `Daun Muda Gelombang Akhir (Hari ${growthDay}/12) · Menjelang Rotasi Musim`
        : `Tumbuh Hari ke-${growthDay} dari 12 Hari (${daysUntilTobaccoHarvest} hari menuju panen)`;

    return {
      season,
      dayInSeason: safeDay,
      coffee: {
        stage: coffeeStage,
        isHarvestSeason: isCoffeeSeason,
        isHarvestDay: isCoffeeHarvestDay,
        daysUntilNextHarvest: daysUntilNextCoffee,
        statusLabel: coffeeStatusLabel,
        stockAvailable: isCoffeeHarvestDay ? 18 : 0,
        unitPrice: 185,
      },
      leftField: {
        mode: 'TEMBAKAU',
        primaryCropId: 'tembakau_lokal',
        primaryCropName: 'Tembakau Lokal',
        rowCropIds: ['tembakau_lokal', 'tembakau_lokal', 'tembakau_lokal'],
        rowCropNames: ['Tembakau Lokal', 'Tembakau Lokal', 'Tembakau Lokal'],
        growthDay,
        cycleLengthDays: cycleLen,
        isHarvestDay: isFieldHarvestDay,
        isStallStockOpen,
        daysUntilNextHarvest: daysUntilTobaccoHarvest,
        statusLabel: tobaccoStatusLabel,
        stockItems: [
          {
            itemId: 'panen_tembakau_lokal',
            name: 'Daun Tembakau Lokal',
            readyNow: isStallStockOpen,
            stockMax: isStallStockOpen ? 16 : 0,
            unitPrice: 340,
            note: isStallStockOpen
              ? 'Daun lebar matang hari ke-12 baru saja dipetik Pakde!'
              : `Tunggu matang 12 hari (${daysUntilTobaccoHarvest} hari lagi)`,
          },
        ],
      },
    };
  }

  // LABUH or PENGHUJAN: Left 6x6 rotates to village seasonal crops just like other farmers
  const rowCropIds: [string, string, string] =
    season === 'LABUH'
      ? ['kacang_tanah', 'tomat_lokal', 'terong_ungu']
      : ['padi_sawah', 'kangkung', 'talas'];
  const rowCropNames: [string, string, string] = [
    CROPS[rowCropIds[0]].name,
    CROPS[rowCropIds[1]].name,
    CROPS[rowCropIds[2]].name,
  ];

  const stockItems: PakWandiStockItem[] = rowCropIds.map((cropId) => {
    const crop = CROPS[cropId];
    const gDays = crop.growthDays;
    let readyNow = false;
    if (crop.regrowDays) {
      readyNow = safeDay >= gDays && (safeDay - gDays) % crop.regrowDays === 0;
    } else {
      readyNow = safeDay % gDays === 0;
    }
    const wholesalePrice = Math.max(15, Math.round(crop.sellPrice * 0.8));
    return {
      itemId: crop.harvestId,
      name: crop.name,
      readyNow,
      stockMax: readyNow ? 12 : 0,
      unitPrice: wholesalePrice,
      note: readyNow
        ? `Panen segar musim ${season === 'LABUH' ? 'Labuh' : 'Penghujan'} hari ini`
        : `Sedang tumbuh (${((safeDay - 1) % gDays) + 1}/${gDays} hari)`,
    };
  });

  const anyReady = stockItems.some((s) => s.readyNow);

  return {
    season,
    dayInSeason: safeDay,
    coffee: {
      stage: coffeeStage,
      isHarvestSeason: isCoffeeSeason,
      isHarvestDay: isCoffeeHarvestDay,
      daysUntilNextHarvest: daysUntilNextCoffee,
      statusLabel: coffeeStatusLabel,
      stockAvailable: isCoffeeHarvestDay ? 18 : 0,
      unitPrice: 185,
    },
    leftField: {
      mode: 'SEASONAL_ROTATION',
      primaryCropId: rowCropIds[0],
      primaryCropName: rowCropNames.join(', '),
      rowCropIds,
      rowCropNames,
      growthDay: safeDay,
      cycleLengthDays: 4,
      isHarvestDay: anyReady,
      isStallStockOpen: anyReady,
      daysUntilNextHarvest: anyReady ? 0 : 1,
      statusLabel:
        season === 'LABUH'
          ? 'Rotasi Musim Labuh: Kacang Tanah, Tomat Lokal & Terong Ungu'
          : 'Rotasi Musim Penghujan: Padi Sawah, Kangkung & Talas',
      stockItems,
    },
  };
}

export function buildArea2APakWandiPlots(season: Season, dayInSeason: number): PlotState[] {
  const cycle = getPakWandiEstateCycleInfo(season, dayInSeason);
  const plots: PlotState[] = [];

  // Left 6x6 (tx: 8..13, ty: 35..40)
  const left = RUMAH_PAK_WANDI_LAYOUT.leftPlot;
  for (let ty = left.ty1; ty <= left.ty2; ty++) {
    const bandIdx = Math.min(2, Math.floor((ty - left.ty1) / 2)) as 0 | 1 | 2;
    const cropId = cycle.leftField.rowCropIds[bandIdx];
    let growthProgress = 1;
    let readyToHarvest = false;

    if (cycle.leftField.mode === 'TEMBAKAU') {
      const gDay = cycle.leftField.growthDay;
      if (cycle.leftField.isHarvestDay) {
        growthProgress = 12;
        readyToHarvest = true;
      } else if (gDay <= 1) {
        growthProgress = 0;
      } else if (gDay <= 4) {
        growthProgress = 2;
      } else {
        growthProgress = Math.min(11, gDay);
      }
    } else {
      const crop = CROPS[cropId];
      const gDays = crop.growthDays;
      const itemStock = cycle.leftField.stockItems[bandIdx];
      readyToHarvest = Boolean(itemStock?.readyNow);
      if (readyToHarvest) {
        growthProgress = gDays;
      } else {
        const mod = (cycle.dayInSeason - 1) % gDays;
        growthProgress = Math.max(0, mod);
      }
    }

    for (let tx = left.tx1; tx <= left.tx2; tx++) {
      plots.push({
        key: `AREA_2A_WANDI:${tx}:${ty}`,
        scene: 'FARM',
        tx,
        ty,
        tilled: true,
        watered: true,
        fertilized: false,
        dryDays: 0,
        cropId,
        growthProgress,
        readyToHarvest,
        wilted: false,
      });
    }
  }

  // Right 6x6 (tx: 26..31, ty: 35..40) — Kopi Arabika perennial all year
  const right = RUMAH_PAK_WANDI_LAYOUT.rightPlot;
  const coffeeProgress =
    cycle.coffee.stage === 'RIPE_HARVEST'
      ? 12
      : cycle.coffee.stage === 'BUDDING_LABUH'
        ? 9
        : 6;
  const coffeeReady = cycle.coffee.stage === 'RIPE_HARVEST';

  for (let ty = right.ty1; ty <= right.ty2; ty++) {
    for (let tx = right.tx1; tx <= right.tx2; tx++) {
      plots.push({
        key: `AREA_2A_WANDI:${tx}:${ty}`,
        scene: 'FARM',
        tx,
        ty,
        tilled: true,
        watered: true,
        fertilized: false,
        dryDays: 0,
        cropId: 'kopi_arabika',
        growthProgress: coffeeProgress,
        readyToHarvest: coffeeReady,
        wilted: false,
      });
    }
  }

  return plots;
}

// ============================================================================
// DAILY SCHEDULE & PATROL CONTROLLER (06:00–17:00 FARM_WORK, 17:00–06:00 INDOORS)
// ============================================================================

export function createInitialPakWandiRuntime(): PakWandiRuntimeState {
  return {
    visible: true,
    scene: 'FOREST',
    phase: 'FARM_WORK',
    x: YARD_DOOR_POS.x,
    y: YARD_DOOR_POS.y,
    facingDir: 'DOWN',
    isMoving: false,
    walkCycle: 0,
    patrolIdx: 1,
    pauseTimer: 2.0,
    path: [],
    lastMinute: -1,
    blockedTimer: 0,
    repathCooldown: 0,
  };
}

export function getPakWandiPhaseForTime(timeMinutes: number): PakWandiPhaseKind {
  if (timeMinutes >= PAK_WANDI_TIME_OUT_START && timeMinutes < PAK_WANDI_TIME_INDOORS) {
    return 'FARM_WORK';
  }
  return 'INDOORS';
}

export function getPakWandiDialogueInfo(
  playerName: string,
  farmName: string,
  timeMinutes: number,
  season: Season,
  dayInSeason: number
): {
  locationLabel: string;
  statusHeadline: string;
  greeting: string;
} {
  const name = playerName.trim() || 'Nak';
  const farm = farmName.trim() || 'Kebun Kita';
  const phase = getPakWandiPhaseForTime(timeMinutes);
  const cycle = getPakWandiEstateCycleInfo(season, dayInSeason);

  if (phase === 'INDOORS') {
    return {
      locationLabel: 'Area 2A · Di Dalam Rumah Hijau (17.00 – 06.00)',
      statusHeadline: 'Beristirahat & Menyangrai Panen (17.00 – 06.00)',
      greeting:
        timeMinutes >= PAK_WANDI_TIME_INDOORS
          ? `Sore menjelang malam begini masih mampir ke seberang jembatan, ${name}? Pakde sudah masuk rumah menyangrai biji kopi arabika dan merapikan catatan kebun. Masuklah dulu!`
          : `Masih subuh begini sudah menyeberang sungai, ${name}? Sebentar lagi pukul 06.00 Pakde turun ke kebun untuk mengecek daun di kiri dan pohon kopi di kanan rumah.`,
    };
  }

  if (cycle.coffee.isHarvestDay && cycle.leftField.isStallStockOpen) {
    return {
      locationLabel: 'Area 2A · Kebun Kopi & Tembakau/Sayur Selatan Sungai',
      statusHeadline: 'Panen Raya Kopi Arabika & Lahan Kiri (06.00 – 17.00)',
      greeting: `Pas sekali datangnya, ${name}! Hari ini buah ceri Kopi Arabika di kanan rumah sedang merah matang siap petik 2 hari sekali, dan lahan kiri Pakde juga panen. Mau borong buat dibawa ke ${farm} atau dijual ke Vidia?`,
    };
  }

  if (cycle.coffee.isHarvestDay) {
    return {
      locationLabel: 'Area 2A · Kebun Kopi Arabika (Sisi Kanan Rumah)',
      statusHeadline: 'Panen Kopi Arabika Musim Labuh (2 Hari Sekali)',
      greeting: `Selamat pagi–sore, ${name}! Musim Labuh memang paling membahagiakan Pakde—tiap 2 hari sekali ceri merah Kopi Arabika di kebun kanan siap petik. Lahan kiri sementara Pakde tanami sayur musiman seperti petani lain.`,
    };
  }

  if (cycle.leftField.mode === 'TEMBAKAU' && cycle.leftField.isStallStockOpen) {
    return {
      locationLabel: 'Area 2A · Kebun Tembakau Lokal (Sisi Kiri Rumah)',
      statusHeadline: 'Panen 12 Hari Tembakau Lokal',
      greeting: `Halo ${name}! Panen 12 hari Tembakau Lokal di lahan kiri baru saja tiba. Pohon kopi di kanan terus tumbuh rimbun menunggu musim Labuh. Silakan cek hasil panen daun pilihan di kios Pakde!`,
    };
  }

  return {
    locationLabel: 'Area 2A · Pelataran Kebun Kopi & Tembakau',
    statusHeadline: 'Merawat Kebun 6×6 Kanan & Kiri (06.00 – 17.00)',
    greeting:
      season === 'MARENG' || season === 'KEMARAU'
        ? `Pagi–siang yang hangat, ${name}! Pakde lagi sibuk menyiangi Tembakau Lokal di kiri (panen sekali di hari ke-12) sambil merawat pohon Kopi Arabika di kanan agar subur sepanjang tahun. Bagaimana kabar ${farm}?`
        : `Hujan dan gerimis musim basah menyegarkan kebun, ${name}! Pohon Kopi Arabika di kanan tetap tumbuh abadi, sedangkan lahan kiri Pakde tanami tanaman musiman seperti petani desa lainnya.`,
  };
}

function clampWalkable(scene: SceneId, x: number, y: number, worldObjects: WorldObject[]): { x: number; y: number } {
  if (canStandAtStatic(scene, x, y, worldObjects, NPC_COLLISION_RADIUS)) {
    return { x, y };
  }
  const safe = findNearestWalkableTile(scene, x, y, worldObjects, 3, true);
  return safe ? { x: safe.tx + 0.5, y: safe.ty + 0.5 } : { x, y };
}

export function syncPakWandiRuntimeToTime(
  pw: PakWandiRuntimeState,
  timeMinutes: number,
  worldObjects: WorldObject[]
): void {
  const phase = getPakWandiPhaseForTime(timeMinutes);
  pw.phase = phase;
  pw.lastMinute = timeMinutes;
  pw.path = [];
  pw.isMoving = false;
  pw.blockedTimer = 0;

  if (phase === 'INDOORS') {
    pw.visible = false;
    pw.scene = 'FOREST';
    pw.x = YARD_DOOR_POS.x;
    pw.y = YARD_DOOR_POS.y;
    pw.facingDir = 'UP';
    return;
  }

  pw.visible = true;
  pw.scene = 'FOREST';
  const span = Math.max(1, PAK_WANDI_TIME_INDOORS - PAK_WANDI_TIME_OUT_START);
  const progress = Math.max(0, Math.min(0.999, (timeMinutes - PAK_WANDI_TIME_OUT_START) / span));
  const idx = Math.floor(progress * PAK_WANDI_FARM_WAYPOINTS.length) % PAK_WANDI_FARM_WAYPOINTS.length;
  const wp = PAK_WANDI_FARM_WAYPOINTS[idx];
  const safe = clampWalkable('FOREST', wp.x, wp.y, worldObjects);
  pw.x = safe.x;
  pw.y = safe.y;
  pw.facingDir = wp.face;
  pw.patrolIdx = (idx + 1) % PAK_WANDI_FARM_WAYPOINTS.length;
  pw.pauseTimer = 1.8;
}

export function stepPakWandiRuntime(
  pw: PakWandiRuntimeState,
  timeMinutes: number,
  worldDt: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[],
  freezeForTalk: boolean
): void {
  const nextPhase = getPakWandiPhaseForTime(timeMinutes);

  if (nextPhase === 'INDOORS') {
    pw.phase = 'INDOORS';
    pw.visible = false;
    pw.isMoving = false;
    pw.path = [];
    pw.lastMinute = timeMinutes;
    return;
  }

  pw.visible = true;
  pw.phase = 'FARM_WORK';
  pw.scene = 'FOREST';

  if (freezeForTalk) {
    pw.isMoving = false;
    pw.lastMinute = timeMinutes;
    return;
  }

  const largeJump = pw.lastMinute >= 0 && Math.abs(timeMinutes - pw.lastMinute) > 15;
  if (largeJump) {
    syncPakWandiRuntimeToTime(pw, timeMinutes, worldObjects);
    return;
  }
  pw.lastMinute = timeMinutes;

  if (pw.pauseTimer > 0) {
    pw.pauseTimer = Math.max(0, pw.pauseTimer - worldDt);
    pw.isMoving = false;
    if (pw.pauseTimer <= 0) {
      pw.patrolIdx = (pw.patrolIdx + 1) % PAK_WANDI_FARM_WAYPOINTS.length;
      pw.path = [];
    }
    return;
  }

  const wp = PAK_WANDI_FARM_WAYPOINTS[pw.patrolIdx % PAK_WANDI_FARM_WAYPOINTS.length];
  const arrived = stepNpcTowardTarget(
    'FOREST',
    'pak_wandi',
    pw,
    { x: wp.x, y: wp.y },
    1.55,
    worldDt,
    worldObjects,
    colliders,
    {
      arriveDist: 0.24,
      radius: NPC_COLLISION_RADIUS,
      walkCycleFactor: 6.2,
    }
  );
  if (arrived) {
    pw.facingDir = wp.face;
    pw.isMoving = false;
    pw.path = [];
    pw.pauseTimer = wp.pauseSec;
  }
}

// ============================================================================
// 4-DIRECTION SPRITE RIG SLICER (4-COLUMN SHEET WITH WHITE-STRIPPED BACKDROP)
// ============================================================================

interface PakWandiRigBundle {
  down: HTMLCanvasElement;
  left: HTMLCanvasElement;
  up: HTMLCanvasElement;
  right: HTMLCanvasElement;
}

let cachedPakWandiRig: PakWandiRigBundle | null = null;
let cachedPakWandiPortraitDataUrl: string | null = null;
let pakWandiLoadingPromise: Promise<void> | null = null;

function stripExteriorWhiteBackdrop(canvas: HTMLCanvasElement): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx || w < 2 || h < 2) return;

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  const isBg = (pIdx: number): boolean => {
    const a = d[pIdx + 3];
    if (a <= 20) return true;
    const r = d[pIdx];
    const g = d[pIdx + 1];
    const b = d[pIdx + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    return minC >= 224 && maxC - minC <= 24;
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

  // Also clear small enclosed white gaps (e.g., between torso/arms or between ankles)
  for (let i = 0; i < w * h; i++) {
    if (visited[i]) continue;
    const p = i * 4;
    if (d[p + 3] > 20) {
      const r = d[p];
      const g = d[p + 1];
      const b = d[p + 2];
      if (r >= 246 && g >= 246 && b >= 246) {
        d[p + 3] = 0;
      }
    }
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
  stripExteriorWhiteBackdrop(temp);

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

export function getCachedPakWandiPortraitUrl(): string | null {
  return cachedPakWandiPortraitDataUrl;
}

export function preloadPakWandiAssets(): Promise<void> {
  if (cachedPakWandiRig) return Promise.resolve();
  if (pakWandiLoadingPromise) return pakWandiLoadingPromise;

  pakWandiLoadingPromise = new Promise<void>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const poses = extractFourColumnTurnaroundPoses(img);
        if (poses.length >= 4) {
          // [0] Front (DOWN), [1] Left Profile (LEFT), [2] Back (UP), [3] Right Profile (RIGHT)
          cachedPakWandiRig = {
            down: poses[0],
            left: poses[1],
            up: poses[2],
            right: poses[3],
          };
          try {
            cachedPakWandiPortraitDataUrl = poses[0].toDataURL('image/png');
          } catch {
            // Canvas security taint guard fallback
          }
        }
      } catch {
        // Fallback gracefully to SVG silhouette/portrait
      }
      resolve();
    };
    img.onerror = () => resolve();
    img.src = PAK_WANDI_SPRITE_URL;
  });

  return pakWandiLoadingPromise;
}

export function drawPakWandiCharacter(ctx: CanvasRenderingContext2D, params: PakWandiDrawParams): void {
  const px = params.x * TILE_SIZE;
  const py = params.y * TILE_SIZE;
  const facingDir = params.facingDir ?? 'DOWN';
  const isMoving = Boolean(params.isMoving);
  const walkCycle = params.walkCycle ?? 0;
  const elapsedTime = params.elapsedTime ?? 0;

  if (!cachedPakWandiRig) {
    void preloadPakWandiAssets();
  }

  const isSettling = !isMoving && Math.abs(Math.sin(walkCycle)) > 0.015;
  const isWalkingActive = isMoving || isSettling;

  // Dynamic ground contact shadow
  ctx.save();
  const contactPhase = isWalkingActive ? Math.abs(Math.cos(walkCycle)) : 0;
  const isSide = facingDir === 'LEFT' || facingDir === 'RIGHT';
  const shadowStretch = isWalkingActive ? Math.abs(Math.sin(walkCycle)) * (isSide ? 2.8 : 1.2) : 0;
  const shadowWidth = (isSide ? 13.5 : 15.0) + shadowStretch;
  const shadowHeight = 5.6 * (1 - (isWalkingActive ? Math.abs(Math.sin(walkCycle)) * 0.16 : 0));
  const shadowOpacity = 0.30 + contactPhase * 0.08;
  ctx.fillStyle = `rgba(0,0,0,${shadowOpacity.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(px, py + 2, shadowWidth, shadowHeight, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (cachedPakWandiRig) {
    let spriteCanvas: HTMLCanvasElement = cachedPakWandiRig.down;
    if (facingDir === 'UP') {
      spriteCanvas = cachedPakWandiRig.up;
    } else if (facingDir === 'LEFT') {
      spriteCanvas = cachedPakWandiRig.left;
    } else if (facingDir === 'RIGHT') {
      spriteCanvas = cachedPakWandiRig.right;
    }

    const drawH = PAK_WANDI_TARGET_HEIGHT;
    const drawW = (spriteCanvas.width / Math.max(1, spriteCanvas.height)) * drawH;
    const walkBounce = isWalkingActive
      ? -Math.abs(Math.sin(walkCycle)) * 2.8
      : Math.sin(elapsedTime * 1.9) * 0.45;
    const sway = isWalkingActive
      ? Math.sin(walkCycle) * 0.038
      : Math.sin(elapsedTime * 1.5) * 0.006;
    const forwardLean = isWalkingActive
      ? (facingDir === 'LEFT' ? -0.045 : facingDir === 'RIGHT' ? 0.045 : facingDir === 'UP' ? -0.02 : 0.02)
      : 0;

    const squash = isWalkingActive ? (Math.abs(Math.cos(walkCycle)) - 0.5) * 0.03 : 0;
    const scaleX = 1 + squash;
    const scaleY = 1 - squash;

    ctx.save();
    ctx.translate(px, py + 2 + walkBounce);
    ctx.rotate(sway + forwardLean);
    ctx.scale(scaleX, scaleY);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.drawImage(spriteCanvas, -drawW * 0.5, -drawH, drawW, drawH);

    // Subtle natural eye blink on front pose
    if (facingDir === 'DOWN') {
      const blinkWindow = (elapsedTime + 1.4) % 4.9;
      if (blinkWindow > 4.74) {
        const ey = -drawH + drawH * 0.142;
        const lx = -drawW * 0.5 + drawW * 0.425;
        const rx = -drawW * 0.5 + drawW * 0.575;
        ctx.fillStyle = '#D99E70';
        ctx.fillRect(lx - 2.3, ey - 1.0, 4.6, 2.0);
        ctx.fillRect(rx - 2.3, ey - 1.0, 4.6, 2.0);
        ctx.fillStyle = '#292524';
        ctx.fillRect(lx - 2.0, ey + 0.1, 4.0, 1.0);
        ctx.fillRect(rx - 2.0, ey + 0.1, 4.0, 1.0);
      }
    }

    ctx.restore();
  } else {
    // Clean caping farmer fallback while image finishes decoding
    ctx.save();
    ctx.fillStyle = '#E5D38E';
    ctx.beginPath();
    ctx.moveTo(px - 16, py - 62);
    ctx.lineTo(px, py - 74);
    ctx.lineTo(px + 16, py - 62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8EA66B';
    ctx.fillRect(px - 10, py - 58, 20, 26);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(px - 8, py - 32, 16, 30);
    ctx.restore();
  }

  // Crisp floating nameplate with emerald farmer dot
  ctx.save();
  ctx.font = 'bold 10px sans-serif';
  const label = 'Pak Wandi';
  const lw = ctx.measureText(label).width;
  const lx = px - lw / 2 - 7;
  const ly = py - 98;
  ctx.fillStyle = 'rgba(24, 24, 27, 0.86)';
  ctx.beginPath();
  ctx.roundRect(lx, ly, lw + 14, 18, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.65)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.arc(lx + 6, ly + 9, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F5F5F4';
  ctx.fillText(label, lx + 12, ly + 13);
  ctx.restore();
}
