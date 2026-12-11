export type Season = 'MARENG' | 'KEMARAU' | 'LABUH' | 'PENGHUJAN';

export type WeatherType = 'CERAH' | 'BERAWAN' | 'GERIMIS' | 'HUJAN_DERAS';

export type SceneId = 'FARM' | 'HOUSE' | 'FOREST' | 'AREA_1A' | 'AREA_1D' | 'AREA_3A' | 'AREA_3B' | 'AREA_3A_WEST' | 'ORCHARD' | 'LAB' | 'PEAK' | 'CLIFF' | 'ARCADE_ARENA';

export type GamePhase =
  | 'DEV_SPLASH'
  | 'INTRO_VIDEO'
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'PC_OPEN'
  | 'BACKPACK_OPEN'
  | 'CABINET_OPEN'
  | 'FRIDGE_OPEN'
  | 'SLEEP_CONFIRM'
  | 'ROBOT_RECRUIT'
  | 'DAY_SUMMARY'
  | 'MAP_OPEN'
  | 'KBT_OPEN'
  | 'VENDING_OPEN'
  | 'VIDIA_OPEN'
  | 'NIDYA_OPEN'
  | 'BU_NURWATI_OPEN'
  | 'JONI_OPEN'
  | 'PAK_WANDI_OPEN'
  | 'SENO_OPEN'
  | 'WAHYU_OPEN'
  | 'BANG_DWI_OPEN'
  | 'TETEH_TINA_OPEN'
  | 'HARTO_RINI_OPEN'
  | 'MAHARANI_OPEN'
  | 'RIANA_OPEN'
  | 'NPC_TALK'
  | 'PT3_OPEN'
  | 'ARCADE_OPEN'
  | 'ENCYCLOPEDIA_OPEN'
  | 'MORNING_TRANSITION';

export type NpcTalkId =
  | 'vidia'
  | 'nidya'
  | 'bu_nurwati'
  | 'joni'
  | 'pak_wandi'
  | 'pak_seno'
  | 'pak_wahyu'
  | 'bang_dwi'
  | 'teteh_tina'
  | 'harto_rini'
  | 'maharani_cs'
  | 'riana_gm';

type ItemCategory = 'TOOL' | 'WEAPON' | 'SEED' | 'CROP' | 'FORAGE' | 'FISH' | 'CONSUMABLE' | 'RESOURCE';

type ToolKind = 'HOE' | 'WATERING_CAN' | 'AXE' | 'SCYTHE';

type WeaponKind = 'SWORD' | 'RIFLE';

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  description: string;
  buyPrice?: number;
  sellPrice?: number;
  toolKind?: ToolKind;
  weaponKind?: WeaponKind;
  cropId?: string;
  restoreHealth?: number;
  restoreMood?: number;
  boostSpeed?: number;
  iconColor: string;
  accentColor: string;
}

export interface CropDef {
  id: string;
  seedId: string;
  harvestId: string;
  name: string;
  season: Season;
  growthDays: number;
  regrowDays?: number;
  rainPreference: 'RENDAH' | 'SEDANG' | 'TINGGI';
  droughtResistant?: boolean;
  waterLover?: boolean; // grows faster during rain
  seedPrice: number;
  sellPrice: number;
  description: string;
  colors: {
    sprout: string;
    leaf: string;
    fruit: string;
  };
}

export interface PlotState {
  key: string; // `${scene}:${tx}:${ty}`
  scene: 'FARM' | 'ORCHARD';
  tx: number;
  ty: number;
  tilled: boolean;
  watered: boolean;
  fertilized: boolean;
  dryDays: number; // consecutive unwatered days (risk in Kemarau)
  cropId: string | null;
  growthProgress: number; // 0 to crop.growthDays
  readyToHarvest: boolean;
  wilted: boolean;
}

export interface WorldObject {
  id: string;
  scene: SceneId;
  tx: number;
  ty: number;
  kind: 'TREE' | 'FRUIT_TREE' | 'WEED' | 'TWIG' | 'ROCK' | 'FORAGE';
  itemId?: string; // for forage or fruit tree
  quantity?: number; // stack quantity dropped on pickup (e.g. 3 pcs fallen Kalabas)
  hp: number;
  maxHp: number;
  harvestReady?: boolean;
  regrowTimer?: number;
}

export interface InventorySlot {
  itemId: string;
  quantity: number;
}

export interface PlayerStats {
  health: number; // 0 - maxStat (100..300)
  mood: number;   // 0 - maxStat (100..300)
  speed: number;  // 0 - maxStat (100..300)
}

export interface UpgradesState {
  peakGateOpened: boolean;   // leftmost Puncak Gunung sealed gate unlocked by owned Robot Mecha
}

export type RobotCareMode = 'WATER' | 'HARVEST';

export interface RobotState {
  owned: boolean;
  defeatedToday: boolean;
  hp: number;
  maxHp: number;
  rentedCareDaysLeft?: number;
  rentedCareMode?: RobotCareMode | null;
  rentedCareStartsTomorrow?: boolean;
  buildFarmDaysLeft?: number;
  buildFarmStartsTomorrow?: boolean;
  expandedFarmBuilt?: boolean;
}

export interface DailyOrder {
  itemId: string;
  itemName: string;
  requiredQty: number;
  deliveredQty: number;
  bonusPerUnit: number;
  completed: boolean;
}

export interface DaySummaryData {
  prevDay: number;
  prevSeason: Season;
  nextDay: number;
  nextSeason: Season;
  seasonChanged: boolean;
  fainted: boolean;
  faintPenalty: number;
  cropsGrown: number;
  rainWateredCount: number;
  wiltedCount: number;
  rainfallMm: number;
  weatherNext: WeatherType;
  wakeStat?: number;
  robotWateredCount?: number;
  robotHarvestedCount?: number;
  robotFarmBuildFinished?: boolean;
  dailyIncome: number;
  dailyExpenses: number;
  prevXp: number;
  nextXp: number;
  prevLevel: number;
  nextLevel: number;
  levelUp: boolean;
}

export interface SaveData {
  version: number;
  playerName: string;
  farmName: string;
  gold: number;
  year: number;
  season: Season;
  dayInSeason: number; // 1..14
  timeMinutes: number; // 360 (06:00) .. 1800 (06:00 berikutnya)
  weather: WeatherType;
  tomorrowWeather: WeatherType;
  rainfallMm: number;
  scene: SceneId;
  playerX: number;
  playerY: number;
  stats: PlayerStats;
  wateringCanCharges: number;
  upgrades: UpgradesState;
  robot: RobotState;
  hotbarSelected: number; // 0..8
  inventory: InventorySlot[]; // first 9 are hotbar (0-3 tools, 4-8 quick items), rest in backpack
  plots: Record<string, PlotState>;
  worldObjects: WorldObject[];
  dailyOrder: DailyOrder | null;
  xp: number;
  xpMoneyRemainder: number;
  xpKalabasRemainder: number;
  bagLevel: number; // 1..9 (9 slots at Lv1, +3 slots per level upgrade)
  kalabasDropDays: number; // counts days until next fallen Kalabas drop (every 2 days)
  kalabasFruitDays?: number; // counts days until next 3-day random half-tree Kalabas fruiting cycle
  wcCountToday?: number; // max 2 times per day (+10 stats, 15 mins)
  bathCountToday?: number; // max 5 times per day (+20 stats, 1 hour)
  fridgeSlots?: (InventorySlot | null)[]; // 5x3 slots * 5 pages = 75 food storage slots
  cabinetSlots?: (InventorySlot | null)[]; // 5x3 slots * 5 pages = 75 non-food storage slots
  pt3Foundation?: Pt3FoundationState;
  soldAssets?: SoldAssetsState;
  npcRelationships?: Record<string, number>;
  npcRelationXp?: Record<string, number>;
  npcLastChatDay?: Record<string, string>;
  npcLastTopicDay?: Record<string, string>;
  npcLastTradeDay?: Record<string, string>;
  pakWandiShopPurchases?: Record<string, number>;
  dailyIncome: number;
  dailyExpenses: number;
}

export interface SoldAssetsState {
  house?: boolean;
  northSoldCount?: number;
  centralSoldCount?: number;
  southSoldCount?: number;
  northLand?: boolean;
  centralLand?: boolean;
  southLand?: boolean;
}

export interface Pt3ContributionEntry {
  id: string;
  contributorName: string;
  sector: 'Tani' | 'Ternak' | 'Tambak';
  detail: string;
  dateLabel: string;
  goldAmount: number;
  itemQty: number;
  isPlayer?: boolean;
}

export interface Pt3FoundationState {
  totalDonatedGold: number;
  totalDonatedItems: number;
  contributions: Pt3ContributionEntry[];
  lastHeartDayKey?: string;
}
