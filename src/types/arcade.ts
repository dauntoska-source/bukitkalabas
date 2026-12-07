export type ArcadeStakeTier = 1000 | 10000 | 100000;

export const ARCADE_STAKE_TIERS: readonly ArcadeStakeTier[] = [1000, 10000, 100000] as const;

export type ArcadePartnerId =
  | 'robot_tanah'
  | 'robot_api'
  | 'vidia'
  | 'nidya'
  | 'seno'
  | 'wahyu'
  | 'bang_dwi'
  | 'teteh_tina'
  | 'harto_rini';

export type ArcadePartnerRole = 'MELEE' | 'RANGED' | 'SUPPORT';

export interface ArcadePartnerSpec {
  id: ArcadePartnerId;
  name: string;
  categoryLabel: string;
  role: ArcadePartnerRole;
  maxHp: number;
  speed: number;
  attackDamage: number;
  attackCooldown: number;
  attackRange: number;
  preferredRange: number;
  projectileColor: string;
  description: string;
}

export const ARCADE_PARTNERS: Record<ArcadePartnerId, ArcadePartnerSpec> = {
  robot_tanah: {
    id: 'robot_tanah',
    name: 'Robot Tanah',
    categoryLabel: 'Robot Tempur',
    role: 'MELEE',
    maxHp: 220,
    speed: 5.2,
    attackDamage: 20,
    attackCooldown: 1.05,
    attackRange: 3.1,
    preferredRange: 2.0,
    projectileColor: '#D97706',
    description: 'Mech lapis baja tahan banting dengan hantaman batu & gelombang tanah.',
  },
  robot_api: {
    id: 'robot_api',
    name: 'Robot Api',
    categoryLabel: 'Robot Tempur',
    role: 'RANGED',
    maxHp: 190,
    speed: 6.0,
    attackDamage: 18,
    attackCooldown: 0.9,
    attackRange: 11.5,
    preferredRange: 7.2,
    projectileColor: '#F97316',
    description: 'Mech berkecepatan tinggi yang menembakkan rentetan bola api jarak jauh.',
  },
  vidia: {
    id: 'vidia',
    name: 'Vidia',
    categoryLabel: 'NPC Desa',
    role: 'RANGED',
    maxHp: 150,
    speed: 6.5,
    attackDamage: 14,
    attackCooldown: 0.78,
    attackRange: 10.5,
    preferredRange: 6.8,
    projectileColor: '#FACC15',
    description: 'Lincah menghindar dan melempar kalabas emas beruntun ke arah lawan.',
  },
  nidya: {
    id: 'nidya',
    name: 'Nidya',
    categoryLabel: 'NPC Desa',
    role: 'RANGED',
    maxHp: 155,
    speed: 6.1,
    attackDamage: 17,
    attackCooldown: 0.95,
    attackRange: 12.0,
    preferredRange: 8.0,
    projectileColor: '#A855F7',
    description: 'Ilmuwan lab yang menembakkan sinar energi presisi jarak jauh.',
  },
  seno: {
    id: 'seno',
    name: 'Pak Seno',
    categoryLabel: 'NPC Desa',
    role: 'MELEE',
    maxHp: 185,
    speed: 5.6,
    attackDamage: 19,
    attackCooldown: 1.0,
    attackRange: 3.2,
    preferredRange: 2.2,
    projectileColor: '#84CC16',
    description: 'Peternak tangguh yang menerjang dan mengayunkan serangan jarak dekat.',
  },
  wahyu: {
    id: 'wahyu',
    name: 'Wahyu',
    categoryLabel: 'NPC Desa',
    role: 'RANGED',
    maxHp: 160,
    speed: 6.0,
    attackDamage: 16,
    attackCooldown: 0.92,
    attackRange: 11.0,
    preferredRange: 7.0,
    projectileColor: '#38BDF8',
    description: 'Penjaga tambak dengan lemparan tombak air yang cepat dan akurat.',
  },
  bang_dwi: {
    id: 'bang_dwi',
    name: 'Bang Dwi',
    categoryLabel: 'NPC Desa',
    role: 'MELEE',
    maxHp: 190,
    speed: 5.5,
    attackDamage: 21,
    attackCooldown: 1.1,
    attackRange: 2.9,
    preferredRange: 2.0,
    projectileColor: '#60A5FA',
    description: 'Petugas pos jaga dengan pukulan perisai kuat di garis depan.',
  },
  teteh_tina: {
    id: 'teteh_tina',
    name: 'Teteh Tina',
    categoryLabel: 'NPC Desa',
    role: 'SUPPORT',
    maxHp: 155,
    speed: 6.2,
    attackDamage: 13,
    attackCooldown: 0.95,
    attackRange: 9.8,
    preferredRange: 6.2,
    projectileColor: '#FB7185',
    description: 'Menembak cabai pedas dan memulihkan +6 HP pemiliknya secara berkala.',
  },
  harto_rini: {
    id: 'harto_rini',
    name: 'Pak Harto',
    categoryLabel: 'NPC Desa',
    role: 'RANGED',
    maxHp: 170,
    speed: 5.7,
    attackDamage: 16,
    attackCooldown: 1.0,
    attackRange: 10.0,
    preferredRange: 6.5,
    projectileColor: '#F59E0B',
    description: 'Pemimpin desa berpengalaman dengan lemparan kalabas stabil.',
  },
};

export const ARCADE_PARTNER_LIST: ArcadePartnerSpec[] = Object.values(ARCADE_PARTNERS);

export type ArcadeWeaponId =
  | 'buah_kalabas'
  | 'tool_hoe'
  | 'tool_watering_can'
  | 'tool_axe'
  | 'tool_scythe';

export interface ArcadeWeaponSpec {
  id: ArcadeWeaponId;
  slotKey: number;
  name: string;
  kind: 'RANGED' | 'MELEE' | 'WATER_JET' | 'DASH_MELEE';
  damage: number;
  cooldown: number;
  range: number;
  projectileSpeed?: number;
  color: string;
  shortDesc: string;
}

export const ARCADE_WEAPONS: readonly ArcadeWeaponSpec[] = [
  {
    id: 'buah_kalabas',
    slotKey: 1,
    name: 'Buah Kalabas',
    kind: 'RANGED',
    damage: 18,
    cooldown: 0.45,
    range: 15.0,
    projectileSpeed: 15.0,
    color: '#A3E635',
    shortDesc: 'Lempar buah kalabas jarak jauh',
  },
  {
    id: 'tool_hoe',
    slotKey: 2,
    name: 'Cangkul',
    kind: 'MELEE',
    damage: 24,
    cooldown: 0.72,
    range: 2.9,
    color: '#D97706',
    shortDesc: 'Hantaman tanah area luas',
  },
  {
    id: 'tool_watering_can',
    slotKey: 3,
    name: 'Ember Siram',
    kind: 'WATER_JET',
    damage: 15,
    cooldown: 0.62,
    range: 9.0,
    projectileSpeed: 12.5,
    color: '#38BDF8',
    shortDesc: 'Semburan air memperlambat lawan',
  },
  {
    id: 'tool_axe',
    slotKey: 4,
    name: 'Kapak',
    kind: 'MELEE',
    damage: 32,
    cooldown: 0.88,
    range: 2.6,
    color: '#F87171',
    shortDesc: 'Tebasan berat kerusakan tinggi',
  },
  {
    id: 'tool_scythe',
    slotKey: 5,
    name: 'Sabit',
    kind: 'DASH_MELEE',
    damage: 20,
    cooldown: 0.52,
    range: 3.1,
    color: '#FBBF24',
    shortDesc: 'Sabetan cepat + menerjang maju',
  },
] as const;

export const ARCADE_ARENA_BOUNDS = {
  width: 42,
  height: 42,
  ringMinX: 2.2,
  ringMaxX: 39.8,
  ringMinY: 4.2,
  ringMaxY: 37.8,
} as const;

export type ArcadeGameMode = 'PLANTING_RACE' | 'BATTLE_2V2';

export type RacePlotStage = 'EMPTY' | 'TILLED' | 'PLANTED' | 'WATERED' | 'GROWING' | 'READY';

export type RacePlotActionType = 'TILL' | 'PLANT' | 'WATER' | 'FERTILIZE' | 'HARVEST';

export const PLANTING_RACE_PLOT_SIZE = 1.75;

const RACE_TEAM1_COLS = [8, 11, 14, 17] as const;
const RACE_TEAM2_COLS = [32, 35, 38, 41] as const;
const RACE_PLOT_ROWS = [12, 15, 18, 21, 24, 27, 30, 33, 36, 39] as const;

export const PLANTING_RACE_PLOTS_DEF: ReadonlyArray<{
  readonly id: number;
  readonly team: 1 | 2;
  readonly tx: number;
  readonly ty: number;
}> = [
  // Team 1 (Left Field, 40 plots in 10 rows x 4 cols)
  ...RACE_PLOT_ROWS.flatMap((ty, rIdx) =>
    RACE_TEAM1_COLS.map((tx, cIdx) => ({
      id: rIdx * 4 + cIdx + 1,
      team: 1 as const,
      tx,
      ty,
    }))
  ),
  // Team 2 (Right Field, 40 plots in 10 rows x 4 cols)
  ...RACE_PLOT_ROWS.flatMap((ty, rIdx) =>
    RACE_TEAM2_COLS.map((tx, cIdx) => ({
      id: 40 + rIdx * 4 + cIdx + 1,
      team: 2 as const,
      tx,
      ty,
    }))
  ),
];

export interface RacePlotSnapshot {
  id: number;
  team: 1 | 2;
  tx: number;
  ty: number;
  stage: RacePlotStage;
  cropId: string;
  growProgress: number; // 0..1
  watered: boolean;
  fertilized: boolean;
}

export interface RaceRacerSnapshot {
  uid: string;
  team: 1 | 2;
  displayName: string;
  playerName: string;
  farmName: string;
  x: number;
  y: number;
  facingDir: 'DOWN' | 'UP' | 'LEFT' | 'RIGHT';
  isMoving: boolean;
  walkCycle: number;
  score: number;
  harvestCount: number;
  currentAction: RacePlotActionType | null;
  actionTimer: number;
}

export const PLANTING_RACE_BOUNDS = {
  width: 51,
  height: 50,
  minX: 2.0,
  maxX: 49.0,
  minY: 6.0,
  maxY: 47.5,
} as const;

export type ArcadeMatchStatus = 'COUNTDOWN' | 'FIGHTING' | 'FINISHED';

export interface ArcadeFloatingText {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface ArcadeFighterSnapshot {
  uid: string;
  team: 1 | 2;
  displayName: string;
  playerName: string;
  farmName: string;
  level: number;
  x: number;
  y: number;
  facingDir: 'DOWN' | 'UP' | 'LEFT' | 'RIGHT';
  isMoving: boolean;
  walkCycle: number;
  hp: number;
  maxHp: number;
  activeWeapon: ArcadeWeaponId;
  attackKind: ArcadeWeaponId | null;
  attackAnim: number;
  hitFlash: number;
  slowTimer: number;
  itemCooldown: number;
  cooldowns: Record<ArcadeWeaponId, number>;
  damageDealt: number;
  inventory?: Array<{ itemId: string; quantity: number }>;
}

export interface ArcadePartnerSnapshot {
  ownerUid: string;
  team: 1 | 2;
  partnerId: ArcadePartnerId;
  name: string;
  x: number;
  y: number;
  facingDir: 'DOWN' | 'UP' | 'LEFT' | 'RIGHT';
  isMoving: boolean;
  walkCycle: number;
  hp: number;
  maxHp: number;
  koRespawnTimer: number;
  attackAnim: number;
  hitFlash: number;
  damageDealt: number;
}

export interface ArcadeProjectileSnapshot {
  id: string;
  ownerUid: string;
  team: 1 | 2;
  kind: 'KALABAS' | 'WATER' | 'FIRE' | 'STONE' | 'LASER' | 'CHILI' | 'COIN';
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  radius: number;
}

export interface ArcadeSlashSnapshot {
  id: string;
  x: number;
  y: number;
  angle: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface ArcadeMatchSnapshot {
  matchId: string;
  stakeTier: ArcadeStakeTier;
  gameMode?: ArcadeGameMode;
  status: ArcadeMatchStatus;
  countdownSec: number;
  timeRemainingMs: number;
  fighters: [ArcadeFighterSnapshot, ArcadeFighterSnapshot];
  partners: [ArcadePartnerSnapshot, ArcadePartnerSnapshot];
  projectiles: ArcadeProjectileSnapshot[];
  slashes: ArcadeSlashSnapshot[];
  floatingTexts: ArcadeFloatingText[];
  // Planting race data
  racePlots?: RacePlotSnapshot[];
  racers?: [RaceRacerSnapshot, RaceRacerSnapshot];
}

export interface ArcadeLobbyStatusPayload {
  onlineCount: number;
  waitingByTier: Record<ArcadeStakeTier, number>;
  waitingByMode?: Record<ArcadeGameMode, number>;
  queued: boolean;
  queuedTier: ArcadeStakeTier | null;
  queuedMode?: ArcadeGameMode | null;
  statusText: string;
}

export interface ArcadeMatchFinishedPayload {
  matchId: string;
  stakeTier: ArcadeStakeTier;
  gameMode?: ArcadeGameMode;
  winnerUid: string;
  loserUid: string;
  winnerName: string;
  loserName: string;
  reason: 'KO' | 'TIMEOUT' | 'FORFEIT' | 'DISCONNECT' | 'MAX_SCORE';
  fighters: [ArcadeFighterSnapshot, ArcadeFighterSnapshot];
  partners: [ArcadePartnerSnapshot, ArcadePartnerSnapshot];
  racers?: [RaceRacerSnapshot, RaceRacerSnapshot];
}

export type ArcadeClientMessage =
  | {
      type: 'lobby:join';
      uid: string;
      displayName: string;
      playerName: string;
      farmName: string;
      photoURL: string;
      level: number;
      speedStat: number;
      gold: number;
      stakeTier: ArcadeStakeTier;
      partnerId: ArcadePartnerId;
      inventory: Array<{ itemId: string; quantity: number }>;
      gameMode?: ArcadeGameMode;
    }
  | { type: 'lobby:watch' }
  | { type: 'lobby:leave' }
  | {
      type: 'arena:input';
      matchId: string;
      dx: number;
      dy: number;
      aimX: number;
      aimY: number;
      activeWeapon: ArcadeWeaponId;
      attackPressed: boolean;
    }
  | { type: 'arena:item'; matchId: string; itemId: string }
  | { type: 'arena:forfeit'; matchId: string }
  | {
      type: 'race:action';
      matchId: string;
      plotId: number;
      actionKind?: RacePlotActionType;
    }
  | {
      type: 'race:move';
      matchId: string;
      dx: number;
      dy: number;
      aimX?: number;
      aimY?: number;
    };

export type ArcadeServerMessage =
  | { type: 'lobby:status'; payload: ArcadeLobbyStatusPayload }
  | {
      type: 'match:found';
      payload: {
        matchId: string;
        stakeTier: ArcadeStakeTier;
        gameMode?: ArcadeGameMode;
        snapshot: ArcadeMatchSnapshot;
      };
    }
  | { type: 'match:snapshot'; payload: ArcadeMatchSnapshot }
  | { type: 'match:finished'; payload: ArcadeMatchFinishedPayload }
  | { type: 'error'; message: string };

