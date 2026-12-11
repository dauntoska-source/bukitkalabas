import { DynamicCollider, NPC_COLLISION_RADIUS, canStandAtStatic, stepNpcTowardTarget } from './collision';
import { VENDING_MACHINE_FOOTPRINT } from '../data/vendingItems';
import { TILE_SIZE } from './maps';
import { findNearestWalkableTile, Waypoint } from './pathfinding';
import type { FacingDir } from './renderer';
import { SceneId, WorldObject } from '../types/game';

export const BU_NURWATI_SPRITE_URL = '/assets/aistudio/bu_nurwati_1_4f3933f7.png';
const BU_NURWATI_SHEET_URL = '/assets/aistudio/bu_nurwati_3_e481728c.png';
const BU_NURWATI_TARGET_HEIGHT = TILE_SIZE * 2; // 96px — matching Player, Nidya, Vidia, Pak Seno

const BU_NURWATI_TIME_MORNING_START = 360; // 06:00 — mulai keliling Lab PT TMD (Area 1C)
const BU_NURWATI_TIME_DESCEND_START = 540; // 09:00 — pindah ke area bawah (Area 1D & Area 1A)
const BU_NURWATI_TIME_ORCHARD_DONE = 625; // 10:25 — bergerak dari Area 1D Kebun ke Area 1A Alun-Alun
const BU_NURWATI_TIME_LUNCH_BREAK = 720; // 12:00 — istirahat siang hingga 15:00
const BU_NURWATI_TIME_AFTERNOON_START = 900; // 15:00 — kembali lagi ke Lab PT TMD (Area 1C)
const BU_NURWATI_TIME_SHIFT_END = 1080; // 18:00 — selesai bertugas di Lab PT TMD

type BuNurwatiPhaseKind =
  | 'ABSENT'
  | 'LAB_MORNING'
  | 'DEPART_LAB'
  | 'ORCHARD_PATROL'
  | 'TO_AREA_1A'
  | 'AREA_1A_PATROL'
  | 'DEPART_AREA_1A'
  | 'LAB_AFTERNOON';

export interface BuNurwatiDrawParams {
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  elapsedTime: number;
}

export interface BuNurwatiRuntimeState {
  visible: boolean;
  scene: SceneId;
  phase: BuNurwatiPhaseKind;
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

interface NurwatiPatrolWaypoint {
  x: number;
  y: number;
  face: FacingDir;
  pauseSec: number;
}

// 06:00 - 09:00 & 15:00 - 18:00 patrol inside/around Lab PT TMD (Area 1C), avoiding ROBOT_LAB_POS (25, 26)
const LAB_PATROL_WAYPOINTS: NurwatiPatrolWaypoint[] = [
  { x: 21.5, y: 18.6, face: 'DOWN', pauseSec: 2.2 },
  { x: 28.5, y: 18.6, face: 'RIGHT', pauseSec: 2.0 },
  { x: 28.5, y: 20.6, face: 'DOWN', pauseSec: 1.8 },
  { x: 24.5, y: 20.6, face: 'LEFT', pauseSec: 1.5 },
  { x: 24.1, y: 24.8, face: 'DOWN', pauseSec: 2.2 },
  { x: 24.1, y: 29.5, face: 'DOWN', pauseSec: 2.3 },
  { x: 25.6, y: 29.5, face: 'UP', pauseSec: 2.0 },
  { x: 25.6, y: 24.5, face: 'UP', pauseSec: 1.6 },
  { x: 20.8, y: 20.6, face: 'UP', pauseSec: 2.1 },
];

// 09:12 - 10:25 patrol in Area 1D Kebun PT TMD (ORCHARD)
const ORCHARD_PATROL_WAYPOINTS: NurwatiPatrolWaypoint[] = [
  { x: 24.5, y: 8.5, face: 'DOWN', pauseSec: 2.0 },
  { x: 24.5, y: 16.5, face: 'LEFT', pauseSec: 2.2 },
  { x: 24.5, y: 23.5, face: 'DOWN', pauseSec: 2.0 },
  { x: 16.5, y: 23.5, face: 'LEFT', pauseSec: 2.4 },
  { x: 10.5, y: 23.5, face: 'DOWN', pauseSec: 2.2 },
  { x: 24.5, y: 23.5, face: 'RIGHT', pauseSec: 1.6 },
  { x: 24.5, y: 29.5, face: 'DOWN', pauseSec: 2.3 },
];

// 10:38 - 11:52 patrol in Area 1A Alun-Alun around Vending TMD, KBT2 & AVG by TMD
const AREA_1A_PATROL_WAYPOINTS: NurwatiPatrolWaypoint[] = [
  { x: VENDING_MACHINE_FOOTPRINT.spawnX + 1.4, y: VENDING_MACHINE_FOOTPRINT.spawnY + 0.35, face: 'UP', pauseSec: 2.4 },
  { x: 45.4, y: 16.8, face: 'DOWN', pauseSec: 1.8 },
  { x: 45.4, y: 22.8, face: 'LEFT', pauseSec: 2.0 },
  { x: 39.2, y: 22.8, face: 'UP', pauseSec: 2.5 },
  { x: 34.5, y: 22.8, face: 'LEFT', pauseSec: 2.2 },
  { x: 34.5, y: 17.5, face: 'RIGHT', pauseSec: 2.0 },
  { x: 45.4, y: 16.8, face: 'RIGHT', pauseSec: 1.8 },
  { x: 52.5, y: 16.8, face: 'DOWN', pauseSec: 2.0 },
];

const LAB_SOUTH_EXIT = { x: 25.0, y: 40.5 };
const ORCHARD_NORTH_SPAWN = { x: 25.0, y: 1.5 };
const ORCHARD_WEST_EXIT = { x: 1.0, y: 23.5 };
const AREA_1A_EAST_SPAWN = { x: 81.5, y: 24.0 };
const AREA_1A_EAST_EXIT = { x: 76.0, y: 24.0 };

export function createInitialBuNurwatiRuntime(): BuNurwatiRuntimeState {
  return {
    visible: false,
    scene: 'LAB',
    phase: 'ABSENT',
    x: LAB_PATROL_WAYPOINTS[0].x,
    y: LAB_PATROL_WAYPOINTS[0].y,
    facingDir: 'DOWN',
    isMoving: false,
    walkCycle: 0,
    patrolIdx: 1,
    pauseTimer: 1.4,
    path: [],
    lastMinute: -1,
    blockedTimer: 0,
    repathCooldown: 0,
  };
}

function getBuNurwatiPhaseForTime(timeMinutes: number): BuNurwatiPhaseKind {
  if (timeMinutes < BU_NURWATI_TIME_MORNING_START) return 'ABSENT';
  if (timeMinutes < BU_NURWATI_TIME_DESCEND_START) return 'LAB_MORNING';
  if (timeMinutes < 552) return 'DEPART_LAB';
  if (timeMinutes < BU_NURWATI_TIME_ORCHARD_DONE) return 'ORCHARD_PATROL';
  if (timeMinutes < 638) return 'TO_AREA_1A';
  if (timeMinutes < 712) return 'AREA_1A_PATROL';
  if (timeMinutes < BU_NURWATI_TIME_LUNCH_BREAK) return 'DEPART_AREA_1A';
  if (timeMinutes < BU_NURWATI_TIME_AFTERNOON_START) return 'ABSENT';
  if (timeMinutes < BU_NURWATI_TIME_SHIFT_END) return 'LAB_AFTERNOON';
  return 'ABSENT';
}

export function getBuNurwatiDialogueInfo(
  playerName: string,
  timeMinutes: number,
  phase: BuNurwatiPhaseKind,
  scene: SceneId
): {
  locationLabel: string;
  statusHeadline: string;
  greeting: string;
} {
  const name = playerName.trim() || 'Petani';

  if (phase === 'LAB_MORNING' || phase === 'DEPART_LAB') {
    return {
      locationLabel: 'Area 1C · Lab PT TMD & Kebun Kalabas',
      statusHeadline: 'Inspeksi Pagi Lab PT TMD (06.00 – 09.00)',
      greeting: `Selamat pagi, ${name}! Saya Bu Nurwati, admin umum PT TMD dan asisten Bu Nidya. Setiap pukul 06.00 sampai 09.00 saya berkeliling mengecek kesiapan Lab Kalabas sebelum turun memeriksa Kebun 1D dan Alun-Alun.`,
    };
  }

  if (phase === 'ORCHARD_PATROL' || scene === 'ORCHARD') {
    return {
      locationLabel: 'Area 1D · Kebun PT TMD (Area Bawah)',
      statusHeadline: 'Pengecekan Kebun PT TMD (09.00 – 10.25)',
      greeting: `Pagi menjelang siang, ${name}! Pukul 09.00 saya baru saja turun dari Lab di atas untuk memantau kondisi lahan vulkanik serta stok pohon Kalabas di Kebun PT TMD sebelum lanjut ke Alun-Alun.`,
    };
  }

  if (phase === 'TO_AREA_1A' || phase === 'AREA_1A_PATROL' || phase === 'DEPART_AREA_1A' || scene === 'AREA_1A') {
    return {
      locationLabel: 'Area 1A · Alun-Alun (Vending TMD & AVG)',
      statusHeadline: 'Inspeksi Kawasan Bawah Alun-Alun (hingga 12.00)',
      greeting: `Halo, ${name}! Menjelang siang hingga pukul 12.00 saya rutin mengecek unit Vending Machine TMD, Halte KBT2, dan arena AVG by TMD. Setelah istirahat siang, saya akan kembali bertugas ke Lab pukul 15.00.`,
    };
  }

  const nidyaNote =
    timeMinutes >= 960
      ? 'Bu Nidya juga sedang memulai inspeksi sorenya bersama Robot Api.'
      : 'Sebentar lagi pukul 16.00 Bu Nidya akan datang meninjau Lab bersama Robot Api.';

  return {
    locationLabel: 'Area 1C · Lab PT TMD (Shift Sore)',
    statusHeadline: 'Bertugas Kembali di Lab PT TMD (15.00 – 18.00)',
    greeting: `Selamat sore, ${name}! Pukul 15.00 saya sudah kembali di Lab PT TMD untuk merapikan laporan lapangan dari area bawah dan menyiapkan berkas riset. ${nidyaNote}`,
  };
}

function clampWalkable(scene: SceneId, x: number, y: number, worldObjects: WorldObject[]): { x: number; y: number } {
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

export function syncBuNurwatiRuntimeToTime(
  br: BuNurwatiRuntimeState,
  timeMinutes: number,
  worldObjects: WorldObject[]
): void {
  const phase = getBuNurwatiPhaseForTime(timeMinutes);
  br.path = [];
  br.isMoving = false;
  br.pauseTimer = 0;
  br.blockedTimer = 0;
  br.repathCooldown = 0;
  br.lastMinute = timeMinutes;
  br.phase = phase;

  if (phase === 'ABSENT') {
    br.visible = false;
    br.scene = 'LAB';
    br.x = LAB_PATROL_WAYPOINTS[0].x;
    br.y = LAB_PATROL_WAYPOINTS[0].y;
    br.facingDir = 'DOWN';
    br.patrolIdx = 1;
    return;
  }

  br.visible = true;

  if (phase === 'LAB_MORNING') {
    br.scene = 'LAB';
    const progress = (timeMinutes - BU_NURWATI_TIME_MORNING_START) / 180;
    const idx = Math.floor(((progress * 4.5) % 1) * LAB_PATROL_WAYPOINTS.length);
    const wp = LAB_PATROL_WAYPOINTS[idx] ?? LAB_PATROL_WAYPOINTS[0];
    const safe = clampWalkable('LAB', wp.x, wp.y, worldObjects);
    br.x = safe.x;
    br.y = safe.y;
    br.facingDir = wp.face;
    br.patrolIdx = (idx + 1) % LAB_PATROL_WAYPOINTS.length;
    return;
  }

  if (phase === 'DEPART_LAB') {
    br.scene = 'LAB';
    const frac = (timeMinutes - BU_NURWATI_TIME_DESCEND_START) / 12;
    const pt = sampleRoutePoint(
      [
        { x: 24.5, y: 20.6 },
        { x: 24.1, y: 26.0 },
        LAB_SOUTH_EXIT,
      ],
      frac
    );
    const safe = clampWalkable('LAB', pt.x, pt.y, worldObjects);
    br.x = safe.x;
    br.y = safe.y;
    br.facingDir = pt.face;
    return;
  }

  if (phase === 'ORCHARD_PATROL') {
    br.scene = 'ORCHARD';
    const progress = (timeMinutes - 552) / (BU_NURWATI_TIME_ORCHARD_DONE - 552);
    const idx = Math.floor(((progress * 2) % 1) * ORCHARD_PATROL_WAYPOINTS.length);
    const wp = ORCHARD_PATROL_WAYPOINTS[idx] ?? ORCHARD_PATROL_WAYPOINTS[0];
    const safe = clampWalkable('ORCHARD', wp.x, wp.y, worldObjects);
    br.x = safe.x;
    br.y = safe.y;
    br.facingDir = wp.face;
    br.patrolIdx = (idx + 1) % ORCHARD_PATROL_WAYPOINTS.length;
    return;
  }

  if (phase === 'TO_AREA_1A') {
    // First half still heading west on Orchard stone road, second half entering Area 1A east road
    if (timeMinutes < 630) {
      br.scene = 'ORCHARD';
      const frac = (timeMinutes - BU_NURWATI_TIME_ORCHARD_DONE) / 5;
      const pt = sampleRoutePoint([{ x: 16.5, y: 23.5 }, ORCHARD_WEST_EXIT], frac);
      const safe = clampWalkable('ORCHARD', pt.x, pt.y, worldObjects);
      br.x = safe.x;
      br.y = safe.y;
      br.facingDir = 'LEFT';
    } else {
      br.scene = 'AREA_1A';
      const frac = (timeMinutes - 630) / 8;
      const pt = sampleRoutePoint(
        [
          AREA_1A_EAST_SPAWN,
          { x: 64.0, y: 24.0 },
          { x: 52.0, y: 17.5 },
        ],
        frac
      );
      const safe = clampWalkable('AREA_1A', pt.x, pt.y, worldObjects);
      br.x = safe.x;
      br.y = safe.y;
      br.facingDir = pt.face;
    }
    return;
  }

  if (phase === 'AREA_1A_PATROL') {
    br.scene = 'AREA_1A';
    const progress = (timeMinutes - 638) / (712 - 638);
    const idx = Math.floor(((progress * 2) % 1) * AREA_1A_PATROL_WAYPOINTS.length);
    const wp = AREA_1A_PATROL_WAYPOINTS[idx] ?? AREA_1A_PATROL_WAYPOINTS[0];
    const safe = clampWalkable('AREA_1A', wp.x, wp.y, worldObjects);
    br.x = safe.x;
    br.y = safe.y;
    br.facingDir = wp.face;
    br.patrolIdx = (idx + 1) % AREA_1A_PATROL_WAYPOINTS.length;
    return;
  }

  if (phase === 'DEPART_AREA_1A') {
    br.scene = 'AREA_1A';
    const frac = (timeMinutes - 712) / 8;
    const pt = sampleRoutePoint(
      [
        { x: 52.0, y: 17.5 },
        { x: 65.0, y: 24.0 },
        AREA_1A_EAST_EXIT,
      ],
      frac
    );
    const safe = clampWalkable('AREA_1A', pt.x, pt.y, worldObjects);
    br.x = safe.x;
    br.y = safe.y;
    br.facingDir = pt.face;
    return;
  }

  // LAB_AFTERNOON (15:00 - 18:00)
  br.scene = 'LAB';
  const progress = (timeMinutes - BU_NURWATI_TIME_AFTERNOON_START) / 180;
  const idx = Math.floor(((progress * 4.2) % 1) * LAB_PATROL_WAYPOINTS.length);
  const wp = LAB_PATROL_WAYPOINTS[idx] ?? LAB_PATROL_WAYPOINTS[0];
  const safe = clampWalkable('LAB', wp.x, wp.y, worldObjects);
  br.x = safe.x;
  br.y = safe.y;
  br.facingDir = wp.face;
  br.patrolIdx = (idx + 1) % LAB_PATROL_WAYPOINTS.length;
}

export function stepBuNurwatiRuntime(
  br: BuNurwatiRuntimeState,
  timeMinutes: number,
  worldDt: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[] = [],
  freezeForTalk = false
): void {
  const nextPhase = getBuNurwatiPhaseForTime(timeMinutes);
  if (nextPhase === 'ABSENT') {
    br.visible = false;
    br.phase = 'ABSENT';
    br.isMoving = false;
    br.path = [];
    br.blockedTimer = 0;
    br.lastMinute = timeMinutes;
    return;
  }

  if (freezeForTalk && br.visible) {
    br.isMoving = false;
    br.lastMinute = timeMinutes;
    return;
  }

  const largeJump = br.lastMinute >= 0 && Math.abs(timeMinutes - br.lastMinute) > 15;
  if (!br.visible || largeJump) {
    syncBuNurwatiRuntimeToTime(br, timeMinutes, worldObjects);
    return;
  }
  br.lastMinute = timeMinutes;

  const moveToward = (target: { x: number; y: number }, speedTiles: number): boolean =>
    stepNpcTowardTarget(br.scene, 'buNurwati', br, target, speedTiles, worldDt, worldObjects, colliders, {
      arriveDist: 0.2,
      radius: NPC_COLLISION_RADIUS,
      walkCycleFactor: 6.2,
    });

  const stepPatrol = (waypoints: NurwatiPatrolWaypoint[], speedTiles: number) => {
    if (br.pauseTimer > 0) {
      br.pauseTimer = Math.max(0, br.pauseTimer - worldDt);
      br.isMoving = false;
      if (br.pauseTimer <= 0) {
        br.patrolIdx = (br.patrolIdx + 1) % waypoints.length;
        br.path = [];
      }
      return;
    }
    const wp = waypoints[br.patrolIdx % waypoints.length];
    const arrived = moveToward({ x: wp.x, y: wp.y }, speedTiles);
    if (arrived) {
      br.facingDir = wp.face;
      br.isMoving = false;
      br.path = [];
      br.pauseTimer = wp.pauseSec;
    }
  };

  if (nextPhase === 'LAB_MORNING') {
    if (br.scene !== 'LAB') {
      syncBuNurwatiRuntimeToTime(br, timeMinutes, worldObjects);
      return;
    }
    br.phase = 'LAB_MORNING';
    stepPatrol(LAB_PATROL_WAYPOINTS, 1.85);
    return;
  }

  if (nextPhase === 'DEPART_LAB') {
    br.phase = 'DEPART_LAB';
    br.pauseTimer = 0;
    if (br.scene === 'LAB') {
      const dist = Math.hypot(LAB_SOUTH_EXIT.x - br.x, LAB_SOUTH_EXIT.y - br.y);
      const secsLeft = Math.max(0.5, (552 - timeMinutes) / 2);
      const speed = Math.max(2.6, Math.min(8.0, (dist * 1.1) / secsLeft));
      if (moveToward(LAB_SOUTH_EXIT, speed)) {
        br.scene = 'ORCHARD';
        const safe = clampWalkable('ORCHARD', ORCHARD_NORTH_SPAWN.x, ORCHARD_NORTH_SPAWN.y, worldObjects);
        br.x = safe.x;
        br.y = safe.y;
        br.facingDir = 'DOWN';
        br.path = [];
        br.patrolIdx = 0;
        br.phase = 'ORCHARD_PATROL';
      }
    }
    return;
  }

  if (nextPhase === 'ORCHARD_PATROL') {
    if (br.scene !== 'ORCHARD') {
      syncBuNurwatiRuntimeToTime(br, timeMinutes, worldObjects);
      return;
    }
    br.phase = 'ORCHARD_PATROL';
    stepPatrol(ORCHARD_PATROL_WAYPOINTS, 1.9);
    return;
  }

  if (nextPhase === 'TO_AREA_1A') {
    br.phase = 'TO_AREA_1A';
    br.pauseTimer = 0;
    if (br.scene === 'ORCHARD') {
      const dist = Math.hypot(ORCHARD_WEST_EXIT.x - br.x, ORCHARD_WEST_EXIT.y - br.y);
      const secsLeft = Math.max(0.5, (630 - timeMinutes) / 2);
      const speed = Math.max(2.6, Math.min(8.5, (dist * 1.1) / secsLeft));
      if (moveToward(ORCHARD_WEST_EXIT, speed)) {
        br.scene = 'AREA_1A';
        const safe = clampWalkable('AREA_1A', AREA_1A_EAST_SPAWN.x, AREA_1A_EAST_SPAWN.y, worldObjects);
        br.x = safe.x;
        br.y = safe.y;
        br.facingDir = 'LEFT';
        br.path = [];
        br.patrolIdx = 0;
      }
    } else if (br.scene === 'AREA_1A') {
      const target = AREA_1A_PATROL_WAYPOINTS[0];
      const dist = Math.hypot(target.x - br.x, target.y - br.y);
      const secsLeft = Math.max(0.5, (638 - timeMinutes) / 2);
      const speed = Math.max(2.6, Math.min(8.5, (dist * 1.1) / secsLeft));
      moveToward(target, speed);
    } else {
      syncBuNurwatiRuntimeToTime(br, timeMinutes, worldObjects);
    }
    return;
  }

  if (nextPhase === 'AREA_1A_PATROL') {
    if (br.scene !== 'AREA_1A') {
      syncBuNurwatiRuntimeToTime(br, timeMinutes, worldObjects);
      return;
    }
    br.phase = 'AREA_1A_PATROL';
    stepPatrol(AREA_1A_PATROL_WAYPOINTS, 1.85);
    return;
  }

  if (nextPhase === 'DEPART_AREA_1A') {
    if (br.scene !== 'AREA_1A') {
      syncBuNurwatiRuntimeToTime(br, timeMinutes, worldObjects);
      return;
    }
    br.phase = 'DEPART_AREA_1A';
    br.pauseTimer = 0;
    const dist = Math.hypot(AREA_1A_EAST_EXIT.x - br.x, AREA_1A_EAST_EXIT.y - br.y);
    const secsLeft = Math.max(0.5, (BU_NURWATI_TIME_LUNCH_BREAK - timeMinutes) / 2);
    const speed = Math.max(2.4, Math.min(8.5, (dist * 1.1) / secsLeft));
    moveToward(AREA_1A_EAST_EXIT, speed);
    return;
  }

  // LAB_AFTERNOON (15:00 - 18:00)
  if (br.scene !== 'LAB') {
    syncBuNurwatiRuntimeToTime(br, timeMinutes, worldObjects);
    return;
  }
  br.phase = 'LAB_AFTERNOON';
  stepPatrol(LAB_PATROL_WAYPOINTS, 1.85);
}

// ============================================================================
// ARTICULATED 4-DIRECTION SPRITE RIG FOR BU NURWATI
// ============================================================================

interface NurwatiFrontBackRig {
  torsoHead: HTMLCanvasElement;
  leftArm: HTMLCanvasElement;
  rightArm: HTMLCanvasElement;
  leftLegFoot: HTMLCanvasElement;
  rightLegFoot: HTMLCanvasElement;
  width: number;
  height: number;
  leftShoulderX: number;
  rightShoulderX: number;
  shoulderY: number;
  leftHipX: number;
  rightHipX: number;
  skirtSplitY: number;
  eyeCenterY: number;
  leftEyeX: number;
  rightEyeX: number;
}

interface NurwatiSideRig {
  torsoSkirt: HTMLCanvasElement;
  frontArm: HTMLCanvasElement;
  feet: HTMLCanvasElement;
  width: number;
  height: number;
  isRight: boolean;
  shoulderX: number;
  shoulderY: number;
  skirtHemY: number;
  eyeX: number;
  eyeY: number;
}

interface NurwatiRigBundle {
  down: NurwatiFrontBackRig;
  up: NurwatiFrontBackRig | null;
  left: NurwatiSideRig | null;
  right: NurwatiSideRig | null;
}

let cachedNurwatiRig: NurwatiRigBundle | null = null;
let nurwatiLoadingPromise: Promise<void> | null = null;

function makePartCanvas(w: number, h: number, data: Uint8ClampedArray): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(w, h);
    img.data.set(data);
    ctx.putImageData(img, 0, 0);
  }
  return c;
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

function buildNurwatiFrontBackRig(full: HTMLCanvasElement, isBack: boolean): NurwatiFrontBackRig {
  const w = full.width;
  const h = full.height;
  const ctx = full.getContext('2d');
  if (!ctx || w < 16 || h < 32) {
    const empty = makePartCanvas(w, h, new Uint8ClampedArray(Math.max(1, w) * Math.max(1, h) * 4));
    return {
      torsoHead: full,
      leftArm: empty,
      rightArm: empty,
      leftLegFoot: empty,
      rightLegFoot: empty,
      width: w,
      height: h,
      leftShoulderX: 0.16,
      rightShoulderX: 0.84,
      shoulderY: 0.26,
      leftHipX: 0.36,
      rightHipX: 0.64,
      skirtSplitY: 0.76,
      eyeCenterY: 0.114,
      leftEyeX: 0.37,
      rightEyeX: 0.63,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const isOpaque = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 28;

  const midX = Math.round(w * 0.5);
  const shoulderY = Math.round(h * 0.25);
  const skirtSplitY = Math.round(h * 0.76);
  const armMaxY = Math.round(h * 0.61);

  const findArmGapOuterX = (y: number, side: 'LEFT' | 'RIGHT'): number | null => {
    const step = side === 'LEFT' ? -1 : 1;
    let inTorso = false;
    let gapStart: number | null = null;
    for (let x = midX; x >= 0 && x < w; x += step) {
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
  let prevLeftGap = Math.round(w * 0.21);
  let prevRightGap = Math.round(w * 0.79);
  const initL = findArmGapOuterX(Math.round(h * 0.40), 'LEFT');
  if (initL !== null) prevLeftGap = initL;
  const initR = findArmGapOuterX(Math.round(h * 0.40), 'RIGHT');
  if (initR !== null) prevRightGap = initR;

  for (let y = shoulderY; y <= armMaxY; y++) {
    const lGap = findArmGapOuterX(y, 'LEFT');
    if (lGap !== null && lGap < Math.round(w * 0.28) && lGap > Math.round(w * 0.03)) {
      prevLeftGap = lGap;
    } else if (y > Math.round(h * 0.44) && y < Math.round(h * 0.52)) {
      prevLeftGap = Math.max(Math.round(w * 0.14), prevLeftGap - (y % 4 === 0 ? 1 : 0));
    }
    leftSplitX[y] = prevLeftGap;

    const rGap = findArmGapOuterX(y, 'RIGHT');
    if (rGap !== null && rGap > Math.round(w * 0.72) && rGap < Math.round(w * 0.97)) {
      prevRightGap = rGap;
    } else if (y > Math.round(h * 0.44) && y < Math.round(h * 0.52)) {
      prevRightGap = Math.min(Math.round(w * 0.86), prevRightGap + (y % 4 === 0 ? 1 : 0));
    }
    rightSplitX[y] = prevRightGap;
  }

  const torsoData = new Uint8ClampedArray(w * h * 4);
  const leftArmData = new Uint8ClampedArray(w * h * 4);
  const rightArmData = new Uint8ClampedArray(w * h * 4);
  const leftLegFootData = new Uint8ClampedArray(w * h * 4);
  const rightLegFootData = new Uint8ClampedArray(w * h * 4);

  const overlapEndY = Math.min(h - 1, skirtSplitY + Math.round(h * 0.03));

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
      } else if (y < skirtSplitY) {
        copyTo(torsoData);
      } else {
        if (y <= overlapEndY) copyTo(torsoData);
        if (x < midX) {
          copyTo(leftLegFootData);
        } else {
          copyTo(rightLegFootData);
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

  const leftShoulderCenter = measureRowCenter(leftArmData, shoulderY + 5, Math.round(w * 0.16));
  const rightShoulderCenter = measureRowCenter(rightArmData, shoulderY + 5, Math.round(w * 0.84));
  const leftHipCenter = measureRowCenter(leftLegFootData, skirtSplitY + 6, Math.round(w * 0.36));
  const rightHipCenter = measureRowCenter(rightLegFootData, skirtSplitY + 6, Math.round(w * 0.64));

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
      aCtx.fillStyle = '#D5D9DF';
      aCtx.beginPath();
      aCtx.ellipse(cx, shoulderY + h * 0.01, r * 0.88, h * 0.018, 0, 0, Math.PI * 2);
      aCtx.fill();
      aCtx.restore();
    }
  }

  const torsoCanvas = makePartCanvas(w, h, torsoData);
  const tCtx = torsoCanvas.getContext('2d');
  if (tCtx) {
    tCtx.save();
    tCtx.globalCompositeOperation = 'destination-over';
    tCtx.fillStyle = '#7E8186';
    tCtx.beginPath();
    tCtx.ellipse(midX, skirtSplitY + h * 0.03, w * 0.31, h * 0.045, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.fillStyle = '#D5D9DF';
    tCtx.beginPath();
    tCtx.ellipse(leftShoulderCenter.x + w * 0.04, shoulderY + h * 0.018, w * 0.06, h * 0.02, 0, 0, Math.PI * 2);
    tCtx.ellipse(rightShoulderCenter.x - w * 0.04, shoulderY + h * 0.018, w * 0.06, h * 0.02, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.restore();
  }

  const leftLegCanvas = makePartCanvas(w, h, leftLegFootData);
  const rightLegCanvas = makePartCanvas(w, h, rightLegFootData);
  for (const [legCanvas, cx, towardCenter] of [
    [leftLegCanvas, leftHipCenter.x, 1],
    [rightLegCanvas, rightHipCenter.x, -1],
  ] as const) {
    const lCtx = legCanvas.getContext('2d');
    if (lCtx) {
      lCtx.save();
      lCtx.globalCompositeOperation = 'destination-over';
      lCtx.fillStyle = '#7E8186';
      lCtx.beginPath();
      lCtx.ellipse(cx + towardCenter * w * 0.08, skirtSplitY + h * 0.04, w * 0.16, h * 0.055, 0, 0, Math.PI * 2);
      lCtx.fill();
      lCtx.restore();
    }
  }

  return {
    torsoHead: torsoCanvas,
    leftArm: leftArmCanvas,
    rightArm: rightArmCanvas,
    leftLegFoot: leftLegCanvas,
    rightLegFoot: rightLegCanvas,
    width: w,
    height: h,
    leftShoulderX: leftShoulderCenter.x / w,
    rightShoulderX: rightShoulderCenter.x / w,
    shoulderY: shoulderY / h,
    leftHipX: leftHipCenter.x / w,
    rightHipX: rightHipCenter.x / w,
    skirtSplitY: skirtSplitY / h,
    eyeCenterY: isBack ? 0.11 : 0.114,
    leftEyeX: 0.37,
    rightEyeX: 0.63,
  };
}

function buildNurwatiSideRig(full: HTMLCanvasElement, isRight: boolean): NurwatiSideRig {
  const w = full.width;
  const h = full.height;
  const ctx = full.getContext('2d');
  if (!ctx || w < 12 || h < 32) {
    const empty = makePartCanvas(w, h, new Uint8ClampedArray(Math.max(1, w) * Math.max(1, h) * 4));
    return {
      torsoSkirt: full,
      frontArm: empty,
      feet: empty,
      width: w,
      height: h,
      isRight,
      shoulderX: isRight ? 0.44 : 0.56,
      shoulderY: 0.27,
      skirtHemY: 0.885,
      eyeX: isRight ? 0.78 : 0.22,
      eyeY: 0.112,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const skirtHemY = Math.round(h * 0.885);
  const armTopY = Math.round(h * 0.27);
  const waistY = Math.round(h * 0.43);
  const armBotY = Math.round(h * 0.635);

  const armBandMinX = isRight ? Math.round(w * 0.24) : Math.round(w * 0.32);
  const armBandMaxX = isRight ? Math.round(w * 0.68) : Math.round(w * 0.76);

  const torsoData = new Uint8ClampedArray(w * h * 4);
  const armData = new Uint8ClampedArray(w * h * 4);
  const feetData = new Uint8ClampedArray(w * h * 4);

  const isLightSleeve = (r: number, g: number, b: number) =>
    r >= 176 && g >= 178 && b >= 180 && Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b)) <= 24;
  const isWarmSkin = (r: number, g: number, b: number) => r > 175 && g > 125 && r - b >= 16;

  // Locate arm contour row-by-row from shoulder down to fingertips
  const armLeftCol = new Int32Array(h).fill(-1);
  const armRightCol = new Int32Array(h).fill(-1);

  for (let y = armTopY; y <= armBotY; y++) {
    let minAX = w;
    let maxAX = -1;
    for (let x = armBandMinX; x <= armBandMaxX; x++) {
      const p = (y * w + x) * 4;
      if (src[p + 3] < 40) continue;
      const r = src[p];
      const g = src[p + 1];
      const b = src[p + 2];
      const match = y < waistY ? isLightSleeve(r, g, b) : isLightSleeve(r, g, b) || isWarmSkin(r, g, b);
      if (match) {
        if (x < minAX) minAX = x;
        if (x > maxAX) maxAX = x;
      }
    }
    if (maxAX >= minAX) {
      armLeftCol[y] = Math.max(armBandMinX, minAX - 1);
      armRightCol[y] = Math.min(armBandMaxX, maxAX + 1);
    }
  }

  for (let y = 0; y < h; y++) {
    const aL = armLeftCol[y];
    const aR = armRightCol[y];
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

      const inArm = y >= armTopY && y <= armBotY && aL >= 0 && x >= aL && x <= aR;
      if (inArm) {
        copyTo(armData);
        // Also backfill behind-arm torso/skirt cleanly with matching fabric color
        const bgR = y < waistY ? 214 : 126;
        const bgG = y < waistY ? 218 : 129;
        const bgB = y < waistY ? 223 : 134;
        torsoData[p] = bgR;
        torsoData[p + 1] = bgG;
        torsoData[p + 2] = bgB;
        torsoData[p + 3] = a;
      } else if (y < skirtHemY) {
        copyTo(torsoData);
      } else {
        copyTo(feetData);
        if (y <= skirtHemY + 2) {
          copyTo(torsoData);
        }
      }
    }
  }

  // Smoothly cap top of frontArm shoulder with sleeve tone
  const armCanvas = makePartCanvas(w, h, armData);
  let shSumX = 0;
  let shCnt = 0;
  for (let x = armBandMinX; x <= armBandMaxX; x++) {
    if (armData[(Math.min(h - 1, armTopY + 5) * w + x) * 4 + 3] > 50) {
      shSumX += x;
      shCnt++;
    }
  }
  const shoulderCenterX = shCnt > 0 ? shSumX / shCnt : w * (isRight ? 0.44 : 0.56);
  const aCtx = armCanvas.getContext('2d');
  if (aCtx) {
    aCtx.save();
    aCtx.globalCompositeOperation = 'destination-over';
    aCtx.fillStyle = '#D6DAE0';
    aCtx.beginPath();
    aCtx.ellipse(shoulderCenterX, armTopY + h * 0.014, w * 0.11, h * 0.022, 0, 0, Math.PI * 2);
    aCtx.fill();
    aCtx.restore();
  }

  return {
    torsoSkirt: makePartCanvas(w, h, torsoData),
    frontArm: armCanvas,
    feet: makePartCanvas(w, h, feetData),
    width: w,
    height: h,
    isRight,
    shoulderX: shoulderCenterX / w,
    shoulderY: armTopY / h,
    skirtHemY: skirtHemY / h,
    eyeX: isRight ? 0.80 : 0.20,
    eyeY: 0.112,
  };
}

export function preloadBuNurwatiAssets(): Promise<void> {
  if (cachedNurwatiRig) return Promise.resolve();
  if (nurwatiLoadingPromise) return nurwatiLoadingPromise;

  const loadImg = (url: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = url;
    });

  nurwatiLoadingPromise = Promise.all([loadImg(BU_NURWATI_SPRITE_URL), loadImg(BU_NURWATI_SHEET_URL)])
    .then(([frontImg, sheetImg]) => {
      const frontCropped = extractTightCroppedCanvas(frontImg);
      const downRig = buildNurwatiFrontBackRig(frontCropped, false);

      const poses = extractTurnaroundPoses(sheetImg);
      // Sheet layout verified: [0] Left profile, [1] Back view, [2] Right profile
      const leftRig = poses[0] ? buildNurwatiSideRig(poses[0], false) : null;
      const upRig = poses[1] ? buildNurwatiFrontBackRig(poses[1], true) : null;
      const rightRig = poses[2] ? buildNurwatiSideRig(poses[2], true) : null;

      cachedNurwatiRig = {
        down: downRig,
        up: upRig,
        left: leftRig,
        right: rightRig,
      };
    })
    .catch(() => {
      nurwatiLoadingPromise = null;
    });

  return nurwatiLoadingPromise;
}

function drawFrontBackNurwati(
  ctx: CanvasRenderingContext2D,
  rig: NurwatiFrontBackRig,
  px: number,
  py: number,
  isBack: boolean,
  isMoving: boolean,
  walkCycle: number,
  elapsedTime: number
): void {
  const drawH = BU_NURWATI_TARGET_HEIGHT;
  const drawW = (rig.width / Math.max(1, rig.height)) * drawH;
  const footY = py + 2;

  const phase = walkCycle;
  const isSettling = !isMoving && Math.abs(Math.sin(phase)) > 0.015;
  const isWalkingActive = isMoving || isSettling;
  const stride = isWalkingActive ? Math.sin(phase) : 0;
  const stepAbs = isWalkingActive ? Math.abs(Math.sin(phase)) : 0;
  const cosPhase = isWalkingActive ? Math.cos(phase) : 0;

  const walkBounce = isWalkingActive ? -Math.abs(Math.sin(phase)) * 2.3 : Math.sin(elapsedTime * 2.2) * 0.45;
  const hipShiftX = isWalkingActive ? stride * 1.15 : 0;
  const torsoTilt = isWalkingActive ? stride * 0.022 : Math.sin(elapsedTime * 1.7) * 0.005;

  const armSwingL = isWalkingActive ? stride * 0.18 : Math.sin(elapsedTime * 1.9) * 0.014;
  const armSwingR = isWalkingActive ? -stride * 0.18 : -Math.sin(elapsedTime * 1.9) * 0.014;

  const leftFootLift = isWalkingActive ? Math.max(0, stride) * 3.4 : 0;
  const rightFootLift = isWalkingActive ? Math.max(0, -stride) * 3.4 : 0;
  const leftSkirtShearY = isWalkingActive ? stride * 0.032 : 0;
  const rightSkirtShearY = isWalkingActive ? -stride * 0.032 : 0;

  const leftLegPivotX = -drawW * 0.5 + rig.leftHipX * drawW;
  const rightLegPivotX = -drawW * 0.5 + rig.rightHipX * drawW;
  const legPivotY = -drawH + rig.skirtSplitY * drawH;

  const leftShoulderPxX = -drawW * 0.5 + rig.leftShoulderX * drawW;
  const rightShoulderPxX = -drawW * 0.5 + rig.rightShoulderX * drawW;
  const shoulderPxY = -drawH + rig.shoulderY * drawH;

  const drawLimbPivot = (
    part: HTMLCanvasElement,
    pivX: number,
    pivY: number,
    rot: number,
    shiftX = 0,
    shiftY = 0
  ) => {
    ctx.save();
    ctx.translate(pivX + shiftX, pivY + shiftY);
    ctx.rotate(rot);
    ctx.drawImage(part, -pivX - drawW * 0.5, -pivY - drawH, drawW, drawH);
    ctx.restore();
  };

  ctx.save();
  ctx.translate(px, footY);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const drawArms = () => {
    drawLimbPivot(
      rig.leftArm,
      leftShoulderPxX,
      shoulderPxY,
      armSwingL,
      hipShiftX * 0.35,
      walkBounce * 0.9 + (isMoving ? cosPhase * 0.35 : 0)
    );
    drawLimbPivot(
      rig.rightArm,
      rightShoulderPxX,
      shoulderPxY,
      armSwingR,
      hipShiftX * 0.35,
      walkBounce * 0.9 - (isMoving ? cosPhase * 0.35 : 0)
    );
  };

  if (isBack) {
    drawArms();
  }

  // Lower skirt split + black heels stepping cleanly beneath upper skirt
  ctx.save();
  ctx.translate(leftLegPivotX, legPivotY - leftFootLift + stepAbs * 0.25);
  ctx.rotate(leftSkirtShearY);
  ctx.drawImage(rig.leftLegFoot, -leftLegPivotX - drawW * 0.5, -legPivotY - drawH, drawW, drawH);
  ctx.restore();

  ctx.save();
  ctx.translate(rightLegPivotX, legPivotY - rightFootLift + stepAbs * 0.25);
  ctx.rotate(rightSkirtShearY);
  ctx.drawImage(rig.rightLegFoot, -rightLegPivotX - drawW * 0.5, -legPivotY - drawH, drawW, drawH);
  ctx.restore();

  // Upper skirt, blouse & hijabi head
  ctx.save();
  ctx.translate(hipShiftX, walkBounce);
  ctx.rotate(torsoTilt);
  ctx.drawImage(rig.torsoHead, -drawW * 0.5, -drawH, drawW, drawH);

  // Subtle eyelid blink inside black glasses when facing forward
  if (!isBack) {
    const blinkWindow = (elapsedTime + 1.1) % 4.3;
    const isBlinking = blinkWindow > 4.14;
    if (isBlinking) {
      const eyeY = -drawH + rig.eyeCenterY * drawH;
      const lx = -drawW * 0.5 + rig.leftEyeX * drawW;
      const rx = -drawW * 0.5 + rig.rightEyeX * drawW;
      ctx.fillStyle = '#EAC0A0';
      ctx.fillRect(lx - 2.2, eyeY - 1.1, 4.4, 2.2);
      ctx.fillRect(rx - 2.2, eyeY - 1.1, 4.4, 2.2);
      ctx.fillStyle = '#332018';
      ctx.fillRect(lx - 2.0, eyeY + 0.2, 4.0, 1.0);
      ctx.fillRect(rx - 2.0, eyeY + 0.2, 4.0, 1.0);
    }
  }
  ctx.restore();

  if (!isBack) {
    drawArms();
  }

  ctx.restore();
}

function drawSideSpriteNurwati(
  ctx: CanvasRenderingContext2D,
  rig: NurwatiSideRig,
  px: number,
  py: number,
  isMoving: boolean,
  walkCycle: number,
  elapsedTime: number
): void {
  const drawH = BU_NURWATI_TARGET_HEIGHT;
  const drawW = (rig.width / Math.max(1, rig.height)) * drawH;
  const footY = py + 2;

  const phase = walkCycle;
  const isSettling = !isMoving && Math.abs(Math.sin(phase)) > 0.015;
  const isWalkingActive = isMoving || isSettling;
  const stride = isWalkingActive ? Math.sin(phase) : 0;
  const dirSign = rig.isRight ? 1 : -1;

  const walkBounce = isWalkingActive ? -Math.abs(Math.sin(phase)) * 2.3 : Math.sin(elapsedTime * 2.2) * 0.45;
  const torsoTilt = isWalkingActive ? dirSign * (0.025 + Math.abs(stride) * 0.015) : Math.sin(elapsedTime * 1.8) * 0.004;
  const armSwing = isWalkingActive ? -stride * 0.24 : Math.sin(elapsedTime * 1.9) * 0.016;

  // Alternating foot bob & stride slide beneath skirt hem
  const frontFootX = isWalkingActive ? stride * 2.2 : 0;
  const frontFootY = isWalkingActive ? -Math.max(0, stride) * 2.8 : 0;
  const backFootX = isWalkingActive ? -stride * 2.2 : 0;
  const backFootY = isWalkingActive ? -Math.max(0, -stride) * 2.4 : 0;

  const shoulderPxX = -drawW * 0.5 + rig.shoulderX * drawW;
  const shoulderPxY = -drawH + rig.shoulderY * drawH;

  ctx.save();
  ctx.translate(px, footY);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Back foot shadow stride
  ctx.save();
  ctx.translate(backFootX, backFootY);
  ctx.globalAlpha = 0.72;
  ctx.drawImage(rig.feet, -drawW * 0.5, -drawH, drawW, drawH);
  ctx.restore();

  // Front foot stride
  ctx.save();
  ctx.translate(frontFootX, frontFootY);
  ctx.drawImage(rig.feet, -drawW * 0.5, -drawH, drawW, drawH);
  ctx.restore();

  // Skirt, blouse, hijab & side profile face
  ctx.save();
  ctx.translate(0, walkBounce);
  ctx.rotate(torsoTilt);
  ctx.drawImage(rig.torsoSkirt, -drawW * 0.5, -drawH, drawW, drawH);

  // Subtle side blink behind glasses lens
  const blinkWindow = (elapsedTime + 1.1) % 4.3;
  if (blinkWindow > 4.14) {
    const ex = -drawW * 0.5 + rig.eyeX * drawW;
    const ey = -drawH + rig.eyeY * drawH;
    ctx.fillStyle = '#EAC0A0';
    ctx.fillRect(ex - 1.6, ey - 1.0, 3.2, 2.0);
    ctx.fillStyle = '#332018';
    ctx.fillRect(ex - 1.4, ey + 0.1, 2.8, 0.9);
  }
  ctx.restore();

  // Foreground swinging arm from shoulder pivot
  ctx.save();
  ctx.translate(shoulderPxX, shoulderPxY + walkBounce * 0.95);
  ctx.rotate(armSwing + torsoTilt * 0.45);
  ctx.drawImage(rig.frontArm, -shoulderPxX - drawW * 0.5, -shoulderPxY - drawH, drawW, drawH);
  ctx.restore();

  ctx.restore();
}

export function drawBuNurwatiCharacter(ctx: CanvasRenderingContext2D, params: BuNurwatiDrawParams): void {
  const px = params.x * TILE_SIZE;
  const py = params.y * TILE_SIZE;
  const facingDir = params.facingDir ?? 'DOWN';
  const isMoving = Boolean(params.isMoving);
  const walkCycle = params.walkCycle ?? 0;

  if (!cachedNurwatiRig) {
    void preloadBuNurwatiAssets();
  }

  const isSettling = !isMoving && Math.abs(Math.sin(walkCycle)) > 0.015;
  const isWalkingActive = isMoving || isSettling;

  // Dynamic ground shadow
  ctx.save();
  const bounceShadow = isWalkingActive ? Math.abs(Math.sin(walkCycle)) * 0.14 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(px, py + 3, 15 * (1 - bounceShadow * 0.3), 6.2 * (1 - bounceShadow), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (cachedNurwatiRig) {
    if (facingDir === 'UP' && cachedNurwatiRig.up) {
      drawFrontBackNurwati(ctx, cachedNurwatiRig.up, px, py, true, isMoving, walkCycle, params.elapsedTime);
    } else if (facingDir === 'LEFT' && cachedNurwatiRig.left) {
      drawSideSpriteNurwati(ctx, cachedNurwatiRig.left, px, py, isMoving, walkCycle, params.elapsedTime);
    } else if (facingDir === 'RIGHT' && cachedNurwatiRig.right) {
      drawSideSpriteNurwati(ctx, cachedNurwatiRig.right, px, py, isMoving, walkCycle, params.elapsedTime);
    } else {
      drawFrontBackNurwati(ctx, cachedNurwatiRig.down, px, py, false, isMoving, walkCycle, params.elapsedTime);
    }
  } else {
    // Minimal clean placeholder until image decode finishes (~1 frame)
    ctx.save();
    ctx.fillStyle = '#D66B8A';
    ctx.beginPath();
    ctx.arc(px, py - 58, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6B7280';
    ctx.fillRect(px - 10, py - 44, 20, 40);
    ctx.restore();
  }

  // Floating nameplate
  ctx.save();
  ctx.font = 'bold 10px sans-serif';
  const label = 'Bu Nurwati';
  const lw = ctx.measureText(label).width;
  const lx = px - lw / 2 - 7;
  const ly = py - 98;
  ctx.fillStyle = 'rgba(24, 24, 27, 0.84)';
  ctx.beginPath();
  ctx.roundRect(lx, ly - 11, lw + 14, 15, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 114, 182, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#FBCFE8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, px, ly - 3.5);
  ctx.restore();
}
