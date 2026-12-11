import { DynamicCollider, NPC_COLLISION_RADIUS, canStandAtStatic, stepNpcTowardTarget } from './collision';
import { RUMAH_JONI_LAYOUT, TILE_SIZE } from './maps';
import { findNearestWalkableTile, Waypoint } from './pathfinding';
import type { FacingDir } from './renderer';
import { SceneId, WorldObject } from '../types/game';

export const JONI_SPRITE_URL = '/assets/aistudio/joni_1_ab83f1e7.png';
export const JONI_SHEET_URL = '/assets/aistudio/joni_3_140b40c7.png';
const JONI_TARGET_HEIGHT = TILE_SIZE * 2; // 96px standard character scale

export const JONI_TIME_DEPART_HOME = 600; // 10:00 — keluar dari rumah Area 1B
export const JONI_TIME_ARRIVE_LAB = 625;   // 10:25 — tiba di pelataran Lab PT TMD (Area 1C)
export const JONI_TIME_DEPART_LAB = 935;   // 15:35 — selesai riset & bersiap pulang
export const JONI_TIME_RETURN_HOME = 960;  // 16:00 — kembali masuk ke rumah Area 1B

export type JoniPhaseKind =
  | 'AT_HOME'
  | 'LEAVING_HOME'
  | 'LAB_RESEARCH'
  | 'RETURNING_HOME';

export interface JoniDrawParams {
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  elapsedTime: number;
}

export interface JoniRuntimeState {
  visible: boolean;
  scene: SceneId;
  phase: JoniPhaseKind;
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

interface JoniPatrolWaypoint {
  x: number;
  y: number;
  face: FacingDir;
  pauseSec: number;
  activityNote: string;
}

// Waypoints at Bukit Kalabas (Area 1C) around Lab PT TMD & Kalabas research slopes
const LAB_RESEARCH_WAYPOINTS: JoniPatrolWaypoint[] = [
  {
    x: 28.5,
    y: 24.5,
    face: 'UP',
    pauseSec: 4.8,
    activityNote: 'Memeriksa sensor telemetri mikrokontroler PT TMD di dekat pagar timur Lab.',
  },
  {
    x: 22.0,
    y: 25.0,
    face: 'RIGHT',
    pauseSec: 5.2,
    activityNote: 'Mencatat komputasi data tanah dan kode pemrograman analisis botani Kalabas.',
  },
  {
    x: 25.0,
    y: 28.5,
    face: 'UP',
    pauseSec: 4.2,
    activityNote: 'Memantau aktivitas robot pelindung dan sensor cuaca Bukit Kalabas.',
  },
  {
    x: 18.2,
    y: 24.2,
    face: 'LEFT',
    pauseSec: 4.6,
    activityNote: 'Mengukur kelembapan air terjun alami untuk kalibrasi algoritma riset botani.',
  },
];

// Area 1B transit points between Rumah Joni and north road
const HOME_DOOR_POS = { x: RUMAH_JONI_LAYOUT.talkPos.x, y: RUMAH_JONI_LAYOUT.talkPos.y };
const AREA_1B_ROAD_JUNCTION = { x: 33.0, y: 37.0 };
const AREA_1B_NORTH_TRANSIT = { x: 33.0, y: 26.5 };

export function createInitialJoniRuntime(): JoniRuntimeState {
  return {
    visible: false,
    scene: 'AREA_1D',
    phase: 'AT_HOME',
    x: HOME_DOOR_POS.x,
    y: HOME_DOOR_POS.y,
    facingDir: 'DOWN',
    isMoving: false,
    walkCycle: 0,
    patrolIdx: 0,
    pauseTimer: 2.0,
    path: [],
    lastMinute: -1,
    blockedTimer: 0,
    repathCooldown: 0,
  };
}

export function getJoniPhaseForTime(timeMinutes: number): JoniPhaseKind {
  if (timeMinutes < JONI_TIME_DEPART_HOME) return 'AT_HOME';
  if (timeMinutes < JONI_TIME_ARRIVE_LAB) return 'LEAVING_HOME';
  if (timeMinutes < JONI_TIME_DEPART_LAB) return 'LAB_RESEARCH';
  if (timeMinutes < JONI_TIME_RETURN_HOME) return 'RETURNING_HOME';
  return 'AT_HOME';
}

export function getJoniDialogueInfo(
  playerName: string,
  timeMinutes: number,
  phase: JoniPhaseKind,
  scene: SceneId
): {
  locationLabel: string;
  statusHeadline: string;
  greeting: string;
} {
  const name = playerName.trim() || 'Kak';

  if (phase === 'LEAVING_HOME' || (phase === 'AT_HOME' && timeMinutes < JONI_TIME_DEPART_HOME)) {
    if (phase === 'LEAVING_HOME') {
      return {
        locationLabel: 'Area 1B · Jalan Aspal Menuju Bukit Kalabas',
        statusHeadline: 'Berangkat Riset Lapangan (10.00 – 10.25)',
        greeting: `Hai ${name}! Jam 10.00 ini aku mulai berangkat ke Bukit Kalabas untuk mengambil data sensor Lab PT TMD. Kakak mau ke kebun juga?`,
      };
    }
    return {
      locationLabel: 'Area 1B · Rumah Bu Nurwati & Joni',
      statusHeadline: 'Di Rumah Menyiapkan Riset (Sebelum 10.00)',
      greeting: `Selamat pagi, ${name}! Ibu Nurwati sudah berangkat dinas ke Lab dari jam 06.00 pagi. Aku sedang mengecek modul sensor dan laptop sebelum keluar riset pukul 10.00 nanti.`,
    };
  }

  if (phase === 'LAB_RESEARCH' || scene === 'LAB') {
    return {
      locationLabel: 'Area 1C · Pelataran Riset Lab Bukit Kalabas',
      statusHeadline: 'Riset Teknologi & Pemrograman Botani (10.25 – 15.35)',
      greeting: `Halo ${name}! Pas banget ketemu di Bukit Kalabas. Aku sedang menguji script Python dan sensor telemetri tanah untuk beasiswa PT TMD-ku. Data mikroklimat Kalabas di sini menarik banget!`,
    };
  }

  if (phase === 'RETURNING_HOME') {
    return {
      locationLabel: 'Area 1B · Jalan Pulang ke Rumah Pra-Tikungan',
      statusHeadline: 'Perjalanan Pulang Riset (15.35 – 16.00)',
      greeting: `Sore ${name}! Data riset hari ini sudah selesai kusimpan ke cloud. Aku sedang jalan santai pulang ke rumah sebelum Ibu pulang dinas pukul 18.00 nanti.`,
    };
  }

  return {
    locationLabel: 'Area 1B · Rumah Bu Nurwati & Joni',
    statusHeadline: 'Istirahat & Menemani Ibu di Rumah (Malam Hari)',
    greeting: `Selamat malam, ${name}! Terima kasih sudah mampir ke rumah kami. Ibu dan aku baru saja selesai makan malam sambil membahas perkembangan kebun dan desa.`,
  };
}

function clampWalkable(scene: SceneId, x: number, y: number, worldObjects: WorldObject[]): { x: number; y: number } {
  if (canStandAtStatic(scene, x, y, worldObjects, NPC_COLLISION_RADIUS)) {
    return { x, y };
  }
  const safe = findNearestWalkableTile(scene, x, y, worldObjects, 3, true);
  return safe ? { x: safe.tx + 0.5, y: safe.ty + 0.5 } : { x, y };
}

export function syncJoniRuntimeToTime(
  jr: JoniRuntimeState,
  timeMinutes: number,
  worldObjects: WorldObject[]
): void {
  const phase = getJoniPhaseForTime(timeMinutes);
  jr.phase = phase;
  jr.lastMinute = timeMinutes;
  jr.path = [];
  jr.isMoving = false;

  if (phase === 'AT_HOME') {
    jr.visible = false;
    jr.scene = 'AREA_1D';
    jr.x = HOME_DOOR_POS.x;
    jr.y = HOME_DOOR_POS.y;
    jr.facingDir = 'DOWN';
    return;
  }

  jr.visible = true;

  if (phase === 'LEAVING_HOME') {
    jr.scene = 'AREA_1D';
    const frac = (timeMinutes - JONI_TIME_DEPART_HOME) / (JONI_TIME_ARRIVE_LAB - JONI_TIME_DEPART_HOME);
    if (frac < 0.4) {
      const t = frac / 0.4;
      jr.x = HOME_DOOR_POS.x + (AREA_1B_ROAD_JUNCTION.x - HOME_DOOR_POS.x) * t;
      jr.y = HOME_DOOR_POS.y + (AREA_1B_ROAD_JUNCTION.y - HOME_DOOR_POS.y) * t;
      jr.facingDir = 'LEFT';
    } else {
      const t = (frac - 0.4) / 0.6;
      jr.x = AREA_1B_ROAD_JUNCTION.x + (AREA_1B_NORTH_TRANSIT.x - AREA_1B_ROAD_JUNCTION.x) * t;
      jr.y = AREA_1B_ROAD_JUNCTION.y + (AREA_1B_NORTH_TRANSIT.y - AREA_1B_ROAD_JUNCTION.y) * t;
      jr.facingDir = 'UP';
    }
    const safe = clampWalkable('AREA_1D', jr.x, jr.y, worldObjects);
    jr.x = safe.x;
    jr.y = safe.y;
    return;
  }

  if (phase === 'RETURNING_HOME') {
    jr.scene = 'AREA_1D';
    const frac = (timeMinutes - JONI_TIME_DEPART_LAB) / (JONI_TIME_RETURN_HOME - JONI_TIME_DEPART_LAB);
    if (frac < 0.6) {
      const t = frac / 0.6;
      jr.x = AREA_1B_NORTH_TRANSIT.x + (AREA_1B_ROAD_JUNCTION.x - AREA_1B_NORTH_TRANSIT.x) * t;
      jr.y = AREA_1B_NORTH_TRANSIT.y + (AREA_1B_ROAD_JUNCTION.y - AREA_1B_NORTH_TRANSIT.y) * t;
      jr.facingDir = 'DOWN';
    } else {
      const t = (frac - 0.6) / 0.4;
      jr.x = AREA_1B_ROAD_JUNCTION.x + (HOME_DOOR_POS.x - AREA_1B_ROAD_JUNCTION.x) * t;
      jr.y = AREA_1B_ROAD_JUNCTION.y + (HOME_DOOR_POS.y - AREA_1B_ROAD_JUNCTION.y) * t;
      jr.facingDir = 'RIGHT';
    }
    const safe = clampWalkable('AREA_1D', jr.x, jr.y, worldObjects);
    jr.x = safe.x;
    jr.y = safe.y;
    return;
  }

  // LAB_RESEARCH (10:25 - 15:35)
  jr.scene = 'LAB';
  const progress = (timeMinutes - JONI_TIME_ARRIVE_LAB) / (JONI_TIME_DEPART_LAB - JONI_TIME_ARRIVE_LAB);
  const idx = Math.floor(((progress * 3.5) % 1) * LAB_RESEARCH_WAYPOINTS.length);
  const wp = LAB_RESEARCH_WAYPOINTS[idx] ?? LAB_RESEARCH_WAYPOINTS[0];
  const safe = clampWalkable('LAB', wp.x, wp.y, worldObjects);
  jr.x = safe.x;
  jr.y = safe.y;
  jr.facingDir = wp.face;
  jr.patrolIdx = (idx + 1) % LAB_RESEARCH_WAYPOINTS.length;
}

export function stepJoniRuntime(
  jr: JoniRuntimeState,
  timeMinutes: number,
  worldDt: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[] = [],
  freezeForTalk = false
): void {
  const nextPhase = getJoniPhaseForTime(timeMinutes);

  if (nextPhase === 'AT_HOME') {
    jr.visible = false;
    jr.phase = 'AT_HOME';
    jr.isMoving = false;
    jr.path = [];
    jr.blockedTimer = 0;
    jr.lastMinute = timeMinutes;
    return;
  }

  jr.visible = true;

  if (freezeForTalk && jr.visible) {
    jr.isMoving = false;
    jr.lastMinute = timeMinutes;
    return;
  }

  const largeJump = jr.lastMinute >= 0 && Math.abs(timeMinutes - jr.lastMinute) > 15;
  if (largeJump) {
    syncJoniRuntimeToTime(jr, timeMinutes, worldObjects);
    return;
  }
  jr.lastMinute = timeMinutes;

  const moveToward = (target: { x: number; y: number }, speedTiles: number): boolean =>
    stepNpcTowardTarget(jr.scene, 'joni', jr, target, speedTiles, worldDt, worldObjects, colliders, {
      arriveDist: 0.22,
      radius: NPC_COLLISION_RADIUS,
      walkCycleFactor: 6.2,
    });

  if (nextPhase === 'LEAVING_HOME') {
    jr.phase = 'LEAVING_HOME';
    if (jr.scene !== 'AREA_1D') {
      syncJoniRuntimeToTime(jr, timeMinutes, worldObjects);
      return;
    }
    // Walk out from house to road then head north
    const dJunction = Math.hypot(AREA_1B_ROAD_JUNCTION.x - jr.x, AREA_1B_ROAD_JUNCTION.y - jr.y);
    if (dJunction > 0.45 && jr.y > AREA_1B_ROAD_JUNCTION.y - 0.5) {
      moveToward(AREA_1B_ROAD_JUNCTION, 1.85);
    } else {
      moveToward(AREA_1B_NORTH_TRANSIT, 2.0);
    }
    return;
  }

  if (nextPhase === 'LAB_RESEARCH') {
    jr.phase = 'LAB_RESEARCH';
    if (jr.scene !== 'LAB') {
      jr.scene = 'LAB';
      const initialWp = LAB_RESEARCH_WAYPOINTS[0];
      const safe = clampWalkable('LAB', initialWp.x, initialWp.y, worldObjects);
      jr.x = safe.x;
      jr.y = safe.y;
      jr.facingDir = initialWp.face;
      jr.patrolIdx = 1;
      jr.pauseTimer = initialWp.pauseSec;
      return;
    }

    if (jr.pauseTimer > 0) {
      jr.pauseTimer = Math.max(0, jr.pauseTimer - worldDt);
      jr.isMoving = false;
      if (jr.pauseTimer <= 0) {
        jr.patrolIdx = (jr.patrolIdx + 1) % LAB_RESEARCH_WAYPOINTS.length;
        jr.path = [];
      }
      return;
    }

    const wp = LAB_RESEARCH_WAYPOINTS[jr.patrolIdx % LAB_RESEARCH_WAYPOINTS.length];
    const arrived = moveToward({ x: wp.x, y: wp.y }, 1.8);
    if (arrived) {
      jr.facingDir = wp.face;
      jr.isMoving = false;
      jr.path = [];
      jr.pauseTimer = wp.pauseSec;
    }
    return;
  }

  if (nextPhase === 'RETURNING_HOME') {
    jr.phase = 'RETURNING_HOME';
    if (jr.scene === 'LAB') {
      jr.scene = 'AREA_1D';
      const safe = clampWalkable('AREA_1D', AREA_1B_NORTH_TRANSIT.x, AREA_1B_NORTH_TRANSIT.y, worldObjects);
      jr.x = safe.x;
      jr.y = safe.y;
      jr.facingDir = 'DOWN';
      jr.path = [];
      return;
    }

    if (jr.scene === 'AREA_1D') {
      const dJunction = Math.hypot(AREA_1B_ROAD_JUNCTION.x - jr.x, AREA_1B_ROAD_JUNCTION.y - jr.y);
      if (dJunction > 0.45 && jr.y < AREA_1B_ROAD_JUNCTION.y) {
        moveToward(AREA_1B_ROAD_JUNCTION, 2.0);
      } else {
        const arrivedAtDoor = moveToward(HOME_DOOR_POS, 1.85);
        if (arrivedAtDoor) {
          jr.visible = false;
          jr.phase = 'AT_HOME';
        }
      }
    }
  }
}

// ============================================================================
// 4-DIRECTION SPRITE RIG FOR JONI
// ============================================================================

interface JoniRigBundle {
  down: HTMLCanvasElement; // front view from joni_1
  up: HTMLCanvasElement;   // back view from joni_3 (center slice)
  left: HTMLCanvasElement; // left profile from joni_3 (right slice)
  right: HTMLCanvasElement;// right profile from joni_3 (left slice)
}

let cachedJoniRig: JoniRigBundle | null = null;
let joniLoadingPromise: Promise<void> | null = null;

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
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const temp = document.createElement('canvas');
  temp.width = w;
  temp.height = h;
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
  const runs: Array<[number, number]> = [];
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
      if (x - 1 - runStart >= 12) runs.push([runStart, x - 1]);
      runStart = null;
    }
  }
  if (runStart !== null && w - 1 - runStart >= 12) {
    runs.push([runStart, w - 1]);
  }

  const slices =
    runs.length >= 3
      ? [...runs]
          .sort((a, b) => b[1] - b[0] - (a[1] - a[0]))
          .slice(0, 3)
          .sort((a, b) => a[0] - b[0])
      : [
          [0, Math.round(w * 0.3)],
          [Math.round(w * 0.31), Math.round(w * 0.69)],
          [Math.round(w * 0.7), w - 1],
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

export function preloadJoniAssets(): Promise<void> {
  if (cachedJoniRig) return Promise.resolve();
  if (joniLoadingPromise) return joniLoadingPromise;

  joniLoadingPromise = new Promise<void>((resolve) => {
    let frontImg: HTMLImageElement | null = null;
    let sheetImg: HTMLImageElement | null = null;
    let loadedCount = 0;

    const checkBoth = () => {
      loadedCount++;
      if (loadedCount < 2) return;

      try {
        if (!frontImg || !sheetImg) {
          resolve();
          return;
        }

        const downCanvas = extractTightCroppedCanvas(frontImg);
        const sheetPoses = extractTurnaroundPoses(sheetImg);

        // sheetPoses:
        // [0] = Left figure in turnaround sheet (profile facing right -> RIGHT)
        // [1] = Center figure in turnaround sheet (back of head & back of sweater -> UP)
        // [2] = Right figure in turnaround sheet (profile facing left -> LEFT)
        const rightCanvas = sheetPoses[0] ?? downCanvas;
        const upCanvas = sheetPoses[1] ?? downCanvas;
        const leftCanvas = sheetPoses[2] ?? downCanvas;

        cachedJoniRig = {
          down: downCanvas,
          up: upCanvas,
          left: leftCanvas,
          right: rightCanvas,
        };
      } catch {
        // Fallback gracefully if canvas extraction fails
      }
      resolve();
    };

    frontImg = new Image();
    frontImg.crossOrigin = 'anonymous';
    frontImg.src = JONI_SPRITE_URL;
    frontImg.onload = checkBoth;
    frontImg.onerror = checkBoth;

    sheetImg = new Image();
    sheetImg.crossOrigin = 'anonymous';
    sheetImg.src = JONI_SHEET_URL;
    sheetImg.onload = checkBoth;
    sheetImg.onerror = checkBoth;
  });

  return joniLoadingPromise;
}

export function drawJoniCharacter(ctx: CanvasRenderingContext2D, params: JoniDrawParams): void {
  const px = params.x * TILE_SIZE;
  const py = params.y * TILE_SIZE;
  const facingDir = params.facingDir ?? 'DOWN';
  const isMoving = Boolean(params.isMoving);
  const walkCycle = params.walkCycle ?? 0;
  const elapsedTime = params.elapsedTime ?? 0;

  if (!cachedJoniRig) {
    void preloadJoniAssets();
  }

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

  if (cachedJoniRig) {
    let spriteCanvas: HTMLCanvasElement = cachedJoniRig.down;
    if (facingDir === 'UP') {
      spriteCanvas = cachedJoniRig.up;
    } else if (facingDir === 'LEFT') {
      spriteCanvas = cachedJoniRig.left;
    } else if (facingDir === 'RIGHT') {
      spriteCanvas = cachedJoniRig.right;
    }

    const drawH = JONI_TARGET_HEIGHT;
    const drawW = (spriteCanvas.width / Math.max(1, spriteCanvas.height)) * drawH;
    const walkBounce = isWalkingActive
      ? -Math.abs(Math.sin(walkCycle)) * 2.7
      : Math.sin(elapsedTime * 2.0) * 0.45;
    const sway = isWalkingActive
      ? Math.sin(walkCycle) * 0.036
      : Math.sin(elapsedTime * 1.6) * 0.005;
    const forwardLean = isWalkingActive
      ? (facingDir === 'LEFT' ? -0.042 : facingDir === 'RIGHT' ? 0.042 : facingDir === 'UP' ? -0.02 : 0.022)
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

    // Natural blinking effect for front view
    if (facingDir === 'DOWN') {
      const blinkWindow = (elapsedTime + 0.6) % 4.6;
      if (blinkWindow > 4.42) {
        // Position of glasses/eyes
        const ey = -drawH + drawH * 0.138;
        const lx = -drawW * 0.5 + drawW * 0.40;
        const rx = -drawW * 0.5 + drawW * 0.60;
        ctx.fillStyle = '#E5A97C';
        ctx.fillRect(lx - 2.6, ey - 1.2, 5.2, 2.4);
        ctx.fillRect(rx - 2.6, ey - 1.2, 5.2, 2.4);
        ctx.fillStyle = '#1C1917';
        ctx.fillRect(lx - 2.4, ey + 0.2, 4.8, 1.2);
        ctx.fillRect(rx - 2.4, ey + 0.2, 4.8, 1.2);
      }
    }

    ctx.restore();
  } else {
    // Minimal fallback silhouette while decoding
    ctx.save();
    ctx.fillStyle = '#115E59';
    ctx.beginPath();
    ctx.arc(px, py - 58, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78716C';
    ctx.fillRect(px - 9, py - 46, 18, 42);
    ctx.restore();
  }

  // Floating crisp nameplate with teal researcher badge
  ctx.save();
  ctx.font = 'bold 10px sans-serif';
  const label = 'Joni';
  const lw = ctx.measureText(label).width;
  const lx = px - lw / 2 - 7;
  const ly = py - 96;
  ctx.fillStyle = 'rgba(24, 24, 27, 0.86)';
  ctx.beginPath();
  ctx.roundRect(lx, ly, lw + 14, 18, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20, 184, 166, 0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Mini teal dot indicating student researcher role
  ctx.fillStyle = '#14B8A6';
  ctx.beginPath();
  ctx.arc(lx + 6, ly + 9, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F5F5F4';
  ctx.fillText(label, lx + 12, ly + 13);
  ctx.restore();
}
