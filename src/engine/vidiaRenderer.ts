import { isVidiaUnlocked } from '../data/cropsAndItems';
import { Season, WorldObject } from '../types/game';
import { TILE_SIZE } from './maps';
import { DynamicCollider, stepNpcTowardTarget } from './collision';
import { findNearestWalkableTile, Waypoint } from './pathfinding';
import type { FacingDir } from './renderer';

export const VIDIA_SPRITE_URL = '/assets/aistudio/Vidia_1_f3ce00fd.png';
const VIDIA_SHEET_URL = '/assets/aistudio/Vidia_3_ce8c623e.png';
const VIDIA_TARGET_HEIGHT = TILE_SIZE * 2; // 96px — exact 1:1 match with Player height

const VIDIA_TIME_SWALAYAN_START = 960; // 16:00
const VIDIA_TIME_PLAZA_START = 1020; // 17:00 (berjalan Swalayan <-> Balai Desa 17:10-18:00)
const VIDIA_TIME_RIVER_START = 1080; // 18:00 (jalan ke pinggir sungai & keliling sungai 18:10-21:00)
const VIDIA_TIME_KBT_START = 1260; // 21:00 (menuju KBT2, tiba maks 21:10)
const VIDIA_TIME_KBT_READY = 1270; // 21:10 (siap pulang di KBT2)
const VIDIA_TIME_DEPARTED = 1280; // 21:20 (sudah pulang / menghilang)

const VIDIA_SWALAYAN_POS = { x: 40.3, y: 11.4 };
const VIDIA_KBT_POS = { x: 37.5, y: 16.65 };

const VIDIA_PLAZA_WAYPOINTS: Array<{ x: number; y: number }> = [
  { x: 40.3, y: 11.4 },
  { x: 40.3, y: 12.5 },
  { x: 32.5, y: 12.5 },
  { x: 27.5, y: 12.5 },
  { x: 27.5, y: 9.6 },
  { x: 27.5, y: 12.5 },
  { x: 32.5, y: 12.5 },
  { x: 40.3, y: 12.5 },
];

const VIDIA_RIVER_WAYPOINTS: Array<{ x: number; y: number }> = [
  { x: 32.5, y: 5.5 },
  { x: 20.5, y: 5.5 },
  { x: 20.5, y: 6.5 },
  { x: 16.5, y: 6.5 },
  { x: 16.5, y: 2.5 },
  { x: 32.5, y: 2.5 },
  { x: 62.5, y: 2.5 },
  { x: 80.5, y: 2.5 },
  { x: 80.5, y: 5.5 },
  { x: 66.5, y: 5.5 },
  { x: 66.5, y: 12.5 },
  { x: 66.5, y: 37.5 },
  { x: 66.5, y: 12.5 },
  { x: 62.5, y: 12.5 },
  { x: 62.5, y: 37.5 },
  { x: 62.5, y: 12.5 },
  { x: 62.5, y: 5.5 },
];

type VidiaPhaseKind = 'ABSENT' | 'SWALAYAN' | 'STROLL_PLAZA' | 'RIVERBANK' | 'KBT_WAIT';

export interface VidiaDrawParams {
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  elapsedTime: number;
}

export interface VidiaRuntimeState {
  visible: boolean;
  phase: VidiaPhaseKind;
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  plazaIdx: number;
  riverIdx: number;
  path: Waypoint[];
  lastMinute: number;
  blockedTimer?: number;
  repathCooldown?: number;
}

interface VidiaFrontBackRig {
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

interface VidiaSideRig {
  torsoHead: HTMLCanvasElement;
  frontArm: HTMLCanvasElement;
  backArm: HTMLCanvasElement;
  frontLeg: HTMLCanvasElement;
  backLeg: HTMLCanvasElement;
  width: number;
  height: number;
  isRight: boolean;
  frontShoulderX: number;
  frontShoulderY: number;
  backShoulderX: number;
  backShoulderY: number;
  hipX: number;
  hipY: number;
  eyeX: number;
  eyeY: number;
}

interface VidiaRigBundle {
  down: VidiaFrontBackRig;
  up: VidiaFrontBackRig | null;
  left: VidiaSideRig | null;
  right: VidiaSideRig | null;
}

let cachedVidiaRigs: VidiaRigBundle | null = null;
let vidiaLoadingPromise: Promise<VidiaRigBundle | null> | null = null;

export function getVidiaPhaseInfo(
  year: number,
  season: Season,
  timeMinutes: number,
  playerName = 'Petani',
  farmName = 'Kebun Ku'
): {
  phase: VidiaPhaseKind;
  locationLabel: string;
  greeting: string;
} {
  if (!isVidiaUnlocked(year, season) || timeMinutes < VIDIA_TIME_SWALAYAN_START || timeMinutes >= VIDIA_TIME_DEPARTED) {
    return {
      phase: 'ABSENT',
      locationLabel: 'Sedang Tidak di Desa',
      greeting: 'Vidia belum berada di Area 1A saat ini.',
    };
  }
  if (timeMinutes < VIDIA_TIME_PLAZA_START) {
    return {
      phase: 'SWALAYAN',
      locationLabel: 'Depan Swalayan Desa · 16.00–17.00',
      greeting:
        `Sore, ${playerName}! Aku baru mampir di depan Swalayan Desa. Kalau kamu bawa hasil panen dari ${farmName}, buah, atau ikan, jual saja langsung ke aku dengan harga penuh tanpa potongan pajak!`,
    };
  }
  if (timeMinutes < VIDIA_TIME_RIVER_START) {
    return {
      phase: 'STROLL_PLAZA',
      locationLabel: 'Swalayan – Balai Desa · 17.10–18.00',
      greeting:
        `Hai ${playerName}! Aku lagi jalan-jalan sore dari Swalayan ke Balai Desa. Sambil menikmati angin senja, aku siap beli semua hasil panen ${farmName} dan tangkapanmu dengan harga penuh!`,
    };
  }
  if (timeMinutes < VIDIA_TIME_KBT_START) {
    return {
      phase: 'RIVERBANK',
      locationLabel: 'Pinggiran Sungai Area 1A · 18.10–21.00',
      greeting:
        `Malam, ${playerName}. Menyusuri tepi sungai Area 1A rasanya tenang sekali. Mau jual hasil kebun ${farmName}, buah hutan, atau ikan? Aku bayar harga normal 100% tanpa pajak!`,
    };
  }
  return {
    phase: 'KBT_WAIT',
    locationLabel: 'Loket KBT2 Area 1A · Siap Pulang 21.10',
    greeting:
      `Halo ${playerName}, sebentar lagi KBT terakhirku berangkat pukul 21.20! Sebelum aku pulang, masih sempat kalau kamu mau jual hasil panen dari ${farmName} dengan harga penuh.`,
  };
}

export function isVidiaActiveAt(year: number, season: Season, timeMinutes: number): boolean {
  return (
    isVidiaUnlocked(year, season) &&
    timeMinutes >= VIDIA_TIME_SWALAYAN_START &&
    timeMinutes < VIDIA_TIME_DEPARTED
  );
}

export function createInitialVidiaRuntime(): VidiaRuntimeState {
  return {
    visible: false,
    phase: 'ABSENT',
    x: VIDIA_SWALAYAN_POS.x,
    y: VIDIA_SWALAYAN_POS.y,
    facingDir: 'DOWN',
    isMoving: false,
    walkCycle: 0,
    plazaIdx: 0,
    riverIdx: 0,
    path: [],
    lastMinute: -1,
    blockedTimer: 0,
    repathCooldown: 0,
  };
}

function getAnchorForPhase(phase: VidiaPhaseKind): { x: number; y: number } {
  if (phase === 'STROLL_PLAZA') return { x: 33.5, y: 12.5 };
  if (phase === 'RIVERBANK') return VIDIA_RIVER_WAYPOINTS[0];
  if (phase === 'KBT_WAIT') return VIDIA_KBT_POS;
  return VIDIA_SWALAYAN_POS;
}

export function syncVidiaRuntimeToTime(
  nr: VidiaRuntimeState,
  year: number,
  season: Season,
  timeMinutes: number,
  worldObjects: WorldObject[]
): void {
  const { phase } = getVidiaPhaseInfo(year, season, timeMinutes);
  nr.phase = phase;
  nr.visible = phase !== 'ABSENT';
  nr.path = [];
  nr.blockedTimer = 0;
  nr.repathCooldown = 0;
  nr.isMoving = false;
  nr.facingDir = 'DOWN';
  nr.lastMinute = timeMinutes;
  if (!nr.visible) {
    nr.x = VIDIA_SWALAYAN_POS.x;
    nr.y = VIDIA_SWALAYAN_POS.y;
    nr.plazaIdx = 0;
    nr.riverIdx = 0;
    return;
  }
  const anchor =
    phase === 'KBT_WAIT' && timeMinutes < VIDIA_TIME_KBT_READY
      ? VIDIA_RIVER_WAYPOINTS[0]
      : getAnchorForPhase(phase);
  const safe = findNearestWalkableTile('AREA_1A', anchor.x, anchor.y, worldObjects, 3, true);
  nr.x = safe ? safe.tx + 0.5 : anchor.x;
  nr.y = safe ? safe.ty + 0.5 : anchor.y;
  nr.plazaIdx = 1;
  nr.riverIdx = 1;
}

export function stepVidiaRuntime(
  nr: VidiaRuntimeState,
  year: number,
  season: Season,
  timeMinutes: number,
  worldDt: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[] = []
): void {
  const { phase } = getVidiaPhaseInfo(year, season, timeMinutes);

  if (phase === 'ABSENT') {
    nr.visible = false;
    nr.phase = 'ABSENT';
    nr.isMoving = false;
    nr.path = [];
    nr.blockedTimer = 0;
    nr.lastMinute = timeMinutes;
    return;
  }

  const largeJump = nr.lastMinute >= 0 && Math.abs(timeMinutes - nr.lastMinute) > 15;
  if (!nr.visible || largeJump) {
    syncVidiaRuntimeToTime(nr, year, season, timeMinutes, worldObjects);
    return;
  }
  nr.lastMinute = timeMinutes;

  if (phase !== nr.phase) {
    nr.phase = phase;
    nr.path = [];
    nr.blockedTimer = 0;
  }

  const moveToward = (target: { x: number; y: number }, speedTiles: number): boolean =>
    stepNpcTowardTarget('AREA_1A', 'vidia', nr, target, speedTiles, worldDt, worldObjects, colliders, {
      arriveDist: 0.16,
      walkCycleFactor: 6.2,
    });

  if (phase === 'SWALAYAN') {
    const arrived = moveToward(VIDIA_SWALAYAN_POS, 2.8);
    if (arrived) {
      nr.isMoving = false;
      nr.facingDir = 'DOWN';
    }
    return;
  }

  if (phase === 'STROLL_PLAZA') {
    const wp = VIDIA_PLAZA_WAYPOINTS[nr.plazaIdx % VIDIA_PLAZA_WAYPOINTS.length];
    const arrived = moveToward(wp, 2.45);
    if (arrived) {
      nr.plazaIdx = (nr.plazaIdx + 1) % VIDIA_PLAZA_WAYPOINTS.length;
    }
    return;
  }

  if (phase === 'RIVERBANK') {
    const wp = VIDIA_RIVER_WAYPOINTS[nr.riverIdx % VIDIA_RIVER_WAYPOINTS.length];
    const arrived = moveToward(wp, 2.95);
    if (arrived) {
      nr.riverIdx = (nr.riverIdx + 1) % VIDIA_RIVER_WAYPOINTS.length;
    }
    return;
  }

  // KBT_WAIT: 21:00..21:10 walk promptly to KBT2; by 21:10 wait smoothly at KBT2 ready to leave
  if (timeMinutes >= VIDIA_TIME_KBT_READY) {
    const dist = Math.hypot(VIDIA_KBT_POS.x - nr.x, VIDIA_KBT_POS.y - nr.y);
    if (dist > 0.25) {
      moveToward(VIDIA_KBT_POS, 6.5);
    } else {
      nr.path = [];
      nr.isMoving = false;
      nr.facingDir = 'DOWN';
    }
    return;
  }

  const distToKbt = Math.hypot(VIDIA_KBT_POS.x - nr.x, VIDIA_KBT_POS.y - nr.y);
  const minsLeft = Math.max(0.5, VIDIA_TIME_KBT_READY - timeMinutes);
  const realSecsLeft = minsLeft / 2;
  const requiredSpeed = Math.max(4.5, Math.min(18, (distToKbt * 1.35) / Math.max(0.25, realSecsLeft)));
  const arrived = moveToward(VIDIA_KBT_POS, requiredSpeed);
  if (arrived) {
    nr.isMoving = false;
    nr.facingDir = 'DOWN';
  }
}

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

function extractTightCroppedCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const temp = document.createElement('canvas');
  temp.width = srcW;
  temp.height = srcH;
  const tCtx = temp.getContext('2d');
  if (!tCtx) return temp;

  tCtx.drawImage(img, 0, 0);
  const raw = tCtx.getImageData(0, 0, srcW, srcH);
  const d = raw.data;

  let minX = srcW;
  let minY = srcH;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      if (d[(y * srcW + x) * 4 + 3] > 12) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) {
    return temp;
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const clean = document.createElement('canvas');
  clean.width = cropW;
  clean.height = cropH;
  const cCtx = clean.getContext('2d');
  if (cCtx) {
    cCtx.imageSmoothingEnabled = false;
    cCtx.drawImage(temp, minX, minY, cropW, cropH, 0, 0, cropW, cropH);
  }
  temp.width = 0;
  temp.height = 0;
  return clean;
}

/**
 * Extracts individual character poses from the 3-pose sheet using 4-connected
 * flood-fill so protruding sneakers & hands never clip across vertical seams.
 */
function extractConnectedSheetPoses(img: HTMLImageElement): HTMLCanvasElement[] {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const temp = document.createElement('canvas');
  temp.width = w;
  temp.height = h;
  const tCtx = temp.getContext('2d');
  if (!tCtx) return [];

  tCtx.drawImage(img, 0, 0);
  const imgData = tCtx.getImageData(0, 0, w, h);
  const d = imgData.data;

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  const results: Array<{ minX: number; canvas: HTMLCanvasElement }> = [];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const startIdx = y * w + x;
      if (visited[startIdx] || d[startIdx * 4 + 3] <= 12) continue;

      let head = 0;
      let tail = 0;
      visited[startIdx] = 1;
      queue[tail++] = startIdx;

      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;

      while (head < tail) {
        const idx = queue[head++];
        const cx = idx % w;
        const cy = (idx - cx) / w;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        const neighbors = [
          cx > 0 ? idx - 1 : -1,
          cx < w - 1 ? idx + 1 : -1,
          cy > 0 ? idx - w : -1,
          cy < h - 1 ? idx + w : -1,
        ];
        for (const nIdx of neighbors) {
          if (nIdx >= 0 && !visited[nIdx] && d[nIdx * 4 + 3] > 12) {
            visited[nIdx] = 1;
            queue[tail++] = nIdx;
          }
        }
      }

      // Skip isolated 1-2px dust specks if any
      if (tail < 200) continue;

      const cw = maxX - minX + 1;
      const ch = maxY - minY + 1;
      const partData = new Uint8ClampedArray(cw * ch * 4);
      for (let i = 0; i < tail; i++) {
        const idx = queue[i];
        const cx = idx % w;
        const cy = (idx - cx) / w;
        const srcP = idx * 4;
        const dstP = ((cy - minY) * cw + (cx - minX)) * 4;
        partData[dstP] = d[srcP];
        partData[dstP + 1] = d[srcP + 1];
        partData[dstP + 2] = d[srcP + 2];
        partData[dstP + 3] = d[srcP + 3];
      }

      results.push({ minX, canvas: makePartCanvas(cw, ch, partData) });
    }
  }

  temp.width = 0;
  temp.height = 0;
  results.sort((a, b) => a.minX - b.minX);
  return results.map((r) => r.canvas);
}

function buildFrontBackRig(full: HTMLCanvasElement, isBack: boolean): VidiaFrontBackRig {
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
      leftShoulderX: 0.18,
      rightShoulderX: 0.82,
      shoulderY: 0.35,
      leftHipX: 0.31,
      rightHipX: 0.69,
      hipY: 0.56,
      ankleY: 0.915,
      eyeCenterY: 0.122,
      leftEyeX: 0.40,
      rightEyeX: 0.60,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const isOpaque = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 28;

  // 1. Crotch gap between jeans legs (~0.58..0.60 * h)
  let crotchY = Math.round(h * (isBack ? 0.60 : 0.59));
  let crotchX = Math.round(w * 0.5);
  const cxStart = Math.round(w * 0.44);
  const cxEnd = Math.round(w * 0.56);
  for (let y = Math.round(h * 0.52); y <= Math.round(h * 0.68); y++) {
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

  // 2. Waist transition (pink sweater hem -> blue jeans)
  let waistY = Math.round(h * 0.515);
  let seenPink = false;
  for (let y = Math.round(h * 0.42); y < crotchY; y++) {
    let pinkVotes = 0;
    let blueVotes = 0;
    for (let x = Math.round(w * 0.40); x <= Math.round(w * 0.60); x++) {
      const p = (y * w + x) * 4;
      if (src[p + 3] > 100) {
        if (src[p] - src[p + 2] > 18) pinkVotes++;
        if (src[p + 2] - src[p] > 12) blueVotes++;
      }
    }
    if (pinkVotes > 2) {
      seenPink = true;
    } else if (seenPink && blueVotes > 2) {
      waistY = y;
      break;
    }
  }

  // 3. Arm separation columns using transparent gap between sleeves and torso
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

  const shoulderY = Math.round(h * 0.345);
  const leftSplitX = new Int32Array(h).fill(-1);
  const rightSplitX = new Int32Array(h).fill(w);
  let prevLeftGap = Math.round(w * 0.245);
  let prevRightGap = Math.round(w * 0.755);
  const initL = findArmGapOuterX(Math.round(h * 0.41), 'LEFT');
  if (initL !== null) prevLeftGap = initL;
  const initR = findArmGapOuterX(Math.round(h * 0.41), 'RIGHT');
  if (initR !== null) prevRightGap = initR;

  for (let y = shoulderY; y <= Math.round(h * 0.64); y++) {
    const lGap = findArmGapOuterX(y, 'LEFT');
    if (lGap !== null && lGap < Math.round(w * 0.30) && lGap > Math.round(w * 0.04)) {
      prevLeftGap = lGap;
    } else if (y > Math.round(h * 0.45) && y < Math.round(h * 0.56)) {
      prevLeftGap = Math.max(Math.round(w * 0.14), prevLeftGap - (y % 4 === 0 ? 1 : 0));
    }
    leftSplitX[y] = prevLeftGap;

    const rGap = findArmGapOuterX(y, 'RIGHT');
    if (rGap !== null && rGap > Math.round(w * 0.70) && rGap < Math.round(w * 0.96)) {
      prevRightGap = rGap;
    } else if (y > Math.round(h * 0.45) && y < Math.round(h * 0.56)) {
      prevRightGap = Math.min(Math.round(w * 0.86), prevRightGap + (y % 4 === 0 ? 1 : 0));
    }
    rightSplitX[y] = prevRightGap;
  }

  // 4. Ankle cuff Y where jeans meet dark navy sneakers (~0.915 * h)
  let ankleY = Math.round(h * 0.915);
  for (let y = Math.round(h * 0.86); y <= Math.round(h * 0.95); y++) {
    let darkShoePx = 0;
    for (let x = Math.round(w * 0.12); x <= Math.round(w * 0.42); x++) {
      if (isOpaque(x, y)) {
        const p = (y * w + x) * 4;
        if (src[p] < 75 && src[p + 1] < 88 && src[p + 2] < 122) {
          darkShoePx++;
        }
      }
    }
    if (darkShoePx >= Math.max(3, Math.round(w * 0.04))) {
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
  const armMaxY = Math.round(h * 0.635);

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

  const leftShoulderCenter = measureRowCenter(leftArmData, shoulderY + 4, Math.round(w * 0.18));
  const rightShoulderCenter = measureRowCenter(rightArmData, shoulderY + 4, Math.round(w * 0.82));
  const hipPivotY = waistY + Math.round(h * 0.032);
  const leftHipCenter = measureRowCenter(leftUpperLegData, hipPivotY + 3, Math.round(crotchX - w * 0.18));
  const rightHipCenter = measureRowCenter(rightUpperLegData, hipPivotY + 3, Math.round(crotchX + w * 0.18));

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
      aCtx.fillStyle = '#E6B2BC';
      aCtx.beginPath();
      aCtx.ellipse(cx, shoulderY + h * 0.008, r * 0.92, h * 0.02, 0, 0, Math.PI * 2);
      aCtx.fill();
      aCtx.restore();
    }
  }

  const torsoCanvas = makePartCanvas(w, h, torsoData);
  const tCtx = torsoCanvas.getContext('2d');
  if (tCtx) {
    tCtx.save();
    tCtx.globalCompositeOperation = 'destination-over';
    tCtx.fillStyle = '#5D86AC';
    tCtx.beginPath();
    tCtx.ellipse(
      crotchX,
      hipPivotY + h * 0.012,
      w * 0.34,
      Math.max(3, crotchY - waistY + h * 0.014),
      0,
      0,
      Math.PI * 2
    );
    tCtx.fill();
    tCtx.fillStyle = '#DFACB6';
    tCtx.beginPath();
    tCtx.ellipse(leftShoulderCenter.x + w * 0.03, shoulderY + h * 0.018, w * 0.09, h * 0.022, 0, 0, Math.PI * 2);
    tCtx.ellipse(rightShoulderCenter.x - w * 0.03, shoulderY + h * 0.018, w * 0.09, h * 0.022, 0, 0, Math.PI * 2);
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
    eyeCenterY: 0.122,
    leftEyeX: 0.40,
    rightEyeX: 0.60,
  };
}

/**
 * Partitions the artist-drawn LEFT or RIGHT side-profile pose into torso+head,
 * front arm, back arm, front leg, and back leg so both arms and legs articulate
 * naturally while preserving 100% of the authentic artwork.
 */
function buildSidePoseRig(pose: HTMLCanvasElement, isRight: boolean): VidiaSideRig {
  const w = pose.width;
  const h = pose.height;
  const ctx = pose.getContext('2d');
  if (!ctx || w < 16 || h < 32) {
    const empty = makePartCanvas(w, h, new Uint8ClampedArray(Math.max(1, w) * Math.max(1, h) * 4));
    return {
      torsoHead: pose,
      frontArm: empty,
      backArm: empty,
      frontLeg: empty,
      backLeg: empty,
      width: w,
      height: h,
      isRight,
      frontShoulderX: isRight ? 0.48 : 0.52,
      frontShoulderY: 0.35,
      backShoulderX: isRight ? 0.30 : 0.70,
      backShoulderY: 0.36,
      hipX: isRight ? 0.47 : 0.53,
      hipY: 0.535,
      eyeX: isRight ? 0.69 : 0.31,
      eyeY: 0.122,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const torsoData = new Uint8ClampedArray(w * h * 4);
  const frontArmData = new Uint8ClampedArray(w * h * 4);
  const backArmData = new Uint8ClampedArray(w * h * 4);
  const frontLegData = new Uint8ClampedArray(w * h * 4);
  const backLegData = new Uint8ClampedArray(w * h * 4);

  const shoulderV = 0.325;
  const waistV = 0.522;
  const crotchV = 0.725;

  for (let y = 0; y < h; y++) {
    const v = y / h;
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

      // Canonical front-facing coordinate u (0 = facing front, 1 = back)
      const u = isRight ? 1 - x / w : x / w;

      // 1. Back arm protruding cleanly behind sweater/hip
      const isBackArm = v >= 0.455 && v <= 0.615 && u >= 0.725;

      // 2. Near/front sleeve & hand contour sweeping down from shoulder to extended hand
      let isFrontArm = false;
      if (v >= shoulderV && v <= 0.615) {
        if (v < 0.45) {
          const t = (v - shoulderV) / (0.45 - shoulderV);
          const uMin = 0.43 - t * 0.14;
          const uMax = 0.63 - t * 0.11;
          isFrontArm = u >= uMin && u <= uMax;
        } else if (v < waistV) {
          const t = (v - 0.45) / (waistV - 0.45);
          const uMin = 0.29 - t * 0.19;
          const uMax = 0.52 - t * 0.12;
          isFrontArm = u >= uMin && u <= uMax;
        } else {
          // Protruding forearm & hand in front of waist/hip
          isFrontArm = u >= 0.06 && u <= 0.34;
        }
      }

      if (isBackArm) {
        copyTo(backArmData);
      } else if (isFrontArm) {
        copyTo(frontArmData);
      } else if (v < waistV) {
        copyTo(torsoData);
      } else {
        if (v <= waistV + 0.014) {
          copyTo(torsoData);
        }
        // Split front/back legs cleanly along the dark inner-thigh seam into crotch gap
        const seamU =
          v < crotchV
            ? 0.60 - ((v - waistV) / (crotchV - waistV)) * 0.10
            : 0.55;
        if (u < seamU) {
          copyTo(frontLegData);
        } else {
          copyTo(backLegData);
        }
      }
    }
  }

  const uToX = (u: number) => (isRight ? (1 - u) * w : u * w);

  const torsoCanvas = makePartCanvas(w, h, torsoData);
  const tCtx = torsoCanvas.getContext('2d');
  if (tCtx) {
    // Soft pink sweater backing behind near sleeve & denim hip backing behind waist so rotation never leaves holes
    tCtx.save();
    tCtx.globalCompositeOperation = 'destination-over';
    tCtx.fillStyle = '#E6B7C1';
    tCtx.beginPath();
    tCtx.ellipse(uToX(0.47), h * 0.425, w * 0.15, h * 0.09, isRight ? -0.35 : 0.35, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.fillStyle = '#5D86AC';
    tCtx.beginPath();
    tCtx.ellipse(uToX(0.54), h * 0.535, w * 0.18, h * 0.032, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.restore();
  }

  const frontLegCanvas = makePartCanvas(w, h, frontLegData);
  const backLegCanvas = makePartCanvas(w, h, backLegData);
  for (const [legCanvas, cx] of [
    [frontLegCanvas, uToX(0.49)],
    [backLegCanvas, uToX(0.60)],
  ] as const) {
    const lCtx = legCanvas.getContext('2d');
    if (lCtx) {
      lCtx.save();
      lCtx.globalCompositeOperation = 'destination-over';
      lCtx.fillStyle = '#5D86AC';
      lCtx.beginPath();
      lCtx.ellipse(cx, h * 0.532, w * 0.11, h * 0.025, 0, 0, Math.PI * 2);
      lCtx.fill();
      lCtx.restore();
    }
  }

  const backArmCanvas = makePartCanvas(w, h, backArmData);
  const baCtx = backArmCanvas.getContext('2d');
  if (baCtx) {
    baCtx.save();
    baCtx.globalCompositeOperation = 'destination-over';
    baCtx.fillStyle = '#D19BA7';
    baCtx.beginPath();
    baCtx.ellipse(uToX(0.75), h * 0.465, w * 0.06, h * 0.025, 0, 0, Math.PI * 2);
    baCtx.fill();
    baCtx.restore();
  }

  const frontArmCanvas = makePartCanvas(w, h, frontArmData);
  const faCtx = frontArmCanvas.getContext('2d');
  if (faCtx) {
    faCtx.save();
    faCtx.globalCompositeOperation = 'destination-over';
    faCtx.fillStyle = '#E6B7C1';
    faCtx.beginPath();
    faCtx.ellipse(uToX(0.52), h * 0.355, w * 0.075, h * 0.025, 0, 0, Math.PI * 2);
    faCtx.fill();
    faCtx.restore();
  }

  return {
    torsoHead: torsoCanvas,
    frontArm: frontArmCanvas,
    backArm: backArmCanvas,
    frontLeg: frontLegCanvas,
    backLeg: backLegCanvas,
    width: w,
    height: h,
    isRight,
    frontShoulderX: isRight ? 1 - 0.52 : 0.52,
    frontShoulderY: 0.355,
    backShoulderX: isRight ? 1 - 0.70 : 0.70,
    backShoulderY: 0.365,
    hipX: isRight ? 1 - 0.53 : 0.53,
    hipY: 0.535,
    eyeX: isRight ? 1 - 0.31 : 0.31,
    eyeY: 0.122,
  };
}

/**
 * Loads Vidia's two official PNG assets (front portrait + 3-pose left/right/up sheet),
 * extracts clean poses, and builds articulated 4-directional rigs at exact 96px Player scale.
 */
export function preloadVidiaSprite(): Promise<VidiaRigBundle | null> {
  if (cachedVidiaRigs) return Promise.resolve(cachedVidiaRigs);
  if (vidiaLoadingPromise) return vidiaLoadingPromise;

  vidiaLoadingPromise = Promise.all([loadImage(VIDIA_SPRITE_URL), loadImage(VIDIA_SHEET_URL)])
    .then(([frontImg, sheetImg]) => {
      if (!frontImg) return null;
      const frontClean = extractTightCroppedCanvas(frontImg);
      const downRig = buildFrontBackRig(frontClean, false);

      let leftRig: VidiaSideRig | null = null;
      let rightRig: VidiaSideRig | null = null;
      let upRig: VidiaFrontBackRig | null = null;

      if (sheetImg) {
        const poses = extractConnectedSheetPoses(sheetImg);
        if (poses[0]) leftRig = buildSidePoseRig(poses[0], false);
        if (poses[1]) rightRig = buildSidePoseRig(poses[1], true);
        if (poses[2]) upRig = buildFrontBackRig(poses[2], true);
      }

      const bundle: VidiaRigBundle = {
        down: downRig,
        up: upRig,
        left: leftRig,
        right: rightRig,
      };
      cachedVidiaRigs = bundle;
      return bundle;
    })
    .catch(() => null);

  return vidiaLoadingPromise;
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

function drawFrontBackVidia(
  ctx: CanvasRenderingContext2D,
  rig: VidiaFrontBackRig,
  isUp: boolean,
  params: VidiaDrawParams,
  phase: number,
  idleBreath: number,
  isBlinking: boolean
) {
  const drawH = VIDIA_TARGET_HEIGHT;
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
    bodyDropY = (1 - Math.abs(c)) * 1.25;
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
      scaleY: 1 - f * 0.08 - b * 0.10,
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

  // 1. Occluded arms behind torso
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

  // 2. Legs & sneakers tracking exact ankle positions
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

  // 3. Torso + Head + Blink + Front Arms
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
    ctx.fillStyle = '#F3C4B2';
    ctx.beginPath();
    ctx.ellipse(lx, eyeY, 2.2, 1.45, 0, 0, Math.PI * 2);
    ctx.ellipse(rx, eyeY, 2.2, 1.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#33202A';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(lx - 1.9, eyeY + 0.1);
    ctx.quadraticCurveTo(lx, eyeY + 1.0, lx + 1.9, eyeY + 0.1);
    ctx.moveTo(rx - 1.9, eyeY + 0.1);
    ctx.quadraticCurveTo(rx, eyeY + 1.0, rx + 1.9, eyeY + 0.1);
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

function drawSideSpriteVidia(
  ctx: CanvasRenderingContext2D,
  rig: VidiaSideRig,
  params: VidiaDrawParams,
  phase: number,
  idleBreath: number,
  isBlinking: boolean
) {
  const drawH = VIDIA_TARGET_HEIGHT;
  const drawW = drawH * (rig.width / Math.max(1, rig.height));
  const dirSign = rig.isRight ? -1 : 1;

  // Base pose in Vidia_3 has front leg stepped forward (+0.18) and back leg back (-0.21)
  let frontLegRel = -0.18;
  let backLegRel = 0.21;
  let frontArmRel = 0.12;
  let backArmRel = -0.12;
  let torsoLean = idleBreath * 0.008;
  let bodyBobY = -idleBreath * 0.35;

  const isSettling = !params.isMoving && Math.abs(Math.sin(phase)) > 0.015;
  const isWalkingActive = params.isMoving || isSettling;

  if (isWalkingActive) {
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    frontLegRel = -0.18 + s * 0.24;
    backLegRel = 0.21 - s * 0.24;
    frontArmRel = -s * 0.22;
    backArmRel = s * 0.22;
    torsoLean = 0.035 + Math.abs(s) * 0.02;
    bodyBobY = -Math.abs(c) * 1.15;
  }

  // Ground-lock lowest sneaker sole to y = 0 when legs rotate
  const legLenPx = (1 - rig.hipY) * drawH;
  const worldFrontA = 0.18 + frontLegRel;
  const worldBackA = -0.21 + backLegRel;
  const lowestDrop = Math.max(Math.cos(worldFrontA), Math.cos(worldBackA)) * legLenPx;
  const groundFixY = legLenPx - lowestDrop;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(0, groundFixY + bodyBobY);

  // 1. Far/back arm behind torso
  drawRigPart(
    ctx,
    rig.backArm,
    drawW,
    drawH,
    rig.backShoulderX,
    rig.backShoulderY,
    dirSign * backArmRel,
    0,
    0,
    1,
    1
  );

  // 2. Back leg & front leg pivoting cleanly from hip
  const frontInFront = !params.isMoving || Math.sin(phase) >= -0.35;
  if (frontInFront) {
    drawRigPart(ctx, rig.backLeg, drawW, drawH, rig.hipX, rig.hipY, dirSign * backLegRel);
    drawRigPart(ctx, rig.frontLeg, drawW, drawH, rig.hipX, rig.hipY, dirSign * frontLegRel);
  } else {
    drawRigPart(ctx, rig.frontLeg, drawW, drawH, rig.hipX, rig.hipY, dirSign * frontLegRel);
    drawRigPart(ctx, rig.backLeg, drawW, drawH, rig.hipX, rig.hipY, dirSign * backLegRel);
  }

  // 3. Torso + Head + Side Blink + Front Arm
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
    ctx.fillStyle = '#F3C4B2';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 2.0, 1.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#33202A';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(ex - 1.7, ey + 0.1);
    ctx.quadraticCurveTo(ex, ey + 0.9, ex + 1.7, ey + 0.1);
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

export function drawVidiaCharacter(ctx: CanvasRenderingContext2D, params: VidiaDrawParams) {
  if (!cachedVidiaRigs && !vidiaLoadingPromise) {
    void preloadVidiaSprite();
  }

  const px = params.x * TILE_SIZE;
  const py = params.y * TILE_SIZE;
  const drawH = VIDIA_TARGET_HEIGHT;

  const phase = params.walkCycle;
  const isSettling = !params.isMoving && Math.abs(Math.sin(phase)) > 0.015;
  const isWalkingActive = params.isMoving || isSettling;
  const stride = isWalkingActive ? Math.sin(phase) : 0;
  const idleBreath = !isWalkingActive ? Math.sin(params.elapsedTime * 2.2) : 0;
  const blinkMod = (params.elapsedTime + 1.45) % 3.85;
  const isBlinking = blinkMod > 3.71;

  const isSide = params.facingDir === 'LEFT' || params.facingDir === 'RIGHT';

  ctx.save();
  ctx.translate(px, py);

  // 1. Ground-locked contact shadow matched 1:1 to Player
  const shadowY = 1.2;
  const shadowShiftX = isWalkingActive && !isSide ? Math.cos(phase) * 1.15 : 0;
  const strideStretch = isWalkingActive ? Math.abs(stride) * (isSide ? 4.2 : 1.1) : 0;
  const shadowRx = (isSide ? 15.0 : 16.5) + strideStretch;
  const shadowRy = 5.4;
  const shadowGrad = ctx.createRadialGradient(shadowShiftX, shadowY, 2.2, shadowShiftX, shadowY, shadowRx + 2);
  shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.36)');
  shadowGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.16)');
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(shadowShiftX, shadowY, Math.max(8, shadowRx), shadowRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Render Vidia from official 4-directional sprite rigs at exact 96px height
  if (cachedVidiaRigs) {
    if (params.facingDir === 'LEFT' && cachedVidiaRigs.left) {
      drawSideSpriteVidia(ctx, cachedVidiaRigs.left, params, phase, idleBreath, isBlinking);
    } else if (params.facingDir === 'RIGHT' && cachedVidiaRigs.right) {
      drawSideSpriteVidia(ctx, cachedVidiaRigs.right, params, phase, idleBreath, isBlinking);
    } else if (params.facingDir === 'UP' && cachedVidiaRigs.up) {
      drawFrontBackVidia(ctx, cachedVidiaRigs.up, true, params, phase, idleBreath, false);
    } else {
      drawFrontBackVidia(ctx, cachedVidiaRigs.down, false, params, phase, idleBreath, isBlinking);
    }
  } else {
    // Minimal 96px-proportional loading silhouette while sprites decode
    ctx.fillStyle = '#E4789D';
    ctx.beginPath();
    ctx.arc(0, -76, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ECC0C9';
    ctx.beginPath();
    ctx.roundRect(-11, -61, 22, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#5D86AC';
    ctx.beginPath();
    ctx.roundRect(-9, -36, 8, 34, 4);
    ctx.roundRect(1, -36, 8, 34, 4);
    ctx.fill();
  }

  // 3. Readable name label cleanly above Vidia's 96px hijab crown
  const labelOffset = params.isMoving ? -Math.abs(Math.cos(phase)) * 1.0 : -idleBreath * 0.35;
  ctx.save();
  ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const labelY = -drawH - 6 + labelOffset;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(12, 10, 9, 0.86)';
  ctx.strokeText('Vidia', 0, labelY);
  ctx.fillStyle = '#FBCFE8';
  ctx.fillText('Vidia', 0, labelY);
  ctx.restore();

  ctx.restore();
}
