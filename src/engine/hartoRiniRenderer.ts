import { BALAI_DESA_LAYOUT, TILE_SIZE } from './maps';
import {
  canStandAtFull,
  canStandAtStatic,
  DynamicCollider,
  moveWithSlide,
  NPC_COLLISION_RADIUS,
  NpcNavigationState,
  resolveEntityOverlap,
  stepNpcTowardTarget,
} from './collision';
import { findNearestWalkableTile, findPathToTile, Waypoint } from './pathfinding';
import type { FacingDir } from './renderer';
import { SceneId, WorldObject } from '../types/game';

export const PAK_HARTO_SPRITE_URL = '/assets/aistudio/pak_harto_1_e06252ed.png';
export const PAK_HARTO_SHEET_URL = '/assets/aistudio/pak_harto_3_a93fdb58.png';
export const BU_RINI_SPRITE_URL = '/assets/aistudio/bu_rini_1_413079ab.png';
export const BU_RINI_SHEET_URL = '/assets/aistudio/nu_rini_3_ea41934a.png';

export const HARTO_RINI_TARGET_HEIGHT = TILE_SIZE * 2; // 96px — matches Player & all village NPCs

// Jadwal keliling bersama Area 1A:
// - Pagi: 05.00 s/d 07.00 (1740..1800 di akhir hari berjalan & 360..420 di awal pagi)
// - Sore: 15.00 s/d 16.00 (900..960)
export const HARTO_MORNING_EARLY_START = 1740; // 05:00
export const HARTO_MORNING_LATE_START = 360; // 06:00
export const HARTO_MORNING_RETURN_MIN = 414; // 06:54 mulai kembali ke pintu Balai Desa
export const HARTO_MORNING_LATE_END = 420; // 07:00 masuk Balai Desa
export const HARTO_AFTERNOON_START = 900; // 15:00
export const HARTO_AFTERNOON_RETURN_MIN = 954; // 15:54 mulai kembali ke pintu Balai Desa
export const HARTO_AFTERNOON_END = 960; // 16:00 masuk Balai Desa

export type HartoRiniPhaseKind =
  | 'INSIDE_BALAI'
  | 'MORNING_ROUND'
  | 'AFTERNOON_ROUND'
  | 'RETURNING_BALAI';

export interface HartoRiniCharDrawParams {
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  elapsedTime: number;
}

export interface HartoRiniRuntimeState {
  visible: boolean;
  scene: SceneId;
  phase: HartoRiniPhaseKind;
  hartoX: number;
  hartoY: number;
  riniX: number;
  riniY: number;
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

interface JointWaypoint {
  x: number;
  y: number;
  face: FacingDir;
  pauseSec: number;
  spotLabel: string;
}

const BALAI_DOOR = BALAI_DESA_LAYOUT.doorPos;

const JOINT_AREA1A_ROUTE: JointWaypoint[] = [
  {
    x: 28.0,
    y: 10.6,
    face: 'DOWN',
    pauseSec: 1.6,
    spotLabel: 'Halaman Depan Balai Desa',
  },
  {
    x: 21.5,
    y: 12.5,
    face: 'LEFT',
    pauseSec: 1.5,
    spotLabel: 'Sudut Barat Alun-Alun',
  },
  {
    x: 10.5,
    y: 12.5,
    face: 'LEFT',
    pauseSec: 1.8,
    spotLabel: 'Jalan Barat Gerbang Area 4B',
  },
  {
    x: 21.5,
    y: 12.5,
    face: 'DOWN',
    pauseSec: 1.3,
    spotLabel: 'Tepi Kiri Alun-Alun',
  },
  {
    x: 22.5,
    y: 22.5,
    face: 'RIGHT',
    pauseSec: 1.8,
    spotLabel: 'Pojok Selatan Alun-Alun',
  },
  {
    x: 33.5,
    y: 22.5,
    face: 'UP',
    pauseSec: 1.7,
    spotLabel: 'Teras Selatan Alun-Alun',
  },
  {
    x: 34.5,
    y: 12.5,
    face: 'UP',
    pauseSec: 1.8,
    spotLabel: 'Depan Swalayan Desa & KBT2',
  },
  {
    x: 46.5,
    y: 12.5,
    face: 'RIGHT',
    pauseSec: 1.6,
    spotLabel: 'Jalan Timur Depan Swalayan',
  },
  {
    x: 64.0,
    y: 12.5,
    face: 'DOWN',
    pauseSec: 2.0,
    spotLabel: 'Jembatan Kayu Sungai Timur',
  },
  {
    x: 46.5,
    y: 12.5,
    face: 'LEFT',
    pauseSec: 1.3,
    spotLabel: 'Koridor Timur Alun-Alun',
  },
  {
    x: 32.5,
    y: 12.5,
    face: 'UP',
    pauseSec: 1.4,
    spotLabel: 'Persimpangan Utara Balai Desa',
  },
  {
    x: 32.5,
    y: 6.5,
    face: 'UP',
    pauseSec: 1.8,
    spotLabel: 'Jembatan Utara Sungai Desa',
  },
  {
    x: 28.0,
    y: 10.5,
    face: 'UP',
    pauseSec: 1.5,
    spotLabel: 'Kembali di Teras Balai Desa',
  },
];

export function isHartoRiniPatrolTime(timeMinutes: number): boolean {
  return (
    (timeMinutes >= HARTO_MORNING_LATE_START && timeMinutes < HARTO_MORNING_LATE_END) ||
    (timeMinutes >= HARTO_AFTERNOON_START && timeMinutes < HARTO_AFTERNOON_END) ||
    timeMinutes >= HARTO_MORNING_EARLY_START
  );
}

function getPartnerSideTarget(
  hx: number,
  hy: number,
  dir: FacingDir,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[] = []
): { x: number; y: number } {
  const avoid = colliders.filter((c) => c.id !== 'buRini');
  const candidates: Array<[number, number]> =
    dir === 'LEFT' || dir === 'RIGHT'
      ? [
          [0, 0.72],
          [0, -0.72],
          [-0.75, 0],
        ]
      : [
          [0.86, 0],
          [-0.86, 0],
          [0, -0.72],
        ];
  for (const [ox, oy] of candidates) {
    const cx = hx + ox;
    const cy = hy + oy;
    if (canStandAtFull('AREA_1A', cx, cy, NPC_COLLISION_RADIUS, worldObjects, avoid, 'buRini')) {
      return { x: cx, y: cy };
    }
  }
  for (const [ox, oy] of candidates) {
    const cx = hx + ox;
    const cy = hy + oy;
    if (canStandAtStatic('AREA_1A', cx, cy, worldObjects, NPC_COLLISION_RADIUS)) {
      return { x: cx, y: cy };
    }
  }
  const safeFallback = findNearestWalkableTile('AREA_1A', hx, hy, worldObjects, 2, true);
  return safeFallback ? { x: safeFallback.tx + 0.5, y: safeFallback.ty + 0.5 } : { x: hx, y: hy };
}

export function createInitialHartoRiniRuntime(): HartoRiniRuntimeState {
  return {
    visible: false,
    scene: 'AREA_1A',
    phase: 'INSIDE_BALAI',
    hartoX: BALAI_DOOR.x - 0.35,
    hartoY: BALAI_DOOR.y + 0.6,
    riniX: BALAI_DOOR.x + 0.55,
    riniY: BALAI_DOOR.y + 0.6,
    facingDir: 'DOWN',
    isMoving: false,
    walkCycle: 0,
    patrolIdx: 0,
    pauseTimer: 0,
    path: [],
    lastMinute: -1,
    blockedTimer: 0,
    repathCooldown: 0,
  };
}

export function syncHartoRiniRuntimeToTime(
  hr: HartoRiniRuntimeState,
  timeMinutes: number,
  worldObjects: WorldObject[]
): void {
  hr.path = [];
  hr.blockedTimer = 0;
  hr.repathCooldown = 0;
  hr.isMoving = false;
  hr.pauseTimer = 0;
  hr.lastMinute = timeMinutes;
  hr.scene = 'AREA_1A';

  if (!isHartoRiniPatrolTime(timeMinutes)) {
    hr.visible = false;
    hr.phase = 'INSIDE_BALAI';
    hr.hartoX = BALAI_DOOR.x - 0.35;
    hr.hartoY = BALAI_DOOR.y + 0.45;
    hr.riniX = BALAI_DOOR.x + 0.55;
    hr.riniY = BALAI_DOOR.y + 0.45;
    hr.facingDir = 'DOWN';
    hr.patrolIdx = 0;
    return;
  }

  hr.visible = true;
  if (
    (timeMinutes >= HARTO_MORNING_RETURN_MIN && timeMinutes < HARTO_MORNING_LATE_END) ||
    (timeMinutes >= HARTO_AFTERNOON_RETURN_MIN && timeMinutes < HARTO_AFTERNOON_END)
  ) {
    hr.phase = 'RETURNING_BALAI';
    const safe = findNearestWalkableTile('AREA_1A', BALAI_DOOR.x, BALAI_DOOR.y, worldObjects, 3, true);
    hr.hartoX = safe ? safe.tx + 0.35 : BALAI_DOOR.x;
    hr.hartoY = safe ? safe.ty + 0.5 : BALAI_DOOR.y;
    hr.facingDir = 'UP';
    const partner = getPartnerSideTarget(hr.hartoX, hr.hartoY, 'UP', worldObjects);
    hr.riniX = partner.x;
    hr.riniY = partner.y;
    hr.patrolIdx = 0;
    return;
  }

  let progress = 0;
  if (timeMinutes >= HARTO_MORNING_EARLY_START) {
    hr.phase = 'MORNING_ROUND';
    progress = (timeMinutes - HARTO_MORNING_EARLY_START) / 114; // 05:00..06:54 spans 114 mins
  } else if (timeMinutes < HARTO_MORNING_LATE_END) {
    hr.phase = 'MORNING_ROUND';
    progress = (60 + (timeMinutes - HARTO_MORNING_LATE_START)) / 114;
  } else {
    hr.phase = 'AFTERNOON_ROUND';
    progress = (timeMinutes - HARTO_AFTERNOON_START) / 54;
  }

  const clamped = Math.max(0, Math.min(0.999, progress));
  const wpIdx = Math.floor(clamped * JOINT_AREA1A_ROUTE.length);
  const wp = JOINT_AREA1A_ROUTE[wpIdx] ?? JOINT_AREA1A_ROUTE[0];
  const safe = findNearestWalkableTile('AREA_1A', wp.x, wp.y, worldObjects, 3, true);
  hr.hartoX = safe ? safe.tx + 0.5 : wp.x;
  hr.hartoY = safe ? safe.ty + 0.5 : wp.y;
  hr.facingDir = wp.face;
  const partner = getPartnerSideTarget(hr.hartoX, hr.hartoY, wp.face, worldObjects);
  hr.riniX = partner.x;
  hr.riniY = partner.y;
  hr.patrolIdx = (wpIdx + 1) % JOINT_AREA1A_ROUTE.length;
}

export function stepHartoRiniRuntime(
  hr: HartoRiniRuntimeState,
  timeMinutes: number,
  worldDt: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[] = []
): void {
  if (!isHartoRiniPatrolTime(timeMinutes)) {
    hr.visible = false;
    hr.phase = 'INSIDE_BALAI';
    hr.scene = 'AREA_1A';
    hr.isMoving = false;
    hr.path = [];
    hr.blockedTimer = 0;
    hr.lastMinute = timeMinutes;
    return;
  }

  // Handle seamless 05:59 (1799) -> 06:00 (360) continuity without jump reset if within same morning patrol
  const wrappedMorning = hr.lastMinute >= 1790 && timeMinutes < 370;
  const largeJump =
    !wrappedMorning && hr.lastMinute >= 0 && Math.abs(timeMinutes - hr.lastMinute) > 15;
  if (!hr.visible || largeJump) {
    syncHartoRiniRuntimeToTime(hr, timeMinutes, worldObjects);
    return;
  }
  hr.lastMinute = timeMinutes;

  const hartoAvoidColliders = colliders.filter((c) => c.id !== 'pakHarto' && c.id !== 'buRini');

  const updateCompanion = () => {
    const riniAvoidColliders = colliders
      .filter((c) => c.id !== 'buRini')
      .map((c) => (c.id === 'pakHarto' ? { ...c, x: hr.hartoX, y: hr.hartoY } : c));

    if (!canStandAtStatic('AREA_1A', hr.riniX, hr.riniY, worldObjects, NPC_COLLISION_RADIUS)) {
      const recovered = resolveEntityOverlap(
        'AREA_1A',
        hr.riniX,
        hr.riniY,
        NPC_COLLISION_RADIUS,
        worldObjects,
        riniAvoidColliders,
        'buRini'
      );
      hr.riniX = recovered.x;
      hr.riniY = recovered.y;
    }

    const target = getPartnerSideTarget(hr.hartoX, hr.hartoY, hr.facingDir, worldObjects, riniAvoidColliders);
    const dx = target.x - hr.riniX;
    const dy = target.y - hr.riniY;
    const dist = Math.hypot(dx, dy);
    if (dist <= 0.04) return;

    const speed = Math.min(7.5, Math.max(1.9, dist * 4.5));
    const step = Math.min(dist, speed * worldDt);
    let mv = moveWithSlide(
      'AREA_1A',
      hr.riniX,
      hr.riniY,
      (dx / dist) * step,
      (dy / dist) * step,
      NPC_COLLISION_RADIUS,
      worldObjects,
      riniAvoidColliders,
      'buRini'
    );

    if (mv.movedDist < step * 0.25 && dist > 0.35) {
      const detour = findPathToTile(
        'AREA_1A',
        hr.riniX,
        hr.riniY,
        Math.floor(target.x),
        Math.floor(target.y),
        worldObjects,
        true,
        {
          blockedEntities: riniAvoidColliders.map((c) => ({ x: c.x, y: c.y, isPlayer: c.isPlayer })),
          riverCost: 28,
        }
      );
      if (detour.length > 0) {
        const wp = detour[0];
        const wdx = wp.x - hr.riniX;
        const wdy = wp.y - hr.riniY;
        const wd = Math.hypot(wdx, wdy);
        if (wd > 0.01) {
          mv = moveWithSlide(
            'AREA_1A',
            hr.riniX,
            hr.riniY,
            (wdx / wd) * Math.min(step, wd),
            (wdy / wd) * Math.min(step, wd),
            NPC_COLLISION_RADIUS,
            worldObjects,
            riniAvoidColliders,
            'buRini'
          );
        }
      }
    }

    hr.riniX = mv.x;
    hr.riniY = mv.y;
  };

  const moveToward = (target: { x: number; y: number }, speedTiles: number): boolean => {
    const nav: NpcNavigationState = {
      x: hr.hartoX,
      y: hr.hartoY,
      facingDir: hr.facingDir,
      isMoving: hr.isMoving,
      walkCycle: hr.walkCycle,
      path: hr.path,
      blockedTimer: hr.blockedTimer,
      repathCooldown: hr.repathCooldown,
    };
    const arrived = stepNpcTowardTarget(
      'AREA_1A',
      'pakHarto',
      nav,
      target,
      speedTiles,
      worldDt,
      worldObjects,
      hartoAvoidColliders,
      {
        arriveDist: 0.22,
        walkCycleFactor: 2.4,
      }
    );
    hr.hartoX = nav.x;
    hr.hartoY = nav.y;
    hr.facingDir = nav.facingDir;
    hr.isMoving = nav.isMoving;
    hr.walkCycle = nav.walkCycle;
    hr.path = nav.path;
    hr.blockedTimer = nav.blockedTimer;
    hr.repathCooldown = nav.repathCooldown;
    updateCompanion();
    return arrived;
  };

  // Kembali masuk ke teras Balai Desa sebelum jam patroli berakhir
  const returningMorning = timeMinutes >= HARTO_MORNING_RETURN_MIN && timeMinutes < HARTO_MORNING_LATE_END;
  const returningAfternoon = timeMinutes >= HARTO_AFTERNOON_RETURN_MIN && timeMinutes < HARTO_AFTERNOON_END;
  if (returningMorning || returningAfternoon) {
    hr.phase = 'RETURNING_BALAI';
    hr.pauseTimer = 0;
    const endMin = returningMorning ? HARTO_MORNING_LATE_END : HARTO_AFTERNOON_END;
    const dist = Math.hypot(BALAI_DOOR.x - hr.hartoX, BALAI_DOOR.y - hr.hartoY);
    const secsLeft = Math.max(0.4, (endMin - timeMinutes) / 2);
    const reqSpeed = Math.max(3.2, Math.min(12.0, (dist * 1.2) / secsLeft));
    const arrivedDoor = moveToward(BALAI_DOOR, reqSpeed);
    if (arrivedDoor) {
      hr.isMoving = false;
      hr.facingDir = 'UP';
      updateCompanion();
    }
    return;
  }

  if (hr.pauseTimer > 0) {
    hr.pauseTimer = Math.max(0, hr.pauseTimer - worldDt);
    hr.isMoving = false;
    updateCompanion();
    return;
  }

  hr.phase = timeMinutes >= HARTO_AFTERNOON_START && timeMinutes < HARTO_AFTERNOON_END ? 'AFTERNOON_ROUND' : 'MORNING_ROUND';
  const wp = JOINT_AREA1A_ROUTE[hr.patrolIdx % JOINT_AREA1A_ROUTE.length];
  const walkSpeed = hr.phase === 'AFTERNOON_ROUND' ? 2.45 : 2.15;
  const arrived = moveToward(wp, walkSpeed);
  if (arrived) {
    hr.isMoving = false;
    hr.facingDir = wp.face;
    hr.pauseTimer = wp.pauseSec;
    hr.patrolIdx = (hr.patrolIdx + 1) % JOINT_AREA1A_ROUTE.length;
  }
}

function formatModClock(timeMinutes: number): string {
  const m = Math.floor(Math.max(0, timeMinutes)) % 1440;
  const hh = Math.floor(m / 60) % 24;
  const mm = Math.floor((m % 60) / 10) * 10;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getHartoRiniScheduleInfo(
  timeMinutes: number,
  hr: HartoRiniRuntimeState,
  playerName = 'Petani',
  farmName = 'Kebun Nusantara'
): {
  activeOnPatrol: boolean;
  locationLabel: string;
  villageReport: string;
  vidiaStory: string;
  scheduleSummary: string;
  greeting: string;
} {
  const name = playerName.trim() || 'Petani';
  const farm = farmName.trim() || 'Kebun Nusantara';
  const clockStr = formatModClock(timeMinutes);
  const scheduleSummary =
    'Jadwal Kepala Desa Pak Harto & Bu Rini: Keliling bersama di Area 1A setiap pagi pukul 05.00–07.00 dan sore pukul 15.00–16.00; selebihnya bertugas serta beristirahat di Balai Desa.';
  const vidiaStory =
    'Sebagai orang tua Vidia, Pak Harto dan Bu Rini sangat bangga melihat putri mereka rajin membantu petani sejak pukul 16.00 membeli hasil panen di Swalayan Desa hingga berkeliling pinggir sungai dan menunggu di KBT2 sebelum pulang.';

  if (!isHartoRiniPatrolTime(timeMinutes)) {
    const daytimeOffice = timeMinutes >= HARTO_MORNING_LATE_END && timeMinutes < HARTO_AFTERNOON_START;
    return {
      activeOnPatrol: false,
      locationLabel: daytimeOffice
        ? `Balai Desa (Area 1A) · Jam Kerja Pemerintahan (${clockStr})`
        : `Balai Desa (Area 1A) · Istirahat di Dalam (${clockStr})`,
      villageReport: daytimeOffice
        ? 'Administrasi desa, pemeliharaan jembatan sungai Area 1A, dan ketertiban Alun-Alun serta Swalayan berjalan tertib.'
        : 'Seluruh laporan harian Balai Desa sudah dirapikan; patroli pagi besok akan kembali dimulai tepat pukul 05.00.',
      vidiaStory,
      scheduleSummary,
      greeting: daytimeOffice
        ? `Mari masuk, ${name}! Bapak Harto dan Ibu Rini sedang merapikan berkas Balai Desa sebelum keliling sore bersama nanti pukul 15.00. Kalau panen dari ${farm} melimpah, nanti sore jam 16.00 anak kami Vidia sudah siap menerima setoran di depan Swalayan!`
        : `Selamat malam, ${name}. Bapak Harto dan Ibu Rini sudah berada di dalam Balai Desa setelah meninjau Area 1A tadi. Anak kami Vidia juga sudah beranjak pulang setelah beres menjaga Swalayan—jangan lupa jaga kesehatan ya!`,
    };
  }

  const prevWpIdx = (hr.patrolIdx - 1 + JOINT_AREA1A_ROUTE.length) % JOINT_AREA1A_ROUTE.length;
  const spot = JOINT_AREA1A_ROUTE[prevWpIdx]?.spotLabel ?? 'Sekitar Alun-Alun Area 1A';
  const isMorning = hr.phase === 'MORNING_ROUND' || timeMinutes >= HARTO_MORNING_EARLY_START || timeMinutes < HARTO_MORNING_LATE_END;

  if (hr.phase === 'RETURNING_BALAI') {
    return {
      activeOnPatrol: true,
      locationLabel: `Menuju Teras Balai Desa · Selesai Keliling (${clockStr})`,
      villageReport: 'Peninjauan pagi/sore di seluruh penjuru Area 1A rampung tanpa kendala.',
      vidiaStory,
      scheduleSummary,
      greeting: isMorning
        ? `Pagi yang cerah, ${name}! Bapak dan Ibu baru saja menuntaskan keliling pagi sejak pukul 05.00 dan hendak masuk ke Balai Desa pukul 07.00. Semangat merawat ${farm} ya!`
        : `Tepat pukul 16.00 sebentar lagi, ${name}! Kami baru saja keliling sore meninjau Area 1A dan hendak masuk Balai Desa—itu anak kami Vidia juga sudah bersiap membuka lapak pembelian hasil panen di Swalayan!`,
    };
  }

  return {
    activeOnPatrol: true,
    locationLabel: `${spot} · ${isMorning ? 'Keliling Pagi Bersama' : 'Keliling Sore Bersama'} (${clockStr})`,
    villageReport: isMorning
      ? 'Pengecekan kebersihan Alun-Alun, gerbang barat, sungai timur, dan kesiapan KBT2 berjalan lancar sejak pukul 05.00.'
      : 'Meninjau kesiapan warga serta Swalayan menjelang sore ramai; seluruh ruas jalan Area 1A terpantau bersih dan tertib.',
    vidiaStory,
    scheduleSummary,
    greeting: isMorning
      ? `Selamat pagi, ${name}! Bapak Harto bersama Ibu Rini rutin keliling pagi berdua dari pukul 05.00 sampai 07.00 menyapa warga Area 1A. Titip salam buat ${farm}, nanti sore kalau ketemu anak kami Vidia jangan sungkan jual hasil panen terbaikmu ya!`
      : `Selamat sore, ${name}! Kami berdua selalu meluangkan waktu keliling Area 1A pukul 15.00 sampai 16.00 sekaligus menengok area Swalayan tempat putri kami Vidia biasa mulai berjualan jam 16.00 nanti.`,
  };
}

// -----------------------------------------------------------------------------
// Official Sprite Slicing & 4-Directional Articulated Rigging
// -----------------------------------------------------------------------------

interface CharFrontBackRig {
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
  skinHex: string;
}

interface CharSideRig {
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
  skinHex: string;
}

interface HartoRiniRigBundle {
  harto: {
    down: CharFrontBackRig;
    up: CharFrontBackRig | null;
    left: CharSideRig | null;
    right: CharSideRig | null;
  };
  rini: {
    down: CharFrontBackRig;
    up: CharFrontBackRig | null;
    left: CharSideRig | null;
    right: CharSideRig | null;
  };
}

let cachedHartoRiniRigs: HartoRiniRigBundle | null = null;
let hartoRiniLoadingPromise: Promise<HartoRiniRigBundle | null> | null = null;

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

function flipCanvasHorizontal(src: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.translate(src.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(src, 0, 0);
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

function buildHartoFrontBackRig(full: HTMLCanvasElement, isBack: boolean): CharFrontBackRig {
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
      leftShoulderX: 0.14,
      rightShoulderX: 0.86,
      shoulderY: 0.25,
      leftHipX: 0.34,
      rightHipX: 0.66,
      hipY: 0.49,
      ankleY: 0.87,
      eyeCenterY: 0.125,
      leftEyeX: 0.42,
      rightEyeX: 0.58,
      skinHex: '#D5A078',
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const isOpaque = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 28;

  // 1. Crotch gap between black trousers (~0.52..0.68 * h)
  let crotchY = Math.round(h * 0.58);
  let crotchX = Math.round(w * 0.5);
  const cxStart = Math.round(w * 0.44);
  const cxEnd = Math.round(w * 0.56);
  for (let y = Math.round(h * 0.50); y <= Math.round(h * 0.70); y++) {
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

  // 2. Black waist belt below cream uniform shirt (~0.42..0.52 * h)
  let waistY = Math.round(h * 0.49);
  for (let y = Math.round(h * 0.41); y < crotchY; y++) {
    let darkBelt = 0;
    for (let x = Math.round(w * 0.30); x <= Math.round(w * 0.70); x++) {
      if (isOpaque(x, y)) {
        const p = (y * w + x) * 4;
        if ((src[p] + src[p + 1] + src[p + 2]) / 3 < 65) darkBelt++;
      }
    }
    if (darkBelt >= Math.max(8, Math.round(w * 0.18))) {
      waistY = y + Math.round(h * 0.03);
      break;
    }
  }
  waistY = Math.min(crotchY - 2, Math.max(Math.round(h * 0.45), waistY));

  const shoulderY = Math.round(h * 0.24);
  const armMaxY = Math.round(h * 0.65);

  const findArmGapOuterX = (y: number, side: 'LEFT' | 'RIGHT'): number | null => {
    const step = side === 'LEFT' ? -1 : 1;
    let inTorso = false;
    let gapStart: number | null = null;
    for (let x = crotchX; x >= 0 && x < w; x += step) {
      const op = isOpaque(x, y);
      if (op) {
        if (gapStart !== null) return Math.round((gapStart + x) / 2);
        inTorso = true;
      } else if (inTorso && gapStart === null) {
        gapStart = x;
      }
    }
    return null;
  };

  const leftSplitX = new Int32Array(h).fill(-1);
  const rightSplitX = new Int32Array(h).fill(w);
  let prevLeft = Math.round(w * 0.20);
  let prevRight = Math.round(w * 0.80);
  const initL = findArmGapOuterX(Math.round(h * 0.46), 'LEFT');
  if (initL !== null) prevLeft = initL;
  const initR = findArmGapOuterX(Math.round(h * 0.46), 'RIGHT');
  if (initR !== null) prevRight = initR;

  for (let y = shoulderY; y <= armMaxY; y++) {
    const lGap = findArmGapOuterX(y, 'LEFT');
    if (lGap !== null && lGap < Math.round(w * 0.28) && lGap > Math.round(w * 0.03)) prevLeft = lGap;
    leftSplitX[y] = prevLeft;

    const rGap = findArmGapOuterX(y, 'RIGHT');
    if (rGap !== null && rGap > Math.round(w * 0.72) && rGap < Math.round(w * 0.97)) prevRight = rGap;
    rightSplitX[y] = prevRight;
  }

  const ankleY = Math.round(h * 0.88);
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

  const leftShoulderCenter = measureRowCenter(leftArmData, shoulderY + 6, Math.round(w * 0.14));
  const rightShoulderCenter = measureRowCenter(rightArmData, shoulderY + 6, Math.round(w * 0.86));
  const hipPivotY = waistY + Math.round(h * 0.02);
  const leftHipCenter = measureRowCenter(leftUpperLegData, hipPivotY + 4, crotchX - w * 0.18);
  const rightHipCenter = measureRowCenter(rightUpperLegData, hipPivotY + 4, crotchX + w * 0.18);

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
      aCtx.fillStyle = '#EDE6C8';
      aCtx.beginPath();
      aCtx.ellipse(cx, shoulderY + h * 0.014, r * 0.9, h * 0.02, 0, 0, Math.PI * 2);
      aCtx.fill();
      aCtx.restore();
    }
  }

  const torsoCanvas = makePartCanvas(w, h, torsoData);
  const tCtx = torsoCanvas.getContext('2d');
  if (tCtx) {
    tCtx.save();
    tCtx.globalCompositeOperation = 'destination-over';
    tCtx.fillStyle = '#242426';
    tCtx.beginPath();
    tCtx.ellipse(crotchX, hipPivotY + h * 0.012, w * 0.3, Math.max(3, crotchY - waistY + h * 0.012), 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.fillStyle = '#EDE6C8';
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
    eyeCenterY: isBack ? 0.115 : 0.125,
    leftEyeX: 0.42,
    rightEyeX: 0.58,
    skinHex: '#D5A078',
  };
}

function buildHartoSideRig(pose: HTMLCanvasElement, isRight: boolean): CharSideRig {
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
      eyeY: 0.12,
      skinHex: '#D5A078',
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const torsoData = new Uint8ClampedArray(w * h * 4);
  const frontArmData = new Uint8ClampedArray(w * h * 4);
  const legData = new Uint8ClampedArray(w * h * 4);
  const backLegData = new Uint8ClampedArray(w * h * 4);

  const shoulderV = 0.23;
  const waistV = 0.49;
  const armEndV = 0.65;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const a = src[p + 3];
      if (a === 0) continue;

      const u = isRight ? x / w : 1 - x / w;
      const lum = (src[p] + src[p + 1] + src[p + 2]) / 3;
      const isTrousers = lum < 65;

      const copyTo = (dst: Uint8ClampedArray, dim = 1) => {
        dst[p] = Math.round(src[p] * dim);
        dst[p + 1] = Math.round(src[p + 1] * dim);
        dst[p + 2] = Math.round(src[p + 2] * dim);
        dst[p + 3] = a;
      };

      const isFrontArm =
        v >= shoulderV &&
        v <= armEndV &&
        u >= 0.16 &&
        u <= 0.55 &&
        !isTrousers;

      if (isFrontArm) {
        copyTo(frontArmData);
      } else if (v < waistV) {
        copyTo(torsoData);
      } else {
        if (v <= waistV + 0.015) copyTo(torsoData);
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
    tCtx.fillStyle = '#EDE6C8';
    tCtx.beginPath();
    tCtx.ellipse(uToX(0.45), h * 0.36, w * 0.2, h * 0.1, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.fillStyle = '#242426';
    tCtx.beginPath();
    tCtx.ellipse(uToX(0.5), h * 0.505, w * 0.2, h * 0.032, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.restore();
  }

  const frontArmCanvas = makePartCanvas(w, h, frontArmData);
  const faCtx = frontArmCanvas.getContext('2d');
  if (faCtx) {
    faCtx.save();
    faCtx.globalCompositeOperation = 'destination-over';
    faCtx.fillStyle = '#EDE6C8';
    faCtx.beginPath();
    faCtx.ellipse(uToX(0.37), h * 0.27, w * 0.12, h * 0.028, 0, 0, Math.PI * 2);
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
      lCtx.fillStyle = '#242426';
      lCtx.beginPath();
      lCtx.ellipse(uToX(0.5), h * 0.5, w * 0.18, h * 0.025, 0, 0, Math.PI * 2);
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
    frontShoulderX: isRight ? 0.37 : 1 - 0.37,
    frontShoulderY: 0.27,
    hipX: isRight ? 0.5 : 1 - 0.5,
    hipY: 0.5,
    eyeX: isRight ? 0.72 : 1 - 0.72,
    eyeY: 0.12,
    skinHex: '#D5A078',
  };
}

function buildRiniFrontBackRig(full: HTMLCanvasElement, isBack: boolean): CharFrontBackRig {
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
      shoulderY: 0.26,
      leftHipX: 0.35,
      rightHipX: 0.65,
      hipY: 0.58,
      ankleY: 0.90,
      eyeCenterY: 0.125,
      leftEyeX: 0.42,
      rightEyeX: 0.58,
      skinHex: '#F3C7AA',
    };
  }

  // Bu Rini wears long maroon kebaya + flowing batik sarong skirt down to ~0.90*h + crossbody handbag:
  // Slice lower legs gently from hip/hem below ~0.60*h so the kebaya upper torso and bag move gracefully while steps animate ankles/skirt cleanly!
  const src = ctx.getImageData(0, 0, w, h).data;
  const isOpaque = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 28;
  const isMaroonKebaya = (x: number, y: number) => {
    if (!isOpaque(x, y)) return false;
    const p = (y * w + x) * 4;
    return src[p] > 95 && src[p] > src[p + 1] + 25 && src[p] > src[p + 2] + 20;
  };

  const crotchX = Math.round(w * (isBack ? 0.54 : 0.46));
  const waistY = Math.round(h * 0.56);
  const shoulderY = Math.round(h * 0.25);
  const ankleY = Math.round(h * 0.89);

  const findArmGapOuterX = (y: number, side: 'LEFT' | 'RIGHT'): number | null => {
    const step = side === 'LEFT' ? -1 : 1;
    let inTorso = false;
    let gapStart: number | null = null;
    for (let x = crotchX; x >= 0 && x < w; x += step) {
      const op = isOpaque(x, y);
      if (op) {
        if (gapStart !== null) return Math.round((gapStart + x) / 2);
        inTorso = true;
      } else if (inTorso && gapStart === null) {
        gapStart = x;
      }
    }
    return null;
  };

  const leftSplitX = new Int32Array(h).fill(-1);
  const rightSplitX = new Int32Array(h).fill(w);
  let prevL = Math.round(w * 0.18);
  let prevR = Math.round(w * 0.82);
  for (let y = shoulderY; y <= Math.round(h * 0.62); y++) {
    const lGap = findArmGapOuterX(y, 'LEFT');
    if (lGap !== null && lGap < crotchX - Math.round(w * 0.12)) prevL = lGap;
    leftSplitX[y] = prevL;

    const rGap = findArmGapOuterX(y, 'RIGHT');
    if (rGap !== null && rGap > crotchX + Math.round(w * 0.12)) prevR = rGap;
    rightSplitX[y] = prevR;
  }

  const torsoData = new Uint8ClampedArray(w * h * 4);
  const leftArmData = new Uint8ClampedArray(w * h * 4);
  const rightArmData = new Uint8ClampedArray(w * h * 4);
  const leftUpperLegData = new Uint8ClampedArray(w * h * 4);
  const leftFootData = new Uint8ClampedArray(w * h * 4);
  const rightUpperLegData = new Uint8ClampedArray(w * h * 4);
  const rightFootData = new Uint8ClampedArray(w * h * 4);

  const skirtCutY = Math.round(h * 0.63);
  const armMaxY = Math.round(h * 0.62);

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
      } else if (y < skirtCutY || (y < Math.round(h * 0.69) && isMaroonKebaya(x, y))) {
        copyTo(torsoData);
      } else {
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

  const leftArmCanvas = makePartCanvas(w, h, leftArmData);
  const rightArmCanvas = makePartCanvas(w, h, rightArmData);
  const torsoCanvas = makePartCanvas(w, h, torsoData);
  const tCtx = torsoCanvas.getContext('2d');
  if (tCtx) {
    tCtx.save();
    tCtx.globalCompositeOperation = 'destination-over';
    tCtx.fillStyle = '#573D26';
    tCtx.beginPath();
    tCtx.ellipse(crotchX, skirtCutY + 2, w * 0.25, h * 0.03, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.fillStyle = '#7F2329';
    tCtx.beginPath();
    tCtx.ellipse(w * 0.2, shoulderY + h * 0.02, w * 0.07, h * 0.02, 0, 0, Math.PI * 2);
    tCtx.ellipse(w * 0.8, shoulderY + h * 0.02, w * 0.07, h * 0.02, 0, 0, Math.PI * 2);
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
    leftShoulderX: 0.18,
    rightShoulderX: 0.82,
    shoulderY: shoulderY / h,
    leftHipX: (crotchX - w * 0.14) / w,
    rightHipX: (crotchX + w * 0.14) / w,
    hipY: waistY / h,
    ankleY: ankleY / h,
    eyeCenterY: isBack ? 0.12 : 0.135,
    leftEyeX: (crotchX - w * 0.07) / w,
    rightEyeX: (crotchX + w * 0.07) / w,
    skinHex: '#F3C7AA',
  };
}

function buildRiniSideRig(pose: HTMLCanvasElement, isRight: boolean): CharSideRig {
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
      hipY: 0.58,
      eyeX: isRight ? 0.72 : 0.28,
      eyeY: 0.125,
      skinHex: '#F3C7AA',
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const torsoData = new Uint8ClampedArray(w * h * 4);
  const frontArmData = new Uint8ClampedArray(w * h * 4);
  const legData = new Uint8ClampedArray(w * h * 4);
  const backLegData = new Uint8ClampedArray(w * h * 4);

  const waistV = 0.62;
  const shoulderV = 0.24;
  const armEndV = 0.61;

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
      const isMaroonSleeve = r > 95 && r > g + 25 && r > b + 20;
      const isSkin = r > b + 20 && r > 140;

      const copyTo = (dst: Uint8ClampedArray, dim = 1) => {
        dst[p] = Math.round(src[p] * dim);
        dst[p + 1] = Math.round(src[p + 1] * dim);
        dst[p + 2] = Math.round(src[p + 2] * dim);
        dst[p + 3] = a;
      };

      const isFrontArm =
        v >= shoulderV &&
        v <= armEndV &&
        u >= 0.30 &&
        u <= 0.68 &&
        (isMaroonSleeve || isSkin);

      if (isFrontArm) {
        copyTo(frontArmData);
      } else if (v < waistV) {
        copyTo(torsoData);
      } else {
        if (v <= waistV + 0.02) copyTo(torsoData);
        copyTo(legData);
        copyTo(backLegData, 0.8);
      }
    }
  }

  const uToX = (u: number) => (isRight ? u * w : (1 - u) * w);
  const torsoCanvas = makePartCanvas(w, h, torsoData);
  const tCtx = torsoCanvas.getContext('2d');
  if (tCtx) {
    tCtx.save();
    tCtx.globalCompositeOperation = 'destination-over';
    tCtx.fillStyle = '#7F2329';
    tCtx.beginPath();
    tCtx.ellipse(uToX(0.46), h * 0.36, w * 0.16, h * 0.09, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.restore();
  }

  const frontArmCanvas = makePartCanvas(w, h, frontArmData);
  const frontLegCanvas = makePartCanvas(w, h, legData);
  const backLegCanvas = makePartCanvas(w, h, backLegData);

  return {
    torsoHead: torsoCanvas,
    frontArm: frontArmCanvas,
    frontLeg: frontLegCanvas,
    backLeg: backLegCanvas,
    width: w,
    height: h,
    isRight,
    frontShoulderX: isRight ? 0.45 : 1 - 0.45,
    frontShoulderY: 0.28,
    hipX: isRight ? 0.48 : 1 - 0.48,
    hipY: waistV,
    eyeX: isRight ? 0.72 : 1 - 0.72,
    eyeY: 0.125,
    skinHex: '#F3C7AA',
  };
}

export function preloadHartoRiniAssets(): Promise<HartoRiniRigBundle | null> {
  if (cachedHartoRiniRigs) return Promise.resolve(cachedHartoRiniRigs);
  if (hartoRiniLoadingPromise) return hartoRiniLoadingPromise;

  hartoRiniLoadingPromise = Promise.all([
    loadImage(PAK_HARTO_SPRITE_URL),
    loadImage(PAK_HARTO_SHEET_URL),
    loadImage(BU_RINI_SPRITE_URL),
    loadImage(BU_RINI_SHEET_URL),
  ])
    .then(([hFront, hSheet, rFront, rSheet]) => {
      if (!hFront || !rFront) return null;

      const hFrontClean = extractTightCroppedCanvas(hFront);
      const hDown = buildHartoFrontBackRig(hFrontClean, false);
      let hLeft: CharSideRig | null = null;
      let hRight: CharSideRig | null = null;
      let hUp: CharFrontBackRig | null = null;
      if (hSheet) {
        // pak_harto_3_a93fdb58.png: [0] Left profile, [1] Left profile, [2] Back view (mirror [0] cleanly for Right)
        const poses = extractTurnaroundPoses(hSheet);
        if (poses[0]) {
          hLeft = buildHartoSideRig(poses[0], false);
          hRight = buildHartoSideRig(flipCanvasHorizontal(poses[0]), true);
        }
        if (poses[2]) hUp = buildHartoFrontBackRig(poses[2], true);
      }

      const rFrontClean = extractTightCroppedCanvas(rFront);
      const rDown = buildRiniFrontBackRig(rFrontClean, false);
      let rLeft: CharSideRig | null = null;
      let rRight: CharSideRig | null = null;
      let rUp: CharFrontBackRig | null = null;
      if (rSheet) {
        // nu_rini_3_ea41934a.png: [0] Left profile, [1] Right profile, [2] Back view
        const poses = extractTurnaroundPoses(rSheet);
        if (poses[0]) rLeft = buildRiniSideRig(poses[0], false);
        if (poses[1]) rRight = buildRiniSideRig(poses[1], true);
        if (poses[2]) rUp = buildRiniFrontBackRig(poses[2], true);
      }

      const bundle: HartoRiniRigBundle = {
        harto: { down: hDown, up: hUp, left: hLeft, right: hRight },
        rini: { down: rDown, up: rUp, left: rLeft, right: rRight },
      };
      cachedHartoRiniRigs = bundle;
      return bundle;
    })
    .catch(() => null);

  return hartoRiniLoadingPromise;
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

function drawFrontBackChar(
  ctx: CanvasRenderingContext2D,
  rig: CharFrontBackRig,
  isUp: boolean,
  params: HartoRiniCharDrawParams,
  phase: number,
  idleBreath: number,
  isBlinking: boolean
) {
  const drawH = HARTO_RINI_TARGET_HEIGHT;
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
    weightShiftX = c * 0.95;
    bodyDropY = (1 - Math.abs(c)) * 1.05;
    torsoSway = s * 0.016;
  }

  const leftArmInFront = isUp ? leftArmFwd < 0 : leftArmFwd >= 0;
  const rightArmInFront = isUp ? rightArmFwd < 0 : rightArmFwd >= 0;

  const getArmTransform = (fwd: number, sideSign: number) => {
    if (!params.isMoving) {
      return {
        rot: sideSign * idleBreath * 0.01,
        offsetX: 0,
        offsetY: -idleBreath * 0.25,
        scaleX: 1,
        scaleY: 1,
      };
    }
    const f = Math.max(0, fwd);
    const b = Math.max(0, -fwd);
    return {
      rot: -sideSign * (f * 0.07 - b * 0.09),
      offsetX: -sideSign * (f * 0.35 + b * 0.55),
      offsetY: -f * 0.4,
      scaleX: 1 + f * 0.018 - b * 0.02,
      scaleY: 1 - f * 0.07 - b * 0.08,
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
    const legCompress = 1 - lift * 0.12;
    const hipStepRot = sideSign * lift * 0.022;
    const pushDownY = Math.max(0, -fwd) * (1 - lift) * 0.45;
    const exactAnkleDeltaY = legLenPx * (legCompress - 1) + pushDownY;
    const exactAnkleShiftX = -Math.sin(hipStepRot) * legLenPx * legCompress;
    const footScale = 1 + fwd * 0.022;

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

  const idleTorsoY = !params.isMoving ? -idleBreath * 0.25 : 0;
  drawRigPart(ctx, rig.torsoHead, drawW, drawH, 0.5, rig.hipY, 0, 0, idleTorsoY, 1, 1);

  if (!isUp && isBlinking) {
    const eyeY = -drawH + rig.eyeCenterY * drawH + idleTorsoY;
    const lx = -drawW * 0.5 + rig.leftEyeX * drawW;
    const rx = -drawW * 0.5 + rig.rightEyeX * drawW;
    ctx.save();
    ctx.fillStyle = rig.skinHex;
    ctx.beginPath();
    ctx.ellipse(lx, eyeY, 2.2, 1.3, 0, 0, Math.PI * 2);
    ctx.ellipse(rx, eyeY, 2.2, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3B2314';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(lx - 1.8, eyeY + 0.1);
    ctx.quadraticCurveTo(lx, eyeY + 0.85, lx + 1.8, eyeY + 0.1);
    ctx.moveTo(rx - 1.8, eyeY + 0.1);
    ctx.quadraticCurveTo(rx, eyeY + 0.85, rx + 1.8, eyeY + 0.1);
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

function drawSideChar(
  ctx: CanvasRenderingContext2D,
  rig: CharSideRig,
  params: HartoRiniCharDrawParams,
  phase: number,
  idleBreath: number,
  isBlinking: boolean
) {
  const drawH = HARTO_RINI_TARGET_HEIGHT;
  const drawW = drawH * (rig.width / Math.max(1, rig.height));
  const dirSign = rig.isRight ? -1 : 1;

  let frontLegRel = 0;
  let backLegRel = 0;
  let frontArmRel = 0;
  let torsoLean = idleBreath * 0.007;
  let bodyBobY = -idleBreath * 0.25;

  if (params.isMoving) {
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    frontLegRel = s * 0.22;
    backLegRel = -s * 0.22;
    frontArmRel = -s * 0.2;
    torsoLean = 0.025 + Math.abs(s) * 0.015;
    bodyBobY = -Math.abs(c) * 1.0;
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
    ctx.fillStyle = rig.skinHex;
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

  drawRigPart(ctx, rig.frontArm, drawW, drawH, rig.frontShoulderX, rig.frontShoulderY, dirSign * frontArmRel, 0, 0, 1, 1);

  ctx.restore();
  ctx.restore();
}

function drawCoupleMember(
  ctx: CanvasRenderingContext2D,
  params: HartoRiniCharDrawParams,
  label: string,
  labelColor: string,
  rigs: {
    down: CharFrontBackRig;
    up: CharFrontBackRig | null;
    left: CharSideRig | null;
    right: CharSideRig | null;
  } | null,
  fallbackShirt: string,
  fallbackPants: string,
  blinkSeed: number
) {
  const px = params.x * TILE_SIZE;
  const py = params.y * TILE_SIZE;
  const drawH = HARTO_RINI_TARGET_HEIGHT;
  const phase = params.isMoving ? params.walkCycle * 1.85 : 0;
  const stride = params.isMoving ? Math.sin(phase) : 0;
  const idleBreath = !params.isMoving ? Math.sin(params.elapsedTime * 2.1 + blinkSeed) : 0;
  const blinkMod = (params.elapsedTime + blinkSeed) % 4.3;
  const isBlinking = blinkMod > 4.16;
  const isSide = params.facingDir === 'LEFT' || params.facingDir === 'RIGHT';

  ctx.save();
  ctx.translate(px, py);

  // Soft contact shadow
  const shadowY = 1.2;
  const shadowShiftX = params.isMoving && !isSide ? Math.cos(phase) * 1.0 : 0;
  const strideStretch = params.isMoving ? Math.abs(stride) * (isSide ? 3.8 : 1.0) : 0;
  const shadowRx = (isSide ? 14.0 : 16.0) + strideStretch;
  const shadowRy = 5.4;
  const shadowGrad = ctx.createRadialGradient(shadowShiftX, shadowY, 2.2, shadowShiftX, shadowY, shadowRx + 2);
  shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.36)');
  shadowGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.16)');
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(shadowShiftX, shadowY, Math.max(8, shadowRx), shadowRy, 0, 0, Math.PI * 2);
  ctx.fill();

  if (rigs) {
    if (params.facingDir === 'LEFT' && rigs.left) {
      drawSideChar(ctx, rigs.left, params, phase, idleBreath, isBlinking);
    } else if (params.facingDir === 'RIGHT' && rigs.right) {
      drawSideChar(ctx, rigs.right, params, phase, idleBreath, isBlinking);
    } else if (params.facingDir === 'UP' && rigs.up) {
      drawFrontBackChar(ctx, rigs.up, true, params, phase, idleBreath, false);
    } else {
      drawFrontBackChar(ctx, rigs.down, false, params, phase, idleBreath, isBlinking);
    }
  } else {
    ctx.fillStyle = fallbackShirt;
    ctx.beginPath();
    ctx.roundRect(-12, -68, 24, 28, 5);
    ctx.fill();
    ctx.fillStyle = '#E0AC84';
    ctx.beginPath();
    ctx.arc(0, -80, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fallbackPants;
    ctx.beginPath();
    ctx.roundRect(-9, -40, 18, 36, 4);
    ctx.fill();
  }

  const labelOffset = params.isMoving ? -Math.abs(Math.cos(phase)) * 1.0 : -idleBreath * 0.28;
  ctx.save();
  ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const labelY = -drawH - 6 + labelOffset;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(12, 10, 9, 0.88)';
  ctx.strokeText(label, 0, labelY);
  ctx.fillStyle = labelColor;
  ctx.fillText(label, 0, labelY);
  ctx.restore();

  ctx.restore();
}

export function drawPakHartoCharacter(
  ctx: CanvasRenderingContext2D,
  params: HartoRiniCharDrawParams
): void {
  if (!cachedHartoRiniRigs && !hartoRiniLoadingPromise) {
    void preloadHartoRiniAssets();
  }
  drawCoupleMember(
    ctx,
    params,
    'Pak Harto',
    '#FDE68A',
    cachedHartoRiniRigs?.harto ?? null,
    '#EDE6C8',
    '#242426',
    0.7
  );
}

export function drawBuRiniCharacter(
  ctx: CanvasRenderingContext2D,
  params: HartoRiniCharDrawParams
): void {
  if (!cachedHartoRiniRigs && !hartoRiniLoadingPromise) {
    void preloadHartoRiniAssets();
  }
  drawCoupleMember(
    ctx,
    params,
    'Bu Rini',
    '#FDA4AF',
    cachedHartoRiniRigs?.rini ?? null,
    '#7F2329',
    '#573D26',
    1.9
  );
}
