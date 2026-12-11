import { isVidiaUnlocked } from '../data/cropsAndItems';
import { VENDING_MACHINE_FOOTPRINT } from '../data/vendingItems';
import { SceneId, Season, WorldObject } from '../types/game';
import { TILE_SIZE } from './maps';
import {
  canStandAtStatic,
  DynamicCollider,
  getFacingFromDelta,
  moveWithSlide,
  NPC_COLLISION_RADIUS,
  resolveEntityOverlap,
  ROBOT_API_COLLISION_RADIUS,
  stepNpcTowardTarget,
} from './collision';
import { findNearestWalkableTile, findPathToTile, Waypoint } from './pathfinding';
import type { FacingDir } from './renderer';
import { getRobotTanahDrawWidth } from './robotRenderer';

export const NIDYA_SPRITE_URL = '/assets/aistudio/Nidya_1_789e413e.png';
const NIDYA_SHEET_URL = '/assets/aistudio/Nidya_3_11fae745.png';
export const ROBOT_API_SPRITE_URL = '/assets/aistudio/Robot_Api_1_57799c2d.png';
const ROBOT_API_SHEET_URL = '/assets/aistudio/Robot_Api_3_724b37d9.png';

const NIDYA_TARGET_HEIGHT = TILE_SIZE * 2; // 96px — persis sama dengan Player & Vidia
const ROBOT_API_WIDTH_RATIO = 1.8; // 1.8x lebar Robot Tanah

const NIDYA_TIME_LAB_START = 960; // 16:00 tiba di Lab PT TMD (Area 1C)
const NIDYA_TIME_DEPART_LAB = 990; // 16:30 mulai berjalan dari Lab PT TMD -> Vending -> Arcade
const NIDYA_TIME_VENDING_ARRIVE = 1090; // 18:10 tiba di Vending Machine TMD (Area 1A)
const NIDYA_TIME_ARCADE_PATROL = 1125; // 18:45 lanjut jalan antara Vending Machine & Arcade AVG by TMD
const NIDYA_TIME_DEPARTED = 1320; // 22:00 selesai & meninggalkan peta

const NIDYA_LAB_WAIT_POS = { x: 25.0, y: 18.8 };
const NIDYA_VENDING_WAIT_POS = {
  x: VENDING_MACHINE_FOOTPRINT.spawnX,
  y: VENDING_MACHINE_FOOTPRINT.spawnY + 0.15,
};
const NIDYA_ARCADE_WAIT_POS = { x: 40.5, y: 22.8 };

const NIDYA_PATROL_WAYPOINTS: Array<{ x: number; y: number; face: FacingDir }> = [
  { x: NIDYA_ARCADE_WAIT_POS.x, y: NIDYA_ARCADE_WAIT_POS.y, face: 'UP' },
  { x: 45.4, y: 22.8, face: 'RIGHT' },
  { x: 45.4, y: 16.8, face: 'UP' },
  { x: NIDYA_VENDING_WAIT_POS.x, y: NIDYA_VENDING_WAIT_POS.y, face: 'UP' },
  { x: 45.4, y: 16.8, face: 'DOWN' },
  { x: 45.4, y: 22.8, face: 'LEFT' },
];

type NidyaPhaseKind =
  | 'ABSENT'
  | 'LAB_WAIT'
  | 'DEPART_LAB'
  | 'TRANSIT_ORCHARD'
  | 'TO_VENDING'
  | 'VENDING_WAIT'
  | 'ARCADE_PATROL';

export interface NidyaDrawParams {
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  elapsedTime: number;
}

export interface RobotApiDrawParams {
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  elapsedTime: number;
}

export interface NidyaRuntimeState {
  visible: boolean;
  scene: SceneId;
  phase: NidyaPhaseKind;
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  patrolIdx: number;
  pauseTimer: number;
  path: Waypoint[];
  lastMinute: number;
  // Bodyguard Robot Api trailing behind Nidya
  guardX: number;
  guardY: number;
  guardFacingDir: FacingDir;
  guardIsMoving: boolean;
  guardWalkCycle: number;
  trail: Array<{ x: number; y: number }>;
  blockedTimer?: number;
  repathCooldown?: number;
}

interface NidyaFrontBackRig {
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

interface NidyaSideRig {
  torsoHead: HTMLCanvasElement;
  arm: HTMLCanvasElement;
  frontLeg: HTMLCanvasElement;
  backLeg: HTMLCanvasElement;
  width: number;
  height: number;
  isRight: boolean;
  shoulderX: number;
  shoulderY: number;
  hipX: number;
  hipY: number;
  eyeX: number;
  eyeY: number;
}

interface NidyaRigBundle {
  down: NidyaFrontBackRig;
  up: NidyaFrontBackRig | null;
  left: NidyaSideRig | null;
  right: NidyaSideRig | null;
}

interface RobotApiFrontBackRig {
  coreHull: HTMLCanvasElement;
  leftWing: HTMLCanvasElement;
  rightWing: HTMLCanvasElement;
  leftArm: HTMLCanvasElement;
  rightArm: HTMLCanvasElement;
  leftLeg: HTMLCanvasElement;
  rightLeg: HTMLCanvasElement;
  leftThruster: HTMLCanvasElement;
  rightThruster: HTMLCanvasElement;
  width: number;
  height: number;
  leftShoulderX: number;
  rightShoulderX: number;
  shoulderY: number;
  leftHipX: number;
  rightHipX: number;
  hipY: number;
  leftNozzleX: number;
  rightNozzleX: number;
  nozzleY: number;
  wingY: number;
}

interface RobotApiSideRig {
  coreHull: HTMLCanvasElement;
  wingFin: HTMLCanvasElement;
  frontArm: HTMLCanvasElement;
  frontLeg: HTMLCanvasElement;
  backLeg: HTMLCanvasElement;
  thruster: HTMLCanvasElement;
  width: number;
  height: number;
  isRight: boolean;
  shoulderX: number;
  shoulderY: number;
  hipX: number;
  hipY: number;
  nozzleX: number;
  nozzleY: number;
  wingX: number;
  wingY: number;
}

interface RobotApiRigBundle {
  down: RobotApiFrontBackRig;
  up: RobotApiFrontBackRig | null;
  left: RobotApiSideRig | null;
  right: RobotApiSideRig | null;
}

let cachedNidyaRigs: NidyaRigBundle | null = null;
let nidyaLoadingPromise: Promise<NidyaRigBundle | null> | null = null;

let cachedRobotApiRigs: RobotApiRigBundle | null = null;
let robotApiLoadingPromise: Promise<RobotApiRigBundle | null> | null = null;

function isNidyaUnlocked(year: number, season: Season): boolean {
  return isVidiaUnlocked(year, season);
}

function isNidyaActiveAt(year: number, season: Season, timeMinutes: number): boolean {
  return (
    isNidyaUnlocked(year, season) &&
    timeMinutes >= NIDYA_TIME_LAB_START &&
    timeMinutes < NIDYA_TIME_DEPARTED
  );
}

export function getNidyaPhaseInfo(
  year: number,
  season: Season,
  timeMinutes: number,
  playerName = 'Petani',
  farmName = 'Kebun Ku'
): {
  phase: NidyaPhaseKind;
  locationLabel: string;
  greeting: string;
} {
  if (!isNidyaUnlocked(year, season) || timeMinutes < NIDYA_TIME_LAB_START || timeMinutes >= NIDYA_TIME_DEPARTED) {
    return {
      phase: 'ABSENT',
      locationLabel: 'Sedang Tidak di Lapangan',
      greeting: 'Nidya belum memulai agenda peninjauan lapangan saat ini.',
    };
  }
  if (timeMinutes < NIDYA_TIME_DEPART_LAB) {
    return {
      phase: 'LAB_WAIT',
      locationLabel: 'Pelataran Lab PT TMD · Area 1C · 16.00–16.30',
      greeting:
        `Selamat sore, ${playerName}. Aku baru selesai meninjau laporan riset di Lab PT TMD dan memantau perkembangan ${farmName}. Pukul 16.30 aku akan berjalan menuju area kota sambil dikawal Robot Api.`,
    };
  }
  if (timeMinutes < NIDYA_TIME_VENDING_ARRIVE) {
    return {
      phase: 'TO_VENDING',
      locationLabel: 'Rute Lab PT TMD → Vending Machine · 16.30–18.10',
      greeting:
        `Hai ${playerName} dari ${farmName}! Aku sedang berjalan turun dari Lab PT TMD menuju Vending Machine dan Arcade di Alun-Alun. Tenang saja, Robot Api selalu siaga mengawal di belakangku.`,
    };
  }
  if (timeMinutes < NIDYA_TIME_ARCADE_PATROL) {
    return {
      phase: 'VENDING_WAIT',
      locationLabel: 'Vending Machine TMD · Area 1A · 18.10–18.45',
      greeting:
        `Senang bertemu denganmu, ${playerName}. Aku mampir mengecek pasokan minuman di Vending Machine TMD sekalian beristirahat sejenak sebelum berjalan ke Arcade AVG by TMD.`,
    };
  }
  return {
    phase: 'ARCADE_PATROL',
    locationLabel: 'Vending Machine & Arcade AVG by TMD · Area 1A · 18.45–22.00',
    greeting:
      `Selamat malam, ${playerName}. Sambil memantau operasional kawasan ${farmName} hingga kota, malam ini aku berkeliling di Vending Machine dan Arcade AVG by TMD sampai pukul 22.00.`,
  };
}

function getBehindOffset(facingDir: FacingDir, dist: number): { dx: number; dy: number } {
  if (facingDir === 'UP') return { dx: 0, dy: dist };
  if (facingDir === 'DOWN') return { dx: 0, dy: -dist };
  if (facingDir === 'LEFT') return { dx: dist, dy: 0 };
  return { dx: -dist, dy: 0 };
}

export function createInitialNidyaRuntime(): NidyaRuntimeState {
  const behind = getBehindOffset('DOWN', 2.05);
  return {
    visible: false,
    scene: 'LAB',
    phase: 'ABSENT',
    x: NIDYA_LAB_WAIT_POS.x,
    y: NIDYA_LAB_WAIT_POS.y,
    facingDir: 'DOWN',
    isMoving: false,
    walkCycle: 0,
    patrolIdx: 0,
    pauseTimer: 0,
    path: [],
    lastMinute: -1,
    guardX: NIDYA_LAB_WAIT_POS.x + behind.dx,
    guardY: NIDYA_LAB_WAIT_POS.y + behind.dy,
    guardFacingDir: 'DOWN',
    guardIsMoving: false,
    guardWalkCycle: 0,
    trail: [{ x: NIDYA_LAB_WAIT_POS.x, y: NIDYA_LAB_WAIT_POS.y }],
    blockedTimer: 0,
    repathCooldown: 0,
  };
}

function resetGuardBehindNidya(
  nr: NidyaRuntimeState,
  worldObjects?: WorldObject[],
  dist = 2.05
) {
  const behind = getBehindOffset(nr.facingDir, dist);
  let gx = nr.x + behind.dx;
  let gy = nr.y + behind.dy;
  if (worldObjects && !canStandAtStatic(nr.scene, gx, gy, worldObjects, ROBOT_API_COLLISION_RADIUS)) {
    const safe = findNearestWalkableTile(nr.scene, gx, gy, worldObjects, 3, true);
    if (safe) {
      gx = safe.tx + 0.5;
      gy = safe.ty + 0.5;
    } else {
      gx = nr.x;
      gy = nr.y;
    }
  }
  nr.guardX = gx;
  nr.guardY = gy;
  nr.guardFacingDir = nr.facingDir;
  nr.guardIsMoving = false;
  nr.trail = [
    { x: nr.guardX, y: nr.guardY },
    { x: nr.x, y: nr.y },
  ];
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

export function syncNidyaRuntimeToTime(
  nr: NidyaRuntimeState,
  year: number,
  season: Season,
  timeMinutes: number,
  worldObjects: WorldObject[]
): void {
  const info = getNidyaPhaseInfo(year, season, timeMinutes);
  nr.path = [];
  nr.isMoving = false;
  nr.pauseTimer = 0;
  nr.lastMinute = timeMinutes;

  const clampWalkableSpawn = (scene: SceneId, x: number, y: number) => {
    if (canStandAtStatic(scene, x, y, worldObjects, NPC_COLLISION_RADIUS)) {
      return { x, y };
    }
    const safe = findNearestWalkableTile(scene, x, y, worldObjects, 3, true);
    return safe ? { x: safe.tx + 0.5, y: safe.ty + 0.5 } : { x, y };
  };

  nr.blockedTimer = 0;
  nr.repathCooldown = 0;

  if (info.phase === 'ABSENT') {
    nr.visible = false;
    nr.phase = 'ABSENT';
    nr.scene = 'LAB';
    nr.x = NIDYA_LAB_WAIT_POS.x;
    nr.y = NIDYA_LAB_WAIT_POS.y;
    nr.facingDir = 'DOWN';
    resetGuardBehindNidya(nr, worldObjects);
    return;
  }

  nr.visible = true;

  if (timeMinutes < NIDYA_TIME_DEPART_LAB) {
    nr.phase = 'LAB_WAIT';
    nr.scene = 'LAB';
    nr.x = NIDYA_LAB_WAIT_POS.x;
    nr.y = NIDYA_LAB_WAIT_POS.y;
    nr.facingDir = 'DOWN';
    resetGuardBehindNidya(nr, worldObjects, 1.9);
    return;
  }

  // 16:30..16:50 (990..1010) walking south down Lab PT TMD boulevard
  if (timeMinutes < 1010) {
    const frac = (timeMinutes - NIDYA_TIME_DEPART_LAB) / 20;
    const pt = sampleRoutePoint(
      [
        { x: 25.0, y: 18.8 },
        { x: 25.0, y: 40.5 },
      ],
      frac
    );
    const safePt = clampWalkableSpawn('LAB', pt.x, pt.y);
    nr.phase = 'DEPART_LAB';
    nr.scene = 'LAB';
    nr.x = safePt.x;
    nr.y = safePt.y;
    nr.facingDir = 'DOWN';
    resetGuardBehindNidya(nr, worldObjects, 2.05);
    return;
  }

  // 16:50..17:30 (1010..1050) walking across Orchard stone avenue
  if (timeMinutes < 1050) {
    const frac = (timeMinutes - 1010) / 40;
    const pt = sampleRoutePoint(
      [
        { x: 25.0, y: 1.5 },
        { x: 25.0, y: 24.0 },
        { x: 1.0, y: 24.0 },
      ],
      frac
    );
    const safePt = clampWalkableSpawn('ORCHARD', pt.x, pt.y);
    nr.phase = 'TRANSIT_ORCHARD';
    nr.scene = 'ORCHARD';
    nr.x = safePt.x;
    nr.y = safePt.y;
    nr.facingDir = pt.face;
    resetGuardBehindNidya(nr, worldObjects, 2.05);
    return;
  }

  // 17:30..18:10 (1050..1090) walking through Area 1A to Vending Machine
  if (timeMinutes < NIDYA_TIME_VENDING_ARRIVE) {
    const frac = (timeMinutes - 1050) / (NIDYA_TIME_VENDING_ARRIVE - 1050);
    const pt = sampleRoutePoint(
      [
        { x: 81.5, y: 24.0 },
        { x: 76.0, y: 24.0 },
        { x: 76.0, y: 13.0 },
        { x: 45.2, y: 13.0 },
        { x: 45.2, y: 16.8 },
        { x: NIDYA_VENDING_WAIT_POS.x, y: NIDYA_VENDING_WAIT_POS.y },
      ],
      frac
    );
    const safePt = clampWalkableSpawn('AREA_1A', pt.x, pt.y);
    nr.phase = 'TO_VENDING';
    nr.scene = 'AREA_1A';
    nr.x = safePt.x;
    nr.y = safePt.y;
    nr.facingDir = pt.face;
    resetGuardBehindNidya(nr, worldObjects, 2.05);
    return;
  }

  // 18:10..18:45 (1090..1125) pausing in front of Vending Machine TMD
  if (timeMinutes < NIDYA_TIME_ARCADE_PATROL) {
    nr.phase = 'VENDING_WAIT';
    nr.scene = 'AREA_1A';
    const safe = findNearestWalkableTile(
      'AREA_1A',
      NIDYA_VENDING_WAIT_POS.x,
      NIDYA_VENDING_WAIT_POS.y,
      worldObjects,
      2,
      true
    );
    nr.x = safe ? safe.tx + 0.5 : NIDYA_VENDING_WAIT_POS.x;
    nr.y = safe ? safe.ty + 0.5 : NIDYA_VENDING_WAIT_POS.y;
    nr.facingDir = 'UP';
    resetGuardBehindNidya(nr, worldObjects, 2.05);
    return;
  }

  // 18:45..22:00 patrolling calmly between Vending Machine & Arcade AVG by TMD
  nr.phase = 'ARCADE_PATROL';
  nr.scene = 'AREA_1A';
  nr.patrolIdx = 0;
  const safe = findNearestWalkableTile(
    'AREA_1A',
    NIDYA_ARCADE_WAIT_POS.x,
    NIDYA_ARCADE_WAIT_POS.y,
    worldObjects,
    2,
    true
  );
  nr.x = safe ? safe.tx + 0.5 : NIDYA_ARCADE_WAIT_POS.x;
  nr.y = safe ? safe.ty + 0.5 : NIDYA_ARCADE_WAIT_POS.y;
  nr.facingDir = 'DOWN';
  resetGuardBehindNidya(nr, worldObjects, 2.05);
}

function updateBodyguardFollow(
  nr: NidyaRuntimeState,
  worldDt: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[]
) {
  // Record breadcrumb trail whenever Nidya moves
  const lastSample = nr.trail[nr.trail.length - 1];
  if (!lastSample || Math.hypot(nr.x - lastSample.x, nr.y - lastSample.y) >= 0.14) {
    nr.trail.push({ x: nr.x, y: nr.y });
    if (nr.trail.length > 48) {
      nr.trail.shift();
    }
  }

  // Sync Nidya's updated position into guard's avoidance list
  const guardColliders = colliders
    .filter((c) => c.id !== 'robotApi')
    .map((c) => (c.id === 'nidya' ? { ...c, x: nr.x, y: nr.y } : c));

  if (!canStandAtStatic(nr.scene, nr.guardX, nr.guardY, worldObjects, ROBOT_API_COLLISION_RADIUS)) {
    const recovered = resolveEntityOverlap(
      nr.scene,
      nr.guardX,
      nr.guardY,
      ROBOT_API_COLLISION_RADIUS,
      worldObjects,
      guardColliders,
      'robotApi'
    );
    nr.guardX = recovered.x;
    nr.guardY = recovered.y;
  }

  // Compute desired guard spot ~2.05 tiles behind Nidya along her trail, or directly behind her back when idle
  let targetX = nr.x;
  let targetY = nr.y;
  const desiredGap = 2.05;

  if (nr.isMoving && nr.trail.length >= 2) {
    let accum = 0;
    let found = false;
    for (let i = nr.trail.length - 1; i > 0; i--) {
      const a = nr.trail[i];
      const b = nr.trail[i - 1];
      const seg = Math.hypot(b.x - a.x, b.y - a.y);
      if (accum + seg >= desiredGap && seg > 0.001) {
        const t = (desiredGap - accum) / seg;
        targetX = a.x + (b.x - a.x) * t;
        targetY = a.y + (b.y - a.y) * t;
        found = true;
        break;
      }
      accum += seg;
    }
    if (!found) {
      const behind = getBehindOffset(nr.facingDir, desiredGap);
      targetX = nr.x + behind.dx;
      targetY = nr.y + behind.dy;
    }
  } else {
    const behind = getBehindOffset(nr.facingDir, desiredGap);
    targetX = nr.x + behind.dx;
    targetY = nr.y + behind.dy;
  }

  if (!canStandAtStatic(nr.scene, targetX, targetY, worldObjects, ROBOT_API_COLLISION_RADIUS)) {
    const safeSpot = findNearestWalkableTile(nr.scene, targetX, targetY, worldObjects, 3, true);
    if (safeSpot) {
      targetX = safeSpot.tx + 0.5;
      targetY = safeSpot.ty + 0.5;
    } else {
      targetX = nr.x;
      targetY = nr.y;
    }
  }

  const dx = targetX - nr.guardX;
  const dy = targetY - nr.guardY;
  const dist = Math.hypot(dx, dy);

  if (dist > 0.06) {
    const followSpeed = Math.min(8.5, Math.max(1.85, dist * 3.1));
    const step = Math.min(dist, followSpeed * worldDt);
    let mv = moveWithSlide(
      nr.scene,
      nr.guardX,
      nr.guardY,
      (dx / dist) * step,
      (dy / dist) * step,
      ROBOT_API_COLLISION_RADIUS,
      worldObjects,
      guardColliders,
      'robotApi'
    );

    if (mv.movedDist < step * 0.25 && dist > 0.35) {
      const detour = findPathToTile(
        nr.scene,
        nr.guardX,
        nr.guardY,
        Math.floor(targetX),
        Math.floor(targetY),
        worldObjects,
        true,
        {
          blockedEntities: guardColliders.map((c) => ({ x: c.x, y: c.y, isPlayer: c.isPlayer })),
          riverCost: 28,
        }
      );
      if (detour.length > 0) {
        const wp = detour[0];
        const wdx = wp.x - nr.guardX;
        const wdy = wp.y - nr.guardY;
        const wd = Math.hypot(wdx, wdy);
        if (wd > 0.01) {
          mv = moveWithSlide(
            nr.scene,
            nr.guardX,
            nr.guardY,
            (wdx / wd) * Math.min(step, wd),
            (wdy / wd) * Math.min(step, wd),
            ROBOT_API_COLLISION_RADIUS,
            worldObjects,
            guardColliders,
            'robotApi'
          );
        }
      }
    }

    const moveDx = mv.x - nr.guardX;
    const moveDy = mv.y - nr.guardY;
    nr.guardX = mv.x;
    nr.guardY = mv.y;
    nr.guardIsMoving = mv.movedDist > 0.0005 && dist > 0.08;

    if (nr.guardIsMoving) {
      nr.guardWalkCycle += mv.movedDist * 1.95;
      const lookDx = mv.movedDist > 0.001 ? moveDx : nr.x - nr.guardX;
      const lookDy = mv.movedDist > 0.001 ? moveDy : nr.y - nr.guardY;
      nr.guardFacingDir = getFacingFromDelta(lookDx, lookDy, nr.guardFacingDir);
    } else {
      nr.guardFacingDir = nr.facingDir;
    }
  } else {
    nr.guardIsMoving = false;
    nr.guardFacingDir = nr.facingDir;
  }
}

export function stepNidyaRuntime(
  nr: NidyaRuntimeState,
  year: number,
  season: Season,
  timeMinutes: number,
  worldDt: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[] = []
): void {
  if (!isNidyaActiveAt(year, season, timeMinutes)) {
    nr.visible = false;
    nr.phase = 'ABSENT';
    nr.isMoving = false;
    nr.guardIsMoving = false;
    nr.path = [];
    nr.blockedTimer = 0;
    nr.lastMinute = timeMinutes;
    return;
  }

  const largeJump = nr.lastMinute >= 0 && Math.abs(timeMinutes - nr.lastMinute) > 15;
  if (!nr.visible || largeJump) {
    syncNidyaRuntimeToTime(nr, year, season, timeMinutes, worldObjects);
    return;
  }
  nr.lastMinute = timeMinutes;

  const nidyaColliders = colliders.filter((c) => c.id !== 'robotApi');
  const moveToward = (target: { x: number; y: number }, speedTiles: number): boolean =>
    stepNpcTowardTarget('AREA_1A' === nr.scene ? 'AREA_1A' : nr.scene, 'nidya', nr, target, speedTiles, worldDt, worldObjects, nidyaColliders, {
      arriveDist: 0.16,
      walkCycleFactor: 6.2,
    });

  // Phase 1: 16:00..16:30 Waiting at Lab PT TMD courtyard
  if (timeMinutes < NIDYA_TIME_DEPART_LAB) {
    nr.phase = 'LAB_WAIT';
    if (nr.scene !== 'LAB') {
      syncNidyaRuntimeToTime(nr, year, season, timeMinutes, worldObjects);
      return;
    }
    const arrived = moveToward(NIDYA_LAB_WAIT_POS, 2.2);
    if (arrived) {
      nr.isMoving = false;
      nr.facingDir = 'DOWN';
    }
    updateBodyguardFollow(nr, worldDt, worldObjects, colliders);
    return;
  }

  // Phase 2: 16:30+ Departing Lab PT TMD -> Orchard -> Area 1A Vending Machine
  if (timeMinutes < NIDYA_TIME_VENDING_ARRIVE) {
    if (nr.scene === 'LAB') {
      nr.phase = 'DEPART_LAB';
      const arrivedGate = moveToward({ x: 25.0, y: 40.9 }, 2.25);
      updateBodyguardFollow(nr, worldDt, worldObjects, colliders);
      if (arrivedGate || timeMinutes >= 1012) {
        nr.scene = 'ORCHARD';
        nr.phase = 'TRANSIT_ORCHARD';
        nr.x = 25.0;
        nr.y = 1.5;
        nr.facingDir = 'DOWN';
        nr.path = [];
        nr.blockedTimer = 0;
        resetGuardBehindNidya(nr, worldObjects, 2.05);
      }
      return;
    }

    if (nr.scene === 'ORCHARD') {
      nr.phase = 'TRANSIT_ORCHARD';
      const arrivedExit = moveToward({ x: 0.7, y: 24.0 }, 2.45);
      updateBodyguardFollow(nr, worldDt, worldObjects, colliders);
      if (arrivedExit || timeMinutes >= 1052) {
        nr.scene = 'AREA_1A';
        nr.phase = 'TO_VENDING';
        nr.x = 81.5;
        nr.y = 24.0;
        nr.facingDir = 'LEFT';
        nr.path = [];
        nr.blockedTimer = 0;
        resetGuardBehindNidya(nr, worldObjects, 2.05);
      }
      return;
    }

    nr.phase = 'TO_VENDING';
    const distLeft = Math.hypot(NIDYA_VENDING_WAIT_POS.x - nr.x, NIDYA_VENDING_WAIT_POS.y - nr.y);
    const minsLeft = Math.max(0.5, NIDYA_TIME_VENDING_ARRIVE - timeMinutes);
    const secsLeft = minsLeft / 2;
    const speed = Math.max(2.35, Math.min(7.5, (distLeft * 1.2) / Math.max(0.4, secsLeft)));
    const arrivedVending = moveToward(NIDYA_VENDING_WAIT_POS, speed);
    if (arrivedVending) {
      nr.isMoving = false;
      nr.facingDir = 'UP';
    }
    updateBodyguardFollow(nr, worldDt, worldObjects, colliders);
    return;
  }

  // Ensure scene is AREA_1A once past 18:10
  if (nr.scene !== 'AREA_1A') {
    syncNidyaRuntimeToTime(nr, year, season, timeMinutes, worldObjects);
    return;
  }

  // Phase 3: 18:10..18:45 Browsing at Vending Machine TMD
  if (timeMinutes < NIDYA_TIME_ARCADE_PATROL) {
    nr.phase = 'VENDING_WAIT';
    const arrived = moveToward(NIDYA_VENDING_WAIT_POS, 2.6);
    if (arrived) {
      nr.isMoving = false;
      nr.facingDir = 'UP';
    }
    updateBodyguardFollow(nr, worldDt, worldObjects, colliders);
    return;
  }

  // Phase 4: 18:45..22:00 Walking between Vending Machine & Arcade AVG by TMD
  nr.phase = 'ARCADE_PATROL';
  if (nr.pauseTimer > 0) {
    nr.pauseTimer = Math.max(0, nr.pauseTimer - worldDt);
    nr.isMoving = false;
    updateBodyguardFollow(nr, worldDt, worldObjects, colliders);
    return;
  }

  const targetWp = NIDYA_PATROL_WAYPOINTS[nr.patrolIdx % NIDYA_PATROL_WAYPOINTS.length];
  const arrivedWp = moveToward(targetWp, 2.15);
  if (arrivedWp) {
    nr.isMoving = false;
    nr.facingDir = targetWp.face;
    if (
      (targetWp.x === NIDYA_ARCADE_WAIT_POS.x && targetWp.y === NIDYA_ARCADE_WAIT_POS.y) ||
      (targetWp.x === NIDYA_VENDING_WAIT_POS.x && targetWp.y === NIDYA_VENDING_WAIT_POS.y)
    ) {
      nr.pauseTimer = 3.2; // Jeda sejenak di depan Arcade / Vending sebelum lanjut
    }
    nr.patrolIdx = (nr.patrolIdx + 1) % NIDYA_PATROL_WAYPOINTS.length;
  }
  updateBodyguardFollow(nr, worldDt, worldObjects, colliders);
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
  if (maxX < minX || maxY < minY) return temp;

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
 * Separates all 3 poses in a sheet using 2D 4-connected BFS sorted left-to-right,
 * handling even poses whose outer wingtips overlap horizontally (Robot_Api_3).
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

function buildNidyaFrontBackRig(full: HTMLCanvasElement, isBack: boolean): NidyaFrontBackRig {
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
      leftShoulderX: 0.16,
      rightShoulderX: 0.84,
      shoulderY: 0.31,
      leftHipX: 0.30,
      rightHipX: 0.70,
      hipY: 0.54,
      ankleY: 0.90,
      eyeCenterY: 0.135,
      leftEyeX: 0.40,
      rightEyeX: 0.60,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const isOpaque = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 28;

  // 1. Crotch gap between blue jeans legs (~0.56..0.60 * h)
  let crotchY = Math.round(h * (isBack ? 0.58 : 0.58));
  let crotchX = Math.round(w * 0.5);
  const cxStart = Math.round(w * 0.43);
  const cxEnd = Math.round(w * 0.57);
  for (let y = Math.round(h * 0.52); y <= Math.round(h * 0.66); y++) {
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

  // 2. Waist transition (lavender sweater -> blue jeans)
  let waistY = Math.round(h * 0.495);
  let seenLavender = false;
  for (let y = Math.round(h * 0.39); y < crotchY; y++) {
    let lavVotes = 0;
    let jeansVotes = 0;
    for (let x = Math.round(w * 0.36); x <= Math.round(w * 0.64); x++) {
      const p = (y * w + x) * 4;
      if (src[p + 3] > 100) {
        const r = src[p];
        const g = src[p + 1];
        const b = src[p + 2];
        // Lavender sweater: R ~ B > G by noticeable margin; Blue jeans: B > R + 18
        if (r > 155 && b > 170 && r - g > 14 && b - r < 26) lavVotes++;
        if (b - r > 22 && b > g + 20) jeansVotes++;
      }
    }
    if (lavVotes > 2) {
      seenLavender = true;
    } else if (seenLavender && jeansVotes > 2) {
      waistY = y;
      break;
    }
  }

  // 3. Arm separation using transparent gaps between sleeves & torso/jeans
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

  const shoulderY = Math.round(h * 0.30);
  const leftSplitX = new Int32Array(h).fill(-1);
  const rightSplitX = new Int32Array(h).fill(w);
  let prevLeftGap = Math.round(w * 0.22);
  let prevRightGap = Math.round(w * 0.78);
  const initL = findArmGapOuterX(Math.round(h * 0.41), 'LEFT');
  if (initL !== null) prevLeftGap = initL;
  const initR = findArmGapOuterX(Math.round(h * 0.41), 'RIGHT');
  if (initR !== null) prevRightGap = initR;

  for (let y = shoulderY; y <= Math.round(h * 0.65); y++) {
    const lGap = findArmGapOuterX(y, 'LEFT');
    if (lGap !== null && lGap < Math.round(w * 0.28) && lGap > Math.round(w * 0.04)) {
      prevLeftGap = lGap;
    } else if (y > Math.round(h * 0.43) && y < Math.round(h * 0.54)) {
      prevLeftGap = Math.max(Math.round(w * 0.13), prevLeftGap - (y % 4 === 0 ? 1 : 0));
    }
    leftSplitX[y] = prevLeftGap;

    const rGap = findArmGapOuterX(y, 'RIGHT');
    if (rGap !== null && rGap > Math.round(w * 0.72) && rGap < Math.round(w * 0.96)) {
      prevRightGap = rGap;
    } else if (y > Math.round(h * 0.43) && y < Math.round(h * 0.54)) {
      prevRightGap = Math.min(Math.round(w * 0.87), prevRightGap + (y % 4 === 0 ? 1 : 0));
    }
    rightSplitX[y] = prevRightGap;
  }

  // 4. Ankle line where jeans meet navy high heels (~0.895 * h)
  let ankleY = Math.round(h * 0.895);
  for (let y = Math.round(h * 0.85); y <= Math.round(h * 0.94); y++) {
    let shoePx = 0;
    for (let x = Math.round(w * 0.08); x <= Math.round(w * 0.42); x++) {
      if (isOpaque(x, y)) {
        const p = (y * w + x) * 4;
        if (src[p] < 72 && src[p + 1] < 85 && src[p + 2] < 120) {
          shoePx++;
        }
      }
    }
    if (shoePx >= Math.max(2, Math.round(w * 0.03))) {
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
  const torsoBottomY = waistY + Math.round(h * 0.014);
  const armMaxY = Math.round(h * 0.64);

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
        if (y <= torsoBottomY) copyTo(torsoData);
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

  const leftShoulderCenter = measureRowCenter(leftArmData, shoulderY + 4, Math.round(w * 0.16));
  const rightShoulderCenter = measureRowCenter(rightArmData, shoulderY + 4, Math.round(w * 0.84));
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
      aCtx.fillStyle = '#C7AEDB';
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
    tCtx.fillStyle = '#567FA5';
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
    tCtx.fillStyle = '#BEA4D3';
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
    eyeCenterY: 0.135,
    leftEyeX: 0.40,
    rightEyeX: 0.60,
  };
}

function buildNidyaSideRig(pose: HTMLCanvasElement, isRight: boolean): NidyaSideRig {
  const w = pose.width;
  const h = pose.height;
  const ctx = pose.getContext('2d');
  if (!ctx || w < 12 || h < 32) {
    const empty = makePartCanvas(w, h, new Uint8ClampedArray(Math.max(1, w) * Math.max(1, h) * 4));
    return {
      torsoHead: pose,
      arm: empty,
      frontLeg: empty,
      backLeg: empty,
      width: w,
      height: h,
      isRight,
      shoulderX: isRight ? 0.56 : 0.44,
      shoulderY: 0.30,
      hipX: isRight ? 0.49 : 0.51,
      hipY: 0.50,
      eyeX: isRight ? 0.72 : 0.28,
      eyeY: 0.135,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const torsoData = new Uint8ClampedArray(w * h * 4);
  const armData = new Uint8ClampedArray(w * h * 4);
  const frontLegData = new Uint8ClampedArray(w * h * 4);
  const backLegData = new Uint8ClampedArray(w * h * 4);

  const shoulderV = 0.295;
  const waistV = 0.495;
  const armMaxV = 0.635;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const a = src[p + 3];
      if (a === 0) continue;

      const copyTo = (dst: Uint8ClampedArray, shade = 1) => {
        dst[p] = Math.round(src[p] * shade);
        dst[p + 1] = Math.round(src[p + 1] * shade);
        dst[p + 2] = Math.round(src[p + 2] * shade);
        dst[p + 3] = a;
      };

      // u = 0 facing direction (nose), u = 1 back of hijab
      const u = isRight ? 1 - x / w : x / w;

      // Forearm/sleeve sits cleanly down center-back (~u 0.36..0.72) between shoulder & mid-hip
      const isArm = v >= shoulderV && v <= armMaxV && u >= 0.35 && u <= 0.71;

      if (isArm) {
        copyTo(armData, 1);
      } else if (v < waistV) {
        copyTo(torsoData, 1);
      } else {
        if (v <= waistV + 0.015) copyTo(torsoData, 1);
        // Preserve full side-leg thickness for both front and subtly shadowed far leg
        copyTo(frontLegData, 1);
        copyTo(backLegData, 0.84);
      }
    }
  }

  const uToX = (u: number) => (isRight ? (1 - u) * w : u * w);

  const torsoCanvas = makePartCanvas(w, h, torsoData);
  const tCtx = torsoCanvas.getContext('2d');
  if (tCtx) {
    tCtx.save();
    tCtx.globalCompositeOperation = 'destination-over';
    tCtx.fillStyle = '#C9B1DE';
    tCtx.beginPath();
    tCtx.ellipse(uToX(0.52), h * 0.39, w * 0.22, h * 0.095, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.fillStyle = '#567FA5';
    tCtx.beginPath();
    tCtx.ellipse(uToX(0.54), h * 0.515, w * 0.24, h * 0.028, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.restore();
  }

  const armCanvas = makePartCanvas(w, h, armData);
  const aCtx = armCanvas.getContext('2d');
  if (aCtx) {
    aCtx.save();
    aCtx.globalCompositeOperation = 'destination-over';
    aCtx.fillStyle = '#C9B1DE';
    aCtx.beginPath();
    aCtx.ellipse(uToX(0.53), h * 0.305, w * 0.12, h * 0.024, 0, 0, Math.PI * 2);
    aCtx.fill();
    aCtx.restore();
  }

  const frontLegCanvas = makePartCanvas(w, h, frontLegData);
  const backLegCanvas = makePartCanvas(w, h, backLegData);
  for (const [legCanvas, shadeColor] of [
    [frontLegCanvas, '#567FA5'],
    [backLegCanvas, '#486B8B'],
  ] as const) {
    const lCtx = legCanvas.getContext('2d');
    if (lCtx) {
      lCtx.save();
      lCtx.globalCompositeOperation = 'destination-over';
      lCtx.fillStyle = shadeColor;
      lCtx.beginPath();
      lCtx.ellipse(uToX(0.52), h * 0.505, w * 0.20, h * 0.022, 0, 0, Math.PI * 2);
      lCtx.fill();
      lCtx.restore();
    }
  }

  return {
    torsoHead: torsoCanvas,
    arm: armCanvas,
    frontLeg: frontLegCanvas,
    backLeg: backLegCanvas,
    width: w,
    height: h,
    isRight,
    shoulderX: isRight ? 1 - 0.53 : 0.53,
    shoulderY: 0.305,
    hipX: isRight ? 1 - 0.52 : 0.52,
    hipY: 0.505,
    eyeX: isRight ? 0.72 : 0.28,
    eyeY: 0.135,
  };
}

function isPurplePlasmaPixel(r: number, g: number, b: number, a: number): boolean {
  if (a < 28) return false;
  // Bright magenta/violet outer plasma OR white-lavender jet core surrounded by violet
  const strongPurple = b > g + 26 && b > 125;
  const brightMagentaCore = r > 185 && b > 205 && g > 140 && b >= g;
  return strongPurple || brightMagentaCore;
}

function buildRobotApiFrontBackRig(
  full: HTMLCanvasElement,
  isBack: boolean
): RobotApiFrontBackRig {
  const w = full.width;
  const h = full.height;
  const ctx = full.getContext('2d');
  if (!ctx || w < 24 || h < 24) {
    const empty = makePartCanvas(w, h, new Uint8ClampedArray(Math.max(1, w) * Math.max(1, h) * 4));
    return {
      coreHull: full,
      leftWing: empty,
      rightWing: empty,
      leftArm: empty,
      rightArm: empty,
      leftLeg: empty,
      rightLeg: empty,
      leftThruster: empty,
      rightThruster: empty,
      width: w,
      height: h,
      leftShoulderX: 0.22,
      rightShoulderX: 0.78,
      shoulderY: 0.29,
      leftHipX: 0.30,
      rightHipX: 0.70,
      hipY: 0.58,
      leftNozzleX: 0.21,
      rightNozzleX: 0.79,
      nozzleY: 0.56,
      wingY: 0.25,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const coreData = new Uint8ClampedArray(w * h * 4);
  const leftWingData = new Uint8ClampedArray(w * h * 4);
  const rightWingData = new Uint8ClampedArray(w * h * 4);
  const leftArmData = new Uint8ClampedArray(w * h * 4);
  const rightArmData = new Uint8ClampedArray(w * h * 4);
  const leftLegData = new Uint8ClampedArray(w * h * 4);
  const rightLegData = new Uint8ClampedArray(w * h * 4);
  const leftThrusterData = new Uint8ClampedArray(w * h * 4);
  const rightThrusterData = new Uint8ClampedArray(w * h * 4);

  const midX = w * 0.5;
  const hipV = isBack ? 0.58 : 0.585;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const p = (y * w + x) * 4;
      const a = src[p + 3];
      if (a === 0) continue;

      const r = src[p];
      const g = src[p + 1];
      const b = src[p + 2];

      const copyTo = (dst: Uint8ClampedArray) => {
        dst[p] = r;
        dst[p + 1] = g;
        dst[p + 2] = b;
        dst[p + 3] = a;
      };

      // 1. Purple plasma jet exhaust flames (lower diagonal cones outside legs)
      const inLeftJet = !isBack
        ? v >= 0.56 && u <= 0.27 && u >= 0.04
        : v >= 0.62 && u <= 0.33 && u >= 0.03;
      const inRightJet = !isBack
        ? v >= 0.56 && u >= 0.73 && u <= 0.96
        : v >= 0.62 && u >= 0.67 && u <= 0.97;
      if ((inLeftJet || inRightJet) && isPurplePlasmaPixel(r, g, b, a)) {
        copyTo(x < midX ? leftThrusterData : rightThrusterData);
        continue;
      }

      // 2. Upper purple wings flanking dome
      const inWingBand = !isBack
        ? v <= 0.34 && (u <= 0.25 || u >= 0.75)
        : v <= 0.45 && (u <= 0.25 || u >= 0.75);
      if (inWingBand && b >= r - 8 && b > g + 16) {
        copyTo(x < midX ? leftWingData : rightWingData);
        continue;
      }

      // 3. Outer armored arms
      const inLeftArm = !isBack
        ? v >= 0.21 && v <= 0.66 && u <= 0.215
        : v >= 0.36 && v <= 0.68 && u <= 0.22;
      const inRightArm = !isBack
        ? v >= 0.21 && v <= 0.66 && u >= 0.785
        : v >= 0.36 && v <= 0.68 && u >= 0.78;
      if (inLeftArm) {
        copyTo(leftArmData);
        continue;
      }
      if (inRightArm) {
        copyTo(rightArmData);
        continue;
      }

      // 4. Lower heavy articulated legs
      if (v >= hipV && (u < 0.43 || u > 0.57)) {
        copyTo(x < midX ? leftLegData : rightLegData);
        continue;
      }

      copyTo(coreData);
    }
  }

  return {
    coreHull: makePartCanvas(w, h, coreData),
    leftWing: makePartCanvas(w, h, leftWingData),
    rightWing: makePartCanvas(w, h, rightWingData),
    leftArm: makePartCanvas(w, h, leftArmData),
    rightArm: makePartCanvas(w, h, rightArmData),
    leftLeg: makePartCanvas(w, h, leftLegData),
    rightLeg: makePartCanvas(w, h, rightLegData),
    leftThruster: makePartCanvas(w, h, leftThrusterData),
    rightThruster: makePartCanvas(w, h, rightThrusterData),
    width: w,
    height: h,
    leftShoulderX: 0.20,
    rightShoulderX: 0.80,
    shoulderY: isBack ? 0.34 : 0.27,
    leftHipX: 0.30,
    rightHipX: 0.70,
    hipY: hipV,
    leftNozzleX: isBack ? 0.22 : 0.20,
    rightNozzleX: isBack ? 0.78 : 0.80,
    nozzleY: isBack ? 0.64 : 0.57,
    wingY: isBack ? 0.33 : 0.24,
  };
}

function buildRobotApiSideRig(pose: HTMLCanvasElement, isRight: boolean): RobotApiSideRig {
  const w = pose.width;
  const h = pose.height;
  const ctx = pose.getContext('2d');
  if (!ctx || w < 24 || h < 24) {
    const empty = makePartCanvas(w, h, new Uint8ClampedArray(Math.max(1, w) * Math.max(1, h) * 4));
    return {
      coreHull: pose,
      wingFin: empty,
      frontArm: empty,
      frontLeg: empty,
      backLeg: empty,
      thruster: empty,
      width: w,
      height: h,
      isRight,
      shoulderX: isRight ? 0.43 : 0.57,
      shoulderY: 0.31,
      hipX: isRight ? 0.45 : 0.55,
      hipY: 0.57,
      nozzleX: isRight ? 0.44 : 0.56,
      nozzleY: 0.56,
      wingX: isRight ? 0.28 : 0.72,
      wingY: 0.22,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const coreData = new Uint8ClampedArray(w * h * 4);
  const wingData = new Uint8ClampedArray(w * h * 4);
  const armData = new Uint8ClampedArray(w * h * 4);
  const frontLegData = new Uint8ClampedArray(w * h * 4);
  const backLegData = new Uint8ClampedArray(w * h * 4);
  const thrusterData = new Uint8ClampedArray(w * h * 4);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const a = src[p + 3];
      if (a === 0) continue;

      const r = src[p];
      const g = src[p + 1];
      const b = src[p + 2];

      const copyTo = (dst: Uint8ClampedArray, shade = 1) => {
        dst[p] = Math.round(r * shade);
        dst[p + 1] = Math.round(g * shade);
        dst[p + 2] = Math.round(b * shade);
        dst[p + 3] = a;
      };

      // u = 0 facing front (glass dome), u = 1 back (rear wing/thruster)
      const u = isRight ? 1 - x / w : x / w;

      // 1. Purple thruster jet exhaust behind/below hip
      if (v >= 0.56 && u >= 0.48 && isPurplePlasmaPixel(r, g, b, a)) {
        copyTo(thrusterData);
        continue;
      }

      // 2. Rear stabilizer wing fin
      if (v <= 0.48 && u >= 0.68 && b >= r - 8 && b > g + 16) {
        copyTo(wingData);
        continue;
      }

      // 3. Foreground articulated arm hanging down side chest (~u: 0.28..0.64, v: 0.24..0.62)
      const inArm = v >= 0.25 && v <= 0.61 && u >= 0.30 && u <= 0.64 && v < 0.55 + (0.64 - u) * 0.2;
      if (inArm && !(v > 0.50 && u > 0.52)) {
        copyTo(armData);
        continue;
      }

      // 4. Lower leg + knee + heavy foot (keep full thickness + darker shadow duplicate for alternating stride)
      if (v >= 0.57 && u <= 0.62) {
        copyTo(frontLegData, 1);
        copyTo(backLegData, 0.78);
        continue;
      }

      copyTo(coreData);
    }
  }

  return {
    coreHull: makePartCanvas(w, h, coreData),
    wingFin: makePartCanvas(w, h, wingData),
    frontArm: makePartCanvas(w, h, armData),
    frontLeg: makePartCanvas(w, h, frontLegData),
    backLeg: makePartCanvas(w, h, backLegData),
    thruster: makePartCanvas(w, h, thrusterData),
    width: w,
    height: h,
    isRight,
    shoulderX: isRight ? 1 - 0.44 : 0.44,
    shoulderY: 0.31,
    hipX: isRight ? 1 - 0.44 : 0.44,
    hipY: 0.575,
    nozzleX: isRight ? 1 - 0.58 : 0.58,
    nozzleY: 0.56,
    wingX: isRight ? 1 - 0.72 : 0.72,
    wingY: 0.22,
  };
}

export function preloadNidyaAssets(): Promise<void> {
  if (!nidyaLoadingPromise && !cachedNidyaRigs) {
    nidyaLoadingPromise = Promise.all([loadImage(NIDYA_SPRITE_URL), loadImage(NIDYA_SHEET_URL)])
      .then(([frontImg, sheetImg]) => {
        if (!frontImg) return null;
        const frontClean = extractTightCroppedCanvas(frontImg);
        const downRig = buildNidyaFrontBackRig(frontClean, false);

        let rightRig: NidyaSideRig | null = null;
        let leftRig: NidyaSideRig | null = null;
        let upRig: NidyaFrontBackRig | null = null;

        if (sheetImg) {
          // Nidya_3 pose order (left -> right): [RIGHT, LEFT, UP]
          const poses = extractConnectedSheetPoses(sheetImg);
          if (poses[0]) rightRig = buildNidyaSideRig(poses[0], true);
          if (poses[1]) leftRig = buildNidyaSideRig(poses[1], false);
          if (poses[2]) upRig = buildNidyaFrontBackRig(poses[2], true);
        }

        const bundle: NidyaRigBundle = {
          down: downRig,
          up: upRig,
          left: leftRig,
          right: rightRig,
        };
        cachedNidyaRigs = bundle;
        return bundle;
      })
      .catch(() => null);
  }

  if (!robotApiLoadingPromise && !cachedRobotApiRigs) {
    robotApiLoadingPromise = Promise.all([
      loadImage(ROBOT_API_SPRITE_URL),
      loadImage(ROBOT_API_SHEET_URL),
    ])
      .then(([frontImg, sheetImg]) => {
        if (!frontImg) return null;
        const frontClean = extractTightCroppedCanvas(frontImg);
        const downRig = buildRobotApiFrontBackRig(frontClean, false);

        let rightRig: RobotApiSideRig | null = null;
        let leftRig: RobotApiSideRig | null = null;
        let upRig: RobotApiFrontBackRig | null = null;

        if (sheetImg) {
          // Robot_Api_3 pose order (left -> right): [RIGHT, LEFT, UP]
          const poses = extractConnectedSheetPoses(sheetImg);
          if (poses[0]) rightRig = buildRobotApiSideRig(poses[0], true);
          if (poses[1]) leftRig = buildRobotApiSideRig(poses[1], false);
          if (poses[2]) upRig = buildRobotApiFrontBackRig(poses[2], true);
        }

        const bundle: RobotApiRigBundle = {
          down: downRig,
          up: upRig,
          left: leftRig,
          right: rightRig,
        };
        cachedRobotApiRigs = bundle;
        return bundle;
      })
      .catch(() => null);
  }

  return Promise.all([nidyaLoadingPromise, robotApiLoadingPromise]).then(() => undefined);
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

function drawFrontBackNidya(
  ctx: CanvasRenderingContext2D,
  rig: NidyaFrontBackRig,
  isUp: boolean,
  params: NidyaDrawParams,
  phase: number,
  idleBreath: number,
  isBlinking: boolean
) {
  const drawH = NIDYA_TARGET_HEIGHT;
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
    torsoSway = s * 0.022;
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
      rot: -sideSign * (f * 0.085 - b * 0.115),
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
    ctx.fillStyle = '#F3C4B2';
    ctx.beginPath();
    ctx.ellipse(lx, eyeY, 2.1, 1.4, 0, 0, Math.PI * 2);
    ctx.ellipse(rx, eyeY, 2.1, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#33202A';
    ctx.lineWidth = 0.85;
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

function drawSideNidya(
  ctx: CanvasRenderingContext2D,
  rig: NidyaSideRig,
  params: NidyaDrawParams,
  phase: number,
  idleBreath: number,
  isBlinking: boolean
) {
  const drawH = NIDYA_TARGET_HEIGHT;
  const drawW = drawH * (rig.width / Math.max(1, rig.height));
  const dirSign = rig.isRight ? -1 : 1;

  let frontLegRot = 0;
  let backLegRot = 0;
  let armRot = idleBreath * 0.015;
  let torsoLean = idleBreath * 0.008;
  let bodyBobY = -idleBreath * 0.35;

  if (params.isMoving) {
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    frontLegRot = s * 0.23;
    backLegRot = -s * 0.23;
    armRot = -s * 0.24;
    torsoLean = 0.032 + Math.abs(s) * 0.018;
    bodyBobY = -Math.abs(c) * 1.15;
  }

  const legLenPx = (1 - rig.hipY) * drawH;
  const lowestDrop = Math.max(Math.cos(frontLegRot), Math.cos(backLegRot)) * legLenPx;
  const groundFixY = legLenPx - lowestDrop;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(0, groundFixY + bodyBobY);

  // Legs (back leg slightly behind & occluded cleanly)
  if (!params.isMoving || Math.sin(phase) >= -0.2) {
    if (params.isMoving) {
      drawRigPart(ctx, rig.backLeg, drawW, drawH, rig.hipX, rig.hipY, dirSign * backLegRot);
    }
    drawRigPart(ctx, rig.frontLeg, drawW, drawH, rig.hipX, rig.hipY, dirSign * frontLegRot);
  } else {
    drawRigPart(ctx, rig.frontLeg, drawW, drawH, rig.hipX, rig.hipY, dirSign * frontLegRot);
    drawRigPart(ctx, rig.backLeg, drawW, drawH, rig.hipX, rig.hipY, dirSign * backLegRot);
  }

  // Torso + Head + Blink + Forearm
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
    ctx.ellipse(ex, ey, 1.9, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#33202A';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(ex - 1.6, ey + 0.1);
    ctx.quadraticCurveTo(ex, ey + 0.9, ex + 1.6, ey + 0.1);
    ctx.stroke();
    ctx.restore();
  }

  drawRigPart(ctx, rig.arm, drawW, drawH, rig.shoulderX, rig.shoulderY, dirSign * armRot);

  ctx.restore();
  ctx.restore();
}

export function drawNidyaCharacter(ctx: CanvasRenderingContext2D, params: NidyaDrawParams) {
  if (!cachedNidyaRigs && !nidyaLoadingPromise) {
    void preloadNidyaAssets();
  }

  const px = params.x * TILE_SIZE;
  const py = params.y * TILE_SIZE;
  const drawH = NIDYA_TARGET_HEIGHT;

  const phase = params.isMoving ? params.walkCycle * 1.8375 : 0;
  const stride = params.isMoving ? Math.sin(phase) : 0;
  const idleBreath = !params.isMoving ? Math.sin(params.elapsedTime * 2.1) : 0;
  const blinkMod = (params.elapsedTime + 0.85) % 3.9;
  const isBlinking = blinkMod > 3.76;

  const isSide = params.facingDir === 'LEFT' || params.facingDir === 'RIGHT';

  ctx.save();
  ctx.translate(px, py);

  // Ground shadow synced to Player & Vidia scale
  const shadowY = 1.2;
  const shadowShiftX = params.isMoving && !isSide ? Math.cos(phase) * 1.1 : 0;
  const strideStretch = params.isMoving ? Math.abs(stride) * (isSide ? 4.0 : 1.0) : 0;
  const shadowRx = (isSide ? 14.5 : 16.0) + strideStretch;
  const shadowRy = 5.3;
  const shadowGrad = ctx.createRadialGradient(shadowShiftX, shadowY, 2, shadowShiftX, shadowY, shadowRx + 2);
  shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.36)');
  shadowGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.16)');
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(shadowShiftX, shadowY, Math.max(8, shadowRx), shadowRy, 0, 0, Math.PI * 2);
  ctx.fill();

  if (cachedNidyaRigs) {
    if (params.facingDir === 'RIGHT' && cachedNidyaRigs.right) {
      drawSideNidya(ctx, cachedNidyaRigs.right, params, phase, idleBreath, isBlinking);
    } else if (params.facingDir === 'LEFT' && cachedNidyaRigs.left) {
      drawSideNidya(ctx, cachedNidyaRigs.left, params, phase, idleBreath, isBlinking);
    } else if (params.facingDir === 'UP' && cachedNidyaRigs.up) {
      drawFrontBackNidya(ctx, cachedNidyaRigs.up, true, params, phase, idleBreath, false);
    } else {
      drawFrontBackNidya(ctx, cachedNidyaRigs.down, false, params, phase, idleBreath, isBlinking);
    }
  } else {
    ctx.fillStyle = '#8B5CF6';
    ctx.beginPath();
    ctx.arc(0, -76, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C4B5FD';
    ctx.beginPath();
    ctx.roundRect(-11, -61, 22, 26, 6);
    ctx.fill();
  }

  // Nameplate cleanly above Nidya's 96px crown
  const labelOffset = params.isMoving ? -Math.abs(Math.cos(phase)) * 1.0 : -idleBreath * 0.35;
  ctx.save();
  ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const labelY = -drawH - 6 + labelOffset;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(12, 10, 9, 0.88)';
  ctx.strokeText('Nidya', 0, labelY);
  ctx.fillStyle = '#DDD6FE';
  ctx.fillText('Nidya', 0, labelY);
  ctx.restore();

  ctx.restore();
}

export function drawRobotApiBodyguard(
  ctx: CanvasRenderingContext2D,
  params: RobotApiDrawParams
) {
  if (!cachedRobotApiRigs && !robotApiLoadingPromise) {
    void preloadNidyaAssets();
  }

  const px = params.x * TILE_SIZE;
  const py = params.y * TILE_SIZE;

  // Target front width is strictly 1.8× Robot Tanah width (~370.5px)
  const targetFrontW = getRobotTanahDrawWidth() * ROBOT_API_WIDTH_RATIO;
  const frontAspect = cachedRobotApiRigs
    ? cachedRobotApiRigs.down.height / Math.max(1, cachedRobotApiRigs.down.width)
    : 396 / 527;
  const targetHeight = targetFrontW * frontAspect; // ~278px across all 4 directions for consistent volumetric scale

  const t = params.elapsedTime;
  const hoverWave = Math.sin(t * (params.isMoving ? 6.4 : 3.4));
  const flameFlicker = 0.94 + Math.sin(t * 28) * 0.06 + Math.cos(t * 17) * 0.04;
  const phase = params.isMoving ? params.walkCycle * 1.65 : 0;
  const stride = params.isMoving ? Math.sin(phase) : 0;
  const hoverBobY = (params.isMoving ? -4.5 - Math.abs(Math.cos(phase)) * 3.2 : -3.5) + hoverWave * 2.2;

  ctx.save();
  ctx.translate(px, py + 4);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Ground shadow + violet plasma ground illumination
  const shadowW = params.facingDir === 'LEFT' || params.facingDir === 'RIGHT' ? targetFrontW * 0.34 : targetFrontW * 0.44;
  const groundGrad = ctx.createRadialGradient(0, 0, shadowW * 0.1, 0, 0, shadowW);
  groundGrad.addColorStop(0, 'rgba(15, 5, 32, 0.48)');
  groundGrad.addColorStop(0.55, 'rgba(109, 40, 217, 0.22)');
  groundGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = groundGrad;
  ctx.beginPath();
  ctx.ellipse(0, 1, shadowW, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawThrusterBloom = (cx: number, cy: number, radius: number) => {
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius);
    g.addColorStop(0, `rgba(243, 232, 255, ${0.42 * flameFlicker})`);
    g.addColorStop(0.45, `rgba(168, 85, 247, ${0.26 * flameFlicker})`);
    g.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  };

  if (cachedRobotApiRigs) {
    if (
      (params.facingDir === 'LEFT' && cachedRobotApiRigs.left) ||
      (params.facingDir === 'RIGHT' && cachedRobotApiRigs.right)
    ) {
      const rig =
        params.facingDir === 'RIGHT' ? cachedRobotApiRigs.right! : cachedRobotApiRigs.left!;
      const drawH = targetHeight;
      const drawW = drawH * (rig.width / Math.max(1, rig.height));
      const dirSign = rig.isRight ? -1 : 1;

      const frontLegRot = params.isMoving ? stride * 0.21 : 0.04;
      const backLegRot = params.isMoving ? -stride * 0.21 : -0.04;
      const armRot = params.isMoving ? -stride * 0.18 : hoverWave * 0.03;
      const bodyPitch = params.isMoving ? dirSign * 0.042 : dirSign * hoverWave * 0.014;
      const flameLen = (params.isMoving ? 1.24 : 0.98) * flameFlicker;
      const wingTilt = (params.isMoving ? 0.05 : 0.02) + hoverWave * 0.02;

      ctx.save();
      ctx.translate(0, hoverBobY);
      ctx.rotate(bodyPitch);

      // 1. Dynamic thruster plasma jet + bloom
      drawThrusterBloom(
        -drawW * 0.5 + rig.nozzleX * drawW,
        -drawH + rig.nozzleY * drawH + 34,
        44
      );
      drawRigPart(
        ctx,
        rig.thruster,
        drawW,
        drawH,
        rig.nozzleX,
        rig.nozzleY,
        dirSign * (params.isMoving ? -0.08 : 0.02),
        0,
        0,
        0.92 + (flameLen - 1) * 0.2,
        flameLen
      );

      // 2. Wing fin vibration
      drawRigPart(
        ctx,
        rig.wingFin,
        drawW,
        drawH,
        rig.wingX,
        rig.wingY,
        -dirSign * wingTilt
      );

      // 3. Far & near hydraulic legs
      drawRigPart(ctx, rig.backLeg, drawW, drawH, rig.hipX, rig.hipY, dirSign * backLegRot);
      drawRigPart(ctx, rig.frontLeg, drawW, drawH, rig.hipX, rig.hipY, dirSign * frontLegRot);

      // 4. Heavy cockpit hull + foreground hydraulic arm
      drawRigPart(ctx, rig.coreHull, drawW, drawH, 0.5, 0.5, 0);
      drawRigPart(ctx, rig.frontArm, drawW, drawH, rig.shoulderX, rig.shoulderY, dirSign * armRot);

      ctx.restore();
    } else {
      const isUp = params.facingDir === 'UP' && cachedRobotApiRigs.up !== null;
      const rig = isUp ? cachedRobotApiRigs.up! : cachedRobotApiRigs.down;
      const drawH = targetHeight;
      const drawW = isUp
        ? drawH * (rig.width / Math.max(1, rig.height))
        : targetFrontW;

      const c = params.isMoving ? Math.cos(phase) : 0;
      const leftLift = params.isMoving ? Math.pow(Math.max(0, c), 0.75) : 0;
      const rightLift = params.isMoving ? Math.pow(Math.max(0, -c), 0.75) : 0;
      const armSwing = params.isMoving ? stride * 0.12 : hoverWave * 0.025;
      const chassisTilt = params.isMoving ? stride * 0.022 : hoverWave * 0.008;
      const flameLen = (params.isMoving ? 1.22 : 0.98) * flameFlicker;

      ctx.save();
      ctx.translate(c * 2.2, hoverBobY);
      ctx.rotate(chassisTilt);

      // 1. Wing stabilizers
      const wingWave = hoverWave * 0.024 + (params.isMoving ? 0.035 : 0);
      drawRigPart(ctx, rig.leftWing, drawW, drawH, 0.32, rig.wingY, -wingWave);
      drawRigPart(ctx, rig.rightWing, drawW, drawH, 0.68, rig.wingY, wingWave);

      // 2. Twin plasma thrusters + blooms
      drawThrusterBloom(
        -drawW * 0.5 + rig.leftNozzleX * drawW - 14,
        -drawH + rig.nozzleY * drawH + 38,
        46
      );
      drawThrusterBloom(
        -drawW * 0.5 + rig.rightNozzleX * drawW + 14,
        -drawH + rig.nozzleY * drawH + 38,
        46
      );
      drawRigPart(
        ctx,
        rig.leftThruster,
        drawW,
        drawH,
        rig.leftNozzleX,
        rig.nozzleY,
        -hoverWave * 0.025,
        0,
        0,
        1,
        flameLen
      );
      drawRigPart(
        ctx,
        rig.rightThruster,
        drawW,
        drawH,
        rig.rightNozzleX,
        rig.nozzleY,
        hoverWave * 0.025,
        0,
        0,
        1,
        flameLen
      );

      // 3. Heavy hydraulic legs alternating stride
      drawRigPart(
        ctx,
        rig.leftLeg,
        drawW,
        drawH,
        rig.leftHipX,
        rig.hipY,
        -leftLift * 0.04,
        0,
        -leftLift * 6,
        1,
        1 - leftLift * 0.06
      );
      drawRigPart(
        ctx,
        rig.rightLeg,
        drawW,
        drawH,
        rig.rightHipX,
        rig.hipY,
        rightLift * 0.04,
        0,
        -rightLift * 6,
        1,
        1 - rightLift * 0.06
      );

      // 4. Core twin-cockpit chassis
      drawRigPart(ctx, rig.coreHull, drawW, drawH, 0.5, 0.5, 0);

      // 5. Dual hydraulic arms
      drawRigPart(
        ctx,
        rig.leftArm,
        drawW,
        drawH,
        rig.leftShoulderX,
        rig.shoulderY,
        armSwing,
        0,
        -armSwing * 4
      );
      drawRigPart(
        ctx,
        rig.rightArm,
        drawW,
        drawH,
        rig.rightShoulderX,
        rig.shoulderY,
        armSwing,
        0,
        armSwing * 4
      );

      ctx.restore();
    }
  } else {
    ctx.fillStyle = '#B91C1C';
    ctx.beginPath();
    ctx.ellipse(0, -targetHeight * 0.52, targetFrontW * 0.34, targetHeight * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nameplate cleanly above Robot Api
  ctx.save();
  ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const labelY = -targetHeight + hoverBobY - 8;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(12, 10, 9, 0.88)';
  ctx.strokeText('Robot Api · Pengawal', 0, labelY);
  ctx.fillStyle = '#FCA5A5';
  ctx.fillText('Robot Api · Pengawal', 0, labelY);
  ctx.restore();

  ctx.restore();
}
