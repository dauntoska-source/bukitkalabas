import { POS_JAGA_LAYOUT, SCENE_MAPS, TILE_SIZE } from './maps';
import { canStandAtStatic, DynamicCollider, NPC_COLLISION_RADIUS, stepNpcTowardTarget } from './collision';
import { findNearestWalkableTile, Waypoint } from './pathfinding';
import type { FacingDir, RenderState } from './renderer';
import { SceneId, WorldObject } from '../types/game';

export const BANG_DWI_SPRITE_URL = '/assets/aistudio/bang_dwi1_f2343a39.png';
export const BANG_DWI_SHEET_URL = '/assets/aistudio/bang_dwi3_fd4ff562.png';
export const BANG_DWI_TARGET_HEIGHT = TILE_SIZE * 2; // 96px — exact match with Player, Vidia, Nidya, Pak Wahyu

export const BANG_DWI_SHIFT_START = 1080; // 18:00 berangkat dari Pos Jaga Area 4B
export const BANG_DWI_ALUN_START = 1440; // 00:00 tiba & berjaga di Alun-Alun Desa (Area 1A)
export const BANG_DWI_ALUN_END = 1500; // 01:00 selesai berjaga di Alun-Alun, lanjut patroli dini hari
export const BANG_DWI_RETURN_START = 1745; // 05:05 kembali menuju Area 4B
export const BANG_DWI_RETURN_DOOR = 1790; // 05:50 melangkah ke depan pintu Pos Jaga Area 4B
export const BANG_DWI_SHIFT_END = 1800; // 06:00 masuk pos beristirahat piket siang

export type BangDwiPhaseKind =
  | 'INDOORS'
  | 'AREA_4B_DEPART'
  | 'PEAK_PATROL'
  | 'KALABAS_PATROL'
  | 'HIGHLAND_NORTH'
  | 'FARM_TRANSIT'
  | 'COAST_PATROL'
  | 'FOREST_PATROL'
  | 'CLIFF_AND_DUNES'
  | 'ALUN_ALUN_GUARD'
  | 'DAWN_KALABAS'
  | 'DAWN_FOREST'
  | 'RETURN_POS_JAGA';

export interface BangDwiDrawParams {
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  elapsedTime: number;
  isNight: boolean;
}

export interface BangDwiRuntimeState {
  visible: boolean;
  scene: SceneId;
  phase: BangDwiPhaseKind;
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  patrolIdx: number;
  pauseTimer: number;
  path: Waypoint[];
  slotIdx: number;
  lastMinute: number;
  blockedTimer?: number;
  repathCooldown?: number;
}

interface PatrolWaypoint {
  x: number;
  y: number;
  face: FacingDir;
  pauseSec: number;
}

interface PatrolScheduleSlot {
  startMin: number;
  endMin: number;
  scene: SceneId;
  phase: BangDwiPhaseKind;
  speedTiles: number;
  waypoints: PatrolWaypoint[];
}

const POS_HOME = POS_JAGA_LAYOUT.bangDwiPos;
const POS_DOOR = POS_JAGA_LAYOUT.doorPos;

const BANG_DWI_SCHEDULE: PatrolScheduleSlot[] = [
  // 18:00..18:16 — Keluar dari Pos Jaga Area 4B, cek pertigaan & lembah selatan menuju Area 4A
  {
    startMin: 1080,
    endMin: 1096,
    scene: 'AREA_3A_WEST',
    phase: 'AREA_4B_DEPART',
    speedTiles: 4.5,
    waypoints: [
      { x: 34.0, y: 54.4, face: 'DOWN', pauseSec: 0.7 },
      { x: 21.0, y: 54.6, face: 'LEFT', pauseSec: 0.6 },
      { x: 21.0, y: 74.0, face: 'DOWN', pauseSec: 0.8 },
    ],
  },
  // 18:16..18:34 — Patroli Area 4A (Lembah Misteri) hingga Gua
  {
    startMin: 1096,
    endMin: 1114,
    scene: 'PEAK',
    phase: 'PEAK_PATROL',
    speedTiles: 4.8,
    waypoints: [
      { x: 21.0, y: 15.5, face: 'RIGHT', pauseSec: 0.9 },
      { x: 26.5, y: 12.0, face: 'UP', pauseSec: 1.4 },
      { x: 15.5, y: 15.5, face: 'LEFT', pauseSec: 1.0 },
      { x: 21.0, y: 6.5, face: 'UP', pauseSec: 0.6 },
    ],
  },
  // 18:34..18:52 — Kembali lewat jalan timur Area 4B (cek Ternak Seno) naik ke Area 1A
  {
    startMin: 1114,
    endMin: 1132,
    scene: 'AREA_3A_WEST',
    phase: 'AREA_4B_DEPART',
    speedTiles: 5.0,
    waypoints: [
      { x: 21.0, y: 54.5, face: 'RIGHT', pauseSec: 0.6 },
      { x: 28.0, y: 54.5, face: 'RIGHT', pauseSec: 0.5 },
      { x: 39.5, y: 54.5, face: 'RIGHT', pauseSec: 0.5 },
    ],
  },
  // 18:52..19:16 — Melintasi Area 1A & Area 1D (Orchard) naik menuju Bukit Kalabas (Area 1C)
  {
    startMin: 1132,
    endMin: 1156,
    scene: 'ORCHARD',
    phase: 'KALABAS_PATROL',
    speedTiles: 5.4,
    waypoints: [
      { x: 10.5, y: 23.5, face: 'RIGHT', pauseSec: 0.5 },
      { x: 24.5, y: 23.5, face: 'UP', pauseSec: 0.7 },
      { x: 24.5, y: 7.5, face: 'UP', pauseSec: 0.6 },
    ],
  },
  // 19:16..20:20 — Jaga utama Bukit Kalabas & Lab PT TMD (Area 1C)
  {
    startMin: 1156,
    endMin: 1220,
    scene: 'LAB',
    phase: 'KALABAS_PATROL',
    speedTiles: 3.4,
    waypoints: [
      { x: 24.5, y: 23.5, face: 'UP', pauseSec: 1.8 },
      { x: 13.5, y: 21.5, face: 'LEFT', pauseSec: 1.5 },
      { x: 11.5, y: 10.5, face: 'UP', pauseSec: 1.6 },
      { x: 24.5, y: 7.5, face: 'RIGHT', pauseSec: 1.5 },
      { x: 37.5, y: 10.5, face: 'RIGHT', pauseSec: 1.5 },
      { x: 37.5, y: 24.5, face: 'DOWN', pauseSec: 1.6 },
      { x: 24.5, y: 31.5, face: 'DOWN', pauseSec: 1.4 },
    ],
  },
  // 20:20..20:52 — Patroli Perbukitan Utara Area 1B (AREA_1D)
  {
    startMin: 1220,
    endMin: 1252,
    scene: 'AREA_1D',
    phase: 'HIGHLAND_NORTH',
    speedTiles: 4.8,
    waypoints: [
      { x: 32.5, y: 27.0, face: 'UP', pauseSec: 1.1 },
      { x: 18.5, y: 26.5, face: 'LEFT', pauseSec: 1.2 },
      { x: 47.5, y: 26.5, face: 'RIGHT', pauseSec: 1.2 },
      { x: 32.5, y: 31.5, face: 'DOWN', pauseSec: 0.8 },
    ],
  },
  // 20:52..21:14 — Turun melintasi Kebun Kita (Area 0 · FARM) ke selatan
  {
    startMin: 1252,
    endMin: 1274,
    scene: 'FARM',
    phase: 'FARM_TRANSIT',
    speedTiles: 5.4,
    waypoints: [
      { x: 15.0, y: 14.0, face: 'DOWN', pauseSec: 0.8 },
      { x: 15.0, y: 34.0, face: 'DOWN', pauseSec: 0.7 },
    ],
  },
  // 21:14..21:54 — Patroli Area 3A (Pantai & Tambak Mina Jaya)
  {
    startMin: 1274,
    endMin: 1314,
    scene: 'AREA_3A',
    phase: 'COAST_PATROL',
    speedTiles: 4.8,
    waypoints: [
      { x: 65.5, y: 8.5, face: 'DOWN', pauseSec: 1.0 },
      { x: 80.5, y: 7.5, face: 'DOWN', pauseSec: 1.2 },
      { x: 65.5, y: 18.5, face: 'LEFT', pauseSec: 1.0 },
      { x: 48.0, y: 15.5, face: 'LEFT', pauseSec: 1.0 },
      { x: 31.5, y: 15.5, face: 'DOWN', pauseSec: 1.2 },
      { x: 65.5, y: 8.5, face: 'UP', pauseSec: 0.7 },
    ],
  },
  // 21:54..22:22 — Patroli Area 2A (Hutan Timur & Jembatan Sungai)
  {
    startMin: 1314,
    endMin: 1342,
    scene: 'FOREST',
    phase: 'FOREST_PATROL',
    speedTiles: 5.0,
    waypoints: [
      { x: 12.5, y: 21.0, face: 'RIGHT', pauseSec: 0.8 },
      { x: 26.5, y: 21.0, face: 'RIGHT', pauseSec: 1.0 },
      { x: 36.5, y: 21.0, face: 'RIGHT', pauseSec: 0.8 },
    ],
  },
  // 22:22..22:48 — Patroli Area 2B (Tebing Batu) menuju celah selatan
  {
    startMin: 1342,
    endMin: 1368,
    scene: 'CLIFF',
    phase: 'CLIFF_AND_DUNES',
    speedTiles: 5.0,
    waypoints: [
      { x: 10.5, y: 21.0, face: 'RIGHT', pauseSec: 0.9 },
      { x: 21.0, y: 21.0, face: 'DOWN', pauseSec: 1.0 },
      { x: 21.0, y: 36.0, face: 'DOWN', pauseSec: 0.8 },
    ],
  },
  // 22:48..23:10 — Patroli Area 3B (Tebing & Bukit Pasir)
  {
    startMin: 1368,
    endMin: 1390,
    scene: 'AREA_3B',
    phase: 'CLIFF_AND_DUNES',
    speedTiles: 5.2,
    waypoints: [
      { x: 63.0, y: 15.5, face: 'LEFT', pauseSec: 0.8 },
      { x: 68.5, y: 22.5, face: 'RIGHT', pauseSec: 0.8 },
      { x: 40.5, y: 20.5, face: 'LEFT', pauseSec: 0.9 },
      { x: 22.5, y: 24.5, face: 'LEFT', pauseSec: 0.7 },
    ],
  },
  // 23:10..23:22 — Kembali dari timur melintasi Kebun Kita menuju utara ke Alun-Alun
  {
    startMin: 1390,
    endMin: 1402,
    scene: 'FARM',
    phase: 'FARM_TRANSIT',
    speedTiles: 6.4,
    waypoints: [
      { x: 27.5, y: 21.0, face: 'LEFT', pauseSec: 0.3 },
      { x: 15.0, y: 14.0, face: 'UP', pauseSec: 0.3 },
      { x: 15.0, y: 4.5, face: 'UP', pauseSec: 0.3 },
    ],
  },
  // 23:22..01:02 — Berjaga di Alun-Alun Desa (AREA_1A) — penuh di jam 00.00 s/d 01.00!
  {
    startMin: 1402,
    endMin: 1502,
    scene: 'AREA_1A',
    phase: 'ALUN_ALUN_GUARD',
    speedTiles: 3.1,
    waypoints: [
      { x: 33.5, y: 21.5, face: 'DOWN', pauseSec: 2.2 },
      { x: 22.5, y: 21.5, face: 'LEFT', pauseSec: 1.8 },
      { x: 24.5, y: 16.5, face: 'UP', pauseSec: 2.0 },
      { x: 43.5, y: 16.5, face: 'UP', pauseSec: 2.0 },
      { x: 45.5, y: 21.5, face: 'RIGHT', pauseSec: 1.8 },
      { x: 33.5, y: 24.5, face: 'DOWN', pauseSec: 2.2 },
    ],
  },
  // 01:02..02:45 — Patroli dini hari putaran kedua ke Bukit Kalabas & Lab PT TMD (Area 1C)
  {
    startMin: 1502,
    endMin: 1605,
    scene: 'LAB',
    phase: 'DAWN_KALABAS',
    speedTiles: 3.8,
    waypoints: [
      { x: 24.5, y: 27.5, face: 'UP', pauseSec: 1.8 },
      { x: 12.5, y: 24.5, face: 'LEFT', pauseSec: 1.6 },
      { x: 11.5, y: 11.5, face: 'UP', pauseSec: 1.6 },
      { x: 24.5, y: 7.5, face: 'RIGHT', pauseSec: 1.5 },
      { x: 37.5, y: 11.5, face: 'RIGHT', pauseSec: 1.6 },
      { x: 36.5, y: 28.5, face: 'DOWN', pauseSec: 1.6 },
    ],
  },
  // 02:45..04:15 — Patroli dini hari menyusuri Hutan Timur (Area 2A)
  {
    startMin: 1605,
    endMin: 1695,
    scene: 'FOREST',
    phase: 'DAWN_FOREST',
    speedTiles: 4.0,
    waypoints: [
      { x: 10.5, y: 21.0, face: 'RIGHT', pauseSec: 1.6 },
      { x: 18.5, y: 15.5, face: 'UP', pauseSec: 1.8 },
      { x: 26.5, y: 21.0, face: 'RIGHT', pauseSec: 1.8 },
      { x: 34.5, y: 21.0, face: 'RIGHT', pauseSec: 1.6 },
      { x: 18.5, y: 25.0, face: 'DOWN', pauseSec: 1.6 },
    ],
  },
  // 04:15..05:05 — Menyisir kembali Kebun Kita & Alun-Alun menuju tangga barat ke Area 4B
  {
    startMin: 1695,
    endMin: 1745,
    scene: 'AREA_1A',
    phase: 'ALUN_ALUN_GUARD',
    speedTiles: 4.8,
    waypoints: [
      { x: 33.5, y: 21.5, face: 'LEFT', pauseSec: 1.2 },
      { x: 18.5, y: 17.5, face: 'LEFT', pauseSec: 1.2 },
      { x: 4.5, y: 13.0, face: 'LEFT', pauseSec: 1.0 },
    ],
  },
  // 05:05..06:00 — Pulang menyusuri Area 4B dan kembali masuk ke Pos Jaga tepat 06.00
  {
    startMin: 1745,
    endMin: 1800,
    scene: 'AREA_3A_WEST',
    phase: 'RETURN_POS_JAGA',
    speedTiles: 4.2,
    waypoints: [
      { x: 38.5, y: 54.5, face: 'LEFT', pauseSec: 0.7 },
      { x: 21.0, y: 54.5, face: 'UP', pauseSec: 0.8 },
      { x: 21.0, y: 31.0, face: 'RIGHT', pauseSec: 1.1 },
      { x: 21.0, y: 54.5, face: 'RIGHT', pauseSec: 0.8 },
      { x: 34.0, y: 54.1, face: 'UP', pauseSec: 1.2 },
    ],
  },
];

function getScheduleSlotIndex(timeMinutes: number): number {
  for (let i = 0; i < BANG_DWI_SCHEDULE.length; i++) {
    if (timeMinutes >= BANG_DWI_SCHEDULE[i].startMin && timeMinutes < BANG_DWI_SCHEDULE[i].endMin) {
      return i;
    }
  }
  return BANG_DWI_SCHEDULE.length - 1;
}

interface PortalHopTarget {
  to: SceneId;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  tx: number;
  ty: number;
  spawnX: number;
  spawnY: number;
}

function getNextPortalHop(from: SceneId, target: SceneId): PortalHopTarget | null {
  if (from === target) return null;
  const visited = new Set<SceneId>([from]);
  const queue: Array<{
    scene: SceneId;
    firstHop: PortalHopTarget | null;
  }> = [{ scene: from, firstHop: null }];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const portals = SCENE_MAPS[cur.scene]?.portals ?? [];
    for (const edge of portals) {
      if (visited.has(edge.targetScene)) continue;
      visited.add(edge.targetScene);
      const hop: PortalHopTarget = {
        to: edge.targetScene,
        x1: edge.x1,
        y1: edge.y1,
        x2: edge.x2,
        y2: edge.y2,
        tx: (edge.x1 + edge.x2) * 0.5,
        ty: (edge.y1 + edge.y2) * 0.5,
        spawnX: edge.spawnX,
        spawnY: edge.spawnY,
      };
      const firstHop = cur.firstHop ?? hop;
      if (edge.targetScene === target) return firstHop;
      queue.push({ scene: edge.targetScene, firstHop });
    }
  }
  return null;
}

export function createInitialBangDwiRuntime(): BangDwiRuntimeState {
  return {
    visible: false,
    scene: 'AREA_3A_WEST',
    phase: 'INDOORS',
    x: POS_HOME.x,
    y: POS_HOME.y,
    facingDir: 'DOWN',
    isMoving: false,
    walkCycle: 0,
    patrolIdx: 0,
    pauseTimer: 0,
    path: [],
    slotIdx: -1,
    lastMinute: -1,
    blockedTimer: 0,
    repathCooldown: 0,
  };
}

export function syncBangDwiRuntimeToTime(
  bd: BangDwiRuntimeState,
  timeMinutes: number,
  worldObjects: WorldObject[]
): void {
  bd.path = [];
  bd.blockedTimer = 0;
  bd.repathCooldown = 0;
  bd.isMoving = false;
  bd.pauseTimer = 0;
  bd.lastMinute = timeMinutes;

  if (timeMinutes < BANG_DWI_SHIFT_START || timeMinutes >= BANG_DWI_SHIFT_END) {
    bd.visible = false;
    bd.phase = 'INDOORS';
    bd.scene = 'AREA_3A_WEST';
    bd.x = POS_HOME.x;
    bd.y = POS_HOME.y;
    bd.facingDir = 'DOWN';
    bd.patrolIdx = 0;
    bd.slotIdx = -1;
    return;
  }

  bd.visible = true;
  const sIdx = getScheduleSlotIndex(timeMinutes);
  const slot = BANG_DWI_SCHEDULE[sIdx];
  bd.slotIdx = sIdx;
  bd.phase = slot.phase;
  bd.scene = slot.scene;

  if (timeMinutes >= BANG_DWI_RETURN_DOOR) {
    const safeDoor = findNearestWalkableTile('AREA_3A_WEST', POS_DOOR.x, POS_DOOR.y, worldObjects, 2, true);
    bd.x = safeDoor ? safeDoor.tx + 0.5 : POS_DOOR.x;
    bd.y = safeDoor ? safeDoor.ty + 0.5 : POS_DOOR.y;
    bd.facingDir = 'UP';
    bd.patrolIdx = slot.waypoints.length - 1;
    return;
  }

  const slotDur = Math.max(1, slot.endMin - slot.startMin);
  const progress = Math.max(0, Math.min(0.999, (timeMinutes - slot.startMin) / slotDur));
  const wpIdx = Math.min(slot.waypoints.length - 1, Math.floor(progress * slot.waypoints.length));
  const wp = slot.waypoints[wpIdx];
  const safe = findNearestWalkableTile(slot.scene, wp.x, wp.y, worldObjects, 3, true);
  bd.x = safe ? safe.tx + 0.5 : wp.x;
  bd.y = safe ? safe.ty + 0.5 : wp.y;
  bd.facingDir = wp.face;
  bd.patrolIdx = (wpIdx + 1) % slot.waypoints.length;
}

export function stepBangDwiRuntime(
  bd: BangDwiRuntimeState,
  timeMinutes: number,
  worldDt: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[] = []
): void {
  if (timeMinutes < BANG_DWI_SHIFT_START || timeMinutes >= BANG_DWI_SHIFT_END) {
    bd.visible = false;
    bd.phase = 'INDOORS';
    bd.scene = 'AREA_3A_WEST';
    bd.isMoving = false;
    bd.path = [];
    bd.blockedTimer = 0;
    bd.slotIdx = -1;
    bd.lastMinute = timeMinutes;
    return;
  }

  const largeJump = bd.lastMinute >= 0 && Math.abs(timeMinutes - bd.lastMinute) > 15;
  if (!bd.visible || largeJump) {
    syncBangDwiRuntimeToTime(bd, timeMinutes, worldObjects);
    return;
  }
  bd.lastMinute = timeMinutes;

  const moveToward = (target: { x: number; y: number }, speedTiles: number): boolean =>
    stepNpcTowardTarget(bd.scene, 'bangDwi', bd, target, speedTiles, worldDt, worldObjects, colliders, {
      arriveDist: 0.22,
      walkCycleFactor: 2.4,
    });

  const walkPortalHop = (hop: PortalHopTarget, speedTiles: number): boolean => {
    let destX = hop.tx;
    let destY = hop.ty;
    if (!canStandAtStatic(bd.scene, destX, destY, worldObjects, NPC_COLLISION_RADIUS)) {
      const safeEdge = findNearestWalkableTile(bd.scene, hop.tx, hop.ty, worldObjects, 3, true);
      if (safeEdge) {
        destX = safeEdge.tx + 0.5;
        destY = safeEdge.ty + 0.5;
      }
    }
    const arrived = moveToward({ x: destX, y: destY }, speedTiles);
    const inPortalProximity =
      bd.x >= hop.x1 - 0.85 &&
      bd.x <= hop.x2 + 0.85 &&
      bd.y >= hop.y1 - 0.85 &&
      bd.y <= hop.y2 + 0.85;
    return arrived || inPortalProximity;
  };

  const applyPortalTransition = (hop: PortalHopTarget) => {
    bd.scene = hop.to;
    let sx = hop.spawnX;
    let sy = hop.spawnY;
    if (!canStandAtStatic(hop.to, sx, sy, worldObjects, NPC_COLLISION_RADIUS)) {
      const safeSpawn = findNearestWalkableTile(hop.to, sx, sy, worldObjects, 3, true);
      if (safeSpawn) {
        sx = safeSpawn.tx + 0.5;
        sy = safeSpawn.ty + 0.5;
      }
    }
    bd.x = sx;
    bd.y = sy;
    bd.path = [];
    bd.blockedTimer = 0;
  };

  // 05:50..06:00 — langkah cepat menuju pintu Pos Jaga Area 4B agar tepat pukul 06.00 sudah tiba
  if (timeMinutes >= BANG_DWI_RETURN_DOOR) {
    if (bd.scene !== 'AREA_3A_WEST') {
      const hop = getNextPortalHop(bd.scene, 'AREA_3A_WEST');
      if (hop) {
        const arrivedPortal = walkPortalHop(hop, 8.5);
        if (arrivedPortal || timeMinutes >= 1796) {
          applyPortalTransition(hop);
        }
        return;
      }
    }
    bd.phase = 'RETURN_POS_JAGA';
    bd.pauseTimer = 0;
    const dist = Math.hypot(POS_DOOR.x - bd.x, POS_DOOR.y - bd.y);
    const minsLeft = Math.max(0.5, BANG_DWI_SHIFT_END - timeMinutes);
    const secsLeft = minsLeft / 2;
    const reqSpeed = Math.max(3.8, Math.min(14, (dist * 1.3) / Math.max(0.3, secsLeft)));
    const arrivedDoor = moveToward(POS_DOOR, reqSpeed);
    if (arrivedDoor) {
      bd.isMoving = false;
      bd.facingDir = 'UP';
    }
    return;
  }

  const sIdx = getScheduleSlotIndex(timeMinutes);
  const slot = BANG_DWI_SCHEDULE[sIdx];
  if (bd.slotIdx !== sIdx) {
    bd.slotIdx = sIdx;
    bd.phase = slot.phase;
    bd.path = [];
    bd.blockedTimer = 0;
    bd.pauseTimer = 0;
    bd.patrolIdx = 0;
  }

  // Jika sedang dalam perjalanan pindah antar-area menuju scene target slot
  if (bd.scene !== slot.scene) {
    bd.pauseTimer = 0;
    const hop = getNextPortalHop(bd.scene, slot.scene);
    if (hop) {
      const transitSpeed = Math.max(7.2, slot.speedTiles * 1.45);
      const arrivedPortal = walkPortalHop(hop, transitSpeed);
      if (arrivedPortal) {
        applyPortalTransition(hop);
      }
      return;
    }
  }

  // Berpatroli mengelilingi waypoints di scene aktif
  if (bd.pauseTimer > 0) {
    bd.pauseTimer = Math.max(0, bd.pauseTimer - worldDt);
    bd.isMoving = false;
    return;
  }
  const wp = slot.waypoints[bd.patrolIdx % slot.waypoints.length];
  const arrived = moveToward(wp, slot.speedTiles);
  if (arrived) {
    bd.isMoving = false;
    bd.facingDir = wp.face;
    bd.pauseTimer = wp.pauseSec;
    bd.patrolIdx = (bd.patrolIdx + 1) % slot.waypoints.length;
  }
}

function formatModClock(timeMinutes: number): string {
  const m = Math.floor(Math.max(0, timeMinutes)) % 1440;
  const hh = Math.floor(m / 60) % 24;
  const mm = Math.floor((m % 60) / 10) * 10;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getBangDwiScheduleInfo(
  timeMinutes: number,
  activeScene?: SceneId,
  playerName = 'Petani',
  farmName = 'Kebun Nusantara'
): {
  phase: BangDwiPhaseKind;
  activeOnPatrol: boolean;
  locationLabel: string;
  scheduleSummary: string;
  securityReport: string;
  greeting: string;
} {
  const name = playerName.trim() || 'Petani';
  const farm = farmName.trim() || 'Kebun Nusantara';
  const clockStr = formatModClock(timeMinutes);
  const scheduleSummary =
    'Jadwal Ronda Malam (18.00–06.00): 18.00 Berangkat Pos Jaga Area 4B → Area 4A & Bukit Kalabas (Area 1C) → Lingkar Selatan & Timur → 00.00–01.00 Siaga di Alun-Alun Desa → Patroli Dini Hari Bukit Kalabas & Hutan → 06.00 Kembali ke Pos Area 4B.';

  if (timeMinutes < BANG_DWI_SHIFT_START || timeMinutes >= BANG_DWI_SHIFT_END) {
    return {
      phase: 'INDOORS',
      activeOnPatrol: false,
      locationLabel: `Pos Jaga Area 4B · Istirahat Piket Siang (${clockStr})`,
      scheduleSummary,
      securityReport:
        'Kawasan Bukit Kalabas, Alun-Alun, dan seluruh desa terpantau aman setelah apel pulang pukul 06.00 pagi.',
      greeting: `Siap, ${name}! Pukul 06.00 tadi saya sudah kembali dari patroli malam dan sekarang beristirahat piket siang di dalam Pos Jaga Area 4B. Tepat pukul 18.00 petang nanti saya berangkat lagi keliling menjaga Bukit Kalabas dan seluruh area.`,
    };
  }

  const sceneToCheck = activeScene ?? 'AREA_3A_WEST';

  if (timeMinutes >= BANG_DWI_ALUN_START && timeMinutes < BANG_DWI_ALUN_END && sceneToCheck === 'AREA_1A') {
    return {
      phase: 'ALUN_ALUN_GUARD',
      activeOnPatrol: true,
      locationLabel: `Alun-Alun Desa (Area 1A) · Siaga Tengah Malam (${clockStr})`,
      scheduleSummary,
      securityReport:
        'Gerbang Balai Desa, Swalayan, Vending Machine, dan persimpangan empat penjuru Alun-Alun dalam kondisi aman terkendali.',
      greeting: `Selamat dini hari, ${name}! Tepat pukul 00.00 sampai 01.00 ini giliran saya berjaga penuh di jantung Alun-Alun Desa. Setelah dari sini saya lanjut naik mengecek Bukit Kalabas lagi sebelum menyisir kembali ke Area 4B menjelang subuh.`,
    };
  }

  if (sceneToCheck === 'LAB' || sceneToCheck === 'ORCHARD') {
    return {
      phase: 'KALABAS_PATROL',
      activeOnPatrol: true,
      locationLabel:
        sceneToCheck === 'LAB'
          ? `Bukit Kalabas & Lab PT TMD (Area 1C) · Pengamanan Malam (${clockStr})`
          : `Kebun Buah (Area 1D) · Rute Bukit Kalabas (${clockStr})`,
      scheduleSummary,
      securityReport:
        'Pagar besi Lab PT TMD, air terjun barat, dan seluruh pohon Kalabas tua bebas gangguan pencurian buah maupun aktivitas mencurigakan.',
      greeting: `Siap komandan ${name}! Masih beraktivitas malam di sekitar Bukit Kalabas? Saya rutin berkeliling menjaga pepohonan Kalabas dan kompleks Lab PT TMD ini supaya aman sampai pagi.`,
    };
  }

  if (sceneToCheck === 'AREA_3A_WEST' || sceneToCheck === 'PEAK') {
    const returning = timeMinutes >= BANG_DWI_RETURN_START;
    return {
      phase: returning ? 'RETURN_POS_JAGA' : 'AREA_4B_DEPART',
      activeOnPatrol: true,
      locationLabel:
        sceneToCheck === 'PEAK'
          ? `Lembah Misteri (Area 4A) · Tinjauan Malam (${clockStr})`
          : returning
            ? `Lembah Barat (Area 4B) · Kembali ke Pos Jaga (${clockStr})`
            : `Lembah Barat (Area 4B) · Berangkat Patroli (${clockStr})`,
      scheduleSummary,
      securityReport:
        'Ternak Seno, jalur selatan Area 4A, dan gerbang barat Area 4B terpantau tertib, pagar kandang utuh, dan tidak ada hewan ternak lepas.',
      greeting: returning
        ? `Selamat pagi menjelang subuh, ${name}! Ronda keliling dari Bukit Kalabas, Alun-Alun, sampai hutan sudah rampung. Sebelum pukul 06.00 saya sudah kembali merapat ke Pos Jaga Area 4B ini.`
        : `Selamat malam, ${name}! Saya baru mulai giat ronda dari Pos Jaga Area 4B pukul 18.00 menuju lembah barat dan Bukit Kalabas. Nanti tengah malam pukul 00.00–01.00 saya singgah siaga di Alun-Alun.`,
    };
  }

  if (sceneToCheck === 'AREA_1A') {
    return {
      phase: 'ALUN_ALUN_GUARD',
      activeOnPatrol: true,
      locationLabel: `Alun-Alun Desa (Area 1A) · Patroli Jalur Utama (${clockStr})`,
      scheduleSummary,
      securityReport:
        'Seluruh bangunan pusat desa aman dan penerangan jalan utama menyala normal sepanjang malam.',
      greeting: `Selamat malam, ${name}! Saya melintasi Alun-Alun Desa dalam rangkaian patroli seluruh area. Jangan ragu mampir kalau melihat hal janggal di sekitar ${farm} atau bukit.`,
    };
  }

  if (sceneToCheck === 'AREA_1D') {
    return {
      phase: 'HIGHLAND_NORTH',
      activeOnPatrol: true,
      locationLabel: `Perbukitan Utara (Area 1B) · Patroli Tinggi (${clockStr})`,
      scheduleSummary,
      securityReport:
        'Tanggul tebing utara dan jembatan hulu sungai menuju Alun-Alun bersih dan aman dilalui.',
      greeting: `Malam, ${name}! Dari atas Perbukitan Utara ini pandangan ke lembah cukup jelas. Semua jalur sungai dan jalan batu utara aman terkendali.`,
    };
  }

  if (sceneToCheck === 'AREA_3A') {
    return {
      phase: 'COAST_PATROL',
      activeOnPatrol: true,
      locationLabel: `Pantai & Tambak (Area 3A) · Patroli Pesisir (${clockStr})`,
      scheduleSummary,
      securityReport:
        'Rumah Tambak Mina Jaya, kolam ikan-udang-lobster milik Pak Wahyu, serta dermaga kayu selatan dalam keadaan aman.',
      greeting: `Selamat malam, ${name}! Pak Wahyu sudah istirahat di dalam rumah sejak pukul 18.00, jadi giliran saya menyisir garis pantai dan tambak malam ini sebelum lanjut ke hutan timur.`,
    };
  }

  if (sceneToCheck === 'FOREST' || sceneToCheck === 'CLIFF' || sceneToCheck === 'AREA_3B') {
    return {
      phase: sceneToCheck === 'FOREST' ? 'FOREST_PATROL' : 'CLIFF_AND_DUNES',
      activeOnPatrol: true,
      locationLabel:
        sceneToCheck === 'FOREST'
          ? `Hutan & Sungai (Area 2A) · Patroli Rimba (${clockStr})`
          : sceneToCheck === 'CLIFF'
            ? `Tebing & Bukit Batu (Area 2B) · Patroli Tebing (${clockStr})`
            : `Tebing & Bukit Pasir (Area 3B) · Patroli Pesisir Timur (${clockStr})`,
      scheduleSummary,
      securityReport:
        'Jembatan kayu hutan, celah bukit terbelah Area 2B, serta perbukitan pasir timur terpantau sunyi dan aman.',
      greeting: `Siap, ${name}! Hati-hati melangkah di malam hari sekitar tebing dan hutan timur. Seluruh jalur patroli timur sudah saya sisir dan kondisinya aman.`,
    };
  }

  return {
    phase: 'FARM_TRANSIT',
    activeOnPatrol: true,
    locationLabel: `Kebun ${farm} (Area 0) · Lintas Patroli Malam (${clockStr})`,
    scheduleSummary,
    securityReport: `Sekeliling lahan ${farm} dan jembatan timur aman; teruskan istirahat atau panen dengan tenang.`,
    greeting: `Selamat malam, ${name}! Kebetulan saya sedang melintas mengecek perimeter ${farm}. Rumah dan lahan aman—saya lanjut keliling menjaga Bukit Kalabas dan Alun-Alun ya!`,
  };
}

// -----------------------------------------------------------------------------
// Official Sprite Slicing & 4-Directional Articulated Rigging
// -----------------------------------------------------------------------------

interface BangDwiFrontBackRig {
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

interface BangDwiSideRig {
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

interface BangDwiRigBundle {
  down: BangDwiFrontBackRig;
  up: BangDwiFrontBackRig | null;
  left: BangDwiSideRig | null;
  right: BangDwiSideRig | null;
}

let cachedBangDwiRigs: BangDwiRigBundle | null = null;
let bangDwiLoadingPromise: Promise<BangDwiRigBundle | null> | null = null;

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

function buildBangDwiFrontBackRig(full: HTMLCanvasElement, isBack: boolean): BangDwiFrontBackRig {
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
      shoulderY: 0.25,
      leftHipX: 0.33,
      rightHipX: 0.67,
      hipY: 0.51,
      ankleY: 0.82,
      eyeCenterY: 0.115,
      leftEyeX: 0.42,
      rightEyeX: 0.58,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const isOpaque = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 28;

  // 1. Crotch gap between camo trousers (~0.52..0.64 * h)
  let crotchY = Math.round(h * 0.57);
  let crotchX = Math.round(w * 0.5);
  const cxStart = Math.round(w * 0.44);
  const cxEnd = Math.round(w * 0.56);
  for (let y = Math.round(h * 0.50); y <= Math.round(h * 0.68); y++) {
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

  // 2. Waist belt line (~0.42..0.48 * h, dark black tactical belt below shirt)
  let waistY = Math.round(h * 0.48);
  for (let y = Math.round(h * 0.39); y < crotchY; y++) {
    let beltVotes = 0;
    for (let x = Math.round(w * 0.34); x <= Math.round(w * 0.66); x++) {
      const p = (y * w + x) * 4;
      if (src[p + 3] > 120) {
        const lum = (src[p] + src[p + 1] + src[p + 2]) / 3;
        if (lum < 48) beltVotes++;
      }
    }
    if (beltVotes >= Math.max(6, Math.round(w * 0.14))) {
      waistY = y + Math.round(h * 0.045);
      break;
    }
  }
  waistY = Math.min(crotchY - 2, Math.max(Math.round(h * 0.44), waistY));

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

  const shoulderY = Math.round(h * 0.25);
  const leftSplitX = new Int32Array(h).fill(-1);
  const rightSplitX = new Int32Array(h).fill(w);
  let prevLeftGap = Math.round(w * 0.22);
  let prevRightGap = Math.round(w * 0.78);
  const initL = findArmGapOuterX(Math.round(h * 0.42), 'LEFT');
  if (initL !== null) prevLeftGap = initL;
  const initR = findArmGapOuterX(Math.round(h * 0.42), 'RIGHT');
  if (initR !== null) prevRightGap = initR;

  for (let y = shoulderY; y <= Math.round(h * 0.64); y++) {
    const lGap = findArmGapOuterX(y, 'LEFT');
    if (lGap !== null && lGap < Math.round(w * 0.30) && lGap > Math.round(w * 0.04)) {
      prevLeftGap = lGap;
    }
    leftSplitX[y] = prevLeftGap;

    const rGap = findArmGapOuterX(y, 'RIGHT');
    if (rGap !== null && rGap > Math.round(w * 0.70) && rGap < Math.round(w * 0.96)) {
      prevRightGap = rGap;
    }
    rightSplitX[y] = prevRightGap;
  }

  // 4. Black combat boot top transition (~0.80..0.85 * h)
  let ankleY = Math.round(h * 0.82);
  for (let y = Math.round(h * 0.76); y <= Math.round(h * 0.89); y++) {
    let darkBootPx = 0;
    let totalOpaque = 0;
    for (let x = Math.round(w * 0.18); x <= Math.round(w * 0.82); x++) {
      if (isOpaque(x, y)) {
        totalOpaque++;
        const p = (y * w + x) * 4;
        const lum = (src[p] + src[p + 1] + src[p + 2]) / 3;
        if (lum < 45) darkBootPx++;
      }
    }
    if (totalOpaque > 6 && darkBootPx >= totalOpaque * 0.68) {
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

  const leftShoulderCenter = measureRowCenter(leftArmData, shoulderY + 6, Math.round(w * 0.16));
  const rightShoulderCenter = measureRowCenter(rightArmData, shoulderY + 6, Math.round(w * 0.84));
  const hipPivotY = waistY + Math.round(h * 0.025);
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
      aCtx.fillStyle = '#2E542B';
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
    tCtx.fillStyle = '#2A4D27';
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
    eyeCenterY: isBack ? 0.11 : 0.115,
    leftEyeX: 0.42,
    rightEyeX: 0.58,
  };
}

function buildBangDwiSideRig(pose: HTMLCanvasElement, isRight: boolean): BangDwiSideRig {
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
      hipY: 0.50,
      eyeX: isRight ? 0.72 : 0.28,
      eyeY: 0.11,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const torsoData = new Uint8ClampedArray(w * h * 4);
  const frontArmData = new Uint8ClampedArray(w * h * 4);
  const legData = new Uint8ClampedArray(w * h * 4);
  const backLegData = new Uint8ClampedArray(w * h * 4);

  // Side view proportions: shoulder ~0.24..0.41, exposed forearm ~0.41..0.62, waist ~0.50
  const shoulderV = 0.24;
  const sleeveEndV = 0.41;
  const waistV = 0.505;
  const armEndV = 0.625;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const a = src[p + 3];
      if (a === 0) continue;

      const u = isRight ? x / w : 1 - x / w;
      const r = src[p];
      const b = src[p + 2];

      const copyTo = (dst: Uint8ClampedArray, dim = 1) => {
        dst[p] = Math.round(src[p] * dim);
        dst[p + 1] = Math.round(src[p + 1] * dim);
        dst[p + 2] = Math.round(src[p + 2] * dim);
        dst[p + 3] = a;
      };

      let isFrontArm = false;
      if (v >= shoulderV && v < sleeveEndV) {
        isFrontArm = u >= 0.24 && u <= 0.54;
      } else if (v >= sleeveEndV && v <= armEndV) {
        const isSkin = r > b + 20 && r > 120;
        if (isSkin && u >= 0.24 && u <= 0.58) {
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

  const uToX = (u: number) => (isRight ? u * w : (1 - u) * w);

  const torsoCanvas = makePartCanvas(w, h, torsoData);
  const tCtx = torsoCanvas.getContext('2d');
  if (tCtx) {
    tCtx.save();
    tCtx.globalCompositeOperation = 'destination-over';
    tCtx.fillStyle = '#2A4D27';
    tCtx.beginPath();
    tCtx.ellipse(uToX(0.42), h * 0.35, w * 0.16, h * 0.09, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.fillStyle = '#244122';
    tCtx.beginPath();
    tCtx.ellipse(uToX(0.46), h * 0.515, w * 0.18, h * 0.032, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.restore();
  }

  const frontArmCanvas = makePartCanvas(w, h, frontArmData);
  const faCtx = frontArmCanvas.getContext('2d');
  if (faCtx) {
    faCtx.save();
    faCtx.globalCompositeOperation = 'destination-over';
    faCtx.fillStyle = '#2E542B';
    faCtx.beginPath();
    faCtx.ellipse(uToX(0.39), h * 0.28, w * 0.11, h * 0.028, 0, 0, Math.PI * 2);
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
      lCtx.fillStyle = '#244122';
      lCtx.beginPath();
      lCtx.ellipse(uToX(0.46), h * 0.51, w * 0.14, h * 0.025, 0, 0, Math.PI * 2);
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
    frontShoulderX: isRight ? 0.39 : 1 - 0.39,
    frontShoulderY: 0.28,
    hipX: isRight ? 0.46 : 1 - 0.46,
    hipY: 0.51,
    eyeX: isRight ? 0.72 : 1 - 0.72,
    eyeY: 0.11,
  };
}

export function preloadBangDwiAssets(): Promise<BangDwiRigBundle | null> {
  if (cachedBangDwiRigs) return Promise.resolve(cachedBangDwiRigs);
  if (bangDwiLoadingPromise) return bangDwiLoadingPromise;

  bangDwiLoadingPromise = Promise.all([loadImage(BANG_DWI_SPRITE_URL), loadImage(BANG_DWI_SHEET_URL)])
    .then(([frontImg, sheetImg]) => {
      if (!frontImg) return null;
      const frontClean = extractTightCroppedCanvas(frontImg);
      const downRig = buildBangDwiFrontBackRig(frontClean, false);

      let leftRig: BangDwiSideRig | null = null;
      let upRig: BangDwiFrontBackRig | null = null;
      let rightRig: BangDwiSideRig | null = null;

      if (sheetImg) {
        // bang_dwi3_fd4ff562.png pose order left->right: [0] Right profile, [1] Back view, [2] Left profile
        const poses = extractTurnaroundPoses(sheetImg);
        if (poses[0]) rightRig = buildBangDwiSideRig(poses[0], true);
        if (poses[1]) upRig = buildBangDwiFrontBackRig(poses[1], true);
        if (poses[2]) leftRig = buildBangDwiSideRig(poses[2], false);
      }

      const bundle: BangDwiRigBundle = {
        down: downRig,
        up: upRig,
        left: leftRig,
        right: rightRig,
      };
      cachedBangDwiRigs = bundle;
      return bundle;
    })
    .catch(() => null);

  return bangDwiLoadingPromise;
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

function drawFrontBackBangDwi(
  ctx: CanvasRenderingContext2D,
  rig: BangDwiFrontBackRig,
  isUp: boolean,
  params: BangDwiDrawParams,
  phase: number,
  idleBreath: number,
  isBlinking: boolean
) {
  const drawH = BANG_DWI_TARGET_HEIGHT;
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
    weightShiftX = c * 1.05;
    bodyDropY = (1 - Math.abs(c)) * 1.15;
    torsoSway = s * 0.02;
  }

  const leftArmInFront = isUp ? leftArmFwd < 0 : leftArmFwd >= 0;
  const rightArmInFront = isUp ? rightArmFwd < 0 : rightArmFwd >= 0;

  const getArmTransform = (fwd: number, sideSign: number) => {
    if (!params.isMoving) {
      return {
        rot: sideSign * idleBreath * 0.012,
        offsetX: 0,
        offsetY: -idleBreath * 0.3,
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
    const hipStepRot = sideSign * lift * 0.025;
    const pushDownY = Math.max(0, -fwd) * (1 - lift) * 0.5;
    const exactAnkleDeltaY = legLenPx * (legCompress - 1) + pushDownY;
    const exactAnkleShiftX = -Math.sin(hipStepRot) * legLenPx * legCompress;
    const footScale = 1 + fwd * 0.025;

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

  const idleTorsoY = !params.isMoving ? -idleBreath * 0.3 : 0;
  drawRigPart(ctx, rig.torsoHead, drawW, drawH, 0.5, rig.hipY, 0, 0, idleTorsoY, 1, 1);

  if (!isUp && isBlinking) {
    const eyeY = -drawH + rig.eyeCenterY * drawH + idleTorsoY;
    const lx = -drawW * 0.5 + rig.leftEyeX * drawW;
    const rx = -drawW * 0.5 + rig.rightEyeX * drawW;
    ctx.save();
    ctx.fillStyle = '#C98F62';
    ctx.beginPath();
    ctx.ellipse(lx, eyeY, 2.2, 1.3, 0, 0, Math.PI * 2);
    ctx.ellipse(rx, eyeY, 2.2, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(lx - 1.8, eyeY + 0.1);
    ctx.quadraticCurveTo(lx, eyeY + 0.9, lx + 1.8, eyeY + 0.1);
    ctx.moveTo(rx - 1.8, eyeY + 0.1);
    ctx.quadraticCurveTo(rx, eyeY + 0.9, rx + 1.8, eyeY + 0.1);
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

function drawSideSpriteBangDwi(
  ctx: CanvasRenderingContext2D,
  rig: BangDwiSideRig,
  params: BangDwiDrawParams,
  phase: number,
  idleBreath: number,
  isBlinking: boolean
) {
  const drawH = BANG_DWI_TARGET_HEIGHT;
  const drawW = drawH * (rig.width / Math.max(1, rig.height));
  const dirSign = rig.isRight ? -1 : 1;

  let frontLegRel = 0;
  let backLegRel = 0;
  let frontArmRel = 0;
  let torsoLean = idleBreath * 0.008;
  let bodyBobY = -idleBreath * 0.3;

  if (params.isMoving) {
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    frontLegRel = s * 0.27;
    backLegRel = -s * 0.27;
    frontArmRel = -s * 0.25;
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
    ctx.fillStyle = '#C98F62';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 1.9, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(ex - 1.5, ey + 0.1);
    ctx.quadraticCurveTo(ex, ey + 0.85, ex + 1.5, ey + 0.1);
    ctx.stroke();
    ctx.restore();
  }

  drawRigPart(ctx, rig.frontArm, drawW, drawH, rig.frontShoulderX, rig.frontShoulderY, dirSign * frontArmRel);

  ctx.restore();
  ctx.restore();
}

export function drawBangDwiCharacter(ctx: CanvasRenderingContext2D, params: BangDwiDrawParams): void {
  if (!cachedBangDwiRigs && !bangDwiLoadingPromise) {
    void preloadBangDwiAssets();
  }

  const px = params.x * TILE_SIZE;
  const py = params.y * TILE_SIZE;
  const drawH = BANG_DWI_TARGET_HEIGHT;

  const phase = params.isMoving ? params.walkCycle * 1.85 : 0;
  const stride = params.isMoving ? Math.sin(phase) : 0;
  const idleBreath = !params.isMoving ? Math.sin(params.elapsedTime * 2.15) : 0;
  const blinkMod = (params.elapsedTime + 1.4) % 4.3;
  const isBlinking = blinkMod > 4.16;
  const isSide = params.facingDir === 'LEFT' || params.facingDir === 'RIGHT';

  ctx.save();
  ctx.translate(px, py);

  // Flashlight sweep beam underneath character during night patrol
  if (params.isNight) {
    const angle =
      params.facingDir === 'RIGHT'
        ? 0
        : params.facingDir === 'LEFT'
          ? Math.PI
          : params.facingDir === 'UP'
            ? -Math.PI / 2
            : Math.PI / 2;
    ctx.save();
    ctx.translate(0, -34);
    ctx.rotate(angle);
    const beamGrad = ctx.createRadialGradient(8, 0, 4, 42, 0, 68);
    beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.24)');
    beamGrad.addColorStop(0.55, 'rgba(254, 240, 138, 0.11)');
    beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(4, -5);
    ctx.lineTo(78, -28);
    ctx.arc(4, 0, 78, -0.35, 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Ground contact shadow
  const shadowY = 1.2;
  const shadowShiftX = params.isMoving && !isSide ? Math.cos(phase) * 1.1 : 0;
  const strideStretch = params.isMoving ? Math.abs(stride) * (isSide ? 4.0 : 1.0) : 0;
  const shadowRx = (isSide ? 14.5 : 16.0) + strideStretch;
  const shadowRy = 5.4;
  const shadowGrad = ctx.createRadialGradient(shadowShiftX, shadowY, 2.2, shadowShiftX, shadowY, shadowRx + 2);
  shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.38)');
  shadowGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.16)');
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(shadowShiftX, shadowY, Math.max(8, shadowRx), shadowRy, 0, 0, Math.PI * 2);
  ctx.fill();

  if (cachedBangDwiRigs) {
    if (params.facingDir === 'LEFT' && cachedBangDwiRigs.left) {
      drawSideSpriteBangDwi(ctx, cachedBangDwiRigs.left, params, phase, idleBreath, isBlinking);
    } else if (params.facingDir === 'RIGHT' && cachedBangDwiRigs.right) {
      drawSideSpriteBangDwi(ctx, cachedBangDwiRigs.right, params, phase, idleBreath, isBlinking);
    } else if (params.facingDir === 'UP' && cachedBangDwiRigs.up) {
      drawFrontBackBangDwi(ctx, cachedBangDwiRigs.up, true, params, phase, idleBreath, false);
    } else {
      drawFrontBackBangDwi(ctx, cachedBangDwiRigs.down, false, params, phase, idleBreath, isBlinking);
    }
  } else {
    // 96px-proportional TNI uniform silhouette fallback
    ctx.fillStyle = '#2F5229';
    ctx.beginPath();
    ctx.roundRect(-12, -68, 24, 28, 4);
    ctx.fill();
    ctx.fillStyle = '#C98F62';
    ctx.beginPath();
    ctx.arc(0, -80, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.roundRect(-9, -40, 8, 36, 3);
    ctx.roundRect(1, -40, 8, 36, 3);
    ctx.fill();
  }

  // Crisp name tag above Bang Dwi
  const labelOffset = params.isMoving ? -Math.abs(Math.cos(phase)) * 1.0 : -idleBreath * 0.3;
  ctx.save();
  ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const labelY = -drawH - 6 + labelOffset;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(12, 10, 9, 0.88)';
  ctx.strokeText('Bang Dwi', 0, labelY);
  ctx.fillStyle = '#BEF264';
  ctx.fillText('Bang Dwi', 0, labelY);
  ctx.restore();

  ctx.restore();
}

/**
 * Renders Pos Penjagaan Bukit Kalabas milik Bang Dwi di sisi timur jalan aspal Area 4B.
 */
export function drawPosJagaExterior(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const s = TILE_SIZE;
  const b = POS_JAGA_LAYOUT.building;
  const x0 = b.tx1 * s;
  const y0 = b.ty1 * s;
  const w = (b.tx2 - b.tx1 + 1) * s; // 192px (4 tiles)
  const h = (b.ty2 - b.ty1 + 1) * s; // 144px (3 tiles)
  const isDark = state.timeMinutes >= 1020 || state.weather === 'HUJAN_DERAS';

  ctx.save();

  // 1. Contact shadow
  const ambGrad = ctx.createRadialGradient(x0 + w * 0.5, y0 + h - 4, w * 0.16, x0 + w * 0.5, y0 + h + 2, w * 0.62);
  ambGrad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
  ambGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.16)');
  ambGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = ambGrad;
  ctx.beginPath();
  ctx.ellipse(x0 + w * 0.5, y0 + h + 3, w * 0.55, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Concrete plinth + sandbag protective base
  const wallTopY = y0 + 1.05 * s;
  const wallH = y0 + h - wallTopY;
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.roundRect(x0 + 6, y0 + h - 12, w - 12, 14, 3);
  ctx.fill();

  // 3. Guardhouse cream-olive walls
  const wallGrad = ctx.createLinearGradient(0, wallTopY, 0, y0 + h - 8);
  wallGrad.addColorStop(0, '#ECFCCB');
  wallGrad.addColorStop(1, '#D9E5C5');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(x0 + 10, wallTopY, w - 20, wallH - 8);

  // Olive-drab lower military wainscot skirt
  ctx.fillStyle = '#3F4E30';
  ctx.fillRect(x0 + 10, y0 + h - 34, w - 20, 26);
  ctx.fillStyle = '#65A30D';
  ctx.fillRect(x0 + 10, y0 + h - 35, w - 20, 3);

  // Corner olive-wood pillars
  for (const postX of [x0 + 10, x0 + 74, x0 + 124, x0 + w - 18]) {
    ctx.fillStyle = '#29351E';
    ctx.fillRect(postX, wallTopY, 8, wallH - 8);
  }

  // Concrete step & plank guard bench on right porch
  ctx.fillStyle = '#64748B';
  ctx.beginPath();
  ctx.roundRect(x0 + 82, y0 + h - 8, 40, 12, 2.5);
  ctx.fill();

  ctx.fillStyle = '#78350F';
  ctx.beginPath();
  ctx.roundRect(x0 + 132, y0 + h - 10, 42, 10, 2);
  ctx.fill();
  ctx.fillStyle = '#92400E';
  ctx.fillRect(x0 + 134, y0 + h - 9, 38, 4);

  // Left observation window
  const wx = x0 + 24;
  const wy = wallTopY + 18;
  const ww = 40;
  const wh = 26;
  ctx.fillStyle = '#29351E';
  ctx.beginPath();
  ctx.roundRect(wx - 4, wy - 3, ww + 8, wh + 6, 3);
  ctx.fill();
  ctx.fillStyle = isDark ? '#FDE047' : '#38BDF8';
  ctx.fillRect(wx, wy, ww, wh);
  if (isDark) {
    const wg = ctx.createRadialGradient(wx + ww / 2, wy + wh / 2, 3, wx + ww / 2, wy + wh / 2, 36);
    wg.addColorStop(0, 'rgba(253, 224, 71, 0.42)');
    wg.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.arc(wx + ww / 2, wy + wh / 2, 36, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2;
  ctx.strokeRect(wx, wy, ww, wh);
  ctx.beginPath();
  ctx.moveTo(wx + ww / 2, wy);
  ctx.lineTo(wx + ww / 2, wy + wh);
  ctx.stroke();

  // Guardhouse wooden door centered at x0 + 86 (matches doorPos x=34.0 approx)
  const doorX = x0 + 84;
  const doorY = wallTopY + 14;
  const doorW = 34;
  const doorH = y0 + h - 9 - doorY;
  ctx.fillStyle = '#29351E';
  ctx.beginPath();
  ctx.roundRect(doorX - 3, doorY - 3, doorW + 6, doorH + 3, [4, 4, 0, 0]);
  ctx.fill();
  ctx.fillStyle = '#6B4423';
  ctx.fillRect(doorX, doorY, doorW, doorH);
  ctx.fillStyle = '#FCD34D';
  ctx.beginPath();
  ctx.arc(doorX + doorW - 6, doorY + doorH * 0.54, 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Camouflage forest-green corrugated gable roof
  const roofGrad = ctx.createLinearGradient(0, y0 - 8, 0, wallTopY + 8);
  roofGrad.addColorStop(0, '#365314');
  roofGrad.addColorStop(0.55, '#3F6212');
  roofGrad.addColorStop(1, '#1A2E05');
  ctx.fillStyle = roofGrad;
  ctx.beginPath();
  ctx.moveTo(x0 + 2, wallTopY + 6);
  ctx.lineTo(x0 + 18, y0 - 6);
  ctx.lineTo(x0 + w - 18, y0 - 6);
  ctx.lineTo(x0 + w - 2, wallTopY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#14532D';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Corrugation roof ribs
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.2;
  for (let rx = x0 + 22; rx < x0 + w - 20; rx += 14) {
    ctx.beginPath();
    ctx.moveTo(rx, y0 - 4);
    ctx.lineTo(rx - 4, wallTopY + 5);
    ctx.stroke();
  }

  // Indonesian Merah-Putih flag pole beside right corner of Pos Jaga
  const poleX = x0 + w - 8;
  const poleTopY = y0 - 30;
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(poleX - 1.5, poleTopY, 3, y0 + h - poleTopY);
  const wave = Math.sin(state.elapsedTime * 3.2) * 1.4;
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.moveTo(poleX + 1.5, poleTopY + 2);
  ctx.lineTo(poleX + 24, poleTopY + 2 + wave);
  ctx.lineTo(poleX + 24, poleTopY + 9 + wave);
  ctx.lineTo(poleX + 1.5, poleTopY + 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.moveTo(poleX + 1.5, poleTopY + 9);
  ctx.lineTo(poleX + 24, poleTopY + 9 + wave);
  ctx.lineTo(poleX + 24, poleTopY + 16 + wave);
  ctx.lineTo(poleX + 1.5, poleTopY + 16);
  ctx.closePath();
  ctx.fill();

  // Wall lantern beside door
  const lanX = doorX - 10;
  const lanY = doorY + 4;
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(lanX - 3, lanY - 3, 6, 8);
  ctx.fillStyle = isDark ? '#FDE047' : '#94A3B8';
  ctx.beginPath();
  ctx.arc(lanX, lanY + 2, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Signboard above eaves
  ctx.fillStyle = '#14532D';
  ctx.beginPath();
  ctx.roundRect(x0 + w * 0.5 - 56, wallTopY - 14, 112, 16, 4);
  ctx.fill();
  ctx.strokeStyle = '#A3E635';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.font = '700 8.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ECFCCB';
  ctx.fillText('POS JAGA · KALABAS', x0 + w * 0.5, wallTopY - 6);

  ctx.restore();
}
