import { DynamicCollider, stepNpcTowardTarget } from './collision';
import { findNearestWalkableTile, Waypoint } from './pathfinding';
import { TILE_SIZE } from './maps';
import type { FacingDir } from './renderer';
import { SceneId, WorldObject } from '../types/game';

export const TETEH_TINA_SPRITE_URL = '/assets/aistudio/teteh_tina_5b90190f.png';
export const TETEH_TINA_SHEET_URL = '/assets/aistudio/teteh_tina3_d386e87c.png';
export const TETEH_TINA_TARGET_HEIGHT = TILE_SIZE * 2; // 96px — exact match with Player & all village NPCs

export const TETEH_TINA_START_MIN = 720; // 12:00 — mulai berjalan-jalan survei di kiri & bawah Alun-Alun
export const TETEH_TINA_DEPART_MIN = 1132; // 18:52 — bersiap pulang sebelum malam
export const TETEH_TINA_END_MIN = 1140; // 19:00 — pulang beristirahat hingga esok siang

export type TetehTinaPhaseKind =
  | 'OFF_DUTY'
  | 'LEFT_SURVEY'
  | 'BOTTOM_SURVEY'
  | 'HEADING_HOME';

export interface TetehTinaDrawParams {
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  elapsedTime: number;
}

export interface TetehTinaRuntimeState {
  visible: boolean;
  scene: SceneId;
  phase: TetehTinaPhaseKind;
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

interface SurveyWaypoint {
  x: number;
  y: number;
  face: FacingDir;
  pauseSec: number;
  spotLabel: string;
  zoneGroup: 'LEFT_SURVEY' | 'BOTTOM_SURVEY';
}

const TETEH_PATROL_WAYPOINTS: SurveyWaypoint[] = [
  {
    x: 20.5,
    y: 15.5,
    face: 'RIGHT',
    pauseSec: 2.2,
    spotLabel: 'Sisi Kiri Alun-Alun · Dekat Jalur Masuk Barat',
    zoneGroup: 'LEFT_SURVEY',
  },
  {
    x: 16.5,
    y: 15.5,
    face: 'LEFT',
    pauseSec: 1.9,
    spotLabel: 'Persimpangan Barat Alun-Alun',
    zoneGroup: 'LEFT_SURVEY',
  },
  {
    x: 12.5,
    y: 18.5,
    face: 'DOWN',
    pauseSec: 2.4,
    spotLabel: 'Lahan Kiri Alun-Alun · Sudut Teduh',
    zoneGroup: 'LEFT_SURVEY',
  },
  {
    x: 16.5,
    y: 22.5,
    face: 'RIGHT',
    pauseSec: 2.0,
    spotLabel: 'Pojok Kiri Bawah Alun-Alun',
    zoneGroup: 'LEFT_SURVEY',
  },
  {
    x: 22.5,
    y: 25.5,
    face: 'UP',
    pauseSec: 2.5,
    spotLabel: 'Pelataran Bawah Alun-Alun (Sisi Barat)',
    zoneGroup: 'BOTTOM_SURVEY',
  },
  {
    x: 27.5,
    y: 25.5,
    face: 'UP',
    pauseSec: 2.6,
    spotLabel: 'Pelataran Bawah Alun-Alun (Sisi Tengah)',
    zoneGroup: 'BOTTOM_SURVEY',
  },
  {
    x: 32.5,
    y: 25.5,
    face: 'LEFT',
    pauseSec: 2.3,
    spotLabel: 'Pelataran Bawah Alun-Alun (Sisi Timur)',
    zoneGroup: 'BOTTOM_SURVEY',
  },
  {
    x: 30.5,
    y: 31.5,
    face: 'LEFT',
    pauseSec: 2.5,
    spotLabel: 'Lahan Bawah Alun-Alun · Calon Tapak Kafe',
    zoneGroup: 'BOTTOM_SURVEY',
  },
  {
    x: 22.5,
    y: 31.5,
    face: 'UP',
    pauseSec: 2.4,
    spotLabel: 'Taman Selatan Bawah Alun-Alun',
    zoneGroup: 'BOTTOM_SURVEY',
  },
  {
    x: 15.0,
    y: 30.5,
    face: 'DOWN',
    pauseSec: 2.0,
    spotLabel: 'Jalur Selatan Alun-Alun Arah Kebun Kita',
    zoneGroup: 'BOTTOM_SURVEY',
  },
  {
    x: 16.5,
    y: 22.5,
    face: 'UP',
    pauseSec: 1.6,
    spotLabel: 'Penghubung Kiri & Bawah Alun-Alun',
    zoneGroup: 'LEFT_SURVEY',
  },
];

const HOME_EXIT_POINT = { x: 4.5, y: 13.0 };

export function createInitialTetehTinaRuntime(): TetehTinaRuntimeState {
  const first = TETEH_PATROL_WAYPOINTS[0];
  return {
    visible: false,
    scene: 'AREA_1A',
    phase: 'OFF_DUTY',
    x: first.x,
    y: first.y,
    facingDir: first.face,
    isMoving: false,
    walkCycle: 0,
    patrolIdx: 1,
    pauseTimer: 0,
    path: [],
    lastMinute: -1,
    blockedTimer: 0,
    repathCooldown: 0,
  };
}

export function syncTetehTinaRuntimeToTime(
  tr: TetehTinaRuntimeState,
  timeMinutes: number,
  worldObjects: WorldObject[]
): void {
  tr.path = [];
  tr.blockedTimer = 0;
  tr.repathCooldown = 0;
  tr.isMoving = false;
  tr.pauseTimer = 0;
  tr.lastMinute = timeMinutes;
  tr.scene = 'AREA_1A';

  if (timeMinutes < TETEH_TINA_START_MIN || timeMinutes >= TETEH_TINA_END_MIN) {
    const first = TETEH_PATROL_WAYPOINTS[0];
    tr.visible = false;
    tr.phase = 'OFF_DUTY';
    tr.x = first.x;
    tr.y = first.y;
    tr.facingDir = first.face;
    tr.patrolIdx = 1;
    return;
  }

  tr.visible = true;
  if (timeMinutes >= TETEH_TINA_DEPART_MIN) {
    tr.phase = 'HEADING_HOME';
    const safeExit = findNearestWalkableTile('AREA_1A', HOME_EXIT_POINT.x, HOME_EXIT_POINT.y, worldObjects, 3, true);
    tr.x = safeExit ? safeExit.tx + 0.5 : HOME_EXIT_POINT.x;
    tr.y = safeExit ? safeExit.ty + 0.5 : HOME_EXIT_POINT.y;
    tr.facingDir = 'LEFT';
    tr.patrolIdx = 0;
    return;
  }

  const activeWindow = Math.max(1, TETEH_TINA_DEPART_MIN - TETEH_TINA_START_MIN);
  const progress = Math.max(0, Math.min(0.999, (timeMinutes - TETEH_TINA_START_MIN) / activeWindow));
  const wpIdx = Math.floor(((progress * 3.5) % 1) * TETEH_PATROL_WAYPOINTS.length);
  const wp = TETEH_PATROL_WAYPOINTS[wpIdx] ?? TETEH_PATROL_WAYPOINTS[0];
  const safe = findNearestWalkableTile('AREA_1A', wp.x, wp.y, worldObjects, 3, true);
  tr.x = safe ? safe.tx + 0.5 : wp.x;
  tr.y = safe ? safe.ty + 0.5 : wp.y;
  tr.facingDir = wp.face;
  tr.phase = wp.zoneGroup;
  tr.patrolIdx = (wpIdx + 1) % TETEH_PATROL_WAYPOINTS.length;
}

export function stepTetehTinaRuntime(
  tr: TetehTinaRuntimeState,
  timeMinutes: number,
  worldDt: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[] = []
): void {
  if (timeMinutes < TETEH_TINA_START_MIN || timeMinutes >= TETEH_TINA_END_MIN) {
    tr.visible = false;
    tr.phase = 'OFF_DUTY';
    tr.scene = 'AREA_1A';
    tr.isMoving = false;
    tr.path = [];
    tr.blockedTimer = 0;
    tr.lastMinute = timeMinutes;
    return;
  }

  const largeJump = tr.lastMinute >= 0 && Math.abs(timeMinutes - tr.lastMinute) > 15;
  if (!tr.visible || largeJump) {
    syncTetehTinaRuntimeToTime(tr, timeMinutes, worldObjects);
    return;
  }
  tr.lastMinute = timeMinutes;

  const moveToward = (target: { x: number; y: number }, speedTiles: number): boolean =>
    stepNpcTowardTarget('AREA_1A', 'tetehTina', tr, target, speedTiles, worldDt, worldObjects, colliders, {
      arriveDist: 0.2,
      walkCycleFactor: 2.4,
    });

  if (timeMinutes >= TETEH_TINA_DEPART_MIN) {
    tr.phase = 'HEADING_HOME';
    tr.pauseTimer = 0;
    const dist = Math.hypot(HOME_EXIT_POINT.x - tr.x, HOME_EXIT_POINT.y - tr.y);
    const secsLeft = Math.max(0.4, (TETEH_TINA_END_MIN - timeMinutes) / 2);
    const reqSpeed = Math.max(2.6, Math.min(8.5, (dist * 1.15) / secsLeft));
    const arrivedExit = moveToward(HOME_EXIT_POINT, reqSpeed);
    if (arrivedExit) {
      tr.isMoving = false;
      tr.facingDir = 'LEFT';
    }
    return;
  }

  if (tr.pauseTimer > 0) {
    tr.pauseTimer = Math.max(0, tr.pauseTimer - worldDt);
    tr.isMoving = false;
    return;
  }

  const wp = TETEH_PATROL_WAYPOINTS[tr.patrolIdx % TETEH_PATROL_WAYPOINTS.length];
  tr.phase = wp.zoneGroup;
  const arrived = moveToward(wp, 1.95);
  if (arrived) {
    tr.isMoving = false;
    tr.facingDir = wp.face;
    tr.pauseTimer = wp.pauseSec;
    tr.patrolIdx = (tr.patrolIdx + 1) % TETEH_PATROL_WAYPOINTS.length;
  }
}

function formatModClock(timeMinutes: number): string {
  const m = Math.floor(Math.max(0, timeMinutes)) % 1440;
  const hh = Math.floor(m / 60) % 24;
  const mm = Math.floor((m % 60) / 10) * 10;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getTetehTinaScheduleInfo(
  timeMinutes: number,
  runtime: TetehTinaRuntimeState,
  playerName = 'Petani',
  farmName = 'Kebun Nusantara'
): {
  activeOnSurvey: boolean;
  locationLabel: string;
  surveyNote: string;
  familyStory: string;
  scheduleSummary: string;
  greeting: string;
} {
  const name = playerName.trim() || 'Petani';
  const farm = farmName.trim() || 'Kebun Nusantara';
  const clockStr = formatModClock(timeMinutes);
  const scheduleSummary =
    'Jadwal Harian Teteh Tina (12.00–19.00): Setiap siang hingga petang berjalan santai mengelilingi sisi kiri dan bawah Alun-Alun Desa untuk menyurvei lokasi sewa kafe impiannya, lalu pulang beristirahat pukul 19.00.';
  const familyStory =
    'Teteh Tina berjuang sebagai ibu tunggal bagi satu anaknya yang kini tinggal bersama sang mertua di kampung halaman. Suaminya meninggal dunia akibat kecelakaan saat bertugas di sekitaran gunung berapi—kenangan itulah yang menguatkannya merintis usaha kafe sendiri di bawah Alun-Alun.';

  if (timeMinutes < TETEH_TINA_START_MIN || timeMinutes >= TETEH_TINA_END_MIN) {
    return {
      activeOnSurvey: false,
      locationLabel: `Sedang Istirahat di Rumah (${clockStr})`,
      surveyNote:
        'Survei hari ini sudah dirangkum: area kiri & bawah Alun-Alun punya arus pejalan kaki yang hangat untuk kedai kopi sederhana.',
      familyStory,
      scheduleSummary,
      greeting: `Halo ${name}! Di luar jam 12.00 sampai 19.00 saya sedang beristirahat di rumah dan menelepon anak saya yang ikut mertua di kampung halaman. Besok siang saya keliling lagi di kiri dan bawah Alun-Alun.`,
    };
  }

  const prevWpIdx =
    (runtime.patrolIdx - 1 + TETEH_PATROL_WAYPOINTS.length) % TETEH_PATROL_WAYPOINTS.length;
  const activeSpot = TETEH_PATROL_WAYPOINTS[prevWpIdx]?.spotLabel ?? 'Sisi Kiri & Bawah Alun-Alun';

  if (timeMinutes < 870) {
    return {
      activeOnSurvey: true,
      locationLabel: `${activeSpot} (${clockStr})`,
      surveyNote:
        'Memeriksa arah angin siang dan bayangan pepohonan di sisi kiri serta bawah Alun-Alun agar bangku teras kafe nanti terasa teduh.',
      familyStory,
      scheduleSummary,
      greeting: `Siang, ${name}! Pemilik ${farm}, ya? Saya Teteh Tina—dari jam 12.00 sampai 19.00 saya biasa jalan pelan di kiri dan bawah Alun-Alun ini sambil mencari lokasi sewa ruko atau lapak yang pas buat membuka kafe. Doakan lancar ya, biar suatu hari nanti anak saya yang sekarang ikut mertua di kampung bisa sering main ke sini.`,
    };
  }

  if (timeMinutes < 1050) {
    return {
      activeOnSurvey: true,
      locationLabel: `${activeSpot} (${clockStr})`,
      surveyNote:
        'Menghitung lalu-lalang warga dari arah Kebun Kita dan gerbang barat—jalur bawah Alun-Alun ternyata paling ramai dilewati saat sore.',
      familyStory,
      scheduleSummary,
      greeting: `Sore, ${name}! Lihat kan ramainya warga yang lewat jalan bawah Alun-Alun ini? Sejak suami saya meninggal karena kecelakaan waktu tugas di sekitaran gunung berapi dulu, saya ingin sekali membuka kafe kecil di bawah Alun-Alun supaya punya pegangan hidup yang dekat dengan warga.`,
    };
  }

  return {
    activeOnSurvey: true,
    locationLabel:
      timeMinutes >= TETEH_TINA_DEPART_MIN
        ? `Bersiap Pulang dari Alun-Alun (${clockStr})`
        : `${activeSpot} (${clockStr})`,
    surveyNote:
      'Mengecek pencahayaan senja dan ketenangan sudut bawah Alun-Alun untuk rencana jam buka kafe hingga petang sebelum pulang pukul 19.00.',
    familyStory,
    scheduleSummary,
    greeting: `Menjelang malam, ${name}. Sebentar lagi jam 19.00 saya mau pulang istirahat dulu. Kalau sudah ketemu lokasi sewa yang pas di bawah Alun-Alun ini, hasil panen dari ${farm} boleh banget nanti mampir sekalian ngopi hangat di kafe saya!`,
  };
}

// -----------------------------------------------------------------------------
// Official Sprite Slicing & 4-Directional Articulated Rigging
// -----------------------------------------------------------------------------

interface TetehFrontBackRig {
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

interface TetehSideRig {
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

interface TetehRigBundle {
  down: TetehFrontBackRig;
  up: TetehFrontBackRig | null;
  left: TetehSideRig | null;
  right: TetehSideRig | null;
}

let cachedTetehRigs: TetehRigBundle | null = null;
let tetehLoadingPromise: Promise<TetehRigBundle | null> | null = null;

function makePartCanvas(w: number, h: number, data: Uint8ClampedArray): HTMLCanvasElement {
  const safeW = Math.max(1, Math.floor(w));
  const safeH = Math.max(1, Math.floor(h));
  const c = document.createElement('canvas');
  c.width = safeW;
  c.height = safeH;
  const ctx = c.getContext('2d');
  if (ctx && data.length === safeW * safeH * 4) {
    ctx.putImageData(new ImageData(new Uint8ClampedArray(data), safeW, safeH), 0, 0);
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
  const bodyRuns: Array<[number, number]> = [];
  let runStart: number | null = null;
  for (let x = 0; x < w; x++) {
    let any = false;
    for (let y = 0; y < h; y++) {
      if (d[(y * w + x) * 4 + 3] > 16) {
        any = true;
        break;
      }
    }
    if (any && runStart === null) {
      runStart = x;
    } else if (!any && runStart !== null) {
      if (x - 1 - runStart >= 12) bodyRuns.push([runStart, x - 1]);
      runStart = null;
    }
  }
  if (runStart !== null && w - 1 - runStart >= 12) {
    bodyRuns.push([runStart, w - 1]);
  }

  const slices =
    bodyRuns.length >= 3
      ? [...bodyRuns]
          .sort((a, b) => b[1] - b[0] - (a[1] - a[0]))
          .slice(0, 3)
          .sort((a, b) => a[0] - b[0])
      : [
          [0, Math.round(w * 0.33)],
          [Math.round(w * 0.34), Math.round(w * 0.67)],
          [Math.round(w * 0.68), w - 1],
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

function buildTetehFrontBackRig(full: HTMLCanvasElement, isBack: boolean): TetehFrontBackRig {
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
      leftShoulderX: 0.22,
      rightShoulderX: 0.72,
      shoulderY: 0.26,
      leftHipX: 0.34,
      rightHipX: 0.56,
      hipY: 0.52,
      ankleY: 0.87,
      eyeCenterY: 0.125,
      leftEyeX: 0.36,
      rightEyeX: 0.51,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const isOpaque = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 28;
  const isDenimBlue = (x: number, y: number) => {
    if (!isOpaque(x, y)) return false;
    const p = (y * w + x) * 4;
    return src[p + 2] > src[p] + 18 && src[p + 2] > 85;
  };
  const isYellowShirt = (x: number, y: number) => {
    if (!isOpaque(x, y)) return false;
    const p = (y * w + x) * 4;
    return src[p] > 175 && src[p + 1] > 140 && src[p + 2] < 110;
  };

  // 1. Waistline (where yellow t-shirt ends & denim jeans begin ~0.46..0.54 * h)
  let waistY = Math.round(h * 0.51);
  for (let y = Math.round(h * 0.43); y <= Math.round(h * 0.58); y++) {
    let denimVotes = 0;
    for (let x = Math.round(w * 0.2); x <= Math.round(w * 0.8); x++) {
      if (isDenimBlue(x, y)) denimVotes++;
    }
    if (denimVotes >= Math.max(8, Math.round(w * 0.14))) {
      waistY = y;
      break;
    }
  }

  // 2. Center X of jeans hips (since handbag widens one side, measure blue jeans horizontal span!)
  let hipMinX = w;
  let hipMaxX = -1;
  for (let y = waistY + 2; y <= Math.min(h - 1, waistY + Math.round(h * 0.08)); y++) {
    for (let x = 0; x < w; x++) {
      if (isDenimBlue(x, y)) {
        if (x < hipMinX) hipMinX = x;
        if (x > hipMaxX) hipMaxX = x;
      }
    }
  }
  const bodyCenterX =
    hipMaxX >= hipMinX ? Math.round((hipMinX + hipMaxX) * 0.5) : Math.round(w * (isBack ? 0.57 : 0.43));

  // 3. Crotch gap between jeans legs (~0.56..0.69 * h)
  let crotchY = Math.round(h * 0.61);
  let crotchX = bodyCenterX;
  const cxStart = Math.max(0, bodyCenterX - Math.round(w * 0.1));
  const cxEnd = Math.min(w - 1, bodyCenterX + Math.round(w * 0.1));
  for (let y = waistY + Math.round(h * 0.06); y <= Math.round(h * 0.72); y++) {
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

  // 4. Arm + handbag separation columns via transparent gap outward from bodyCenterX
  const shoulderY = Math.round(h * 0.25);
  const bagOnRightSide = !isBack; // Front: bag held on viewer right; Back: bag held on viewer left
  const armMaxLeftY = bagOnRightSide ? Math.round(h * 0.64) : Math.round(h * 0.84);
  const armMaxRightY = bagOnRightSide ? Math.round(h * 0.84) : Math.round(h * 0.64);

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

  const leftSplitX = new Int32Array(h).fill(-1);
  const rightSplitX = new Int32Array(h).fill(w);
  let prevLeftGap = Math.max(2, hipMinX - 2);
  let prevRightGap = Math.min(w - 3, hipMaxX + 2);
  const initL = findArmGapOuterX(Math.round(h * 0.44), 'LEFT');
  if (initL !== null) prevLeftGap = initL;
  const initR = findArmGapOuterX(Math.round(h * 0.44), 'RIGHT');
  if (initR !== null) prevRightGap = initR;

  for (let y = shoulderY; y <= Math.max(armMaxLeftY, armMaxRightY); y++) {
    const lGap = findArmGapOuterX(y, 'LEFT');
    if (lGap !== null && lGap < crotchX - Math.round(w * 0.08) && lGap > Math.round(w * 0.02)) {
      prevLeftGap = lGap;
    }
    if (y <= armMaxLeftY) {
      leftSplitX[y] = prevLeftGap;
    }

    const rGap = findArmGapOuterX(y, 'RIGHT');
    if (rGap !== null && rGap > crotchX + Math.round(w * 0.08) && rGap < Math.round(w * 0.98)) {
      prevRightGap = rGap;
    }
    if (y <= armMaxRightY) {
      rightSplitX[y] = prevRightGap;
    }
  }

  // 5. Ankle / flip-flop transition (~0.84..0.90 * h)
  const ankleY = Math.round(h * 0.86);

  const torsoData = new Uint8ClampedArray(w * h * 4);
  const leftArmData = new Uint8ClampedArray(w * h * 4);
  const rightArmData = new Uint8ClampedArray(w * h * 4);
  const leftUpperLegData = new Uint8ClampedArray(w * h * 4);
  const leftFootData = new Uint8ClampedArray(w * h * 4);
  const rightUpperLegData = new Uint8ClampedArray(w * h * 4);
  const rightFootData = new Uint8ClampedArray(w * h * 4);

  const legTopY = waistY + 1;
  const torsoBottomY = waistY + Math.round(h * 0.015);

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

      const isLeftArm =
        y >= shoulderY &&
        y <= armMaxLeftY &&
        lSplit >= 0 &&
        x <= lSplit &&
        !isDenimBlue(x, y);
      const isRightArm =
        y >= shoulderY &&
        y <= armMaxRightY &&
        rSplit < w &&
        x >= rSplit &&
        !isDenimBlue(x, y);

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
    if (maxX < minX) return { x: fallbackX, r: Math.max(3, Math.round(w * 0.055)) };
    return { x: (minX + maxX) * 0.5, r: Math.max(3, (maxX - minX) * 0.5 + 0.8) };
  };

  const leftShoulderCenter = measureRowCenter(leftArmData, shoulderY + 6, Math.max(8, bodyCenterX - w * 0.24));
  const rightShoulderCenter = measureRowCenter(rightArmData, shoulderY + 6, Math.min(w - 8, bodyCenterX + w * 0.24));
  const hipPivotY = waistY + Math.round(h * 0.025);
  const leftHipCenter = measureRowCenter(leftUpperLegData, hipPivotY + 4, crotchX - w * 0.14);
  const rightHipCenter = measureRowCenter(rightUpperLegData, hipPivotY + 4, crotchX + w * 0.14);

  // Check if yellow sleeve fills around shoulder cap
  const sleeveColor = isYellowShirt(Math.round(bodyCenterX), shoulderY + 4) ? '#EAB308' : '#D9A707';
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
      aCtx.fillStyle = sleeveColor;
      aCtx.beginPath();
      aCtx.ellipse(cx, shoulderY + h * 0.012, r * 0.85, h * 0.018, 0, 0, Math.PI * 2);
      aCtx.fill();
      aCtx.restore();
    }
  }

  const torsoCanvas = makePartCanvas(w, h, torsoData);
  const tCtx = torsoCanvas.getContext('2d');
  if (tCtx) {
    tCtx.save();
    tCtx.globalCompositeOperation = 'destination-over';
    tCtx.fillStyle = '#3B6696';
    tCtx.beginPath();
    tCtx.ellipse(
      crotchX,
      hipPivotY + h * 0.012,
      Math.max(10, (hipMaxX - hipMinX) * 0.48),
      Math.max(3, crotchY - waistY + h * 0.012),
      0,
      0,
      Math.PI * 2
    );
    tCtx.fill();
    tCtx.fillStyle = sleeveColor;
    tCtx.beginPath();
    tCtx.ellipse(leftShoulderCenter.x + w * 0.03, shoulderY + h * 0.016, w * 0.06, h * 0.018, 0, 0, Math.PI * 2);
    tCtx.ellipse(rightShoulderCenter.x - w * 0.03, shoulderY + h * 0.016, w * 0.06, h * 0.018, 0, 0, Math.PI * 2);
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
    eyeCenterY: isBack ? 0.115 : 0.125,
    leftEyeX: (bodyCenterX - w * 0.065) / w,
    rightEyeX: (bodyCenterX + w * 0.065) / w,
  };
}

function buildTetehSideRig(pose: HTMLCanvasElement, isRight: boolean): TetehSideRig {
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
      frontShoulderY: 0.27,
      hipX: 0.5,
      hipY: 0.52,
      eyeX: isRight ? 0.72 : 0.28,
      eyeY: 0.125,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const torsoData = new Uint8ClampedArray(w * h * 4);
  const frontArmData = new Uint8ClampedArray(w * h * 4);
  const legData = new Uint8ClampedArray(w * h * 4);
  const backLegData = new Uint8ClampedArray(w * h * 4);

  const shoulderV = 0.23;
  const sleeveEndV = 0.40;
  const waistV = 0.51;
  const armEndV = 0.64;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const a = src[p + 3];
      if (a === 0) continue;

      const u = isRight ? x / w : 1 - x / w;
      const r = src[p];
      const g = src[p + 1];
      const b = src[p + 2];
      const isBlueJeans = b > r + 18 && b > 85;
      const isBrownBag = !isBlueJeans && r < 115 && g < 90 && b < 85;
      const isSkin = !isBlueJeans && r > b + 20 && r > 125;

      const copyTo = (dst: Uint8ClampedArray, dim = 1) => {
        dst[p] = Math.round(src[p] * dim);
        dst[p + 1] = Math.round(src[p + 1] * dim);
        dst[p + 2] = Math.round(src[p + 2] * dim);
        dst[p + 3] = a;
      };

      // When facing LEFT (`!isRight`), brown handbag is held directly on front arm (`v: 0.50..0.81`)
      // When facing RIGHT (`isRight`), brown handbag peeks gently behind her back hip (`u < 0.34, v < 0.80`)
      let isFrontArm = false;
      if (v >= shoulderV && v < sleeveEndV) {
        isFrontArm = u >= 0.28 && u <= 0.62;
      } else if (v >= sleeveEndV && v <= armEndV) {
        if ((isSkin || (!isRight && isBrownBag)) && u >= 0.25 && u <= 0.68) {
          isFrontArm = true;
        }
      } else if (!isRight && v > armEndV && v <= 0.81 && isBrownBag) {
        isFrontArm = true;
      }

      if (isFrontArm) {
        copyTo(frontArmData);
      } else if (isRight && v >= waistV && v <= 0.80 && !isBlueJeans && isBrownBag && u < 0.36) {
        copyTo(torsoData);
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

  const uToX = (u: number) => (isRight ? u * w : (1 - u) * w);

  const torsoCanvas = makePartCanvas(w, h, torsoData);
  const tCtx = torsoCanvas.getContext('2d');
  if (tCtx) {
    tCtx.save();
    tCtx.globalCompositeOperation = 'destination-over';
    tCtx.fillStyle = '#EAB308';
    tCtx.beginPath();
    tCtx.ellipse(uToX(0.47), h * 0.35, w * 0.16, h * 0.09, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.fillStyle = '#3B6696';
    tCtx.beginPath();
    tCtx.ellipse(uToX(0.49), h * 0.52, w * 0.16, h * 0.032, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.restore();
  }

  const frontArmCanvas = makePartCanvas(w, h, frontArmData);
  const faCtx = frontArmCanvas.getContext('2d');
  if (faCtx) {
    faCtx.save();
    faCtx.globalCompositeOperation = 'destination-over';
    faCtx.fillStyle = '#EAB308';
    faCtx.beginPath();
    faCtx.ellipse(uToX(0.44), h * 0.28, w * 0.11, h * 0.026, 0, 0, Math.PI * 2);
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
      lCtx.fillStyle = '#3B6696';
      lCtx.beginPath();
      lCtx.ellipse(uToX(0.49), h * 0.52, w * 0.13, h * 0.025, 0, 0, Math.PI * 2);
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
    frontShoulderX: isRight ? 0.44 : 1 - 0.44,
    frontShoulderY: 0.28,
    hipX: isRight ? 0.49 : 1 - 0.49,
    hipY: 0.52,
    eyeX: isRight ? 0.72 : 1 - 0.72,
    eyeY: 0.125,
  };
}

export function preloadTetehTinaAssets(): Promise<TetehRigBundle | null> {
  if (cachedTetehRigs) return Promise.resolve(cachedTetehRigs);
  if (tetehLoadingPromise) return tetehLoadingPromise;

  tetehLoadingPromise = Promise.all([loadImage(TETEH_TINA_SPRITE_URL), loadImage(TETEH_TINA_SHEET_URL)])
    .then(([frontImg, sheetImg]) => {
      if (!frontImg) return null;
      const frontClean = extractTightCroppedCanvas(frontImg);
      const downRig = buildTetehFrontBackRig(frontClean, false);

      let leftRig: TetehSideRig | null = null;
      let upRig: TetehFrontBackRig | null = null;
      let rightRig: TetehSideRig | null = null;

      if (sheetImg) {
        // teteh_tina3_d386e87c.png pose order left->right: [0] Right profile, [1] Back view, [2] Left profile
        const poses = extractTurnaroundPoses(sheetImg);
        if (poses[0]) rightRig = buildTetehSideRig(poses[0], true);
        if (poses[1]) upRig = buildTetehFrontBackRig(poses[1], true);
        if (poses[2]) leftRig = buildTetehSideRig(poses[2], false);
      }

      const bundle: TetehRigBundle = {
        down: downRig,
        up: upRig,
        left: leftRig,
        right: rightRig,
      };
      cachedTetehRigs = bundle;
      return bundle;
    })
    .catch(() => null);

  return tetehLoadingPromise;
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

function drawFrontBackTeteh(
  ctx: CanvasRenderingContext2D,
  rig: TetehFrontBackRig,
  isUp: boolean,
  params: TetehTinaDrawParams,
  phase: number,
  idleBreath: number,
  isBlinking: boolean
) {
  const drawH = TETEH_TINA_TARGET_HEIGHT;
  const drawW = drawH * (rig.width / Math.max(1, rig.height));

  let leftLift = 0;
  let rightLift = 0;
  let leftFwd = 0;
  let rightFwd = 0;
  let leftArmFwd = 0;
  let rightArmFwd = 0;
  let weightShiftX = 0;
  let bodyDropY = 0;
  let torsoSway = idleBreath * 0.004;

  if (params.isMoving) {
    const c = Math.cos(phase);
    const s = Math.sin(phase);
    leftLift = Math.pow(Math.max(0, c), 0.75);
    rightLift = Math.pow(Math.max(0, -c), 0.75);
    leftFwd = s;
    rightFwd = -s;
    leftArmFwd = -s;
    rightArmFwd = s;
    weightShiftX = c * 1.0;
    bodyDropY = (1 - Math.abs(c)) * 1.1;
    torsoSway = s * 0.018;
  }

  const leftArmInFront = isUp ? leftArmFwd < 0 : leftArmFwd >= 0;
  const rightArmInFront = isUp ? rightArmFwd < 0 : rightArmFwd >= 0;

  const getArmTransform = (fwd: number, sideSign: number) => {
    if (!params.isMoving) {
      return {
        rot: sideSign * idleBreath * 0.01,
        offsetX: 0,
        offsetY: -idleBreath * 0.28,
        scaleX: 1,
        scaleY: 1,
      };
    }
    const f = Math.max(0, fwd);
    const b = Math.max(0, -fwd);
    return {
      rot: -sideSign * (f * 0.075 - b * 0.095),
      offsetX: -sideSign * (f * 0.35 + b * 0.6),
      offsetY: -f * 0.4,
      scaleX: 1 + f * 0.018 - b * 0.02,
      scaleY: 1 - f * 0.07 - b * 0.085,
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
    drawRigPart(ctx, rig.leftArm, drawW, drawH, rig.leftShoulderX, rig.shoulderY, lArmTx.rot, lArmTx.offsetX, lArmTx.offsetY, lArmTx.scaleX, lArmTx.scaleY);
  }
  if (!rightArmInFront) {
    drawRigPart(ctx, rig.rightArm, drawW, drawH, rig.rightShoulderX, rig.shoulderY, rArmTx.rot, rArmTx.offsetX, rArmTx.offsetY, rArmTx.scaleX, rArmTx.scaleY);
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
    const hipStepRot = sideSign * lift * 0.024;
    const pushDownY = Math.max(0, -fwd) * (1 - lift) * 0.5;
    const exactAnkleDeltaY = legLenPx * (legCompress - 1) + pushDownY;
    const exactAnkleShiftX = -Math.sin(hipStepRot) * legLenPx * legCompress;
    const footScale = 1 + fwd * 0.024;

    drawRigPart(ctx, upperPart, drawW, drawH, hipX, rig.hipY, hipStepRot, 0, pushDownY * 0.35, 1, legCompress);
    drawRigPart(ctx, footPart, drawW, drawH, hipX, rig.ankleY, hipStepRot * 0.4, exactAnkleShiftX, exactAnkleDeltaY, footScale, 1);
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

  const idleTorsoY = !params.isMoving ? -idleBreath * 0.28 : 0;
  drawRigPart(ctx, rig.torsoHead, drawW, drawH, 0.5, rig.hipY, 0, 0, idleTorsoY, 1, 1);

  if (!isUp && isBlinking) {
    const eyeY = -drawH + rig.eyeCenterY * drawH + idleTorsoY;
    const lx = -drawW * 0.5 + rig.leftEyeX * drawW;
    const rx = -drawW * 0.5 + rig.rightEyeX * drawW;
    ctx.save();
    ctx.fillStyle = '#F2C6A5';
    ctx.beginPath();
    ctx.ellipse(lx, eyeY, 2.3, 1.4, 0, 0, Math.PI * 2);
    ctx.ellipse(rx, eyeY, 2.3, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3B2314';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(lx - 1.9, eyeY + 0.1);
    ctx.quadraticCurveTo(lx, eyeY + 0.9, lx + 1.9, eyeY + 0.1);
    ctx.moveTo(rx - 1.9, eyeY + 0.1);
    ctx.quadraticCurveTo(rx, eyeY + 0.9, rx + 1.9, eyeY + 0.1);
    ctx.stroke();
    ctx.restore();
  }

  if (leftArmInFront) {
    drawRigPart(ctx, rig.leftArm, drawW, drawH, rig.leftShoulderX, rig.shoulderY, lArmTx.rot, lArmTx.offsetX, lArmTx.offsetY, lArmTx.scaleX, lArmTx.scaleY);
  }
  if (rightArmInFront) {
    drawRigPart(ctx, rig.rightArm, drawW, drawH, rig.rightShoulderX, rig.shoulderY, rArmTx.rot, rArmTx.offsetX, rArmTx.offsetY, rArmTx.scaleX, rArmTx.scaleY);
  }

  ctx.restore();
  ctx.restore();
}

function drawSideSpriteTeteh(
  ctx: CanvasRenderingContext2D,
  rig: TetehSideRig,
  params: TetehTinaDrawParams,
  phase: number,
  idleBreath: number,
  isBlinking: boolean
) {
  const drawH = TETEH_TINA_TARGET_HEIGHT;
  const drawW = drawH * (rig.width / Math.max(1, rig.height));
  const dirSign = rig.isRight ? -1 : 1;

  let frontLegRel = 0;
  let backLegRel = 0;
  let frontArmRel = 0;
  let torsoLean = idleBreath * 0.007;
  let bodyBobY = -idleBreath * 0.3;

  if (params.isMoving) {
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    frontLegRel = s * 0.24;
    backLegRel = -s * 0.24;
    frontArmRel = -s * 0.2;
    torsoLean = 0.028 + Math.abs(s) * 0.016;
    bodyBobY = -Math.abs(c) * 1.05;
  }

  const legLenPx = (1 - rig.hipY) * drawH;
  const lowestDrop = Math.max(Math.cos(frontLegRel), Math.cos(backLegRel)) * legLenPx;
  const groundFixY = legLenPx - lowestDrop;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(0, groundFixY + bodyBobY);

  if (params.isMoving) {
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
    ctx.fillStyle = '#F2C6A5';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 1.9, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3B2314';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(ex - 1.6, ey + 0.1);
    ctx.quadraticCurveTo(ex, ey + 0.8, ex + 1.6, ey + 0.1);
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

export function drawTetehTinaCharacter(
  ctx: CanvasRenderingContext2D,
  params: TetehTinaDrawParams
): void {
  if (!cachedTetehRigs && !tetehLoadingPromise) {
    void preloadTetehTinaAssets();
  }

  const px = params.x * TILE_SIZE;
  const py = params.y * TILE_SIZE;
  const drawH = TETEH_TINA_TARGET_HEIGHT;

  const phase = params.isMoving ? params.walkCycle * 1.85 : 0;
  const stride = params.isMoving ? Math.sin(phase) : 0;
  const idleBreath = !params.isMoving ? Math.sin(params.elapsedTime * 2.15) : 0;
  const blinkMod = (params.elapsedTime + 2.1) % 4.4;
  const isBlinking = blinkMod > 4.26;
  const isSide = params.facingDir === 'LEFT' || params.facingDir === 'RIGHT';

  ctx.save();
  ctx.translate(px, py);

  // Soft ground contact shadow matched 1:1 to village characters
  const shadowY = 1.2;
  const shadowShiftX = params.isMoving && !isSide ? Math.cos(phase) * 1.1 : 0;
  const strideStretch = params.isMoving ? Math.abs(stride) * (isSide ? 3.8 : 1.0) : 0;
  const shadowRx = (isSide ? 14.0 : 15.5) + strideStretch;
  const shadowRy = 5.4;
  const shadowGrad = ctx.createRadialGradient(shadowShiftX, shadowY, 2.2, shadowShiftX, shadowY, shadowRx + 2);
  shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.36)');
  shadowGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.16)');
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(shadowShiftX, shadowY, Math.max(8, shadowRx), shadowRy, 0, 0, Math.PI * 2);
  ctx.fill();

  if (cachedTetehRigs) {
    if (params.facingDir === 'LEFT' && cachedTetehRigs.left) {
      drawSideSpriteTeteh(ctx, cachedTetehRigs.left, params, phase, idleBreath, isBlinking);
    } else if (params.facingDir === 'RIGHT' && cachedTetehRigs.right) {
      drawSideSpriteTeteh(ctx, cachedTetehRigs.right, params, phase, idleBreath, isBlinking);
    } else if (params.facingDir === 'UP' && cachedTetehRigs.up) {
      drawFrontBackTeteh(ctx, cachedTetehRigs.up, true, params, phase, idleBreath, false);
    } else {
      drawFrontBackTeteh(ctx, cachedTetehRigs.down, false, params, phase, idleBreath, isBlinking);
    }
  } else {
    // 96px-proportional yellow t-shirt + blue denim fallback while loading
    ctx.fillStyle = '#5C3A21';
    ctx.beginPath();
    ctx.arc(0, -82, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.roundRect(-11, -68, 22, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#3B82F6';
    ctx.beginPath();
    ctx.roundRect(-9, -42, 8, 36, 3);
    ctx.roundRect(1, -42, 8, 36, 3);
    ctx.fill();
  }

  // Name label neatly above Teteh Tina
  const labelOffset = params.isMoving ? -Math.abs(Math.cos(phase)) * 1.0 : -idleBreath * 0.28;
  ctx.save();
  ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const labelY = -drawH - 6 + labelOffset;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(12, 10, 9, 0.88)';
  ctx.strokeText('Teteh Tina', 0, labelY);
  ctx.fillStyle = '#FDE047';
  ctx.fillText('Teteh Tina', 0, labelY);
  ctx.restore();

  ctx.restore();
}
