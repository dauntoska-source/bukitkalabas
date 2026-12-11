import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackpackModal } from './components/BackpackModal';
import {
  CABINET_TOTAL_SLOTS,
  CabinetModal,
  isCabinetNonFoodItem,
} from './components/CabinetModal';
import {
  FRIDGE_TOTAL_SLOTS,
  FridgeModal,
  isFridgeFoodItem,
} from './components/FridgeModal';
import { HUD, TimeSpeed, ZOOM_PRESETS } from './components/HUD';
import {
  DaySummaryModal,
  PauseModal,
  RobotRecruitModal,
  SleepConfirmModal,
} from './components/Overlays';
import { PCModal } from './components/PCModal';
import { DevIntroSplash } from './components/DevIntroSplash';
import { IntroCutscene } from './components/IntroCutscene';
import { MorningTransition } from './components/MorningTransition';
import { KbtTravelModal } from './components/KbtTravelModal';
import { TitleScreen } from './components/TitleScreen';
import { VidiaModal } from './components/VidiaModal';
import { NidyaModal } from './components/NidyaModal';
import { BuNurwatiModal } from './components/BuNurwatiModal';
import { JoniModal } from './components/JoniModal';
import { PakWandiModal } from './components/PakWandiModal';
import { SenoModal } from './components/SenoModal';
import { WahyuModal } from './components/WahyuModal';
import { BangDwiModal } from './components/BangDwiModal';
import { TetehTinaModal } from './components/TetehTinaModal';
import { HartoRiniModal } from './components/HartoRiniModal';
import { MaharaniModal, RianaModal } from './components/MaharaniRianaModals';
import { Pt3Modal } from './components/Pt3Modal';
import { VendingModal } from './components/VendingModal';
import { WorldMapModal } from './components/WorldMapModal';
import { ArcadeModal } from './components/ArcadeModal';
import { ArcadeArenaHud } from './components/ArcadeArenaHud';
import { EncyclopediaScene } from './components/EncyclopediaScene';
import { NpcConversationScene } from './components/NpcConversationScene';
import { ConversationTopicKey, NPC_DIALOGUE_PROFILES } from './data/npcDialogues';
import {
  CANONICAL_NPC_IDS,
  formatRelationDayKey,
  getPrimaryRelationKeyForTalkId,
  getRelationKeysForTalkId,
  getRelationLevelFromXp,
  getRelationMinXpForLevel,
  MAX_RELATION_XP,
  RELATION_DAILY_CHAT_XP,
  RELATION_DAILY_TOPIC_XP,
  RELATION_DAILY_TRADE_XP,
} from './utils/relationHelpers';

import {
  CROPS,
  DAY_MAX_MINUTES,
  DAY_START_MINUTES,
  DAYS_PER_SEASON,
  getBagCapacity,
  getLevelMinXp,
  getMaxPlayerStat,
  getOnlineBuyPrice,
  getOnlineSellPrice,
  getPlayerLevel,
  getPlayerMoveSpeedTiles,
  isVidiaBuyableItem,
  ITEMS,
  MAX_PLAYER_LEVEL,
  REAL_SECONDS_PER_DAY,
  rollWeatherForSeason,
  roundUpToFive,
  SEASON_ORDER,
  SEASONS,
  SLOTS_PER_BAG_UPGRADE,
  WEATHER_LABELS,
} from './data/cropsAndItems';
import {
  ARCADE_HOUSE_PRICE,
  ARCADE_PLOT_PRICE,
  createArea1AObjects,
  createArea1DObjects,
  createArea3AObjects,
  createArea3AWestObjects,
  createForestSceneObjects,
  createInitialWorldObjects,
  EXPANDED_FARM_BED_BOUNDS,
  FARM_LAND_ZONES,
  FarmZoneAssetKey,
  getNormalizedSoldAssets,
  InteractZone,
  isTernakSenoKandangTile,
  isTileSolid,
  randomizeHalfKalabasFruiting,
  SCENE_MAPS,
  spawnFallenKalabasDrops,
  syncExpandedFarmZone,
  syncFarmAssets,
  POS_JAGA_LAYOUT,
  ARCADE_BUILDING_LAYOUT,
  BALAI_DESA_LAYOUT,
  PT3_LAYOUT,
  RUMAH_JONI_LAYOUT,
  stripObjectsInRumahJoni,
  RUMAH_PAK_WANDI_LAYOUT,
  stripObjectsInRumahPakWandi,
  RUMAH_BLOK_BARAT_LAYOUT,
  stripObjectsInRumahBlokBarat,
  RUMAH_KOSONG_01_LAYOUT,
  stripObjectsInRumahKosong01,
  PAK_WAHYU_AREA0_PLOT_LAYOUT,
  stripObjectsInPakWahyuArea0Plot,
  TAMBAK_MINA_JAYA_LAYOUT,
  TERNAK_SENO_LAYOUT,
  TILE_SIZE,
  upgradeWorldObjectsToLatestTreeLayout,
} from './engine/maps';
import {
  findNearestWalkableTile,
  findPathToTile,
  isTileWalkableForPlayer,
  Waypoint,
} from './engine/pathfinding';
import {
  canStandAtStatic,
  DynamicCollider,
  getFacingFromDelta,
  moveWithSlide,
  NPC_COLLISION_RADIUS,
  PLAYER_COLLISION_RADIUS,
  resolveEntityOverlap,
  ROBOT_API_COLLISION_RADIUS,
  ROBOT_TANAH_COLLISION_RADIUS,
} from './engine/collision';
import {
  getKbtStationForScene,
  isKbtSolidTile,
  isPlayerNearKbt,
  isPointInKbtClickBounds,
  KBT_STATIONS,
  KBT_TRAVEL_COST,
  OutdoorSceneId,
} from './data/kbtStations';
import {
  isPlayerNearVending,
  isPointInVendingClickBounds,
  isVendingSolidTile,
  VENDING_MACHINE_FOOTPRINT,
} from './data/vendingItems';
import { getConsumeProfile, PlayerActionKind } from './engine/characterRenderer';
import {
  findWalkableTileNearZone,
  getDistanceToRobot,
  isPlayerNearFish,
  isPlayerNearRobot,
  isPlayerNearZone,
  isWithinOneStepOfTile,
  MAX_INTERACTION_STEP_DIST,
  ROBOT_FARM_POS,
  ROBOT_LAB_POS,
} from './engine/interaction';
import { FacingDir, Particle, renderGameWorld, RiverFish, TileEffect } from './engine/renderer';
import {
  createInitialVidiaRuntime,
  getVidiaPhaseInfo,
  isVidiaActiveAt,
  VidiaRuntimeState,
  preloadVidiaSprite,
  stepVidiaRuntime,
  syncVidiaRuntimeToTime,
} from './engine/vidiaRenderer';
import {
  createInitialNidyaRuntime,
  getNidyaPhaseInfo,
  NidyaRuntimeState,
  preloadNidyaAssets,
  stepNidyaRuntime,
  syncNidyaRuntimeToTime,
} from './engine/nidyaRenderer';
import {
  BuNurwatiRuntimeState,
  createInitialBuNurwatiRuntime,
  getBuNurwatiDialogueInfo,
  preloadBuNurwatiAssets,
  stepBuNurwatiRuntime,
  syncBuNurwatiRuntimeToTime,
} from './engine/buNurwatiRenderer';
import {
  createInitialJoniRuntime,
  getJoniDialogueInfo,
  JoniRuntimeState,
  preloadJoniAssets,
  stepJoniRuntime,
  syncJoniRuntimeToTime,
} from './engine/joniRenderer';
import {
  createInitialPakWandiRuntime,
  getPakWandiDialogueInfo,
  getPakWandiEstateCycleInfo,
  PakWandiRuntimeState,
  preloadPakWandiAssets,
  stepPakWandiRuntime,
  syncPakWandiRuntimeToTime,
} from './engine/pakWandiRenderer';
import {
  createInitialMaharaniRuntime,
  createInitialRianaRuntime,
  getMaharaniScheduleInfo,
  getRianaScheduleInfo,
  isMaharaniForestExcursionDay,
  MaharaniRuntimeState,
  preloadMaharaniRianaAssets,
  RianaRuntimeState,
  stepMaharaniRuntime,
  stepRianaRuntime,
  syncMaharaniRuntimeToTime,
  syncRianaRuntimeToTime,
} from './engine/maharaniRianaRenderer';
import {
  createInitialSenoAnimals,
  createInitialSenoRuntime,
  getSenoDialogueInfo,
  LivestockAnimal,
  preloadPakSenoAssets,
  SenoRuntimeState,
  stepSenoAnimals,
  stepSenoRuntime,
} from './engine/senoRanch';
import {
  createInitialWahyuRuntime,
  getPakWahyuArea0PlotStatusText,
  getWahyuScheduleInfo,
  preloadWahyuAssets,
  stepWahyuRuntime,
  syncWahyuRuntimeToTime,
  WahyuRuntimeState,
} from './engine/wahyuRenderer';
import {
  BangDwiRuntimeState,
  createInitialBangDwiRuntime,
  getBangDwiScheduleInfo,
  preloadBangDwiAssets,
  stepBangDwiRuntime,
  syncBangDwiRuntimeToTime,
} from './engine/bangDwiRenderer';
import {
  createInitialTetehTinaRuntime,
  getTetehTinaScheduleInfo,
  preloadTetehTinaAssets,
  stepTetehTinaRuntime,
  syncTetehTinaRuntimeToTime,
  TetehTinaRuntimeState,
} from './engine/tetehTinaRenderer';
import {
  createInitialHartoRiniRuntime,
  getHartoRiniScheduleInfo,
  HartoRiniRuntimeState,
  preloadHartoRiniAssets,
  stepHartoRiniRuntime,
  syncHartoRiniRuntimeToTime,
} from './engine/hartoRiniRenderer';
import { CombatProjectile, preloadRobotSprite } from './engine/robotRenderer';
import {
  DailyOrder,
  DaySummaryData,
  GamePhase,
  InventorySlot,
  ItemDef,
  NpcTalkId,
  PlotState,
  Pt3ContributionEntry,
  Pt3FoundationState,
  RobotCareMode,
  RobotState,
  SaveData,
  SceneId,
  Season,
  UpgradesState,
  WorldObject,
} from './types/game';
import { MusicTrackId, soundEngine } from './utils/audio';
import { markCodeUsed, validateRedeemCode } from './utils/redeemCode';
import {
  DEFAULT_FARM_NAME,
  DEFAULT_PLAYER_NAME,
  formatSaveExportFileName,
  formatSaveFileDisplayName,
  normalizeStoredIdentityName,
  PlayerFarmIdentity,
} from './utils/playerIdentity';
import {
  deleteSaveSlot,
  getActiveSaveSlot,
  getSaveSlotSummaries,
  migrateLegacySaveToSlot1,
  readRawSaveSlot,
  requestPersistentDeviceStorage,
  SaveSlotId,
  SaveSlotSummary,
  setActiveSaveSlot,
  TREE_LAYOUT_VERSION,
  writeRawSaveSlot,
} from './utils/saveStorage';
import { auth } from './utils/firebase';
import { useAuth } from './utils/AuthContext';
import {
  buildCloudSlotMetadata,
  deleteCloudSlot,
  uploadSlotToCloud,
} from './utils/cloudSync';
import {
  ARCADE_ARENA_BOUNDS,
  ArcadeClientMessage,

  ArcadeLobbyStatusPayload,
  ArcadeMatchFinishedPayload,
  ArcadeMatchSnapshot,
  ArcadePartnerId,
  ArcadeServerMessage,
  ArcadeStakeTier,
  ArcadeWeaponId,
} from './types/arcade';
import {
  ArcadeProfileSummary,
  fetchArcadeProfile,
  recordArcadeMatchResult,
  syncArcadeProfileAfterMatch,
} from './utils/arcadeFirestore';
import {
  loadCleanFarmerSprite,
  preloadArcadeBuildingSprite,
  preloadBalaiDesaSprite,
  preloadCabinetSprite,
  preloadFridgeSprite,
  preloadFruitTreeSprite,
  preloadJatiTreeSprite,
  preloadKalabasTreeSprite,
  preloadKbt1Sprite,
  preloadKbt2Sprite,
  preloadLabBuildingSprite,
  preloadPlayerHouseSprite,
  preloadPt3BuildingSprite,
  preloadRumahBlokBaratSprite,
  preloadRumahJoniSprite,
  preloadRumahKosong01Sprite,
  preloadRumahPakWandiSprite,
  preloadSwalayanDesaSprite,
  preloadVendingMachineSprite,
  preloadWellSprite,
} from './utils/spriteLoader';
import {
  BOT_FISH_SCENES,
  BOT_FRUIT_SCENES,
  BOT_ITEM_FORAGE_SCENES,
  BOT_KALABAS_SCENES,
  BotDailyStage,
  canBotCarryWorldObject,
  countBotSeasonalSeeds,
  getBotForagePriorityTier,
  getBotReturnHomeCutoffMinutes,

  hasBotFarmWork,
  isBotFruitTreeObject,
  isBotKalabasObject,
  isBotOtherItemForageObject,
  isBotSellableSlot,

  pickResumeBotWorkStage,
  shouldBotSkipFarming,
} from './utils/botHelpers';

const GAME_MINUTES_PER_REAL_SEC = (DAY_MAX_MINUTES - DAY_START_MINUTES) / REAL_SECONDS_PER_DAY; // 2.0 game mins per real sec
const BATH_CENTER = { x: 5.0, y: 8.45 };

type PendingGoal =
  | { type: 'ZONE'; zone: InteractZone }
  | { type: 'OBJECT'; objectId: string }
  | { type: 'PLOT'; tx: number; ty: number }
  | { type: 'KBT' }
  | { type: 'VENDING' }
  | { type: 'BOT_KBT_TRAVEL'; targetScene: OutdoorSceneId }
  | { type: 'ROBOT'; action: 'ATTACK' | 'TALK' }
  | { type: 'VIDIA' }
  | { type: 'NIDYA' }
  | { type: 'BU_NURWATI' }
  | { type: 'JONI' }
  | { type: 'PAK_WANDI' }
  | { type: 'MAHARANI' }
  | { type: 'RIANA' }
  | { type: 'SENO' }
  | { type: 'WAHYU'; target?: 'NPC' | 'HOUSE' }
  | { type: 'BANG_DWI'; target?: 'NPC' | 'POST' }
  | { type: 'TETEH_TINA' }
  | { type: 'HARTO_RINI'; target?: 'NPC' | 'BALAI' }
  | { type: 'RUMAH_JONI' }
  | { type: 'RUMAH_PAK_WANDI' }
  | { type: 'RUMAH_BLOK_BARAT' }
  | { type: 'RUMAH_KOSONG_01' }
  | { type: 'PT3' }
  | { type: 'ARCADE' }
  | { type: 'FISH'; fishId: string }
  | { type: 'BOT_PC_TRADE'; buySeeds?: boolean }
  | { type: 'BOT_VIDIA_SELL' }
  | { type: 'BOT_SLEEP' };

const SCENE_PORTAL_GRAPH: Record<SceneId, Array<{ to: SceneId; tx: number; ty: number }>> = {
  HOUSE: [{ to: 'FARM', tx: 15, ty: 14 }],
  FARM: [
    { to: 'HOUSE', tx: 5, ty: 5 },
    { to: 'FOREST', tx: 41, ty: 21 },
    { to: 'AREA_1A', tx: 15, ty: 0 },
    { to: 'AREA_3A', tx: 15, ty: 41 },
  ],
  AREA_1A: [
    { to: 'FARM', tx: 15, ty: 41 },
    { to: 'AREA_3A_WEST', tx: 0, ty: 13 },
    { to: 'ORCHARD', tx: 83, ty: 24 },
    { to: 'AREA_1D', tx: 33, ty: 0 },
  ],
  AREA_1D: [
    { to: 'AREA_1A', tx: 33, ty: 41 },
  ],
  AREA_3A: [
    { to: 'FARM', tx: 66, ty: 0 },
  ],
  AREA_3A_WEST: [
    { to: 'AREA_1A', tx: 41, ty: 55 },
    { to: 'PEAK', tx: 21, ty: 83 },
  ],
  FOREST: [
    { to: 'FARM', tx: 0, ty: 21 },
    { to: 'CLIFF', tx: 41, ty: 21 },
  ],
  ORCHARD: [
    { to: 'AREA_1A', tx: 0, ty: 24 },
    { to: 'LAB', tx: 25, ty: 0 },
  ],
  LAB: [{ to: 'ORCHARD', tx: 25, ty: 41 }],
  PEAK: [{ to: 'AREA_3A_WEST', tx: 21, ty: 0 }],
  CLIFF: [
    { to: 'FOREST', tx: 0, ty: 21 },
    { to: 'AREA_3B', tx: 21, ty: 41 },
  ],
  AREA_3B: [{ to: 'CLIFF', tx: 63, ty: 0 }],
  ARCADE_ARENA: [],
};

function getNextPortalHop(from: SceneId, target: SceneId): { to: SceneId; tx: number; ty: number } | null {
  if (from === target) return null;
  const visited = new Set<SceneId>([from]);
  const queue: Array<{ scene: SceneId; firstHop: { to: SceneId; tx: number; ty: number } | null }> = [
    { scene: from, firstHop: null },
  ];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    for (const edge of SCENE_PORTAL_GRAPH[cur.scene] ?? []) {
      if (visited.has(edge.to)) continue;
      visited.add(edge.to);
      const firstHop = cur.firstHop ?? edge;
      if (edge.to === target) return firstHop;
      queue.push({ scene: edge.to, firstHop });
    }
  }
  return null;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function generateDailyOrder(season: Season): DailyOrder {
  const seasonalCrops = Object.values(CROPS).filter((c) => c.season === season);
  const candidates = [
    ...seasonalCrops.map((c) => c.harvestId),
    'jamur_liar',
    'daun_herbal',
    'ikan_wader',
    'ikan_lele',
  ];
  const itemId = candidates[Math.floor(Math.random() * candidates.length)] || 'jamur_liar';
  const def = ITEMS[itemId];
  const basePrice = def?.sellPrice ?? 50;
  const requiredQty = itemId === 'ikan_lele' ? 3 : 4 + Math.floor(Math.random() * 5);
  return {
    itemId,
    itemName: def?.name ?? 'Hasil Panen',
    requiredQty,
    deliveredQty: 0,
    bonusPerUnit: Math.max(15, Math.round(basePrice * 0.6)),
    completed: false,
  };
}

function isRobotHelpingFarm(robot: RobotState): boolean {
  return (
    robot.owned ||
    (robot.rentedCareDaysLeft ?? 0) > 0 ||
    (robot.buildFarmDaysLeft ?? 0) > 0
  );
}

function hasActiveRentedCareToday(robot: RobotState): boolean {
  return (
    !robot.owned &&
    (robot.rentedCareDaysLeft ?? 0) > 0 &&
    !robot.rentedCareStartsTomorrow
  );
}

function hasActiveRentedBuildToday(robot: RobotState): boolean {
  return (
    !robot.owned &&
    (robot.buildFarmDaysLeft ?? 0) > 0 &&
    !robot.buildFarmStartsTomorrow
  );
}

function hasActiveRentedShiftToday(robot: RobotState): boolean {
  return hasActiveRentedCareToday(robot) || hasActiveRentedBuildToday(robot);
}

function hasRobotAutoWater(robot: RobotState): boolean {
  return (
    robot.owned ||
    (hasActiveRentedCareToday(robot) && robot.rentedCareMode === 'WATER')
  );
}

function stripObjectsInExpandedFarmBed(objects: WorldObject[]): WorldObject[] {
  return objects.filter(
    (o) =>
      !(
        o.scene === 'FARM' &&
        o.tx >= EXPANDED_FARM_BED_BOUNDS.tx1 &&
        o.tx <= EXPANDED_FARM_BED_BOUNDS.tx2 &&
        o.ty >= EXPANDED_FARM_BED_BOUNDS.ty1 &&
        o.ty <= EXPANDED_FARM_BED_BOUNDS.ty2
      )
  );
}

function addBagItemPure(
  inventory: InventorySlot[],
  bagLevel: number,
  itemId: string,
  qty: number
): { nextInventory: InventorySlot[]; added: number } {
  const cap = getBagCapacity(bagLevel);
  const next = inventory.map((s) => ({ ...s }));
  const existing = next.find((s) => s.itemId === itemId);
  if (existing) {
    existing.quantity += qty;
    return { nextInventory: next, added: qty };
  }
  if (next.length < cap) {
    next.push({ itemId, quantity: qty });
    return { nextInventory: next, added: qty };
  }
  return { nextInventory: next, added: 0 };
}

function storeSlotsPure(
  slots: (InventorySlot | null)[],
  itemId: string,
  qty: number
): { nextSlots: (InventorySlot | null)[]; stored: number } {
  const next = slots.map((s) => (s ? { ...s } : null));
  const existingIdx = next.findIndex((s) => s?.itemId === itemId);
  if (existingIdx >= 0 && next[existingIdx]) {
    next[existingIdx]!.quantity += qty;
    return { nextSlots: next, stored: qty };
  }
  const emptyIdx = next.findIndex((s) => s === null);
  if (emptyIdx >= 0) {
    next[emptyIdx] = { itemId, quantity: qty };
    return { nextSlots: next, stored: qty };
  }
  return { nextSlots: next, stored: 0 };
}

function autoHarvestFarmPlots(
  plots: Record<string, PlotState>,
  inventory: InventorySlot[],
  bagLevel: number,
  fridgeSlots: (InventorySlot | null)[]
): {
  nextPlots: Record<string, PlotState>;
  nextInventory: InventorySlot[];
  nextFridgeSlots: (InventorySlot | null)[];
  harvestedPlots: number;
  harvestedQty: number;
} {
  let nextInventory = inventory.map((s) => ({ ...s }));
  let nextFridgeSlots = Array.from(
    { length: FRIDGE_TOTAL_SLOTS },
    (_, i) => (fridgeSlots[i] ? { ...fridgeSlots[i]! } : null)
  );
  const nextPlots: Record<string, PlotState> = { ...plots };
  let harvestedPlots = 0;
  let harvestedQty = 0;

  for (const [key, plot] of Object.entries(nextPlots)) {
    if (plot.scene !== 'FARM' || !plot.readyToHarvest || !plot.cropId || plot.wilted) continue;
    const crop = CROPS[plot.cropId];
    if (!crop) continue;
    const yieldQty = plot.fertilized ? 2 : 1;

    const bagRes = addBagItemPure(nextInventory, bagLevel, crop.harvestId, yieldQty);
    let storedTotal = bagRes.added;
    nextInventory = bagRes.nextInventory;

    if (storedTotal < yieldQty && isFridgeFoodItem(crop.harvestId)) {
      const rem = yieldQty - storedTotal;
      const fridgeRes = storeSlotsPure(nextFridgeSlots, crop.harvestId, rem);
      nextFridgeSlots = fridgeRes.nextSlots;
      storedTotal += fridgeRes.stored;
    }

    if (storedTotal <= 0) continue;

    harvestedPlots += 1;
    harvestedQty += storedTotal;
    nextPlots[key] = crop.regrowDays
      ? {
          ...plot,
          readyToHarvest: false,
          growthProgress: Math.max(0, crop.growthDays - crop.regrowDays),
        }
      : {
          ...plot,
          cropId: null,
          growthProgress: 0,
          readyToHarvest: false,
          fertilized: false,
        };
  }

  return {
    nextPlots,
    nextInventory,
    nextFridgeSlots,
    harvestedPlots,
    harvestedQty,
  };
}

function createInitialSaveData(identity?: PlayerFarmIdentity): SaveData {
  const w1 = rollWeatherForSeason('MARENG');
  const w2 = rollWeatherForSeason('MARENG');
  const playerName = normalizeStoredIdentityName(identity?.playerName, DEFAULT_PLAYER_NAME);
  const farmName = normalizeStoredIdentityName(identity?.farmName, DEFAULT_FARM_NAME);
  return {
    version: 1,
    playerName,
    farmName,
    gold: 1000,
    year: 1,
    season: 'MARENG',
    dayInSeason: 1,
    dailyIncome: 0,
    dailyExpenses: 0,
    timeMinutes: DAY_START_MINUTES,
    weather: w1.weather,
    tomorrowWeather: w2.weather,
    rainfallMm: w1.rainfallMm,
    scene: 'FARM',
    playerX: 5.5,
    playerY: 7.0,
    stats: { health: 85, mood: 85, speed: 75 },
    wateringCanCharges: 20,
    upgrades: {
      peakGateOpened: false,
    },
    robot: {
      owned: false,
      defeatedToday: false,
      hp: 250,
      maxHp: 250,
      rentedCareDaysLeft: 0,
      rentedCareMode: null,
      rentedCareStartsTomorrow: false,
      buildFarmDaysLeft: 0,
      buildFarmStartsTomorrow: false,
      expandedFarmBuilt: false,
    },
    hotbarSelected: 0,
    inventory: [
      { itemId: 'tool_hoe', quantity: 1 },
      { itemId: 'tool_watering_can', quantity: 1 },
      { itemId: 'tool_axe', quantity: 1 },
      { itemId: 'tool_scythe', quantity: 1 },
      { itemId: 'bibit_cabai_rawit', quantity: 4 },
      { itemId: 'bibit_bawang_merah', quantity: 4 },
    ],
    plots: {},
    worldObjects: createInitialWorldObjects(),
    dailyOrder: generateDailyOrder('MARENG'),
    xp: 0,
    xpMoneyRemainder: 1000,
    xpKalabasRemainder: 0,
    bagLevel: 1,
    kalabasDropDays: 0,
    kalabasFruitDays: 0,
    wcCountToday: 0,
    bathCountToday: 0,
    fridgeSlots: Array(FRIDGE_TOTAL_SLOTS).fill(null),
    cabinetSlots: Array(CABINET_TOTAL_SLOTS).fill(null),
    pt3Foundation: {
      totalDonatedGold: 0,
      totalDonatedItems: 0,
      contributions: [],
    },
    npcRelationships: Object.fromEntries(CANONICAL_NPC_IDS.map((id) => [id, 1])),
    npcRelationXp: Object.fromEntries(CANONICAL_NPC_IDS.map((id) => [id, 0])),
    npcLastChatDay: {},
    npcLastTopicDay: {},
    npcLastTradeDay: {},
    pakWandiShopPurchases: {},
  };
}

const SAFE_SCENE_SPAWNS: Record<SceneId, [number, number]> = {
  FARM: [5.5, 7.0],
  HOUSE: [15.0, 12.6],
  AREA_1A: [28, 18],
  AREA_1D: [33.0, 27.0],
  AREA_3A: [66.0, 1.5],
  AREA_3B: [63.0, 2.0],
  AREA_3A_WEST: [21.0, 55.0],
  FOREST: [1.5, 21.0],
  ORCHARD: [25, 22],
  LAB: [25, 38.0],
  PEAK: [21.0, 2.0],
  CLIFF: [21.0, 39.5],
  ARCADE_ARENA: [10.0, 21.0],
};

function sanitizeSlot(slot: InventorySlot | null | undefined): InventorySlot | null {
  if (!slot || typeof slot !== 'object') return null;
  if (typeof slot.itemId !== 'string' || !Object.prototype.hasOwnProperty.call(ITEMS, slot.itemId)) {
    return null;
  }
  const qty = typeof slot.quantity === 'number' && Number.isFinite(slot.quantity) ? Math.floor(slot.quantity) : 0;
  if (qty <= 0) return null;
  return { itemId: slot.itemId, quantity: qty };
}

function normalizeSaveData(raw: Partial<SaveData>): SaveData {
  const base = createInitialSaveData();
  const fridgeSlots = Array.from(
    { length: FRIDGE_TOTAL_SLOTS },
    (_, i) => sanitizeSlot(raw.fridgeSlots?.[i])
  );
  const cabinetSlots = Array.from(
    { length: CABINET_TOTAL_SLOTS },
    (_, i) => sanitizeSlot(raw.cabinetSlots?.[i])
  );

  const filteredObjects = Array.isArray(raw.worldObjects) && raw.worldObjects.length > 0
    ? raw.worldObjects.filter(
        (o) =>
          o &&
          typeof o === 'object' &&
          typeof o.scene === 'string' &&
          Object.prototype.hasOwnProperty.call(SCENE_MAPS, o.scene) &&
          typeof o.tx === 'number' &&
          Number.isFinite(o.tx) &&
          typeof o.ty === 'number' &&
          Number.isFinite(o.ty)
      )
    : base.worldObjects;
  let worldObjects = filteredObjects.some((o) => o.scene === 'AREA_1A')
    ? filteredObjects
    : [...filteredObjects, ...createArea1AObjects()];
  if (!worldObjects.some((o) => o.scene === 'AREA_3A')) {
    worldObjects = [...worldObjects, ...createArea3AObjects()];
  } else {
    const area3AMap = SCENE_MAPS.AREA_3A;
    worldObjects = worldObjects.filter((o) => {
      if (o.scene !== 'AREA_3A') return true;
      if (o.kind === 'TREE' || o.kind === 'FRUIT_TREE' || o.kind === 'WEED') return false;
      const t = area3AMap.tiles[o.ty]?.[o.tx];
      return Boolean(t && t !== 'TAMBAK_POND' && t !== 'OCEAN_WATER' && t !== 'FENCE');
    });
  }
  const expandedFarmBuilt = Boolean(raw.robot?.expandedFarmBuilt);
  const normalizedSoldAssets = getNormalizedSoldAssets(raw.soldAssets, expandedFarmBuilt);
  syncFarmAssets(expandedFarmBuilt, normalizedSoldAssets);

  const farmMap = SCENE_MAPS.FARM;
  worldObjects = worldObjects.filter((o) => {
    if (o.scene !== 'FARM') return true;
    const t = farmMap.tiles[o.ty]?.[o.tx];
    return Boolean(t && t !== 'FENCE' && t !== 'PEAK_CLIFF' && t !== 'WATER' && t !== 'SIGN' && t !== 'FARM_ZONE');
  });
  if (expandedFarmBuilt) {
    worldObjects = stripObjectsInExpandedFarmBed(worldObjects);
  }
  if (!worldObjects.some((o) => o.scene === 'AREA_1D' && o.kind === 'FRUIT_TREE')) {
    const newArea1DTrees = randomizeHalfKalabasFruiting(
      createArea1DObjects().filter((o) => o.kind === 'FRUIT_TREE')
    );
    worldObjects = [...worldObjects, ...newArea1DTrees];
  }
  if (!worldObjects.some((o) => o.scene === 'AREA_3A_WEST')) {
    worldObjects = [...worldObjects, ...createArea3AWestObjects()];
  }
  worldObjects = worldObjects.filter((o) => o.scene !== 'AREA_3B');

  const rawLayoutVersion = (raw as { treeLayoutVersion?: number }).treeLayoutVersion;
  if ((rawLayoutVersion ?? 0) < 28) {
    worldObjects = [
      ...worldObjects.filter((o) => o.scene !== 'AREA_3A_WEST'),
      ...createArea3AWestObjects(9000),
    ];
  }
  if ((rawLayoutVersion ?? 0) < 26) {
    worldObjects = [
      ...worldObjects.filter((o) => o.scene !== 'AREA_3A'),
      ...createArea3AObjects(8000),
    ];
  }
  if ((rawLayoutVersion ?? 0) < 27) {
    const hasSideTree = worldObjects.some(
      (o) => o.scene === 'AREA_1A' && o.kind === 'TREE' && o.tx === 47 && o.ty === 20
    );
    worldObjects = worldObjects
      .map((o) => {
        if (o.scene === 'AREA_1A' && o.kind === 'TREE' && o.tx === 40 && o.ty === 23) {
          return hasSideTree ? null : { ...o, tx: 47, ty: 20 };
        }
        return o;
      })
      .filter((o): o is WorldObject => o !== null);
  }
  const needsTreeDensityUpgrade =
    rawLayoutVersion !== TREE_LAYOUT_VERSION ||
    worldObjects.filter(
      (o) => o.scene === 'AREA_1D' && o.kind === 'FRUIT_TREE' && o.itemId === 'buah_kalabas'
    ).length < 32 ||
    worldObjects.filter(
      (o) => o.scene === 'ORCHARD' && o.kind === 'FRUIT_TREE' && o.itemId === 'buah_kalabas'
    ).length < 32 ||
    worldObjects.filter(
      (o) => o.scene === 'LAB' && o.kind === 'FRUIT_TREE' && o.itemId === 'buah_kalabas'
    ).length < 66 ||
    worldObjects.filter(
      (o) => o.scene === 'FOREST' && (o.kind === 'TREE' || o.kind === 'FRUIT_TREE')
    ).length < 162;
  if (needsTreeDensityUpgrade) {
    worldObjects = upgradeWorldObjectsToLatestTreeLayout(worldObjects);
  }
  worldObjects = stripObjectsInRumahJoni(worldObjects);
  worldObjects = stripObjectsInRumahPakWandi(worldObjects);
  worldObjects = stripObjectsInPakWahyuArea0Plot(worldObjects);
  worldObjects = stripObjectsInRumahBlokBarat(worldObjects);
  worldObjects = stripObjectsInRumahKosong01(worldObjects);

  const rawScene: SceneId =
    typeof raw.scene === 'string' && Object.prototype.hasOwnProperty.call(SCENE_MAPS, raw.scene)
      ? (raw.scene as SceneId)
      : base.scene;
  const scene: SceneId =
    rawScene === 'ARCADE_ARENA' ? 'AREA_1A' : rawScene;
  const season =
    typeof raw.season === 'string' && Object.prototype.hasOwnProperty.call(SEASONS, raw.season)
      ? raw.season
      : base.season;
  const weather =
    typeof raw.weather === 'string' && Object.prototype.hasOwnProperty.call(WEATHER_LABELS, raw.weather)
      ? raw.weather
      : base.weather;
  const tomorrowWeather =
    typeof raw.tomorrowWeather === 'string' && Object.prototype.hasOwnProperty.call(WEATHER_LABELS, raw.tomorrowWeather)
      ? raw.tomorrowWeather
      : base.tomorrowWeather;

  const upgrades: UpgradesState = {
    peakGateOpened: Boolean(raw.upgrades?.peakGateOpened),
  };

  let playerX = typeof raw.playerX === 'number' && Number.isFinite(raw.playerX) ? raw.playerX : base.playerX;
  let playerY = typeof raw.playerY === 'number' && Number.isFinite(raw.playerY) ? raw.playerY : base.playerY;
  if (rawScene === 'ARCADE_ARENA') {
    playerX = ARCADE_BUILDING_LAYOUT.talkPos.x;
    playerY = ARCADE_BUILDING_LAYOUT.talkPos.y;
  }
  const sceneMap = SCENE_MAPS[scene];
  const tx = Math.floor(playerX);
  const ty = Math.floor(playerY);
  const standingTile = sceneMap.tiles[ty]?.[tx];
  const invalidTile =
    !Number.isFinite(playerX) ||
    !Number.isFinite(playerY) ||
    tx < 0 ||
    ty < 0 ||
    tx >= sceneMap.width ||
    ty >= sceneMap.height ||
    !standingTile ||
    isTileSolid(standingTile) ||
    isKbtSolidTile(scene, tx, ty) ||
    isVendingSolidTile(scene, tx, ty) ||
    isTernakSenoKandangTile(scene, tx, ty) ||
    worldObjects.some(
      (o) =>
        o.scene === scene &&
        o.tx === tx &&
        o.ty === ty &&
        (o.kind === 'TREE' || o.kind === 'FRUIT_TREE' || o.kind === 'ROCK')
    );

  if (invalidTile) {
    [playerX, playerY] = SAFE_SCENE_SPAWNS[scene];
  }

  const rawOrder = raw.dailyOrder;
  const fallbackOrder = base.dailyOrder ?? generateDailyOrder(season);
  const syncedDailyOrder: DailyOrder | null =
    rawOrder === null
      ? null
      : rawOrder &&
        typeof rawOrder === 'object' &&
        typeof rawOrder.itemId === 'string' &&
        Object.prototype.hasOwnProperty.call(ITEMS, rawOrder.itemId)
      ? {
          itemId: rawOrder.itemId,
          itemName: ITEMS[rawOrder.itemId].name,
          requiredQty:
            typeof rawOrder.requiredQty === 'number' && Number.isFinite(rawOrder.requiredQty)
              ? Math.max(1, Math.floor(rawOrder.requiredQty))
              : fallbackOrder.requiredQty,
          deliveredQty:
            typeof rawOrder.deliveredQty === 'number' && Number.isFinite(rawOrder.deliveredQty)
              ? Math.max(0, Math.floor(rawOrder.deliveredQty))
              : 0,
          bonusPerUnit:
            typeof rawOrder.bonusPerUnit === 'number' && Number.isFinite(rawOrder.bonusPerUnit)
              ? Math.max(0, Math.floor(rawOrder.bonusPerUnit))
              : fallbackOrder.bonusPerUnit,
          completed: Boolean(rawOrder.completed),
        }
      : base.dailyOrder;

  const xp = typeof raw.xp === 'number' && Number.isFinite(raw.xp) ? Math.max(0, Math.floor(raw.xp)) : 0;
  const gold = typeof raw.gold === 'number' && Number.isFinite(raw.gold) ? Math.max(0, Math.floor(raw.gold)) : base.gold;
  const rawStats = { ...base.stats, ...(raw.stats ?? {}) };
  const maxMigratedStat = getMaxPlayerStat(getPlayerLevel(xp));
  const safeHealth = Number.isFinite(rawStats.health) ? rawStats.health : base.stats.health;
  const safeMood = Number.isFinite(rawStats.mood) ? rawStats.mood : base.stats.mood;
  const safeSpeed = Number.isFinite(rawStats.speed) ? rawStats.speed : base.stats.speed;
  const normalizedStats = {
    health: Math.max(5, Math.min(maxMigratedStat, roundUpToFive(safeHealth))),
    mood: Math.max(5, Math.min(maxMigratedStat, roundUpToFive(safeMood))),
    speed: Math.max(5, Math.min(maxMigratedStat, roundUpToFive(safeSpeed))),
  };

  const normalizedPlots: SaveData['plots'] = {};
  const farmTiles = SCENE_MAPS.FARM.tiles;
  const orchardTiles = SCENE_MAPS.ORCHARD.tiles;
  for (const [k, p] of Object.entries(raw.plots ?? {})) {
    if (
      !p ||
      typeof p !== 'object' ||
      typeof p.tx !== 'number' ||
      !Number.isFinite(p.tx) ||
      typeof p.ty !== 'number' ||
      !Number.isFinite(p.ty) ||
      typeof p.scene !== 'string' ||
      !Object.prototype.hasOwnProperty.call(SCENE_MAPS, p.scene)
    ) {
      continue;
    }
    let finalTx = Math.floor(p.tx);
    let finalTy = Math.floor(p.ty);
    if (p.scene === 'FARM') {
      if (
        farmTiles[finalTy]?.[finalTx] !== 'FARM_ZONE' &&
        normalizedSoldAssets.northSoldCount === 0 &&
        normalizedSoldAssets.centralSoldCount === 0
      ) {
        finalTy = p.ty === 12 ? 19 : p.ty >= 13 && p.ty <= 15 ? p.ty + 3 : finalTy;
      }
      if (farmTiles[finalTy]?.[finalTx] !== 'FARM_ZONE') continue;
    } else if (p.scene === 'ORCHARD') {
      if (orchardTiles[finalTy]?.[finalTx] !== 'VOLCANIC_ZONE') {
        const shiftedX = finalTx + 8;
        const shiftedY = finalTy + 7;
        if (orchardTiles[shiftedY]?.[shiftedX] === 'VOLCANIC_ZONE') {
          finalTx = shiftedX;
          finalTy = shiftedY;
        } else {
          finalTy =
            p.ty >= 3 && p.ty <= 4
              ? p.ty + 9
              : p.ty >= 14 && p.ty <= 17
              ? p.ty + 14
              : finalTy;
          if (finalTx >= 16 && finalTx <= 23) {
            finalTx += 12;
          } else {
            finalTx += 8;
          }
        }
      }
      if (orchardTiles[finalTy]?.[finalTx] !== 'VOLCANIC_ZONE') continue;
    }
    const validCropId: string | null =
      typeof p.cropId === 'string' && Object.prototype.hasOwnProperty.call(CROPS, p.cropId)
        ? p.cropId
        : null;
    const canonicalKey = `${p.scene}:${finalTx}:${finalTy}`;
    if (!normalizedPlots[canonicalKey] || k === canonicalKey) {
      normalizedPlots[canonicalKey] = {
        ...p,
        cropId: validCropId,
        key: canonicalKey,
        tx: finalTx,
        ty: finalTy,
      };
    }
  }

  const sanitizedInventory = Array.isArray(raw.inventory)
    ? raw.inventory.map((s) => sanitizeSlot(s)).filter((s): s is InventorySlot => s !== null)
    : [];

  const bagLevel =
    typeof raw.bagLevel === 'number' && Number.isFinite(raw.bagLevel)
      ? Math.max(1, Math.min(MAX_PLAYER_LEVEL, Math.floor(raw.bagLevel)))
      : 1;
  const safeMaxHp =
    typeof raw.robot?.maxHp === 'number' && Number.isFinite(raw.robot.maxHp) && raw.robot.maxHp > 0
      ? Math.floor(raw.robot.maxHp)
      : base.robot.maxHp;
  const safeHp =
    typeof raw.robot?.hp === 'number' && Number.isFinite(raw.robot.hp)
      ? Math.max(0, Math.min(safeMaxHp, Math.floor(raw.robot.hp)))
      : safeMaxHp;

  const rentedCareDaysLeft =
    typeof raw.robot?.rentedCareDaysLeft === 'number' && Number.isFinite(raw.robot.rentedCareDaysLeft)
      ? Math.max(0, Math.floor(raw.robot.rentedCareDaysLeft))
      : 0;
  const rentedCareMode: RobotCareMode | null =
    rentedCareDaysLeft > 0 &&
    (raw.robot?.rentedCareMode === 'WATER' || raw.robot?.rentedCareMode === 'HARVEST')
      ? raw.robot.rentedCareMode
      : null;
  const rentedCareStartsTomorrow =
    rentedCareDaysLeft > 0 && Boolean(raw.robot?.rentedCareStartsTomorrow);
  const buildFarmDaysLeft =
    !expandedFarmBuilt &&
    typeof raw.robot?.buildFarmDaysLeft === 'number' &&
    Number.isFinite(raw.robot.buildFarmDaysLeft)
      ? Math.max(0, Math.floor(raw.robot.buildFarmDaysLeft))
      : 0;
  const buildFarmStartsTomorrow =
    buildFarmDaysLeft > 0 && Boolean(raw.robot?.buildFarmStartsTomorrow);

  return {
    ...base,
    ...raw,
    playerName: normalizeStoredIdentityName(raw.playerName, DEFAULT_PLAYER_NAME),
    farmName: normalizeStoredIdentityName(raw.farmName, DEFAULT_FARM_NAME),
    scene,
    season,
    weather,
    tomorrowWeather,
    gold,
    year:
      typeof raw.year === 'number' && Number.isFinite(raw.year)
        ? Math.max(1, Math.floor(raw.year))
        : base.year,
    dayInSeason:
      typeof raw.dayInSeason === 'number' && Number.isFinite(raw.dayInSeason)
        ? Math.max(1, Math.min(DAYS_PER_SEASON, Math.floor(raw.dayInSeason)))
        : base.dayInSeason,
    timeMinutes:
      typeof raw.timeMinutes === 'number' && Number.isFinite(raw.timeMinutes)
        ? clamp(raw.timeMinutes, DAY_START_MINUTES, DAY_MAX_MINUTES)
        : base.timeMinutes,
    rainfallMm:
      typeof raw.rainfallMm === 'number' && Number.isFinite(raw.rainfallMm)
        ? Math.max(0, Math.floor(raw.rainfallMm))
        : base.rainfallMm,
    wateringCanCharges:
      typeof raw.wateringCanCharges === 'number' && Number.isFinite(raw.wateringCanCharges)
        ? clamp(Math.floor(raw.wateringCanCharges), 0, 20)
        : base.wateringCanCharges,
    playerX,
    playerY,
    dailyOrder: syncedDailyOrder,
    stats: normalizedStats,
    upgrades,
    robot: {
      ...base.robot,
      ...(raw.robot ?? {}),
      hp: safeHp,
      maxHp: safeMaxHp,
      rentedCareDaysLeft,
      rentedCareMode,
      rentedCareStartsTomorrow,
      buildFarmDaysLeft,
      buildFarmStartsTomorrow,
      expandedFarmBuilt,
    },
    inventory: sanitizedInventory.length > 0 ? sanitizedInventory : base.inventory,
    plots: normalizedPlots,
    worldObjects,
    fridgeSlots,
    cabinetSlots,
    bagLevel,
    xp,
    xpMoneyRemainder:
      typeof raw.xpMoneyRemainder === 'number' && Number.isFinite(raw.xpMoneyRemainder)
        ? Math.max(0, raw.xpMoneyRemainder)
        : gold % 10_000,
    xpKalabasRemainder:
      typeof raw.xpKalabasRemainder === 'number' && Number.isFinite(raw.xpKalabasRemainder)
        ? Math.max(0, raw.xpKalabasRemainder)
        : 0,
    kalabasDropDays:
      typeof raw.kalabasDropDays === 'number' && Number.isFinite(raw.kalabasDropDays)
        ? Math.max(0, Math.floor(raw.kalabasDropDays))
        : 0,
    kalabasFruitDays:
      typeof raw.kalabasFruitDays === 'number' && Number.isFinite(raw.kalabasFruitDays)
        ? Math.max(0, Math.floor(raw.kalabasFruitDays))
        : 0,
    wcCountToday:
      typeof raw.wcCountToday === 'number' && Number.isFinite(raw.wcCountToday)
        ? Math.max(0, Math.floor(raw.wcCountToday))
        : 0,
    bathCountToday:
      typeof raw.bathCountToday === 'number' && Number.isFinite(raw.bathCountToday)
        ? Math.max(0, Math.floor(raw.bathCountToday))
        : 0,
    pt3Foundation: (() => {
      const rawPt3 = raw.pt3Foundation;
      if (!rawPt3 || typeof rawPt3 !== 'object') {
        return { totalDonatedGold: 0, totalDonatedItems: 0, contributions: [] };
      }
      const rawContribs = Array.isArray(rawPt3.contributions) ? rawPt3.contributions : [];
      const contributions: Pt3ContributionEntry[] = rawContribs
        .filter(
          (c): c is Pt3ContributionEntry =>
            Boolean(c && typeof c === 'object' && typeof c.id === 'string' && typeof c.contributorName === 'string')
        )
        .slice(0, 30)
        .map((c) => ({
          id: c.id,
          contributorName: c.contributorName,
          sector: c.sector === 'Ternak' || c.sector === 'Tambak' ? c.sector : 'Tani',
          detail: typeof c.detail === 'string' ? c.detail : 'Kontribusi swadaya warga',
          dateLabel: typeof c.dateLabel === 'string' ? c.dateLabel : 'Catatan Desa',
          goldAmount: typeof c.goldAmount === 'number' && Number.isFinite(c.goldAmount) ? Math.max(0, Math.floor(c.goldAmount)) : 0,
          itemQty: typeof c.itemQty === 'number' && Number.isFinite(c.itemQty) ? Math.max(0, Math.floor(c.itemQty)) : 0,
          isPlayer: Boolean(c.isPlayer),
        }));
      return {
        totalDonatedGold:
          typeof rawPt3.totalDonatedGold === 'number' && Number.isFinite(rawPt3.totalDonatedGold)
            ? Math.max(0, Math.floor(rawPt3.totalDonatedGold))
            : 0,
        totalDonatedItems:
          typeof rawPt3.totalDonatedItems === 'number' && Number.isFinite(rawPt3.totalDonatedItems)
            ? Math.max(0, Math.floor(rawPt3.totalDonatedItems))
            : 0,
        contributions,
        lastHeartDayKey: typeof rawPt3.lastHeartDayKey === 'string' ? rawPt3.lastHeartDayKey : undefined,
      };
    })(),
    soldAssets: normalizedSoldAssets,
    dailyIncome: typeof raw.dailyIncome === 'number' && Number.isFinite(raw.dailyIncome) ? Math.max(0, Math.floor(raw.dailyIncome)) : 0,
    dailyExpenses: typeof raw.dailyExpenses === 'number' && Number.isFinite(raw.dailyExpenses) ? Math.max(0, Math.floor(raw.dailyExpenses)) : 0,
    ...(() => {
      const legacyLookup = (
        map: Record<string, unknown> | undefined,
        canonicalId: string
      ): unknown => {
        if (!map || typeof map !== 'object') return undefined;
        if (map[canonicalId] !== undefined) return map[canonicalId];
        if (canonicalId === 'pak_seno' && map['seno'] !== undefined) return map['seno'];
        if (canonicalId === 'pak_wahyu' && map['wahyu'] !== undefined) return map['wahyu'];
        if ((canonicalId === 'pak_harto' || canonicalId === 'bu_rini') && map['harto_rini'] !== undefined) {
          return map['harto_rini'];
        }
        return undefined;
      };

      const npcRelationXp: Record<string, number> = {};
      const npcRelationships: Record<string, number> = {};
      for (const id of CANONICAL_NPC_IDS) {
        const rawXp = legacyLookup(raw.npcRelationXp as Record<string, unknown> | undefined, id);
        const rawLevel = legacyLookup(raw.npcRelationships as Record<string, unknown> | undefined, id);
        let safeXp = 0;
        if (typeof rawXp === 'number' && Number.isFinite(rawXp)) {
          safeXp = Math.max(0, Math.min(MAX_RELATION_XP, Math.floor(rawXp)));
        } else if (typeof rawLevel === 'number' && Number.isFinite(rawLevel)) {
          safeXp = getRelationMinXpForLevel(rawLevel);
        }
        npcRelationXp[id] = safeXp;
        npcRelationships[id] = getRelationLevelFromXp(safeXp);
      }

      const sanitizeDayMap = (rawMap: Record<string, unknown> | undefined): Record<string, string> => {
        const out: Record<string, string> = {};
        if (!rawMap || typeof rawMap !== 'object') return out;
        for (const id of CANONICAL_NPC_IDS) {
          const val = legacyLookup(rawMap, id);
          if (typeof val === 'string' && val.length > 0) {
            out[id] = val;
          }
        }
        return out;
      };

      return {
        npcRelationships,
        npcRelationXp,
        npcLastChatDay: sanitizeDayMap(raw.npcLastChatDay as Record<string, unknown> | undefined),
        npcLastTopicDay: sanitizeDayMap(raw.npcLastTopicDay as Record<string, unknown> | undefined),
        npcLastTradeDay: sanitizeDayMap(raw.npcLastTradeDay as Record<string, unknown> | undefined),
      };
    })(),
    pakWandiShopPurchases: (() => {
      const out: Record<string, number> = {};
      if (raw.pakWandiShopPurchases && typeof raw.pakWandiShopPurchases === 'object') {
        for (const [k, v] of Object.entries(raw.pakWandiShopPurchases)) {
          if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
            out[k] = Math.floor(v);
          }
        }
      }
      return out;
    })(),
  };
}

function loadSaveFromSlot(slotId: SaveSlotId): SaveData | null {
  const raw = readRawSaveSlot(slotId);
  if (!raw) return null;
  return normalizeSaveData(raw);
}

function createRiverFishForScene(scene: SceneId): RiverFish[] {
  if (scene === 'FOREST') {
    const spots: Array<{ kind: RiverFish['kind']; x: number; y: number; vx: number; vy: number }> = [
      { kind: 'ikan_wader', x: 22.5, y: 4.0, vx: 0.45, vy: 0.65 },
      { kind: 'ikan_wader', x: 18.5, y: 30.0, vx: -0.75, vy: 0.15 },
      { kind: 'ikan_lele', x: 29.0, y: 18.5, vx: -0.25, vy: 0.72 },
      { kind: 'ikan_lele', x: 5.5, y: 30.0, vx: -0.8, vy: 0.12 },
      { kind: 'ikan_tomang', x: 25.5, y: 27.5, vx: -0.7, vy: 0.18 },
    ];
    return spots.map((s, i) => ({
      id: `fish_${scene}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      kind: s.kind,
      x: s.x,
      y: s.y,
      vx: s.vx,
      vy: s.vy,
    }));
  }
  if (scene === 'AREA_1A') {
    const spots: Array<{ kind: RiverFish['kind']; x: number; y: number; vx: number; vy: number }> = [
      { kind: 'ikan_wader', x: 24.5, y: 3.8, vx: -0.72, vy: 0.14 },
      { kind: 'ikan_lele', x: 52.5, y: 3.8, vx: -0.68, vy: -0.10 },
      { kind: 'ikan_wader', x: 64.2, y: 17.0, vx: 0.14, vy: 0.74 },
      { kind: 'ikan_tomang', x: 64.5, y: 31.5, vx: -0.12, vy: 0.66 },
    ];
    return spots.map((s, i) => ({
      id: `fish_${scene}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      kind: s.kind,
      x: s.x,
      y: s.y,
      vx: s.vx,
      vy: s.vy,
    }));
  }
  if (scene === 'AREA_1D') {
    // 10 river fish swimming along Area 1B's curved river from Lab waterfall (ty: 14..16) to Area 4B (ty: 21..23)
    const kinds: RiverFish['kind'][] = [
      'ikan_wader', 'ikan_lele', 'ikan_wader', 'ikan_tomang', 'ikan_lele',
      'ikan_wader', 'ikan_lele', 'ikan_tomang', 'ikan_wader', 'ikan_lele',
    ];
    const spots = [5, 13, 21, 29, 37, 45, 53, 61, 69, 77].map((tx, idx) => {
      let centerY: number;
      if (tx >= 76) {
        centerY = 15;
      } else if (tx >= 26) {
        centerY = Math.round(15 + Math.sin((tx - 26) * 0.19) * 1.1);
      } else if (tx >= 7) {
        const t = (26 - tx) / 20;
        centerY = Math.round(15 + 7 * 0.5 * (1 - Math.cos(Math.PI * t)));
      } else {
        centerY = 22;
      }
      return {
        kind: kinds[idx],
        x: tx + 0.5,
        y: centerY + 0.5,
        vx: idx % 2 === 0 ? 0.68 : -0.64,
        vy: idx % 3 === 0 ? -0.12 : 0.14,
      };
    });
    return spots.map((s, i) => ({
      id: `fish_${scene}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      kind: s.kind,
      x: s.x,
      y: s.y,
      vx: s.vx,
      vy: s.vy,
    }));
  }
  return [];
}

const NIGHT_PATROL_START_MINUTES = 21 * 60; // 21:00
const ROBOT_WORK_START_MINUTES = 6 * 60; // 06:00
const ROBOT_WORK_END_MINUTES = 18 * 60; // 18:00
const ROBOT_CARE_SPEED_TILES = getPlayerMoveSpeedTiles(getMaxPlayerStat(7), getLevelMinXp(7));

type RobotPatrolMode =
  | 'LAB_GUARD'
  | 'FORAGING_KALABAS'
  | 'MARCHING_TO_FARM'
  | 'STEALING_CROPS'
  | 'RETURNING_TO_LAB'
  | 'RENTED_REST_LAB'
  | 'RENTED_TO_FARM'
  | 'RENTED_WORKING_FARM'
  | 'RENTED_TO_LAB';

interface RobotRuntimeState {
  scene: SceneId;
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  mode: RobotPatrolMode;
  path: Waypoint[];
  pathScene: SceneId | null;
  targetKey: string | null;
  repathTimer: number;
  stolenReadyCount: number;
  stolenGrowingCount: number;
  foragedCount: number;
  actionCooldown: number;
  raidDoneTonight: boolean;
  blockedTimer?: number;
  repathCooldown?: number;
}

function createInitialRobotRuntime(): RobotRuntimeState {
  return {
    scene: 'LAB',
    x: ROBOT_LAB_POS.x,
    y: ROBOT_LAB_POS.y,
    facingDir: 'DOWN',
    isMoving: false,
    walkCycle: 0,
    mode: 'LAB_GUARD',
    path: [],
    pathScene: null,
    targetKey: null,
    repathTimer: 0,
    stolenReadyCount: 0,
    stolenGrowingCount: 0,
    foragedCount: 0,
    actionCooldown: 0,
    raidDoneTonight: false,
    blockedTimer: 0,
    repathCooldown: 0,
  };
}

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('DEV_SPLASH');
  const [activeSlot, setActiveSlotState] = useState<SaveSlotId>(() => {
    migrateLegacySaveToSlot1();
    return getActiveSaveSlot();
  });
  const activeSlotRef = useRef<SaveSlotId>(activeSlot);
  activeSlotRef.current = activeSlot;
  const { user, login, syncVersion, restoreSlotFromCloud, updateCloudSlotState } = useAuth();
  const [saveSlots, setSaveSlots] = useState<SaveSlotSummary[]>(() => getSaveSlotSummaries());
  const [game, setGame] = useState<SaveData>(() => createInitialSaveData());
  const [daySummary, setDaySummary] = useState<DaySummaryData | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [volume, setVolume] = useState<number>(() => soundEngine.getVolume());
  const [musicVolume, setMusicVolume] = useState<number>(() => soundEngine.getMusicVolume());
  const [musicTrack, setMusicTrack] = useState<MusicTrackId>(() => soundEngine.getMusicTrack());
  const [isBathing, setIsBathing] = useState<boolean>(false);
  const [timeSpeed, setTimeSpeed] = useState<TimeSpeed>(1);
  const [autoPlay, setAutoPlay] = useState<boolean>(false);
  const [hudHidden, setHudHidden] = useState<boolean>(false);
  const [encyclopediaInitialId, setEncyclopediaInitialId] = useState<string>('player');
  const [activeNpcTalk, setActiveNpcTalk] = useState<NpcTalkId | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => {
    return typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false;
  });

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  }, []);

  const [arcadeSelectedStake, setArcadeSelectedStake] = useState<ArcadeStakeTier>(1000);
  const [arcadeSelectedPartner, setArcadeSelectedPartner] =
    useState<ArcadePartnerId>('robot_tanah');
  const [arcadeSelectedWeapon, setArcadeSelectedWeapon] =
    useState<ArcadeWeaponId>('buah_kalabas');
  const [arcadeLobbyStatus, setArcadeLobbyStatus] =
    useState<ArcadeLobbyStatusPayload | null>(null);
  const [arcadeError, setArcadeError] = useState<string | null>(null);
  const [arcadeProfileStats, setArcadeProfileStats] =
    useState<ArcadeProfileSummary | null>(null);
  const [arcadeMatchSnapshot, setArcadeMatchSnapshot] =
    useState<ArcadeMatchSnapshot | null>(null);
  const [arcadeResult, setArcadeResult] =
    useState<ArcadeMatchFinishedPayload | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pendingSceneRef = useRef<SceneId | null>(null);
  const gameRef = useRef<SaveData>(game);
  const prevRenderedGameRef = useRef<SaveData>(game);
  const forceGameRefSyncRef = useRef<boolean>(false);
  if (pendingSceneRef.current !== null && game.scene === pendingSceneRef.current) {
    pendingSceneRef.current = null;
  }
  if (game !== prevRenderedGameRef.current) {
    const prevRendered = prevRenderedGameRef.current;
    prevRenderedGameRef.current = game;
    if (pendingSceneRef.current === null) {
      const isFullStateJump =
        forceGameRefSyncRef.current ||
        gameRef.current.scene !== game.scene ||
        game.dayInSeason !== prevRendered.dayInSeason ||
        game.season !== prevRendered.season ||
        game.year !== prevRendered.year;
      forceGameRefSyncRef.current = false;
      if (isFullStateJump) {
        gameRef.current = game;
      } else {
        const live = gameRef.current;
        gameRef.current = {
          ...game,
          playerX: live.scene === game.scene ? live.playerX : game.playerX,
          playerY: live.scene === game.scene ? live.playerY : game.playerY,
          timeMinutes: Math.max(game.timeMinutes, live.timeMinutes),
        };
      }
    } else {
      forceGameRefSyncRef.current = false;
    }
  }
  const phaseRef = useRef<GamePhase>(phase);
  phaseRef.current = phase;
  const zoomRef = useRef<number>(zoom);
  zoomRef.current = zoom;
  const isBathingRef = useRef<boolean>(isBathing);
  isBathingRef.current = isBathing;
  const preBathPosRef = useRef<{ x: number; y: number } | null>(null);
  const timeSpeedRef = useRef<TimeSpeed>(timeSpeed);
  timeSpeedRef.current = timeSpeed;
  const autoPlayRef = useRef<boolean>(autoPlay);
  autoPlayRef.current = autoPlay;
  const localSaveTimerRef = useRef<number | null>(null);

  // Real-time simulation refs (avoid re-rendering React on every animation frame)
  const keysRef = useRef<Set<string>>(new Set());
  const pathRef = useRef<Waypoint[]>([]);
  const moveTargetRef = useRef<{ x: number; y: number } | null>(null);
  const pendingGoalRef = useRef<PendingGoal | null>(null);
  const playerBlockedTimerRef = useRef<number>(0);
  const pointerDownRef = useRef<boolean>(false);
  const hoveredTileRef = useRef<{ tx: number; ty: number } | null>(null);
  const facingDirRef = useRef<FacingDir>('DOWN');
  const isMovingRef = useRef<boolean>(false);
  const walkCycleRef = useRef<number>(0);
  const actionKindRef = useRef<PlayerActionKind>('NONE');
  const actionTimerRef = useRef<number>(0);
  const actionDurationRef = useRef<number>(0.32);
  const consumingItemIdRef = useRef<string>('');
  const consumeParticleTimerRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);
  const tileEffectsRef = useRef<TileEffect[]>([]);
  const projectilesRef = useRef<CombatProjectile[]>([]);
  const riverFishRef = useRef<RiverFish[]>([]);
  const cameraRef = useRef<{ x: number; y: number }>({
    x: game.playerX * TILE_SIZE,
    y: game.playerY * TILE_SIZE,
  });
  const shakeRef = useRef<number>(0);
  const elapsedRef = useRef<number>(0);
  const robotHitFlashRef = useRef<number>(0);
  const robotAttackAnimRef = useRef<number>(0);
  const robotAttackCooldownRef = useRef<number>(1.6);
  const robotAutoAttackCooldownRef = useRef<number>(0);
  const robotInCombatRef = useRef<boolean>(false);
  const robotRuntimeRef = useRef<RobotRuntimeState>(createInitialRobotRuntime());
  const vidiaRuntimeRef = useRef<VidiaRuntimeState>(createInitialVidiaRuntime());
  const nidyaRuntimeRef = useRef<NidyaRuntimeState>(createInitialNidyaRuntime());
  const buNurwatiRuntimeRef = useRef<BuNurwatiRuntimeState>(createInitialBuNurwatiRuntime());
  const joniRuntimeRef = useRef<JoniRuntimeState>(createInitialJoniRuntime());
  const pakWandiRuntimeRef = useRef<PakWandiRuntimeState>(createInitialPakWandiRuntime());
  const maharaniRuntimeRef = useRef<MaharaniRuntimeState>(createInitialMaharaniRuntime());
  const rianaRuntimeRef = useRef<RianaRuntimeState>(createInitialRianaRuntime());
  const wahyuRuntimeRef = useRef<WahyuRuntimeState>(createInitialWahyuRuntime());
  const bangDwiRuntimeRef = useRef<BangDwiRuntimeState>(createInitialBangDwiRuntime());
  const tetehTinaRuntimeRef = useRef<TetehTinaRuntimeState>(createInitialTetehTinaRuntime());
  const hartoRiniRuntimeRef = useRef<HartoRiniRuntimeState>(createInitialHartoRiniRuntime());
  const pakSenoRuntimeRef = useRef<SenoRuntimeState>(createInitialSenoRuntime());
  const senoAnimalsRef = useRef<LivestockAnimal[]>(createInitialSenoAnimals());
  const robotWateredTodayRef = useRef<number>(0);
  const robotHarvestedTodayRef = useRef<number>(0);
  const lastSavedMinuteRef = useRef<number>(DAY_START_MINUTES);
  const toastTimerRef = useRef<number | null>(null);
  const rainPenaltyAccumRef = useRef<number>(0);
  const fishTenMinAccumRef = useRef<number>(0);
  const fishTwentyMinAccumRef = useRef<number>(0);
  const sleepTriggeredRef = useRef<boolean>(false);
  const botDecisionCooldownRef = useRef<number>(0);
  const botLastCheckPosRef = useRef<{ x: number; y: number; scene: SceneId; elapsed: number }>({
    x: game.playerX,
    y: game.playerY,
    scene: game.scene,
    elapsed: 0,
  });
  const botSkipTargetsRef = useRef<Map<string, number>>(new Map());
  const botStuckStreakRef = useRef<number>(0);
  const botTargetSceneRef = useRef<SceneId | null>(null);
  const botForestFishTripRef = useRef<number>(0);
  const botForageFruitTripRef = useRef<number>(0);
  const botForageItemTripRef = useRef<number>(0);
  const botForageKalabasTripRef = useRef<number>(0);
  const botForagePassDoneRef = useRef<boolean>(false);
  const botDailyStageRef = useRef<BotDailyStage>('PREP_TRADE');
  const botFishAreaDoneRef = useRef<{ AREA_1A: boolean; AREA_1D: boolean; FOREST: boolean }>({
    AREA_1A: false,
    AREA_1D: false,
    FOREST: false,
  });
  const botReturnStageAfterSellRef = useRef<BotDailyStage | null>(null);
  const handleKbtTravelRef = useRef<(targetScene: OutdoorSceneId) => void>(() => {});
  const arcadeWsRef = useRef<WebSocket | null>(null);
  const arcadeMatchSnapshotRef = useRef<ArcadeMatchSnapshot | null>(null);
  const arcadeSelectedWeaponRef = useRef<ArcadeWeaponId>(arcadeSelectedWeapon);
  arcadeSelectedWeaponRef.current = arcadeSelectedWeapon;
  const arcadeAimRef = useRef<{ x: number; y: number }>({ x: 21, y: 21 });
  const arcadeMoveTargetRef = useRef<{ x: number; y: number } | null>(null);

  const arcadeAttackQueuedRef = useRef<boolean>(false);
  const arcadeLastInputSentRef = useRef<number>(0);
  const arcadeLastProjIdsRef = useRef<Set<string>>(new Set());
  const arcadeLastSlashIdsRef = useRef<Set<string>>(new Set());
  const arcadePreReturnPosRef = useRef<{ x: number; y: number } | null>(null);
  const arcadeMatchPartnerChoiceRef = useRef<ArcadePartnerId>('robot_tanah');

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  const refreshSaveSlots = useCallback(() => {
    setSaveSlots(getSaveSlotSummaries());
  }, []);

  useEffect(() => {
    refreshSaveSlots();
  }, [syncVersion, refreshSaveSlots]);

  const lastCloudSyncTimeRef = useRef<number>(0);

  const persistSave = useCallback((data: SaveData, targetSlot?: SaveSlotId) => {
    try {
      const slot = targetSlot ?? activeSlotRef.current;
      const uid = auth.currentUser?.uid;
      const savedAt = writeRawSaveSlot(slot, data, uid);
      setActiveSaveSlot(slot);
      const now = Date.now();
      const isExplicitSave = targetSlot !== undefined || phaseRef.current === 'PAUSED' || phaseRef.current === 'TITLE_MENU';
      if (
        uid &&
        (isExplicitSave || now - lastCloudSyncTimeRef.current >= 45000)
      ) {
        lastCloudSyncTimeRef.current = now;
        uploadSlotToCloud(uid, slot, { ...data, savedAt })
          .then((res) => {
            if (res.firestoreOk) {
              updateCloudSlotState(slot, buildCloudSlotMetadata(slot, data, res.savedAt));
            }
          })
          .catch((err) => {
            console.warn('Background cloud save sync error:', err);
          });
      }
      if (targetSlot !== undefined) {
        activeSlotRef.current = targetSlot;
        setActiveSlotState(targetSlot);
      }
      if (isExplicitSave) {
        setSaveSlots(getSaveSlotSummaries());
      }
    } catch (err) {
      console.error('Failed to save progress:', err);
    }
  }, [updateCloudSlotState]);

  const awardNpcRelationXp = useCallback(
    (talkId: NpcTalkId, xpAmount: number, kind: 'CHAT' | 'TOPIC' | 'TRADE'): boolean => {
      if (xpAmount <= 0) return false;
      const cur = gameRef.current;
      const dayKey = formatRelationDayKey(cur.year, cur.season, cur.dayInSeason);
      const primaryKey = getPrimaryRelationKeyForTalkId(talkId);
      const dayMapField =
        kind === 'CHAT'
          ? 'npcLastChatDay'
          : kind === 'TOPIC'
          ? 'npcLastTopicDay'
          : 'npcLastTradeDay';
      const existingDayMap = { ...(cur[dayMapField] ?? {}) };
      if (existingDayMap[primaryKey] === dayKey) {
        return false;
      }

      const targetKeys = getRelationKeysForTalkId(talkId);
      const nextXpMap = { ...(cur.npcRelationXp ?? {}) };
      const nextRelMap = { ...(cur.npcRelationships ?? {}) };
      const prevPrimaryLevel = getRelationLevelFromXp(nextXpMap[primaryKey] ?? 0);

      for (const k of targetKeys) {
        const prevXp = nextXpMap[k] ?? 0;
        const updatedXp = Math.min(MAX_RELATION_XP, prevXp + xpAmount);
        nextXpMap[k] = updatedXp;
        nextRelMap[k] = getRelationLevelFromXp(updatedXp);
        existingDayMap[k] = dayKey;
      }

      const nextPrimaryLevel = nextRelMap[primaryKey] ?? prevPrimaryLevel;
      const next: SaveData = {
        ...cur,
        npcRelationXp: nextXpMap,
        npcRelationships: nextRelMap,
        [dayMapField]: existingDayMap,
      };
      gameRef.current = next;
      setGame(next);
      persistSave(next);

      if (nextPrimaryLevel > prevPrimaryLevel) {
        const npcName = NPC_DIALOGUE_PROFILES[talkId].name;
        if (nextPrimaryLevel === 4) {
          showToast(`Relasi ${npcName} naik ke Level 4! Obrolan pribadi & intim kini terbuka.`);
        } else {
          showToast(`Relasi ${npcName} naik ke Level ${nextPrimaryLevel}!`);
        }
      }
      return true;
    },
    [persistSave, showToast]
  );

  const openNpcConversation = useCallback(
    (talkId: NpcTalkId) => {
      setActiveNpcTalk(talkId);
      setPhase('NPC_TALK');
      awardNpcRelationXp(talkId, RELATION_DAILY_CHAT_XP, 'CHAT');
    },
    [awardNpcRelationXp]
  );

  const getLiveNpcTalkContext = useCallback(
    (talkId: NpcTalkId): { locationLabel: string; liveGreeting?: string } => {
      switch (talkId) {
        case 'vidia': {
          const info = getVidiaPhaseInfo(
            game.year,
            game.season,
            game.timeMinutes,
            game.playerName,
            game.farmName
          );
          return { locationLabel: info.locationLabel, liveGreeting: info.greeting };
        }
        case 'nidya': {
          const info = getNidyaPhaseInfo(
            game.year,
            game.season,
            game.timeMinutes,
            game.playerName,
            game.farmName
          );
          return { locationLabel: info.locationLabel, liveGreeting: info.greeting };
        }
        case 'bu_nurwati': {
          const bn = buNurwatiRuntimeRef.current;
          const info = getBuNurwatiDialogueInfo(
            game.playerName,
            game.timeMinutes,
            bn.phase,
            bn.scene
          );
          return { locationLabel: info.locationLabel, liveGreeting: info.greeting };
        }
        case 'pak_seno': {
          const info = getSenoDialogueInfo(
            game.playerName,
            game.farmName,
            game.timeMinutes
          );
          return { locationLabel: info.locationLabel, liveGreeting: info.greeting };
        }
        case 'pak_wahyu': {
          const info = getWahyuScheduleInfo(
            game.year,
            game.season,
            game.dayInSeason,
            game.timeMinutes,
            wahyuRuntimeRef.current.visible ? wahyuRuntimeRef.current.scene : undefined,
            game.playerName,
            game.farmName
          );
          return { locationLabel: info.locationLabel, liveGreeting: info.greeting };
        }
        case 'bang_dwi': {
          const info = getBangDwiScheduleInfo(
            game.timeMinutes,
            bangDwiRuntimeRef.current.visible ? bangDwiRuntimeRef.current.scene : undefined,
            game.playerName,
            game.farmName
          );
          return { locationLabel: info.locationLabel, liveGreeting: info.greeting };
        }
        case 'teteh_tina': {
          const info = getTetehTinaScheduleInfo(
            game.timeMinutes,
            tetehTinaRuntimeRef.current,
            game.playerName,
            game.farmName
          );
          return { locationLabel: info.locationLabel, liveGreeting: info.greeting };
        }
        case 'harto_rini': {
          const info = getHartoRiniScheduleInfo(
            game.timeMinutes,
            hartoRiniRuntimeRef.current,
            game.playerName,
            game.farmName
          );
          return { locationLabel: info.locationLabel, liveGreeting: info.greeting };
        }
        case 'joni': {
          const jn = joniRuntimeRef.current;
          const info = getJoniDialogueInfo(
            game.playerName,
            game.timeMinutes,
            jn.phase,
            jn.scene
          );
          return {
            locationLabel: info.locationLabel,
            liveGreeting: info.greeting,
          };
        }
        case 'pak_wandi': {
          const info = getPakWandiDialogueInfo(
            game.playerName,
            game.farmName,
            game.timeMinutes,
            game.season,
            game.dayInSeason
          );
          return {
            locationLabel: info.locationLabel,
            liveGreeting: info.greeting,
          };
        }
        case 'maharani_cs': {
          const mr = maharaniRuntimeRef.current;
          const info = getMaharaniScheduleInfo(
            game.playerName,
            game.farmName,
            game.dayInSeason,
            game.timeMinutes,
            mr.phase,
            mr.scene
          );
          return {
            locationLabel: info.locationLabel,
            liveGreeting: info.greeting,
          };
        }
        case 'riana_gm': {
          const rr = rianaRuntimeRef.current;
          const info = getRianaScheduleInfo(
            game.playerName,
            game.farmName,
            game.dayInSeason,
            game.timeMinutes,
            rr.phase,
            rr.scene
          );
          return {
            locationLabel: info.locationLabel,
            liveGreeting: info.greeting,
          };
        }
      }
    },
    [game.dayInSeason, game.farmName, game.playerName, game.season, game.timeMinutes, game.year]
  );

  // Flush active save to Google Cloud when tab is hidden or page is closing
  useEffect(() => {
    const flushCloudOnExit = () => {
      if (phaseRef.current !== 'PLAYING' && phaseRef.current !== 'PAUSED') return;
      const uid = auth.currentUser?.uid;
      if (!uid) return;
      const now = Date.now();
      if (now - lastCloudSyncTimeRef.current < 5000) return;
      lastCloudSyncTimeRef.current = now;
      const slot = activeSlotRef.current;
      const savedAt = writeRawSaveSlot(slot, gameRef.current, uid);
      void uploadSlotToCloud(uid, slot, { ...gameRef.current, savedAt }).catch(() => {});
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushCloudOnExit();
      }
    };

    window.addEventListener('pagehide', flushCloudOnExit);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushCloudOnExit);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Auto-save to browser localStorage whenever coins (gold), level (xp), or items change during gameplay
  useEffect(() => {
    if (phase !== 'PLAYING' && phase !== 'PAUSED') return;
    if (localSaveTimerRef.current !== null) {
      window.clearTimeout(localSaveTimerRef.current);
    }
    localSaveTimerRef.current = window.setTimeout(() => {
      localSaveTimerRef.current = null;
      persistSave(gameRef.current);
    }, 600);
    return () => {
      if (localSaveTimerRef.current !== null) {
        window.clearTimeout(localSaveTimerRef.current);
        localSaveTimerRef.current = null;
      }
    };
  }, [
    phase,
    game.gold,
    game.xp,
    game.inventory,
    game.fridgeSlots,
    game.cabinetSlots,
    game.bagLevel,
    game.dayInSeason,
    game.upgrades,
    game.robot,
    persistSave,
  ]);

  // Preload core sprites immediately & stagger secondary scene sprites cleanly
  useEffect(() => {
    requestPersistentDeviceStorage();
    void loadCleanFarmerSprite();
    void preloadPlayerHouseSprite();
    void preloadWellSprite();
    void preloadJatiTreeSprite();

    const secondaryPreloads: Array<() => Promise<unknown>> = [
      preloadFridgeSprite,
      preloadCabinetSprite,
      preloadFruitTreeSprite,
      preloadKalabasTreeSprite,
      preloadBalaiDesaSprite,
      preloadSwalayanDesaSprite,
      preloadArcadeBuildingSprite,
      preloadLabBuildingSprite,
      preloadKbt1Sprite,
      preloadKbt2Sprite,
      preloadVendingMachineSprite,
      preloadRobotSprite,
      preloadVidiaSprite,
      preloadNidyaAssets,
      preloadBuNurwatiAssets,
      preloadJoniAssets,
      preloadPakWandiAssets,
      preloadMaharaniRianaAssets,
      preloadWahyuAssets,
      preloadBangDwiAssets,
      preloadTetehTinaAssets,
      preloadHartoRiniAssets,
      preloadPakSenoAssets,
      preloadPt3BuildingSprite,
      preloadRumahJoniSprite,
      preloadRumahPakWandiSprite,
      preloadRumahBlokBaratSprite,
      preloadRumahKosong01Sprite,
    ];
    let cancelled = false;
    let idx = 0;
    let timerId: number | null = null;

    const runNext = () => {
      if (cancelled || idx >= secondaryPreloads.length) return;
      const fn = secondaryPreloads[idx++];
      void fn().finally(() => {
        if (!cancelled && idx < secondaryPreloads.length) {
          timerId = window.setTimeout(runNext, 60);
        }
      });
    };
    timerId = window.setTimeout(runNext, 250);

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, []);

  // Sync river fish on scene change
  useEffect(() => {
    riverFishRef.current = createRiverFishForScene(game.scene);
    projectilesRef.current = [];
    robotInCombatRef.current = false;
  }, [game.scene]);

  // Rain ambience audio sync
  useEffect(() => {
    if (phase === 'PLAYING' && game.scene !== 'HOUSE') {
      if (game.weather === 'HUJAN_DERAS') soundEngine.updateRainAmbience('HEAVY');
      else if (game.weather === 'GERIMIS') soundEngine.updateRainAmbience('LIGHT');
      else soundEngine.stopRainAmbience();
    } else {
      soundEngine.stopRainAmbience();
    }
  }, [phase, game.scene, game.weather]);

  // Auto-advance morning summary screen when Play Otomatis is active
  useEffect(() => {
    if (phase !== 'DAY_SUMMARY' || !autoPlay) return;
    const delayMs = Math.max(250, Math.round(1200 / timeSpeed));
    const timer = window.setTimeout(() => {
      sleepTriggeredRef.current = false;
      setDaySummary(null);
      phaseRef.current = 'PLAYING';
      setPhase('PLAYING');
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [autoPlay, phase, timeSpeed]);

  const spawnParticle = useCallback((p: Particle) => {
    particlesRef.current.push(p);
    if (particlesRef.current.length > 180) {
      particlesRef.current.splice(0, particlesRef.current.length - 180);
    }
  }, []);

  const spawnFloatingText = useCallback(
    (wx: number, wy: number, text: string, color = '#FDE047') => {
      spawnParticle({
        x: wx * TILE_SIZE,
        y: wy * TILE_SIZE - 26,
        vx: 0,
        vy: -26,
        life: 1.15,
        maxLife: 1.15,
        size: 13,
        color,
        kind: 'TEXT',
        text,
      });
    },
    [spawnParticle]
  );

  const spawnBurst = useCallback(
    (
      wx: number,
      wy: number,
      kind: Particle['kind'],
      color: string,
      count = 7
    ) => {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const spd = 24 + Math.random() * 44;
        spawnParticle({
          x: wx * TILE_SIZE,
          y: wy * TILE_SIZE,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 16,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          size: 3 + Math.random() * 2.5,
          color,
          kind,
        });
      }
    },
    [spawnParticle]
  );

  const spawnFarmBurst = useCallback(
    (
      tx: number,
      ty: number,
      kind: Particle['kind'],
      color: string,
      count = 7,
      opts?: {
        gravity?: number;
        speedX?: number;
        speedYMin?: number;
        speedYMax?: number;
        sizeMin?: number;
        sizeMax?: number;
        lifeMin?: number;
        lifeMax?: number;
      }
    ) => {
      const gravity = opts?.gravity ?? 210;
      const speedX = opts?.speedX ?? 44;
      const speedYMin = opts?.speedYMin ?? 45;
      const speedYMax = opts?.speedYMax ?? 88;
      const sizeMin = opts?.sizeMin ?? 2.4;
      const sizeMax = opts?.sizeMax ?? 4.6;
      const lifeMin = opts?.lifeMin ?? 0.38;
      const lifeMax = opts?.lifeMax ?? 0.62;
      const groundY = (ty + 0.56) * TILE_SIZE;
      for (let i = 0; i < count; i++) {
        const life = lifeMin + Math.random() * Math.max(0.05, lifeMax - lifeMin);
        spawnParticle({
          x: (tx + 0.3 + Math.random() * 0.4) * TILE_SIZE,
          y: (ty + 0.28 + Math.random() * 0.2) * TILE_SIZE,
          vx: (Math.random() - 0.5) * 2 * speedX,
          vy: -(speedYMin + Math.random() * Math.max(5, speedYMax - speedYMin)),
          life,
          maxLife: life,
          size: sizeMin + Math.random() * Math.max(0.2, sizeMax - sizeMin),
          color,
          kind,
          gravity,
          groundY,
        });
      }
    },
    [spawnParticle]
  );

  const spawnTileEffect = useCallback(
    (tx: number, ty: number, kind: TileEffect['kind'], duration = 0.44) => {
      tileEffectsRef.current.push({ tx, ty, kind, life: duration, maxLife: duration });
      if (tileEffectsRef.current.length > 32) {
        tileEffectsRef.current.splice(0, tileEffectsRef.current.length - 32);
      }
    },
    []
  );

  const faceTowardTile = useCallback((tx: number, ty: number) => {
    const cur = gameRef.current;
    const dx = tx + 0.5 - cur.playerX;
    const dy = ty + 0.5 - cur.playerY;
    if (Math.abs(dx) <= 0.12 && Math.abs(dy) <= 0.12) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      facingDirRef.current = dx > 0 ? 'RIGHT' : 'LEFT';
    } else {
      facingDirRef.current = dy > 0 ? 'DOWN' : 'UP';
    }
  }, []);

  const triggerPlayerAction = useCallback(
    (kind: PlayerActionKind, duration = 0.32, exactDuration = false) => {
      const scaledDuration = exactDuration ? duration : duration * 3.0;
      actionKindRef.current = kind;
      actionDurationRef.current = scaledDuration;
      actionTimerRef.current = scaledDuration;
      if (kind !== 'CONSUME') {
        consumingItemIdRef.current = '';
      }
    },
    []
  );

  const resolveActionKindForHeldItem = useCallback(
    (item: ItemDef | null | undefined, fallback: PlayerActionKind): PlayerActionKind => {
      if (item?.weaponKind === 'RIFLE') return 'RIFLE';
      if (item?.weaponKind === 'SWORD') return 'SWORD';
      if (item?.toolKind === 'HOE') return 'HOE';
      if (item?.toolKind === 'AXE') return 'AXE';
      if (item?.toolKind === 'SCYTHE') return 'SCYTHE';
      return fallback;
    },
    []
  );

  const addMoneyAndXp = useCallback(
    (prev: SaveData, goldDelta: number): { gold: number; xp: number; xpMoneyRemainder: number; dailyIncome: number; dailyExpenses: number } => {
      const inc = goldDelta > 0 ? goldDelta : 0;
      const exp = goldDelta < 0 ? Math.abs(goldDelta) : 0;
      if (goldDelta <= 0) {
        const spent = Math.abs(goldDelta);
        return {
          gold: Math.max(0, prev.gold + goldDelta),
          xp: prev.xp,
          xpMoneyRemainder: Math.max(0, prev.xpMoneyRemainder - spent),
          dailyIncome: prev.dailyIncome ?? 0,
          dailyExpenses: (prev.dailyExpenses ?? 0) + exp,
        };
      }
      const totalRem = prev.xpMoneyRemainder + goldDelta;
      const xpChunks = Math.floor(totalRem / 10_000);
      const nextRemainder = totalRem % 10_000;
      const maxLevelXp = getLevelMinXp(MAX_PLAYER_LEVEL);
      const nextXp = Math.min(maxLevelXp, prev.xp + xpChunks * 10);
      return {
        gold: prev.gold + goldDelta,
        xp: nextXp,
        xpMoneyRemainder: nextRemainder,
        dailyIncome: (prev.dailyIncome ?? 0) + inc,
        dailyExpenses: prev.dailyExpenses ?? 0,
      };
    },
    []
  );

  const spendGold = useCallback(
    (prev: SaveData, amount: number): { gold: number; xpMoneyRemainder: number; dailyExpenses: number } => ({
      gold: Math.max(0, prev.gold - amount),
      xpMoneyRemainder: Math.max(0, prev.xpMoneyRemainder - amount),
      dailyExpenses: (prev.dailyExpenses ?? 0) + amount,
    }),
    []
  );

  const addKalabasWithXp = useCallback(
    (
      prevXp: number,
      prevRemainder: number,
      collectedQty: number
    ): { xp: number; xpKalabasRemainder: number; actualXpGain: number } => {
      if (collectedQty <= 0) {
        return { xp: prevXp, xpKalabasRemainder: prevRemainder, actualXpGain: 0 };
      }
      const totalRem = prevRemainder + collectedQty;
      const xpChunks = Math.floor(totalRem / 100);
      const nextRemainder = totalRem % 100;
      const maxLevelXp = getLevelMinXp(MAX_PLAYER_LEVEL);
      const nextXp = Math.min(maxLevelXp, prevXp + xpChunks * 10);
      return {
        xp: nextXp,
        xpKalabasRemainder: nextRemainder,
        actualXpGain: nextXp - prevXp,
      };
    },
    []
  );

  const addItemToBag = useCallback(
    (
      inventory: InventorySlot[],
      bagLevel: number,
      itemId: string,
      qty: number
    ): { nextInventory: InventorySlot[]; added: number } => {
      const cap = getBagCapacity(bagLevel);
      const next = inventory.map((s) => ({ ...s }));
      const existing = next.find((s) => s.itemId === itemId);
      if (existing) {
        existing.quantity += qty;
        return { nextInventory: next, added: qty };
      }
      if (next.length < cap) {
        next.push({ itemId, quantity: qty });
        return { nextInventory: next, added: qty };
      }
      return { nextInventory: next, added: 0 };
    },
    []
  );

  const removeItemFromBag = useCallback(
    (inventory: InventorySlot[], itemId: string, qty: number): InventorySlot[] => {
      const next: InventorySlot[] = [];
      let remaining = qty;
      for (const slot of inventory) {
        if (slot.itemId === itemId && remaining > 0) {
          const take = Math.min(slot.quantity, remaining);
          remaining -= take;
          if (slot.quantity - take > 0) {
            next.push({ itemId: slot.itemId, quantity: slot.quantity - take });
          }
        } else {
          next.push({ ...slot });
        }
      }
      return next;
    },
    []
  );

  const advanceToNextDay = useCallback(
    (fainted: boolean) => {
      if (phaseRef.current === 'DAY_SUMMARY') return;
      const prev = gameRef.current;
      sleepTriggeredRef.current = true;
      phaseRef.current = 'DAY_SUMMARY';
      rainPenaltyAccumRef.current = 0;
      fishTenMinAccumRef.current = 0;
      fishTwentyMinAccumRef.current = 0;
      pendingSceneRef.current = null;
      forceGameRefSyncRef.current = true;
      botTargetSceneRef.current = null;
      botDailyStageRef.current = shouldBotSkipFarming(prev) ? 'FORAGE_FRUITS' : 'PREP_TRADE';
      botFishAreaDoneRef.current = { AREA_1A: false, AREA_1D: false, FOREST: false };
      botReturnStageAfterSellRef.current = null;
      botForestFishTripRef.current = 0;
      botForageFruitTripRef.current = 0;
      botForageItemTripRef.current = 0;
      botForageKalabasTripRef.current = 0;
      botForagePassDoneRef.current = false;
      botSkipTargetsRef.current.clear();
      robotRuntimeRef.current = createInitialRobotRuntime();
      vidiaRuntimeRef.current = createInitialVidiaRuntime();
      nidyaRuntimeRef.current = createInitialNidyaRuntime();
      buNurwatiRuntimeRef.current = createInitialBuNurwatiRuntime();
      joniRuntimeRef.current = createInitialJoniRuntime();
      pakWandiRuntimeRef.current = createInitialPakWandiRuntime();
      maharaniRuntimeRef.current = createInitialMaharaniRuntime();
      rianaRuntimeRef.current = createInitialRianaRuntime();
      wahyuRuntimeRef.current = createInitialWahyuRuntime();
      bangDwiRuntimeRef.current = createInitialBangDwiRuntime();
      tetehTinaRuntimeRef.current = createInitialTetehTinaRuntime();
      hartoRiniRuntimeRef.current = createInitialHartoRiniRuntime();
      pakSenoRuntimeRef.current = createInitialSenoRuntime();
      robotInCombatRef.current = false;
      lastSavedMinuteRef.current = DAY_START_MINUTES;
      const prevDay = prev.dayInSeason;
      const prevSeason = prev.season;
      let nextDay = prevDay + 1;
      let nextSeason = prevSeason;
      let nextYear = prev.year;
      let seasonChanged = false;

      if (nextDay > DAYS_PER_SEASON) {
        nextDay = 1;
        seasonChanged = true;
        const idx = SEASON_ORDER.indexOf(prevSeason);
        const nextIdx = (idx + 1) % SEASON_ORDER.length;
        nextSeason = SEASON_ORDER[nextIdx];
        if (nextIdx === 0) nextYear += 1;
      }

      const weatherNext = prev.tomorrowWeather;
      const weatherMeta = WEATHER_LABELS[weatherNext];
      const [minMm, maxMm] = weatherMeta.mmRange;
      const rainfallNext =
        minMm === maxMm ? minMm : Math.round(minMm + Math.random() * (maxMm - minMm));
      const tomorrowRoll = rollWeatherForSeason(nextSeason);

      const prevWateredToday = robotWateredTodayRef.current;
      const prevHarvestedToday = robotHarvestedTodayRef.current;
      robotWateredTodayRef.current = 0;
      robotHarvestedTodayRef.current = 0;

      const prevRained = WEATHER_LABELS[prev.weather].watersCrops;
      const prevAutoWaterActive = hasRobotAutoWater(prev.robot);
      const prevCareDays = prev.robot.rentedCareDaysLeft ?? 0;
      const prevCareStartsTomorrow = Boolean(prev.robot.rentedCareStartsTomorrow);
      const prevCareWorkedToday = prevCareDays > 0 && !prevCareStartsTomorrow;
      const nextCareDays = prevCareStartsTomorrow ? prevCareDays : Math.max(0, prevCareDays - 1);
      const nextCareMode = nextCareDays > 0 ? (prev.robot.rentedCareMode ?? null) : null;

      const prevBuildDays = prev.robot.buildFarmDaysLeft ?? 0;
      const prevBuildStartsTomorrow = Boolean(prev.robot.buildFarmStartsTomorrow);
      const nextBuildDays = prevBuildStartsTomorrow ? prevBuildDays : Math.max(0, prevBuildDays - 1);
      const robotFarmBuildFinished = !prevBuildStartsTomorrow && prevBuildDays > 0 && nextBuildDays === 0;
      const nextExpandedFarmBuilt =
        Boolean(prev.robot.expandedFarmBuilt) || robotFarmBuildFinished;
      syncFarmAssets(nextExpandedFarmBuilt, prev.soldAssets);

      const nextRobotState: RobotState = {
        ...prev.robot,
        defeatedToday: false,
        hp: prev.robot.maxHp,
        rentedCareDaysLeft: nextCareDays,
        rentedCareMode: nextCareMode,
        rentedCareStartsTomorrow: false,
        buildFarmDaysLeft: nextBuildDays,
        buildFarmStartsTomorrow: false,
        expandedFarmBuilt: nextExpandedFarmBuilt,
      };
      const harvestContractActive =
        prevCareWorkedToday && prev.robot.rentedCareMode === 'HARVEST';

      let cropsGrown = 0;
      let rainWateredCount = 0;
      let ownedWateredCount = 0;
      let fallbackRentedWateredCount = 0;
      let wiltedCount = 0;

      let nextPlots: Record<string, PlotState> = {};
      for (const [key, plot] of Object.entries(prev.plots)) {
        const nextPlot = { ...plot };
        if (
          !prev.robot.owned &&
          prevAutoWaterActive &&
          nextPlot.scene === 'FARM' &&
          nextPlot.tilled &&
          !nextPlot.watered
        ) {
          fallbackRentedWateredCount += 1;
        }
        if (nextPlot.cropId && !nextPlot.wilted) {
          const crop = CROPS[nextPlot.cropId];
          if (!crop) continue;

          if (seasonChanged && crop.season !== nextSeason) {
            nextPlot.wilted = true;
            nextPlot.watered = false;
            wiltedCount += 1;
            nextPlots[key] = nextPlot;
            continue;
          }

          const wasWatered =
            nextPlot.watered ||
            prevRained ||
            (prevAutoWaterActive && nextPlot.scene === 'FARM');

          if (wasWatered) {
            const step =
              crop.waterLover && prevRained ? 1.5 : 1;
            if (!nextPlot.readyToHarvest) {
              nextPlot.growthProgress = Math.min(
                crop.growthDays,
                nextPlot.growthProgress + step
              );
              if (nextPlot.growthProgress >= crop.growthDays) {
                nextPlot.readyToHarvest = true;
              }
              cropsGrown += 1;
            }
            nextPlot.dryDays = 0;
          } else {
            nextPlot.dryDays += 1;
            if (
              !crop.droughtResistant &&
              prevSeason === 'KEMARAU' &&
              nextPlot.dryDays >= 2
            ) {
              nextPlot.wilted = true;
              wiltedCount += 1;
            }
          }
        }

        const wateredByOwnedRobotNext = nextRobotState.owned && nextPlot.scene === 'FARM';
        if (weatherMeta.watersCrops || wateredByOwnedRobotNext) {
          if (nextPlot.tilled) {
            nextPlot.watered = true;
            if (weatherMeta.watersCrops) {
              rainWateredCount += 1;
            } else {
              ownedWateredCount += 1;
            }
          }
        } else {
          nextPlot.watered = false;
        }

        nextPlots[key] = nextPlot;
      }

      let nextInventory = prev.inventory;
      let nextFridgeSlots = prev.fridgeSlots ?? Array(FRIDGE_TOTAL_SLOTS).fill(null);
      let overnightHarvestedCount = 0;
      if (harvestContractActive) {
        const harvestRes = autoHarvestFarmPlots(
          nextPlots,
          nextInventory,
          prev.bagLevel,
          nextFridgeSlots
        );
        nextPlots = harvestRes.nextPlots;
        nextInventory = harvestRes.nextInventory;
        nextFridgeSlots = harvestRes.nextFridgeSlots;
        overnightHarvestedCount = harvestRes.harvestedPlots;
      }
      const robotWateredCount = prev.robot.owned
        ? ownedWateredCount
        : prevWateredToday + fallbackRentedWateredCount;
      const robotHarvestedCount = prevHarvestedToday + overnightHarvestedCount;

      // World objects daily updates (fruit trees, kalabas cycle)
      let kalabasDropDays = (prev.kalabasDropDays ?? 0) + 1;
      let kalabasFruitDays = (prev.kalabasFruitDays ?? 0) + 1;

      let nextObjects = prev.worldObjects.map((o) => {
        if (o.kind === 'FRUIT_TREE' && o.itemId !== 'buah_kalabas' && !o.harvestReady) {
          const timer = (o.regrowTimer ?? 0) + 1;
          if (timer >= 2) {
            return { ...o, harvestReady: true, regrowTimer: 0 };
          }
          return { ...o, regrowTimer: timer };
        }
        return o;
      });

      if (kalabasDropDays >= 2) {
        kalabasDropDays = 0;
        nextObjects = spawnFallenKalabasDrops(nextObjects);
      }

      if (kalabasFruitDays >= 3) {
        kalabasFruitDays = 0;
        nextObjects = randomizeHalfKalabasFruiting(nextObjects);
      }

      if (nextExpandedFarmBuilt) {
        nextObjects = stripObjectsInExpandedFarmBed(nextObjects);
      }
      nextObjects = stripObjectsInPakWahyuArea0Plot(nextObjects);
      nextObjects = stripObjectsInRumahBlokBarat(nextObjects);
      nextObjects = stripObjectsInRumahKosong01(nextObjects);

      // Replenish forest forageables gently
      const forestForageCount = nextObjects.filter(
        (o) => o.scene === 'FOREST' && o.kind === 'FORAGE'
      ).length;
      if (forestForageCount < 6) {
        const fresh = createForestSceneObjects().filter((o) => o.kind === 'FORAGE');
        for (const f of fresh) {
          if (!nextObjects.some((o) => o.scene === 'FOREST' && o.tx === f.tx && o.ty === f.ty)) {
            nextObjects.push({ ...f, id: `forage_${Date.now()}_${f.tx}_${f.ty}` });
          }
        }
      }

      const faintPenalty = fainted ? Math.min(prev.gold, Math.max(25, Math.round(prev.gold * 0.04))) : 0;
      const maxStat = getMaxPlayerStat(getPlayerLevel(prev.xp));
      const wakeStat = roundUpToFive(maxStat * 0.5);

      const nextState: SaveData = {
        ...prev,
        ...spendGold(prev, faintPenalty),
        year: nextYear,
        season: nextSeason,
        dayInSeason: nextDay,
        timeMinutes: DAY_START_MINUTES,
        weather: weatherNext,
        tomorrowWeather: tomorrowRoll.weather,
        rainfallMm: rainfallNext,
        scene: prev.soldAssets?.house ? 'FARM' : 'HOUSE',
        playerX: prev.soldAssets?.house ? 5.5 : 23.5,
        playerY: prev.soldAssets?.house ? 6.45 : 9.5,
        stats: { health: wakeStat, mood: wakeStat, speed: wakeStat },
        robot: nextRobotState,
        inventory: nextInventory,
        fridgeSlots: nextFridgeSlots,
        plots: nextPlots,
        worldObjects: nextObjects,
        dailyOrder: generateDailyOrder(nextSeason),
        kalabasDropDays,
        kalabasFruitDays,
        wcCountToday: 0,
        bathCountToday: 0,
        dailyIncome: 0,
        dailyExpenses: 0,
        pakWandiShopPurchases: {},
      };

      gameRef.current = nextState;
      cameraRef.current = {
        x: nextState.playerX * TILE_SIZE,
        y: nextState.playerY * TILE_SIZE,
      };
      pathRef.current = [];
      moveTargetRef.current = null;
      pendingGoalRef.current = null;

      const prevXp = prev.xp;
      const nextXp = nextState.xp;
      const prevLevel = getPlayerLevel(prevXp);
      const nextLevel = getPlayerLevel(nextXp);
      const levelUp = nextLevel > prevLevel;

      setGame(nextState);
      setDaySummary({
        prevDay,
        prevSeason,
        nextDay,
        nextSeason,
        seasonChanged,
        fainted,
        faintPenalty,
        cropsGrown,
        rainWateredCount,
        wiltedCount,
        rainfallMm: rainfallNext,
        weatherNext,
        wakeStat,
        robotWateredCount,
        robotHarvestedCount,
        robotFarmBuildFinished,
        dailyIncome: prev.dailyIncome ?? 0,
        dailyExpenses: (prev.dailyExpenses ?? 0) + faintPenalty,
        prevXp,
        nextXp,
        prevLevel,
        nextLevel,
        levelUp,
      });
      persistSave(nextState);
      soundEngine.playSleep();
      setPhase('DAY_SUMMARY');
    },
    [persistSave, spendGold]
  );

  const exitBathing = useCallback((restorePos = true): { x: number; y: number } => {
    const fallback = preBathPosRef.current ?? { x: 5.0, y: 10.45 };
    preBathPosRef.current = null;
    if (isBathingRef.current) {
      isBathingRef.current = false;
      setIsBathing(false);
      if (restorePos) {
        gameRef.current = { ...gameRef.current, playerX: fallback.x, playerY: fallback.y };
        setGame((prev) => ({ ...prev, playerX: fallback.x, playerY: fallback.y }));
        return fallback;
      }
    }
    return { x: gameRef.current.playerX, y: gameRef.current.playerY };
  }, []);

  // Scene transition helper
  const changeScene = useCallback(
    (targetScene: SceneId, spawnX: number, spawnY: number) => {
      const prevScene = gameRef.current.scene;
      if (targetScene !== prevScene) {
        pendingSceneRef.current = targetScene;
      }
      pathRef.current = [];
      moveTargetRef.current = null;
      pendingGoalRef.current = null;
      botDecisionCooldownRef.current = Math.max(botDecisionCooldownRef.current, 0.28);
      riverFishRef.current = createRiverFishForScene(targetScene);
      projectilesRef.current = [];
      tileEffectsRef.current = [];
      robotInCombatRef.current = false;
      exitBathing(false);
      soundEngine.playDoor();
      gameRef.current = {
        ...gameRef.current,
        scene: targetScene,
        playerX: spawnX,
        playerY: spawnY,
      };
      setGame((prev) => ({
        ...prev,
        scene: targetScene,
        playerX: spawnX,
        playerY: spawnY,
      }));
      cameraRef.current = {
        x: spawnX * TILE_SIZE,
        y: spawnY * TILE_SIZE,
      };
    },
    [exitBathing]
  );

  // Interact with a specific Zone
  const executeZoneInteraction = useCallback(
    (zone: InteractZone) => {
      const cur = gameRef.current;
      if (!isPlayerNearZone(cur.scene, cur.playerX, cur.playerY, zone, isBathingRef.current)) {
        return;
      }
      switch (zone.id) {
        case 'DOOR_IN':
          if (cur.soldAssets?.house) {
            showToast('Rumah sudah terjual! Beli kembali di Toko Arcade untuk masuk.');
            break;
          }
          changeScene('HOUSE', 15.0, 12.6);
          break;
        case 'DOOR_OUT':
          changeScene('FARM', 5.5, 6.45);
          break;
        case 'PC':
          setPhase('PC_OPEN');
          break;
        case 'BED':
          setPhase('SLEEP_CONFIRM');
          break;
        case 'FRIDGE':
          setPhase('FRIDGE_OPEN');
          break;
        case 'CABINET':
          setPhase('CABINET_OPEN');
          break;
        case 'BATH': {
          if (isBathingRef.current) {
            exitBathing(true);
          } else {
            const bathCount = cur.bathCountToday ?? 0;
            if (bathCount >= 5) {
              showToast('Mandi hari ini sudah maksimal (5/5).');
              break;
            }
            const nextBathCount = bathCount + 1;
            const nextTime = Math.min(DAY_MAX_MINUTES, cur.timeMinutes + 60);
            const map = SCENE_MAPS[cur.scene];
            const curTx = Math.floor(cur.playerX);
            const curTy = Math.floor(cur.playerY);
            const curTile = map.tiles[curTy]?.[curTx];
            const curSolid =
              curTx < 0 ||
              curTy < 0 ||
              curTx >= map.width ||
              curTy >= map.height ||
              !curTile ||
              isTileSolid(curTile);
            preBathPosRef.current = curSolid ? { x: 5.0, y: 10.45 } : { x: cur.playerX, y: cur.playerY };
            pathRef.current = [];
            moveTargetRef.current = null;
            pendingGoalRef.current = null;
            facingDirRef.current = 'DOWN';
            isMovingRef.current = false;
            gameRef.current = {
              ...cur,
              playerX: BATH_CENTER.x,
              playerY: BATH_CENTER.y,
              timeMinutes: nextTime,
              bathCountToday: nextBathCount,
            };
            isBathingRef.current = true;
            setIsBathing(true);
            soundEngine.playWater();
            setGame((prev) => {
              const maxStat = getMaxPlayerStat(getPlayerLevel(prev.xp));
              return {
                ...prev,
                playerX: BATH_CENTER.x,
                playerY: BATH_CENTER.y,
                timeMinutes: Math.min(DAY_MAX_MINUTES, prev.timeMinutes + 60),
                bathCountToday: (prev.bathCountToday ?? 0) + 1,
                stats: {
                  health: Math.min(maxStat, prev.stats.health + 20),
                  mood: Math.min(maxStat, prev.stats.mood + 20),
                  speed: Math.min(maxStat, prev.stats.speed + 20),
                },
              };
            });
            spawnBurst(BATH_CENTER.x, BATH_CENTER.y, 'WATER', '#38BDF8', 8);
            showToast(`Mandi 1 jam (${nextBathCount}/5): +20 Health, +20 Mood, +20 Speed!`);
          }
          break;
        }
        case 'WC': {
          const wcCount = cur.wcCountToday ?? 0;
          if (wcCount >= 2) {
            showToast('WC hari ini sudah maksimal (2/2).');
          } else {
            const nextWcCount = wcCount + 1;
            const nextTime = Math.min(DAY_MAX_MINUTES, cur.timeMinutes + 15);
            gameRef.current = {
              ...cur,
              timeMinutes: nextTime,
              wcCountToday: nextWcCount,
            };
            soundEngine.playWater();
            setGame((prev) => {
              const maxStat = getMaxPlayerStat(getPlayerLevel(prev.xp));
              const updatedCount = (prev.wcCountToday ?? 0) + 1;
              return {
                ...prev,
                timeMinutes: Math.min(DAY_MAX_MINUTES, prev.timeMinutes + 15),
                wcCountToday: updatedCount,
                stats: {
                  health: Math.min(maxStat, prev.stats.health + 10),
                  mood: Math.min(maxStat, prev.stats.mood + 10),
                  speed: Math.min(maxStat, prev.stats.speed + 10),
                },
              };
            });
            showToast(`WC 15 menit (${nextWcCount}/2): +10 Health, +10 Mood, +10 Speed!`);
          }
          break;
        }
        case 'WELL':
        case 'STREAM': {
          const maxCharges = 20;
          const selectedSlot = cur.inventory[cur.hotbarSelected];
          const selectedItem = selectedSlot ? ITEMS[selectedSlot.itemId] : null;
          soundEngine.playWater();
          triggerPlayerAction(selectedItem?.toolKind === 'WATERING_CAN' ? 'WATER' : 'HARVEST', 0.32);
          gameRef.current = { ...cur, wateringCanCharges: maxCharges };
          setGame((prev) => ({ ...prev, wateringCanCharges: maxCharges }));
          spawnBurst(cur.playerX, cur.playerY, 'WATER', '#38BDF8', 8);
          showToast(`Ember Siram terisi penuh (${maxCharges}/${maxCharges})!`);
          break;
        }
        case 'LAB_DOOR':
          showToast('Pintu Lab terkunci.');
          break;
        case 'MYSTERIOUS_CAVE':
          showToast(
            cur.upgrades.peakGateOpened
              ? 'Gua Misterius terbuka.'
              : 'Gua Misterius terkunci.'
          );
          break;
      }
    },
    [changeScene, exitBathing, showToast, spawnBurst, triggerPlayerAction]
  );

  // Harvest / chop / forage a world object (returns true if interaction succeeded)
  const interactWithWorldObject = useCallback(
    (objectId: string): boolean => {
      const cur = gameRef.current;
      const obj = cur.worldObjects.find((o) => o.id === objectId && o.scene === cur.scene);
      if (!obj) return false;
      if (!isWithinOneStepOfTile(cur.playerX, cur.playerY, obj.tx, obj.ty)) return false;

      const selectedSlot = cur.inventory[cur.hotbarSelected];
      const selectedItem = selectedSlot ? ITEMS[selectedSlot.itemId] : null;

      if (obj.kind === 'FORAGE') {
        const dropId = obj.itemId || 'jamur_liar';
        const dropQty = obj.quantity ?? 1;
        const { nextInventory, added } = addItemToBag(cur.inventory, cur.bagLevel, dropId, dropQty);
        if (added === 0) {
          soundEngine.playError();
          showToast('Tas penuh! Simpan barang di Lemari/Kulkas atau upgrade tas.');
          return false;
        }
        const kalabasFeedback =
          dropId === 'buah_kalabas'
            ? addKalabasWithXp(cur.xp, cur.xpKalabasRemainder, added)
            : { xp: cur.xp, xpKalabasRemainder: cur.xpKalabasRemainder, actualXpGain: 0 };
        const prevLv = getPlayerLevel(cur.xp);
        const nextLv = getPlayerLevel(kalabasFeedback.xp);
        soundEngine.playHarvest();
        faceTowardTile(obj.tx, obj.ty);
        triggerPlayerAction('HARVEST', 0.28);
        spawnBurst(obj.tx + 0.5, obj.ty + 0.5, 'SPARKLE', '#FDE047', 6);
        spawnFloatingText(
          obj.tx + 0.5,
          obj.ty,
          kalabasFeedback.actualXpGain > 0
            ? `+${added} ${ITEMS[dropId]?.name ?? dropId} (+${kalabasFeedback.actualXpGain} XP)`
            : dropId === 'buah_kalabas'
              ? `+${added} ${ITEMS[dropId]?.name ?? dropId} (${kalabasFeedback.xpKalabasRemainder}/100)`
              : `+${added} ${ITEMS[dropId]?.name ?? dropId}`
        );
        if (nextLv > prevLv) {
          showToast(`Naik ke Level ${nextLv}! (+${kalabasFeedback.actualXpGain} XP)`);
        } else if (kalabasFeedback.actualXpGain > 0) {
          showToast(`100 Buah Kalabas terkumpul! (+${kalabasFeedback.actualXpGain} XP)`);
        }
        const next: SaveData = {
          ...cur,
          xp: kalabasFeedback.xp,
          xpKalabasRemainder: kalabasFeedback.xpKalabasRemainder,
          inventory: nextInventory,
          worldObjects: cur.worldObjects.filter((o) => o.id !== obj.id),
        };
        gameRef.current = next;
        setGame(next);
        return true;
      }

      if (obj.kind === 'FRUIT_TREE') {
        if (!obj.harvestReady) {
          showToast('Pohon belum berbuah hari ini.');
          return false;
        }
        const fruitId = obj.itemId || 'buah_kalabas';
        const qty = fruitId === 'buah_kalabas' ? 2 : 1;
        const { nextInventory, added } = addItemToBag(cur.inventory, cur.bagLevel, fruitId, qty);
        if (added === 0) {
          soundEngine.playError();
          showToast('Tas penuh!');
          return false;
        }
        const kalabasFeedback =
          fruitId === 'buah_kalabas'
            ? addKalabasWithXp(cur.xp, cur.xpKalabasRemainder, added)
            : { xp: cur.xp, xpKalabasRemainder: cur.xpKalabasRemainder, actualXpGain: 0 };
        const prevLv = getPlayerLevel(cur.xp);
        const nextLv = getPlayerLevel(kalabasFeedback.xp);
        soundEngine.playHarvest();
        faceTowardTile(obj.tx, obj.ty);
        triggerPlayerAction('HARVEST', 0.32);
        spawnBurst(obj.tx + 0.5, obj.ty + 0.3, 'LEAF', '#4ADE80', 8);
        spawnFloatingText(
          obj.tx + 0.5,
          obj.ty - 0.3,
          kalabasFeedback.actualXpGain > 0
            ? `+${added} ${ITEMS[fruitId]?.name ?? fruitId} (+${kalabasFeedback.actualXpGain} XP)`
            : fruitId === 'buah_kalabas'
              ? `+${added} ${ITEMS[fruitId]?.name ?? fruitId} (${kalabasFeedback.xpKalabasRemainder}/100)`
              : `+${added} ${ITEMS[fruitId]?.name ?? fruitId}`
        );
        if (nextLv > prevLv) {
          showToast(`Naik ke Level ${nextLv}! (+${kalabasFeedback.actualXpGain} XP)`);
        } else if (kalabasFeedback.actualXpGain > 0) {
          showToast(`100 Buah Kalabas terkumpul! (+${kalabasFeedback.actualXpGain} XP)`);
        }
        const next: SaveData = {
          ...cur,
          xp: kalabasFeedback.xp,
          xpKalabasRemainder: kalabasFeedback.xpKalabasRemainder,
          inventory: nextInventory,
          worldObjects: cur.worldObjects.map((o) =>
            o.id === obj.id ? { ...o, harvestReady: false, regrowTimer: 0 } : o
          ),
        };
        gameRef.current = next;
        setGame(next);
        return true;
      }

      if (obj.kind === 'WEED') {
        soundEngine.playChop();
        faceTowardTile(obj.tx, obj.ty);
        triggerPlayerAction(resolveActionKindForHeldItem(selectedItem, 'HARVEST'), 0.25);
        spawnBurst(obj.tx + 0.5, obj.ty + 0.5, 'LEAF', '#22C55E', 6);
        const next: SaveData = {
          ...cur,
          worldObjects: cur.worldObjects.filter((o) => o.id !== obj.id),
        };
        gameRef.current = next;
        setGame(next);
        return true;
      }

      if (obj.kind === 'TWIG') {
        const { nextInventory, added } = addItemToBag(cur.inventory, cur.bagLevel, 'kayu_hutan', 1);
        if (added === 0) {
          soundEngine.playError();
          showToast('Tas penuh!');
          return false;
        }
        soundEngine.playChop();
        faceTowardTile(obj.tx, obj.ty);
        triggerPlayerAction(resolveActionKindForHeldItem(selectedItem, 'HARVEST'), 0.25);
        spawnBurst(obj.tx + 0.5, obj.ty + 0.5, 'DUST', '#D97706', 5);
        spawnFloatingText(obj.tx + 0.5, obj.ty, '+1 Kayu');
        const next: SaveData = {
          ...cur,
          inventory: nextInventory,
          worldObjects: cur.worldObjects.filter((o) => o.id !== obj.id),
        };
        gameRef.current = next;
        setGame(next);
        return true;
      }

      if (obj.kind === 'TREE') {
        if (selectedItem?.toolKind !== 'AXE') {
          showToast('Gunakan Kapak (slot 3) untuk menebang pohon!');
          return false;
        }
        soundEngine.playChop();
        faceTowardTile(obj.tx, obj.ty);
        triggerPlayerAction('AXE', 0.32);
        shakeRef.current = 4;
        spawnBurst(obj.tx + 0.5, obj.ty + 0.4, 'LEAF', '#4ADE80', 7);
        const nextHp = obj.hp - 1;
        if (nextHp <= 0) {
          const { nextInventory, added } = addItemToBag(cur.inventory, cur.bagLevel, 'kayu_hutan', 4);
          if (added === 0) {
            soundEngine.playError();
            showToast('Tas penuh!');
            return false;
          }
          spawnFloatingText(obj.tx + 0.5, obj.ty, '+4 Kayu (-20 HP)');
          const next: SaveData = {
            ...cur,
            inventory: nextInventory,
            stats: { ...cur.stats, health: Math.max(5, cur.stats.health - 20) },
            worldObjects: cur.worldObjects.filter((o) => o.id !== obj.id),
          };
          gameRef.current = next;
          setGame(next);
        } else {
          const next: SaveData = {
            ...cur,
            worldObjects: cur.worldObjects.map((o) =>
              o.id === obj.id ? { ...o, hp: nextHp } : o
            ),
          };
          gameRef.current = next;
          setGame(next);
        }
        return true;
      }

      if (obj.kind === 'ROCK') {
        soundEngine.playChop();
        faceTowardTile(obj.tx, obj.ty);
        triggerPlayerAction(resolveActionKindForHeldItem(selectedItem, 'STRIKE'), 0.3);
        shakeRef.current = 3;
        spawnBurst(obj.tx + 0.5, obj.ty + 0.5, 'DUST', '#94A3B8', 6);
        const nextHp = obj.hp - 1;
        if (nextHp <= 0) {
          const { nextInventory, added } = addItemToBag(cur.inventory, cur.bagLevel, 'batu_alam', 2);
          if (added === 0) {
            soundEngine.playError();
            showToast('Tas penuh!');
            return false;
          }
          spawnFloatingText(obj.tx + 0.5, obj.ty, '+2 Batu');
          const next: SaveData = {
            ...cur,
            inventory: nextInventory,
            worldObjects: cur.worldObjects.filter((o) => o.id !== obj.id),
          };
          gameRef.current = next;
          setGame(next);
        } else {
          const next: SaveData = {
            ...cur,
            worldObjects: cur.worldObjects.map((o) =>
              o.id === obj.id ? { ...o, hp: nextHp } : o
            ),
          };
          gameRef.current = next;
          setGame(next);
        }
        return true;
      }
      return false;
    },
    [addItemToBag, addKalabasWithXp, faceTowardTile, resolveActionKindForHeldItem, showToast, spawnBurst, spawnFloatingText, triggerPlayerAction]
  );

  const getPlotActionIntent = useCallback(
    (cur: SaveData, tx: number, ty: number, dist: number): 'ACT' | 'ERROR_FEEDBACK' | 'WALK' => {
      const key = `${cur.scene}:${tx}:${ty}`;
      const existingPlot = cur.plots[key];
      if (existingPlot?.readyToHarvest && existingPlot.cropId) return 'ACT';
      if (existingPlot?.wilted) return 'ACT';

      const selectedSlot = cur.inventory[cur.hotbarSelected];
      const selectedItem = selectedSlot ? ITEMS[selectedSlot.itemId] : null;
      if (!selectedItem) return 'WALK';

      if (selectedItem.toolKind === 'HOE') {
        return !existingPlot?.tilled ? 'ACT' : 'WALK';
      }
      if (selectedItem.toolKind === 'WATERING_CAN') {
        if (existingPlot?.tilled && !existingPlot.watered) {
          return cur.wateringCanCharges > 0 ? 'ACT' : 'ERROR_FEEDBACK';
        }
        return 'WALK';
      }
      if (selectedItem.category === 'SEED' && selectedItem.cropId) {
        const crop = CROPS[selectedItem.cropId];
        if (!crop) return 'WALK';
        if (existingPlot?.tilled && !existingPlot.cropId) {
          return crop.season === cur.season ? 'ACT' : 'ERROR_FEEDBACK';
        }
        if (!existingPlot?.tilled && dist <= 0.75) {
          return 'ERROR_FEEDBACK';
        }
        return 'WALK';
      }
      if (selectedItem.id === 'pupuk_kompos') {
        return existingPlot?.tilled && !existingPlot.fertilized ? 'ACT' : 'WALK';
      }
      return 'WALK';
    },
    []
  );

  // Farm plot interaction (till / plant / water / fertilize / harvest)
  const interactWithPlot = useCallback(
    (tx: number, ty: number): boolean => {
      const cur = gameRef.current;
      if (cur.scene !== 'FARM' && cur.scene !== 'ORCHARD') return false;
      const map = SCENE_MAPS[cur.scene];
      const tile = map.tiles[ty]?.[tx];
      if (!tile) return false;

      const isFarmable =
        (cur.scene === 'FARM' && tile === 'FARM_ZONE') ||
        (cur.scene === 'ORCHARD' && tile === 'VOLCANIC_ZONE');
      if (!isFarmable) return false;
      if (!isWithinOneStepOfTile(cur.playerX, cur.playerY, tx, ty)) return false;

      const key = `${cur.scene}:${tx}:${ty}`;
      const existingPlot = cur.plots[key];
      const selectedSlot = cur.inventory[cur.hotbarSelected];
      const selectedItem = selectedSlot ? ITEMS[selectedSlot.itemId] : null;

      // 1. Harvest ready crop (or clear wilted crop)
      if (existingPlot?.readyToHarvest && existingPlot.cropId) {
        const crop = CROPS[existingPlot.cropId];
        if (!crop) return false;
        const yieldQty = existingPlot.fertilized ? 2 : 1;
        const { nextInventory, added } = addItemToBag(
          cur.inventory,
          cur.bagLevel,
          crop.harvestId,
          yieldQty
        );
        if (added === 0) {
          soundEngine.playError();
          showToast('Tas penuh! Kosongkan tas sebelum memanen.');
          return false;
        }
        soundEngine.playHarvest();
        faceTowardTile(tx, ty);
        triggerPlayerAction(selectedItem?.toolKind === 'SCYTHE' ? 'SCYTHE' : 'HARVEST', 0.4);
        spawnTileEffect(tx, ty, 'HARVEST', 0.45);
        spawnBurst(tx + 0.5, ty + 0.5, 'SPARKLE', '#FDE047', 8);
        spawnFarmBurst(tx, ty, 'LEAF', '#4ADE80', 5, {
          gravity: 150,
          speedX: 46,
          speedYMin: 48,
          speedYMax: 84,
        });
        const harvestCost = added * 5;
        spawnFloatingText(tx + 0.5, ty, `+${yieldQty} ${crop.name} (-${harvestCost} HP)`, '#4ADE80');

        const buildHarvestedPlot = (prevPlot: PlotState): PlotState =>
          crop.regrowDays
            ? {
                ...prevPlot,
                readyToHarvest: false,
                growthProgress: Math.max(0, crop.growthDays - crop.regrowDays),
              }
            : {
                ...prevPlot,
                cropId: null,
                growthProgress: 0,
                readyToHarvest: false,
                fertilized: false,
              };

        gameRef.current = {
          ...cur,
          inventory: nextInventory,
          stats: {
            ...cur.stats,
            health: Math.max(5, cur.stats.health - harvestCost),
          },
          plots: { ...cur.plots, [key]: buildHarvestedPlot(existingPlot) },
        };

        setGame((prev) => {
          const prevPlot = prev.plots[key];
          if (!prevPlot) return prev;
          return {
            ...prev,
            inventory: nextInventory,
            stats: {
              ...prev.stats,
              health: Math.max(5, prev.stats.health - harvestCost),
            },
            plots: { ...prev.plots, [key]: buildHarvestedPlot(prevPlot) },
          };
        });
        return true;
      }

      if (existingPlot?.wilted) {
        soundEngine.playChop();
        faceTowardTile(tx, ty);
        triggerPlayerAction(resolveActionKindForHeldItem(selectedItem, 'HARVEST'), 0.32);
        spawnTileEffect(tx, ty, 'CLEAR', 0.36);
        spawnFarmBurst(tx, ty, 'DUST', '#78350F', 6, {
          gravity: 190,
          speedX: 40,
          speedYMin: 36,
          speedYMax: 68,
        });
        gameRef.current = {
          ...cur,
          plots: {
            ...cur.plots,
            [key]: { ...existingPlot, cropId: null, growthProgress: 0, readyToHarvest: false, wilted: false, dryDays: 0 },
          },
        };
        setGame((prev) => {
          const p = prev.plots[key];
          if (!p) return prev;
          return {
            ...prev,
            plots: {
              ...prev.plots,
              [key]: { ...p, cropId: null, growthProgress: 0, readyToHarvest: false, wilted: false, dryDays: 0 },
            },
          };
        });
        showToast('Tanaman layu dibersihkan.');
        return true;
      }

      // 2. Hoe -> Till
      if (selectedItem?.toolKind === 'HOE') {
        if (!existingPlot?.tilled) {
          const rainNow = WEATHER_LABELS[cur.weather].watersCrops;
          const newPlot: PlotState = {
            key,
            scene: cur.scene as 'FARM' | 'ORCHARD',
            tx,
            ty,
            tilled: true,
            watered: rainNow || (cur.robot.owned && cur.scene === 'FARM'),
            fertilized: false,
            dryDays: 0,
            cropId: null,
            growthProgress: 0,
            readyToHarvest: false,
            wilted: false,
          };
          gameRef.current = {
            ...cur,
            plots: { ...cur.plots, [key]: newPlot },
            stats: {
              ...cur.stats,
              health: Math.max(5, cur.stats.health - 15),
            },
          };
          setGame((prev) => {
            if (prev.plots[key]?.tilled) return prev;
            return {
              ...prev,
              plots: {
                ...prev.plots,
                [key]: {
                  ...newPlot,
                  scene: prev.scene as 'FARM' | 'ORCHARD',
                  watered: rainNow || (prev.robot.owned && prev.scene === 'FARM'),
                },
              },
              stats: {
                ...prev.stats,
                health: Math.max(5, prev.stats.health - 15),
              },
            };
          });
          soundEngine.playHoe();
          faceTowardTile(tx, ty);
          triggerPlayerAction('HOE', 0.42);
          shakeRef.current = Math.max(shakeRef.current, 1.8);
          spawnTileEffect(tx, ty, 'TILL', 0.42);
          spawnFarmBurst(tx, ty, 'DUST', '#92400E', 7, {
            gravity: 220,
            speedX: 48,
            speedYMin: 46,
            speedYMax: 92,
            sizeMin: 2.8,
            sizeMax: 4.8,
          });
          spawnFarmBurst(tx, ty, 'SEED', '#78350F', 5, {
            gravity: 250,
            speedX: 44,
            speedYMin: 56,
            speedYMax: 98,
            sizeMin: 2.2,
            sizeMax: 3.6,
          });
          return true;
        }
        return false;
      }

      // 3. Watering Can -> Water
      if (selectedItem?.toolKind === 'WATERING_CAN') {
        if (cur.wateringCanCharges <= 0) {
          soundEngine.playError();
          showToast('Ember Siram kosong! Isi ulang di Sumur atau Sungai.');
          return false;
        }
        if (existingPlot && existingPlot.tilled && !existingPlot.watered) {
          gameRef.current = {
            ...cur,
            plots: { ...cur.plots, [key]: { ...existingPlot, watered: true, dryDays: 0 } },
            wateringCanCharges: cur.wateringCanCharges - 1,
            stats: {
              ...cur.stats,
              health: Math.max(5, cur.stats.health - 10),
            },
          };
          setGame((prev) => {
            const p = prev.plots[key];
            if (!p || !p.tilled || p.watered || prev.wateringCanCharges <= 0) return prev;
            return {
              ...prev,
              plots: { ...prev.plots, [key]: { ...p, watered: true, dryDays: 0 } },
              wateringCanCharges: prev.wateringCanCharges - 1,
              stats: {
                ...prev.stats,
                health: Math.max(5, prev.stats.health - 10),
              },
            };
          });
          soundEngine.playWater();
          faceTowardTile(tx, ty);
          triggerPlayerAction('WATER', 0.44);
          spawnTileEffect(tx, ty, 'WATER', 0.52);
          spawnFarmBurst(tx, ty, 'WATER', '#38BDF8', 9, {
            gravity: 230,
            speedX: 38,
            speedYMin: 42,
            speedYMax: 84,
            sizeMin: 2.4,
            sizeMax: 4.0,
            lifeMin: 0.36,
            lifeMax: 0.56,
          });
          return true;
        }
        return false;
      }

      // 4. Plant Seed
      if (selectedItem?.category === 'SEED' && selectedItem.cropId) {
        const crop = CROPS[selectedItem.cropId];
        if (!crop) return false;
        if (crop.season !== cur.season) {
          soundEngine.playError();
          showToast(`Bibit ${crop.name} hanya tumbuh di musim ${SEASONS[crop.season].name}!`);
          return false;
        }
        if (!existingPlot?.tilled) {
          soundEngine.playError();
          showToast('Cangkul tanahnya terlebih dahulu sebelum menanam bibit!');
          return false;
        }
        if (existingPlot.cropId) {
          showToast('Petak ini sudah ditanami.');
          return false;
        }
        soundEngine.playPlant();
        faceTowardTile(tx, ty);
        triggerPlayerAction('PLANT', 0.42);
        spawnTileEffect(tx, ty, 'PLANT', 0.48);
        spawnFarmBurst(tx, ty, 'SEED', '#BEF264', 7, {
          gravity: 215,
          speedX: 34,
          speedYMin: 46,
          speedYMax: 80,
          sizeMin: 2.2,
          sizeMax: 3.4,
        });
        spawnBurst(tx + 0.5, ty + 0.5, 'LEAF', '#4ADE80', 4);
        const plantedPlot: PlotState = {
          ...existingPlot,
          cropId: crop.id,
          growthProgress: 0,
          readyToHarvest: false,
          wilted: false,
          dryDays: 0,
        };
        gameRef.current = {
          ...cur,
          inventory: removeItemFromBag(cur.inventory, selectedItem.id, 1),
          plots: { ...cur.plots, [key]: plantedPlot },
        };
        setGame((prev) => {
          const p = prev.plots[key];
          if (!p || !p.tilled || p.cropId) return prev;
          return {
            ...prev,
            inventory: removeItemFromBag(prev.inventory, selectedItem.id, 1),
            plots: {
              ...prev.plots,
              [key]: {
                ...p,
                cropId: crop.id,
                growthProgress: 0,
                readyToHarvest: false,
                wilted: false,
                dryDays: 0,
              },
            },
          };
        });
        return true;
      }

      // 5. Fertilizer
      if (selectedItem?.id === 'pupuk_kompos') {
        if (!existingPlot?.tilled || existingPlot.fertilized) {
          showToast(existingPlot?.fertilized ? 'Petak ini sudah diberi pupuk.' : 'Cangkul tanah dahulu.');
          return false;
        }
        soundEngine.playPlant();
        faceTowardTile(tx, ty);
        triggerPlayerAction('PLANT', 0.38);
        spawnTileEffect(tx, ty, 'FERTILIZE', 0.48);
        spawnFarmBurst(tx, ty, 'SEED', '#A3E635', 7, {
          gravity: 205,
          speedX: 36,
          speedYMin: 44,
          speedYMax: 78,
          sizeMin: 2.4,
          sizeMax: 3.8,
        });
        spawnBurst(tx + 0.5, ty + 0.5, 'SPARKLE', '#84CC16', 5);
        gameRef.current = {
          ...cur,
          inventory: removeItemFromBag(cur.inventory, 'pupuk_kompos', 1),
          plots: { ...cur.plots, [key]: { ...existingPlot, fertilized: true } },
        };
        setGame((prev) => ({
          ...prev,
          inventory: removeItemFromBag(prev.inventory, 'pupuk_kompos', 1),
          plots: {
            ...prev.plots,
            [key]: { ...prev.plots[key], fertilized: true },
          },
        }));
        return true;
      }
      return false;
    },
    [
      addItemToBag,
      faceTowardTile,
      removeItemFromBag,
      resolveActionKindForHeldItem,
      showToast,
      spawnBurst,
      spawnFarmBurst,
      spawnFloatingText,
      spawnTileEffect,
      triggerPlayerAction,
    ]
  );

  // Catch fish in FOREST / AREA_1A river
  const catchFishById = useCallback(
    (fishId: string) => {
      const fish = riverFishRef.current.find((f) => f.id === fishId);
      if (!fish) return false;
      const cur = gameRef.current;
      if (!isPlayerNearFish(cur.playerX, cur.playerY, fish.x, fish.y)) return false;

      const { nextInventory, added } = addItemToBag(cur.inventory, cur.bagLevel, fish.kind, 1);
      if (added === 0) {
        soundEngine.playError();
        showToast('Tas penuh!');
        return true;
      }

      fishTenMinAccumRef.current += 10;
      fishTwentyMinAccumRef.current += 10;
      const tenTicks = Math.floor(fishTenMinAccumRef.current / 10);
      fishTenMinAccumRef.current %= 10;
      const twentyTicks = Math.floor(fishTwentyMinAccumRef.current / 20);
      fishTwentyMinAccumRef.current %= 20;

      const hpLoss = tenTicks * 5;
      const moodLoss = tenTicks * 10;
      const speedLoss = twentyTicks * 5;

      soundEngine.playHarvest();
      faceTowardTile(Math.floor(fish.x), Math.floor(fish.y));
      triggerPlayerAction('HARVEST', 0.3);
      spawnBurst(fish.x, fish.y, 'WATER', '#38BDF8', 10);
      const itemName = ITEMS[fish.kind]?.name ?? fish.kind;
      const drainParts: string[] = [];
      if (hpLoss > 0) drainParts.push(`-${hpLoss} HP`);
      if (moodLoss > 0) drainParts.push(`-${moodLoss} Mood`);
      if (speedLoss > 0) drainParts.push(`-${speedLoss} Speed`);
      spawnFloatingText(
        fish.x,
        fish.y,
        drainParts.length > 0 ? `+1 ${itemName} (${drainParts.join(', ')})` : `+1 ${itemName}`,
        '#7DD3FC'
      );
      riverFishRef.current = riverFishRef.current.filter((f) => f.id !== fish.id);
      const next: SaveData = {
        ...cur,
        timeMinutes: Math.min(DAY_MAX_MINUTES, cur.timeMinutes + 10),
        inventory: nextInventory,
        stats: {
          health: Math.max(5, cur.stats.health - hpLoss),
          mood: Math.max(5, cur.stats.mood - moodLoss),
          speed: Math.max(5, cur.stats.speed - speedLoss),
        },
      };
      gameRef.current = next;
      setGame(next);
      return true;
    },
    [addItemToBag, faceTowardTile, showToast, spawnBurst, spawnFloatingText, triggerPlayerAction]
  );

  const getActiveRobotPos = useCallback((cur: SaveData): { scene: SceneId; x: number; y: number } => {
    if (cur.robot.owned) {
      return { scene: 'FARM', x: ROBOT_FARM_POS.x, y: ROBOT_FARM_POS.y };
    }
    const rr = robotRuntimeRef.current;
    return { scene: rr.scene, x: rr.x, y: rr.y };
  }, []);

  const buildSceneColliders = useCallback(
    (
      scene: SceneId,
      curState: SaveData,
      opts?: { includePlayer?: boolean; playerX?: number; playerY?: number }
    ): DynamicCollider[] => {
      const list: DynamicCollider[] = [];
      if (opts?.includePlayer && curState.scene === scene) {
        list.push({
          id: 'player',
          x: opts.playerX ?? curState.playerX,
          y: opts.playerY ?? curState.playerY,
          radius: PLAYER_COLLISION_RADIUS,
          isPlayer: true,
        });
      }
      if (!curState.robot.defeatedToday) {
        const activeRobot = getActiveRobotPos(curState);
        if (activeRobot.scene === scene) {
          list.push({
            id: 'robot',
            x: activeRobot.x,
            y: activeRobot.y,
            radius: ROBOT_TANAH_COLLISION_RADIUS,
          });
        }
      }
      const vidia = vidiaRuntimeRef.current;
      if (scene === 'AREA_1A' && vidia.visible) {
        list.push({ id: 'vidia', x: vidia.x, y: vidia.y, radius: NPC_COLLISION_RADIUS });
      }
      const nidya = nidyaRuntimeRef.current;
      if (nidya.visible && nidya.scene === scene) {
        list.push({ id: 'nidya', x: nidya.x, y: nidya.y, radius: NPC_COLLISION_RADIUS });
        list.push({
          id: 'robotApi',
          x: nidya.guardX,
          y: nidya.guardY,
          radius: ROBOT_API_COLLISION_RADIUS,
        });
      }
      const buNurwati = buNurwatiRuntimeRef.current;
      if (buNurwati.visible && buNurwati.scene === scene) {
        list.push({ id: 'buNurwati', x: buNurwati.x, y: buNurwati.y, radius: NPC_COLLISION_RADIUS });
      }
      const joni = joniRuntimeRef.current;
      if (joni.visible && joni.scene === scene) {
        list.push({ id: 'joni', x: joni.x, y: joni.y, radius: NPC_COLLISION_RADIUS });
      }
      const pakWandi = pakWandiRuntimeRef.current;
      if (pakWandi.visible && pakWandi.scene === scene) {
        list.push({ id: 'pakWandi', x: pakWandi.x, y: pakWandi.y, radius: NPC_COLLISION_RADIUS });
      }
      const maharani = maharaniRuntimeRef.current;
      if (maharani.visible && maharani.scene === scene) {
        list.push({ id: 'maharani_cs', x: maharani.x, y: maharani.y, radius: NPC_COLLISION_RADIUS });
      }
      const riana = rianaRuntimeRef.current;
      if (riana.visible && riana.scene === scene) {
        list.push({ id: 'riana_gm', x: riana.x, y: riana.y, radius: NPC_COLLISION_RADIUS });
      }
      const wahyu = wahyuRuntimeRef.current;
      if (wahyu.visible && wahyu.scene === scene) {
        list.push({ id: 'wahyu', x: wahyu.x, y: wahyu.y, radius: NPC_COLLISION_RADIUS });
      }
      const bangDwi = bangDwiRuntimeRef.current;
      if (bangDwi.visible && bangDwi.scene === scene) {
        list.push({ id: 'bangDwi', x: bangDwi.x, y: bangDwi.y, radius: NPC_COLLISION_RADIUS });
      }
      const tetehTina = tetehTinaRuntimeRef.current;
      if (tetehTina.visible && tetehTina.scene === scene) {
        list.push({
          id: 'tetehTina',
          x: tetehTina.x,
          y: tetehTina.y,
          radius: NPC_COLLISION_RADIUS,
        });
      }
      const hr = hartoRiniRuntimeRef.current;
      if (hr.visible && hr.scene === scene) {
        list.push({ id: 'pakHarto', x: hr.hartoX, y: hr.hartoY, radius: NPC_COLLISION_RADIUS });
        list.push({ id: 'buRini', x: hr.riniX, y: hr.riniY, radius: NPC_COLLISION_RADIUS });
      }
      if (scene === 'AREA_3A_WEST') {
        const ps = pakSenoRuntimeRef.current;
        list.push({
          id: 'pakSeno',
          x: ps.x,
          y: ps.y,
          radius: NPC_COLLISION_RADIUS,
        });
      }
      return list;
    },
    [getActiveRobotPos]
  );

  // Combat / Robot interaction
  const applyRobotDamage = useCallback(
    (damage: number) => {
      const cur = gameRef.current;
      const activeRobot = getActiveRobotPos(cur);
      if (cur.scene !== activeRobot.scene || isRobotHelpingFarm(cur.robot) || cur.robot.defeatedToday) return;
      const nextHp = Math.max(0, cur.robot.hp - damage);
      if (nextHp > 0) {
        const next: SaveData = { ...cur, robot: { ...cur.robot, hp: nextHp } };
        gameRef.current = next;
        setGame(next);
        return;
      }

      const rr = robotRuntimeRef.current;
      const isNightPatrol =
        cur.timeMinutes >= NIGHT_PATROL_START_MINUTES || rr.mode !== 'LAB_GUARD';
      const rewardChoices = isNightPatrol ? ([10, 15, 30] as const) : ([5, 10, 25] as const);
      const qty = rewardChoices[Math.floor(Math.random() * rewardChoices.length)];
      const bonusGold = isNightPatrol ? 200 : 0;
      const { nextInventory, added } = addItemToBag(cur.inventory, cur.bagLevel, 'buah_kalabas', qty);
      const { xp: kalabasXp, xpKalabasRemainder, actualXpGain } = addKalabasWithXp(
        cur.xp,
        cur.xpKalabasRemainder,
        added
      );
      const goldResult = addMoneyAndXp(
        { ...cur, xp: kalabasXp },
        bonusGold
      );
      const prevLv = getPlayerLevel(cur.xp);
      const nextLv = getPlayerLevel(goldResult.xp);
      const next: SaveData = {
        ...cur,
        gold: goldResult.gold,
        xp: goldResult.xp,
        xpMoneyRemainder: goldResult.xpMoneyRemainder,
        xpKalabasRemainder,
        inventory: nextInventory,
        robot: { ...cur.robot, hp: 0, defeatedToday: true },
      };
      gameRef.current = next;
      setGame(next);
      robotInCombatRef.current = false;
      rr.raidDoneTonight = true;

      const cropsStolenCount = rr.stolenReadyCount + rr.stolenGrowingCount;
      soundEngine.playRobotDefeat();
      spawnBurst(activeRobot.x, activeRobot.y - 1, 'SPARKLE', '#FDE047', 16);
      if (added > 0) {
        spawnFloatingText(
          activeRobot.x,
          activeRobot.y - 1.5,
          bonusGold > 0
            ? `+${added} Buah Kalabas & +${bonusGold}G!`
            : actualXpGain > 0
            ? `+${added} Buah Kalabas! (+${actualXpGain} XP)`
            : `+${added} Buah Kalabas! (${xpKalabasRemainder}/100)`,
          '#BEF264'
        );
        if (isNightPatrol && cropsStolenCount === 0) {
          showToast(
            `Robot Mecha dicegat sebelum mencuri kebun! Bonus malam: +${added} Buah Kalabas & +${bonusGold}G!`
          );
        } else if (nextLv > prevLv) {
          showToast(
            `Robot Mecha dikalahkan! +${added} Buah Kalabas${bonusGold > 0 ? ` +${bonusGold}G` : ''} & Naik Level ${nextLv}!`
          );
        } else {
          showToast(
            bonusGold > 0
              ? `Robot Mecha dikalahkan! Bonus malam: +${added} Buah Kalabas & +${bonusGold}G!`
              : actualXpGain > 0
              ? `Robot Mecha dikalahkan! Mendapat +${added} Buah Kalabas (+${actualXpGain} XP)!`
              : `Robot Mecha dikalahkan! Mendapat +${added} Buah Kalabas (${xpKalabasRemainder}/100)`
          );
        }
      } else {
        spawnFloatingText(
          activeRobot.x,
          activeRobot.y - 1.5,
          bonusGold > 0 ? `+${bonusGold}G (Tas penuh!)` : 'Tas penuh!',
          '#F87171'
        );
        showToast(
          bonusGold > 0
            ? `Robot Mecha dikalahkan (+${bonusGold}G), tetapi tas penuh sehingga Buah Kalabas gagal masuk tas!`
            : 'Robot Mecha dikalahkan, tetapi tas penuh sehingga Buah Kalabas gagal masuk tas!'
        );
      }
    },
    [addItemToBag, addKalabasWithXp, addMoneyAndXp, getActiveRobotPos, showToast, spawnBurst, spawnFloatingText]
  );

  const attackRobot = useCallback(() => {
    const cur = gameRef.current;
    const activeRobot = getActiveRobotPos(cur);
    if (cur.scene !== activeRobot.scene || isRobotHelpingFarm(cur.robot) || cur.robot.defeatedToday) return;
    if (!isPlayerNearRobot(cur.scene, cur.playerX, cur.playerY, activeRobot)) {
      showToast('Dekati Robot Mecha hingga 1 langkah untuk menyerang!');
      return;
    }

    const selected = cur.inventory[cur.hotbarSelected];
    const item = selected ? ITEMS[selected.itemId] : null;

    if (item?.weaponKind === 'RIFLE') {
      const dx = activeRobot.x - cur.playerX;
      const dy = activeRobot.y - cur.playerY;
      const len = Math.max(0.01, Math.hypot(dx, dy));
      soundEngine.playGunshot();
      triggerPlayerAction('RIFLE', 0.28);
      robotInCombatRef.current = true;
      projectilesRef.current.push({
        x: cur.playerX,
        y: cur.playerY - 0.3,
        vx: (dx / len) * 14,
        vy: (dy / len) * 14,
        life: 1.1,
        fromPlayer: true,
        damage: 45,
        color: '#38BDF8',
      });
      return;
    }

    const dmg = item?.weaponKind === 'SWORD' ? 38 : item?.toolKind === 'AXE' || item?.toolKind === 'SCYTHE' ? 14 : 10;
    soundEngine.playSword();
    soundEngine.playRobotHit();
    faceTowardTile(Math.floor(activeRobot.x), Math.floor(activeRobot.y));
    triggerPlayerAction(resolveActionKindForHeldItem(item, 'STRIKE'), 0.3);
    robotInCombatRef.current = true;
    robotHitFlashRef.current = 1;
    shakeRef.current = 5;
    spawnFloatingText(activeRobot.x, activeRobot.y - 1.2, `-${dmg}`, '#F87171');
    applyRobotDamage(dmg);
  }, [applyRobotDamage, faceTowardTile, getActiveRobotPos, resolveActionKindForHeldItem, showToast, spawnFloatingText, triggerPlayerAction]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (typeof e.key !== 'string' || !e.key) return;
      if (phaseRef.current === 'PLAYING') {
        soundEngine.startBgm();
      }
      if (e.key === 'Escape') {
        if (
          phaseRef.current === 'PLAYING' &&
          gameRef.current.scene === 'ARCADE_ARENA'
        ) {
          return;
        }
        if (phaseRef.current === 'PLAYING') setPhase('PAUSED');
        else if (phaseRef.current === 'ENCYCLOPEDIA_OPEN') setPhase('PAUSED');
        else if (
          [
            'PAUSED',
            'PC_OPEN',
            'BACKPACK_OPEN',
            'CABINET_OPEN',
            'FRIDGE_OPEN',
            'SLEEP_CONFIRM',
            'ROBOT_RECRUIT',
            'MAP_OPEN',
            'KBT_OPEN',
            'VENDING_OPEN',
            'NPC_TALK',
            'VIDIA_OPEN',
            'NIDYA_OPEN',
            'BU_NURWATI_OPEN',
            'JONI_OPEN',
            'PAK_WANDI_OPEN',
            'SENO_OPEN',
            'WAHYU_OPEN',
            'BANG_DWI_OPEN',
            'TETEH_TINA_OPEN',
            'HARTO_RINI_OPEN',
            'MAHARANI_OPEN',
            'RIANA_OPEN',
            'PT3_OPEN',
            'ARCADE_OPEN',
          ].includes(phaseRef.current)
        ) {
          setActiveNpcTalk(null);
          setPhase('PLAYING');
        }
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        if (
          phaseRef.current === 'PLAYING' &&
          gameRef.current.scene === 'ARCADE_ARENA'
        ) {
          return;
        }
        if (phaseRef.current === 'PLAYING') {
          setPhase('MAP_OPEN');
          return;
        }
        if (phaseRef.current === 'MAP_OPEN') {
          setPhase('PLAYING');
          return;
        }
      }

      if (phaseRef.current !== 'PLAYING') return;

      if (gameRef.current.scene === 'ARCADE_ARENA') {
        const lowerArenaKey = e.key.toLowerCase();
        if (
          e.key === ' ' ||
          e.key === 'Enter' ||
          lowerArenaKey === 'arrowup' ||
          lowerArenaKey === 'arrowdown' ||
          lowerArenaKey === 'arrowleft' ||
          lowerArenaKey === 'arrowright'
        ) {
          e.preventDefault();
        }
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        keysRef.current.clear();
        return;
      }

      if (e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1;
        setGame((prev) => ({ ...prev, hotbarSelected: idx }));
        return;
      }

      if (e.key === 'b' || e.key === 'B' || e.key === 'i' || e.key === 'I') {
        setPhase('BACKPACK_OPEN');
        return;
      }

      if (e.key === 'h' || e.key === 'H') {
        setHudHidden((prev) => !prev);
        return;
      }

      const lowerKey = e.key.toLowerCase();
      if (
        lowerKey === 'arrowup' ||
        lowerKey === 'arrowdown' ||
        lowerKey === 'arrowleft' ||
        lowerKey === 'arrowright'
      ) {
        e.preventDefault();
      }
      keysRef.current.add(lowerKey);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (typeof e.key !== 'string' || !e.key) return;
      keysRef.current.delete(e.key.toLowerCase());
    };

    const onClearInputs = () => {
      keysRef.current.clear();
      pointerDownRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerup', onClearInputs);
    window.addEventListener('blur', onClearInputs);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerup', onClearInputs);
      window.removeEventListener('blur', onClearInputs);
    };
  }, []);

  useEffect(() => {
    if (phase !== 'PLAYING') {
      keysRef.current.clear();
      pointerDownRef.current = false;
    }
  }, [phase]);

  const selectBotItemSlot = useCallback((predicate: (itemId: string) => boolean): boolean => {
    const cur = gameRef.current;
    const idx = cur.inventory.findIndex((s) => predicate(s.itemId));
    if (idx < 0) return false;
    if (idx < 9) {
      if (cur.hotbarSelected !== idx) {
        gameRef.current = { ...cur, hotbarSelected: idx };
        setGame((prev) => ({ ...prev, hotbarSelected: idx }));
      }
      return true;
    }
    const targetHotbarIdx = 4;
    const swapped = cur.inventory.map((s) => ({ ...s }));
    const tmp = swapped[targetHotbarIdx];
    swapped[targetHotbarIdx] = swapped[idx];
    swapped[idx] = tmp;
    gameRef.current = { ...cur, inventory: swapped, hotbarSelected: targetHotbarIdx };
    setGame((prev) => {
      const next = prev.inventory.map((s) => ({ ...s }));
      if (idx < next.length && targetHotbarIdx < next.length) {
        const t = next[targetHotbarIdx];
        next[targetHotbarIdx] = next[idx];
        next[idx] = t;
      }
      return { ...prev, inventory: next, hotbarSelected: targetHotbarIdx };
    });
    return true;
  }, []);

  const performBotPcTrade = useCallback(
    (buySeeds = true): { soldCount: number; boughtTotal: number } => {
      soundEngine.playCoin();
      const prev = gameRef.current;
      let nextInv = prev.inventory.map((s) => ({ ...s }));
      let soldCount = 0;
      let earnedTotal = 0;
      let boughtTotal = 0;

      for (const slot of prev.inventory) {
        const def = ITEMS[slot.itemId];
        if (!def || !def.sellPrice) continue;
        if (isBotSellableSlot(slot)) {
          const onlineUnit = getOnlineSellPrice(def.sellPrice);
          earnedTotal += onlineUnit * slot.quantity;
          soldCount += slot.quantity;
          nextInv = removeItemFromBag(nextInv, slot.itemId, slot.quantity);
        }
      }

      const money = addMoneyAndXp(prev, earnedTotal);
      let nextGold = money.gold;
      let nextMoneyRem = money.xpMoneyRemainder;

      if (buySeeds) {
        const farmTiles = SCENE_MAPS.FARM.tiles;
        let unplantedFarmSlotCount = 0;
        for (let ty = 8; ty <= 32; ty++) {
          for (let tx = 3; tx <= 12; tx++) {
            if (farmTiles[ty]?.[tx] !== 'FARM_ZONE') continue;
            const plot = prev.plots[`FARM:${tx}:${ty}`];
            if (plot?.cropId && !plot.wilted) continue;
            const blocked = prev.worldObjects.some(
              (o) =>
                o.scene === 'FARM' &&
                o.tx === tx &&
                o.ty === ty &&
                (o.kind === 'TREE' || o.kind === 'FRUIT_TREE' || o.kind === 'ROCK')
            );
            if (blocked) continue;
            unplantedFarmSlotCount += 1;
          }
        }

        const currentSeasonalSeeds = nextInv.reduce((sum, s) => {
          const d = ITEMS[s.itemId];
          if (d?.category === 'SEED' && d.cropId && CROPS[d.cropId]?.season === prev.season) {
            return sum + s.quantity;
          }
          return sum;
        }, 0);

        let neededSeeds = Math.max(0, unplantedFarmSlotCount - currentSeasonalSeeds);
        if (neededSeeds > 0 && nextGold > 0) {
          const seasonCrops = Object.values(CROPS)
            .filter((c) => c.season === prev.season)
            .sort((a, b) => a.seedPrice - b.seedPrice);
          const preferred =
            seasonCrops.filter((c) => getOnlineBuyPrice(c.seedPrice) * Math.min(8, neededSeeds) <= nextGold).pop() ??
            seasonCrops[0];

          const preferredUnitPrice = preferred ? getOnlineBuyPrice(preferred.seedPrice) : 0;
          if (preferred && preferredUnitPrice > 0 && nextGold >= preferredUnitPrice) {
            const buyQty = Math.min(neededSeeds, Math.floor(nextGold / preferredUnitPrice));
            if (buyQty > 0) {
              const { nextInventory, added } = addItemToBag(
                nextInv,
                prev.bagLevel,
                preferred.seedId,
                buyQty
              );
              if (added > 0) {
                nextInv = nextInventory;
                const spent = preferredUnitPrice * added;
                nextGold -= spent;
                nextMoneyRem = Math.max(0, nextMoneyRem - spent);
                neededSeeds -= added;
                boughtTotal += added;
              }
            }
          }

          const cheapest = seasonCrops[0];
          const cheapestUnitPrice = cheapest ? getOnlineBuyPrice(cheapest.seedPrice) : 0;
          if (neededSeeds > 0 && cheapest && cheapestUnitPrice > 0 && nextGold >= cheapestUnitPrice) {
            const buyQty = Math.min(neededSeeds, Math.floor(nextGold / cheapestUnitPrice));
            if (buyQty > 0) {
              const { nextInventory, added } = addItemToBag(
                nextInv,
                prev.bagLevel,
                cheapest.seedId,
                buyQty
              );
              if (added > 0) {
                nextInv = nextInventory;
                const spent = cheapestUnitPrice * added;
                nextGold -= spent;
                nextMoneyRem = Math.max(0, nextMoneyRem - spent);
                boughtTotal += added;
              }
            }
          }
        }
      }

      const updated: SaveData = {
        ...prev,
        ...money,
        gold: nextGold,
        xpMoneyRemainder: nextMoneyRem,
        inventory: nextInv,
      };
      gameRef.current = updated;
      setGame(updated);
      persistSave(updated);

      if (soldCount > 0 && boughtTotal > 0) {
        showToast(`Bot AI (PC Pajak 15%): Jual ${soldCount} hasil (+${earnedTotal.toLocaleString('id-ID')} EG) & beli ${boughtTotal} bibit!`);
      } else if (soldCount > 0) {
        showToast(`Bot AI (PC Pajak 15%): Terjual ${soldCount} item (+${earnedTotal.toLocaleString('id-ID')} EG)!`);
      } else if (boughtTotal > 0) {
        showToast(`Bot AI: Membeli ${boughtTotal} bibit musiman (termasuk pajak 15%)!`);
      } else {
        showToast('Bot AI: Transaksi TaniNet selesai.');
      }
      return { soldCount, boughtTotal };
    },
    [addItemToBag, addMoneyAndXp, persistSave, removeItemFromBag, showToast]
  );

  const performBotVidiaSell = useCallback(() => {
    const prev = gameRef.current;
    let nextInv = prev.inventory.map((s) => ({ ...s }));
    let soldCount = 0;
    let earnedTotal = 0;

    for (const slot of prev.inventory) {
      const def = ITEMS[slot.itemId];
      if (!def || !def.sellPrice) continue;
      if (isBotSellableSlot(slot)) {
        earnedTotal += def.sellPrice * slot.quantity;
        soldCount += slot.quantity;
        nextInv = removeItemFromBag(nextInv, slot.itemId, slot.quantity);
      }
    }

    if (soldCount === 0) return;

    const money = addMoneyAndXp(prev, earnedTotal);
    const updated: SaveData = {
      ...prev,
      ...money,
      inventory: nextInv,
    };
    gameRef.current = updated;
    setGame(updated);
    soundEngine.playCoin();
    persistSave(updated);
    showToast(`Bot AI (Vidia 0% Pajak): Jual ${soldCount} hasil (+${earnedTotal.toLocaleString('id-ID')} EG)!`);
  }, [addMoneyAndXp, persistSave, removeItemFromBag, showToast]);

  const chooseBotNextAction = useCallback(() => {
    const cur = gameRef.current;
    const nowSec = elapsedRef.current;

    // Clean expired skip targets
    for (const [k, exp] of botSkipTargetsRef.current.entries()) {
      if (exp <= nowSec) botSkipTargetsRef.current.delete(k);
    }
    const isSkipped = (k: string) => (botSkipTargetsRef.current.get(k) ?? 0) > nowSec;

    const botSceneColliders = buildSceneColliders(cur.scene, cur, {
      includePlayer: false,
      playerX: cur.playerX,
      playerY: cur.playerY,
    });
    const botBlockedEntities = botSceneColliders.map((c) => ({
      x: c.x,
      y: c.y,
      isPlayer: c.isPlayer,
    }));

    const tryMoveTo = (
      tx: number,
      ty: number,
      goal: PendingGoal | null,
      allowAdjacent = true,
      skipKey?: string
    ): boolean => {
      if (skipKey && isSkipped(skipKey)) return false;
      let p = findPathToTile(
        cur.scene,
        cur.playerX,
        cur.playerY,
        tx,
        ty,
        cur.worldObjects,
        allowAdjacent,
        { blockedEntities: botBlockedEntities }
      );
      if (p.length === 0 && botBlockedEntities.length > 0) {
        p = findPathToTile(
          cur.scene,
          cur.playerX,
          cur.playerY,
          tx,
          ty,
          cur.worldObjects,
          allowAdjacent
        );
      }
      if (p.length === 0) {
        if (skipKey) botSkipTargetsRef.current.set(skipKey, nowSec + 6);
        return false;
      }
      pathRef.current = p;
      moveTargetRef.current = { x: tx + 0.5, y: ty + 0.5 };
      pendingGoalRef.current = goal;
      return true;
    };

    const routeToScene = (targetScene: SceneId): boolean => {
      if (cur.scene === targetScene) {
        botTargetSceneRef.current = null;
        return false;
      }
      botTargetSceneRef.current = targetScene;

      // Wajib menggunakan loket KBT1/KBT2 untuk semua perpindahan area setelah pukul 21.00 (1260 menit)
      if (
        cur.timeMinutes >= NIGHT_PATROL_START_MINUTES &&
        cur.gold >= KBT_TRAVEL_COST &&
        !isSkipped('kbt:travel')
      ) {
        if (cur.scene === 'HOUSE') {
          const doorHop = getNextPortalHop('HOUSE', 'FARM');
          if (doorHop && tryMoveTo(doorHop.tx, doorHop.ty, null, true, 'portal:HOUSE:FARM')) {
            return true;
          }
        } else {
          const kbtDest: OutdoorSceneId =
            targetScene === 'HOUSE' ? 'FARM' : (targetScene as OutdoorSceneId);
          if (cur.scene !== kbtDest) {
            if (isPlayerNearKbt(cur.scene, cur.playerX, cur.playerY)) {
              handleKbtTravelRef.current(kbtDest);
              return true;
            }
            const st = getKbtStationForScene(cur.scene);
            if (st) {
              const standTx = Math.round(st.spawnX - 0.5);
              const standTy = Math.min(SCENE_MAPS[cur.scene].height - 1, st.ty2 + 1);
              if (
                tryMoveTo(
                  standTx,
                  standTy,
                  { type: 'BOT_KBT_TRAVEL', targetScene: kbtDest },
                  false,
                  'kbt:travel'
                )
              ) {
                return true;
              }
              if (
                tryMoveTo(
                  st.tx1,
                  st.ty2,
                  { type: 'BOT_KBT_TRAVEL', targetScene: kbtDest },
                  true,
                  'kbt:travel'
                )
              ) {
                return true;
              }
            }
          }
        }
      }

      const hop = getNextPortalHop(cur.scene, targetScene);
      if (!hop) return false;
      const portalSkipKey = `portal:${cur.scene}:${hop.to}`;
      if (isSkipped(portalSkipKey)) return false;
      const portalObj = SCENE_MAPS[cur.scene].portals.find((p) => p.targetScene === hop.to);
      if (portalObj) {
        const minPtx = Math.max(0, Math.floor(portalObj.x1));
        const maxPtx = Math.min(SCENE_MAPS[cur.scene].width - 1, Math.floor(Math.max(portalObj.x1, portalObj.x2 - 0.01)));
        const minPty = Math.max(0, Math.floor(portalObj.y1));
        const maxPty = Math.min(SCENE_MAPS[cur.scene].height - 1, Math.floor(Math.max(portalObj.y1, portalObj.y2 - 0.01)));
        const portalTiles: Array<{ tx: number; ty: number; d: number }> = [];
        for (let ty = minPty; ty <= maxPty; ty++) {
          for (let tx = minPtx; tx <= maxPtx; tx++) {
            if (!isTileWalkableForPlayer(cur.scene, tx, ty, cur.worldObjects)) continue;
            portalTiles.push({ tx, ty, d: Math.hypot(tx + 0.5 - cur.playerX, ty + 0.5 - cur.playerY) });
          }
        }
        portalTiles.sort((a, b) => a.d - b.d);
        for (const pt of portalTiles) {
          if (tryMoveTo(pt.tx, pt.ty, null, false, portalSkipKey)) {
            if (pathRef.current.length > 0) {
              const clampX = Math.max(portalObj.x1 + 0.05, Math.min(portalObj.x2 - 0.05, pt.tx + 0.5));
              const clampY = Math.max(portalObj.y1 + 0.05, Math.min(portalObj.y2 - 0.05, pt.ty + 0.5));
              pathRef.current[pathRef.current.length - 1] = { x: clampX, y: clampY };
            }
            return true;
          }
        }
      }
      return tryMoveTo(hop.tx, hop.ty, null, true, portalSkipKey);
    };

    if (botTargetSceneRef.current === cur.scene) {
      botTargetSceneRef.current = null;
    }

    // 0. Emergency food from bag if health low
    if (cur.stats.health <= 40) {
      const edible = cur.inventory.find((s) => {
        const def = ITEMS[s.itemId];
        return s.itemId !== 'buah_kalabas' && def && (def.restoreHealth ?? 0) > 0;
      });
      if (edible) {
        const def = ITEMS[edible.itemId]!;
        const maxStat = getMaxPlayerStat(getPlayerLevel(cur.xp));
        const updated: SaveData = {
          ...cur,
          inventory: removeItemFromBag(cur.inventory, edible.itemId, 1),
          stats: {
            health: Math.max(5, Math.min(maxStat, cur.stats.health + roundUpToFive(def.restoreHealth ?? 0))),
            mood: Math.max(5, Math.min(maxStat, cur.stats.mood + roundUpToFive(def.restoreMood ?? 0))),
            speed: Math.max(5, Math.min(maxStat, cur.stats.speed + roundUpToFive(def.boostSpeed ?? 0))),
          },
        };
        gameRef.current = updated;
        setGame(updated);
        return;
      }
    }

    const bagCap = getBagCapacity(cur.bagLevel);
    const bagFull = cur.inventory.length >= bagCap;
    const canCarryItem = (itemId?: string) =>
      !bagFull || (itemId ? cur.inventory.some((s) => s.itemId === itemId) : false);

    const hasSellables = cur.inventory.some(isBotSellableSlot);
    const returnHomeCutoff = getBotReturnHomeCutoffMinutes(cur);

    // 0b. Late night sleep guard (wajib pulang ke rumah atau pekarangan dan istirahat sebelum jam 00:00)
    if (cur.timeMinutes >= returnHomeCutoff) {
      botDailyStageRef.current = 'DONE_TODAY';
      botReturnStageAfterSellRef.current = null;
      if (cur.soldAssets?.house) {
        if (cur.scene !== 'FARM') {
          routeToScene('FARM');
        } else {
          tryMoveTo(5, 6, { type: 'ZONE', zone: { id: 'DOOR_IN', x1: 4.3, y1: 5, x2: 6.7, y2: 6.8 } }, true, 'farm:rest');
        }
        return;
      }
      if (cur.scene !== 'HOUSE') {
        routeToScene('HOUSE');
      } else if (hasSellables && !isSkipped('pc:trade') && cur.timeMinutes < 1380) {
        if (tryMoveTo(24, 10, { type: 'BOT_PC_TRADE', buySeeds: false }, true, 'house:pc')) {
          return;
        }
        tryMoveTo(23, 9, { type: 'BOT_SLEEP' }, true, 'house:bed');
      } else {
        tryMoveTo(23, 9, { type: 'BOT_SLEEP' }, true, 'house:bed');
      }
      return;
    }

    // 0c. Recovery via WC at house if health is critically low and no food left
    if (
      cur.stats.health <= 32 &&
      !cur.soldAssets?.house &&
      (cur.wcCountToday ?? 0) < 2 &&
      !isSkipped('house:wc') &&
      cur.timeMinutes < returnHomeCutoff - 25
    ) {
      if (cur.scene !== 'HOUSE') {
        if (routeToScene('HOUSE')) return;
      } else {
        const wcZone = SCENE_MAPS.HOUSE.interactZones.find((z) => z.id === 'WC');
        if (wcZone && tryMoveTo(9, 7, { type: 'ZONE', zone: wcZone }, true, 'house:wc')) {
          return;
        }
      }
    }

    // Continue multi-scene route cleanly without getting sidetracked in intermediate scenes
    if (botTargetSceneRef.current && botTargetSceneRef.current !== cur.scene) {
      if (routeToScene(botTargetSceneRef.current)) return;
      botTargetSceneRef.current = null;
    }

    const seasonalSeedSlot = cur.inventory.find((s) => {
      const d = ITEMS[s.itemId];
      return d?.category === 'SEED' && d.cropId && CROPS[d.cropId]?.season === cur.season;
    });
    const totalSeasonalSeeds = countBotSeasonalSeeds(cur);
    const minSeasonSeedPrice = Math.min(
      ...Object.values(CROPS)
        .filter((c) => c.season === cur.season)
        .map((c) => getOnlineBuyPrice(c.seedPrice))
    );

    const farmTiles = SCENE_MAPS.FARM.tiles;
    let unplantedFarmSlotCount = 0;
    for (let ty = 8; ty <= 32; ty++) {
      for (let tx = 3; tx <= 12; tx++) {
        if (farmTiles[ty]?.[tx] !== 'FARM_ZONE') continue;
        const plot = cur.plots[`FARM:${tx}:${ty}`];
        if (plot?.cropId && !plot.wilted) continue;
        const blocked = cur.worldObjects.some(
          (o) =>
            o.scene === 'FARM' &&
            o.tx === tx &&
            o.ty === ty &&
            (o.kind === 'TREE' || o.kind === 'FRUIT_TREE' || o.kind === 'ROCK')
        );
        if (blocked) continue;
        unplantedFarmSlotCount += 1;
      }
    }

    const farmPlots = Object.values(cur.plots).filter((p) => p.scene === 'FARM');
    const needsSeedPurchase =
      totalSeasonalSeeds < unplantedFarmSlotCount &&
      cur.gold >= minSeasonSeedPrice &&
      Object.values(CROPS).some(
        (c) =>
          c.season === cur.season &&
          cur.gold >= getOnlineBuyPrice(c.seedPrice) &&
          canCarryItem(c.seedId)
      ) &&
      !isSkipped('pc:trade');

    const sellablesTotal = cur.inventory.reduce((sum, s) => {
      const d = ITEMS[s.itemId];
      if (isBotSellableSlot(s) && d) {
        return sum + (d.sellPrice ?? 0) * s.quantity;
      }
      return sum;
    }, 0);

    const vidiaLive = vidiaRuntimeRef.current;
    const canSellToVidiaNow =
      hasSellables &&
      isVidiaActiveAt(cur.year, cur.season, cur.timeMinutes) &&
      cur.timeMinutes < 1275 &&
      !isSkipped('vidia:sell') &&
      (cur.scene === 'AREA_1A' || cur.timeMinutes < 1260 || sellablesTotal * 0.15 > KBT_TRAVEL_COST);

    const tryRouteSellToVidia = (): boolean => {
      if (!canSellToVidiaNow) return false;
      if (cur.scene !== 'AREA_1A') {
        return routeToScene('AREA_1A');
      }
      const ntx = Math.floor(vidiaLive.x);
      const nty = Math.floor(vidiaLive.y);
      return tryMoveTo(ntx, nty, { type: 'BOT_VIDIA_SELL' }, true, 'vidia:sell');
    };

    const getForageResumeOpts = () => ({
      includeForaging: !botForagePassDoneRef.current,
      fruitCapReached:
        botForageFruitTripRef.current >= 12 ||
        (botForageFruitTripRef.current >= 4 && cur.timeMinutes >= 780),
      itemCapReached:
        botForageItemTripRef.current >= 14 ||
        (botForageItemTripRef.current >= 4 && cur.timeMinutes >= 1020),
      kalabasCapReached:
        botForageKalabasTripRef.current >= 14 ||
        (botForageKalabasTripRef.current >= 4 && cur.timeMinutes >= 1170),
    });

    const pickResumeWorkStage = (): BotDailyStage => {
      const next = pickResumeBotWorkStage(cur, isSkipped, getForageResumeOpts());
      if (next === 'FISHING') {
        if (bagFull && !hasSellables) {
          return 'DONE_TODAY';
        }
        botFishAreaDoneRef.current = { AREA_1A: false, AREA_1D: false, FOREST: false };
        botForestFishTripRef.current = 0;
      }
      return next;
    };

    // === TAHAP 0: JUAL STOK LAMA & BELI BIBIT DI PC SEBELUM OLAH KEBUN ===
    if (botDailyStageRef.current === 'PREP_TRADE') {
      if (shouldBotSkipFarming(cur)) {
        if (hasSellables && canSellToVidiaNow && tryRouteSellToVidia()) return;
        botDailyStageRef.current = 'FORAGE_FRUITS';
        botDecisionCooldownRef.current = 0.05;
        return;
      }
      if (hasSellables && !needsSeedPurchase && tryRouteSellToVidia()) return;
      if ((hasSellables || needsSeedPurchase) && !isSkipped('pc:trade')) {
        if (cur.scene !== 'HOUSE') {
          if (routeToScene('HOUSE')) return;
        } else {
          const botWcCount = cur.wcCountToday ?? 0;
          const botMaxStat = getMaxPlayerStat(getPlayerLevel(cur.xp));
          if (botWcCount < 2 && cur.stats.health < botMaxStat * 0.75 && !isSkipped('house:wc')) {
            const wcZone = SCENE_MAPS.HOUSE.interactZones.find((z) => z.id === 'WC');
            if (wcZone && tryMoveTo(9, 7, { type: 'ZONE', zone: wcZone }, true, 'house:wc')) {
              return;
            }
          }
          if (tryMoveTo(24, 10, { type: 'BOT_PC_TRADE', buySeeds: true }, true, 'house:pc')) {
            return;
          }
        }
      }
      botDailyStageRef.current = 'FARMING';
    }

    // === TAHAP 1: OLAH SEMUA LAHAN KEBUN KITA (SKIP OTOMATIS BILA TIDAK ADA PEKERJAAN KEBUN) ===
    if (botDailyStageRef.current === 'FARMING') {
      if (shouldBotSkipFarming(cur)) {
        botDailyStageRef.current = hasSellables && canSellToVidiaNow ? 'SELLING' : 'FORAGE_FRUITS';
        botDecisionCooldownRef.current = 0.05;
        return;
      }
      if (!hasBotFarmWork(cur, isSkipped)) {
        botDailyStageRef.current = 'SELLING';
      } else {
        if (cur.scene !== 'FARM') {
          if (cur.scene === 'HOUSE') {
            const botWcCount = cur.wcCountToday ?? 0;
            const botMaxStat = getMaxPlayerStat(getPlayerLevel(cur.xp));
            if (botWcCount < 2 && cur.stats.health < botMaxStat * 0.75) {
              const wcZone = SCENE_MAPS.HOUSE.interactZones.find((z) => z.id === 'WC');
              if (wcZone && tryMoveTo(9, 7, { type: 'ZONE', zone: wcZone }, true, 'house:wc')) {
                return;
              }
            }
          }
          if (routeToScene('FARM')) return;
        }

        const distToPlot = (p: PlotState) =>
          Math.hypot(p.tx + 0.5 - cur.playerX, p.ty + 0.5 - cur.playerY);

        // 1a. Panen tanaman matang
        const readyPlots = farmPlots
          .filter((p) => p.readyToHarvest && p.cropId && CROPS[p.cropId] && !isSkipped(`plot:${p.tx}:${p.ty}`))
          .sort((a, b) => distToPlot(a) - distToPlot(b));
        let blockedReadyByBag = false;
        for (const p of readyPlots) {
          const harvestId = p.cropId ? CROPS[p.cropId]?.harvestId : '';
          if (!canCarryItem(harvestId)) {
            blockedReadyByBag = true;
            continue;
          }
          if (tryMoveTo(p.tx, p.ty, { type: 'PLOT', tx: p.tx, ty: p.ty }, false, `plot:${p.tx}:${p.ty}`)) {
            return;
          }
        }
        if (blockedReadyByBag && hasSellables && !isSkipped('pc:trade')) {
          botReturnStageAfterSellRef.current = 'FARMING';
          botDailyStageRef.current = 'SELLING';
          if (routeToScene('HOUSE')) return;
        }

        // 1b. Bersihkan tanaman layu
        const wiltedPlots = farmPlots
          .filter((p) => p.wilted && !isSkipped(`plot:${p.tx}:${p.ty}`))
          .sort((a, b) => distToPlot(a) - distToPlot(b));
        for (const p of wiltedPlots) {
          if (tryMoveTo(p.tx, p.ty, { type: 'PLOT', tx: p.tx, ty: p.ty }, false, `plot:${p.tx}:${p.ty}`)) {
            return;
          }
        }

        // 1c. Bersihkan gulma/ranting/forage di area kebun agar petak lahan bersih
        const farmItems = cur.worldObjects
          .filter(
            (o) =>
              o.scene === 'FARM' &&
              (o.kind === 'FORAGE' || o.kind === 'WEED' || o.kind === 'TWIG') &&
              !isSkipped(`obj:${o.id}`)
          )
          .sort(
            (a, b) =>
              Math.hypot(a.tx - cur.playerX, a.ty - cur.playerY) -
              Math.hypot(b.tx - cur.playerX, b.ty - cur.playerY)
          );
        for (const obj of farmItems) {
          if (obj.kind !== 'WEED' && !canCarryItem(obj.kind === 'TWIG' ? 'kayu_hutan' : obj.itemId)) continue;
          if (tryMoveTo(obj.tx, obj.ty, { type: 'OBJECT', objectId: obj.id }, true, `obj:${obj.id}`)) {
            return;
          }
        }

        // 1d. Cangkul petak subur Kebun Kita secukupnya untuk bibit yang tersedia
        const emptyTilled = farmPlots
          .filter((p) => p.tilled && !p.cropId && !p.wilted && !isSkipped(`plant:${p.tx}:${p.ty}`))
          .sort((a, b) => distToPlot(a) - distToPlot(b));
        if (totalSeasonalSeeds > emptyTilled.length) {
          const tillCandidates: Array<{ tx: number; ty: number; d: number }> = [];
          for (let ty = 8; ty <= 32; ty++) {
            for (let tx = 3; tx <= 12; tx++) {
              if (farmTiles[ty]?.[tx] !== 'FARM_ZONE') continue;
              const key = `FARM:${tx}:${ty}`;
              if (cur.plots[key]?.tilled) continue;
              if (isSkipped(`till:${tx}:${ty}`)) continue;
              const blocked = cur.worldObjects.some((o) => o.scene === 'FARM' && o.tx === tx && o.ty === ty);
              if (blocked) continue;
              tillCandidates.push({ tx, ty, d: Math.hypot(tx + 0.5 - cur.playerX, ty + 0.5 - cur.playerY) });
            }
          }
          tillCandidates.sort((a, b) => a.d - b.d);
          if (tillCandidates.length > 0 && selectBotItemSlot((id) => ITEMS[id]?.toolKind === 'HOE')) {
            for (const c of tillCandidates) {
              if (tryMoveTo(c.tx, c.ty, { type: 'PLOT', tx: c.tx, ty: c.ty }, false, `till:${c.tx}:${c.ty}`)) {
                return;
              }
            }
          }
        }

        // 1e. Tanam bibit musiman pada semua petak kosong tercangkul
        if (seasonalSeedSlot && emptyTilled.length > 0) {
          if (selectBotItemSlot((id) => id === seasonalSeedSlot.itemId)) {
            for (const p of emptyTilled) {
              if (tryMoveTo(p.tx, p.ty, { type: 'PLOT', tx: p.tx, ty: p.ty }, false, `plant:${p.tx}:${p.ty}`)) {
                return;
              }
            }
          }
        } else if (emptyTilled.length > 0 && needsSeedPurchase) {
          botReturnStageAfterSellRef.current = 'FARMING';
          botDailyStageRef.current = 'SELLING';
          if (routeToScene('HOUSE')) return;
        }

        // 1f. Isi gembor di sumur & siram seluruh petak yang sudah ditanami
        const dryPlots = farmPlots
          .filter(
            (p) =>
              p.tilled &&
              !p.watered &&
              Boolean(p.cropId) &&
              !p.wilted &&
              !isSkipped(`water:${p.tx}:${p.ty}`)
          )
          .sort((a, b) => distToPlot(a) - distToPlot(b));

        if (dryPlots.length > 0 && !WEATHER_LABELS[cur.weather].watersCrops) {
          if (cur.wateringCanCharges <= 0) {
            const wellZone = SCENE_MAPS.FARM.interactZones.find((z) => z.id === 'WELL');
            if (wellZone && tryMoveTo(10, 5, { type: 'ZONE', zone: wellZone }, true, 'farm:well')) {
              return;
            }
          } else if (selectBotItemSlot((id) => ITEMS[id]?.toolKind === 'WATERING_CAN')) {
            for (const p of dryPlots) {
              if (tryMoveTo(p.tx, p.ty, { type: 'PLOT', tx: p.tx, ty: p.ty }, false, `water:${p.tx}:${p.ty}`)) {
                return;
              }
            }
          }
        }

        // Tahap 1 selesai -> lanjut Tahap 2: Menjual hasil panen (bila ada) lalu masuk foraging
        botDailyStageRef.current = 'SELLING';
      }
    }

    // === TAHAP 2: MENJUAL HASIL PANEN (PRIORITAS VIDIA BILA HADIR, ATAU PC) ===
    if (botDailyStageRef.current === 'SELLING') {
      if (canSellToVidiaNow && tryRouteSellToVidia()) return;
      if (shouldBotSkipFarming(cur)) {
        botDailyStageRef.current = 'FORAGE_FRUITS';
        botDecisionCooldownRef.current = 0.05;
        return;
      }
      const shouldBuyDuringSell =
        !botReturnStageAfterSellRef.current || botReturnStageAfterSellRef.current === 'FARMING';
      if ((hasSellables || (shouldBuyDuringSell && needsSeedPurchase)) && !isSkipped('pc:trade')) {
        if (cur.scene !== 'HOUSE') {
          if (routeToScene('HOUSE')) return;
        } else {
          const botWcCount = cur.wcCountToday ?? 0;
          const botMaxStat = getMaxPlayerStat(getPlayerLevel(cur.xp));
          if (botWcCount < 2 && cur.stats.health < botMaxStat * 0.75 && !isSkipped('house:wc')) {
            const wcZone = SCENE_MAPS.HOUSE.interactZones.find((z) => z.id === 'WC');
            if (wcZone && tryMoveTo(9, 7, { type: 'ZONE', zone: wcZone }, true, 'house:wc')) {
              return;
            }
          }
          if (
            tryMoveTo(24, 10, { type: 'BOT_PC_TRADE', buySeeds: shouldBuyDuringSell }, true, 'house:pc')
          ) {
            return;
          }
        }
      }
      if (botReturnStageAfterSellRef.current) {
        botDailyStageRef.current = botReturnStageAfterSellRef.current;
        botReturnStageAfterSellRef.current = null;
      } else {
        botDailyStageRef.current = hasBotFarmWork(cur, isSkipped) ? 'FARMING' : 'FORAGE_FRUITS';
      }
    }

    // === TAHAP 3: FORAGING BUAH (FOREST -> ORCHARD: mangga, durian, kelapa) ===
    if (botDailyStageRef.current === 'FORAGE_FRUITS') {
      const fruitCapReached =
        botForagePassDoneRef.current ||
        botForageFruitTripRef.current >= 12 ||
        (botForageFruitTripRef.current >= 4 && cur.timeMinutes >= 780);
      if (!fruitCapReached) {
        const getFruitTargets = (sc: SceneId) =>
          cur.worldObjects
            .filter((o) => o.scene === sc && !isSkipped(`obj:${o.id}`) && isBotFruitTreeObject(o))
            .sort(
              (a, b) =>
                Math.hypot(a.tx - cur.playerX, a.ty - cur.playerY) -
                Math.hypot(b.tx - cur.playerX, b.ty - cur.playerY)
            );

        if (BOT_FRUIT_SCENES.includes(cur.scene)) {
          const curTargets = getFruitTargets(cur.scene);
          let blockedByBag = false;
          for (const target of curTargets) {
            if (!canBotCarryWorldObject(cur.inventory, cur.bagLevel, target)) {
              blockedByBag = true;
              continue;
            }
            if (
              tryMoveTo(
                target.tx,
                target.ty,
                { type: 'OBJECT', objectId: target.id },
                true,
                `obj:${target.id}`
              )
            ) {
              return;
            }
          }
          if (blockedByBag && bagFull && hasSellables && !isSkipped('pc:trade')) {
            botReturnStageAfterSellRef.current = 'FORAGE_FRUITS';
            botDailyStageRef.current = 'SELLING';
            if (routeToScene('HOUSE')) return;
          }
        }

        const nextFruitScene = BOT_FRUIT_SCENES.find((sc) =>
          getFruitTargets(sc).some((t) => canBotCarryWorldObject(cur.inventory, cur.bagLevel, t))
        );
        if (nextFruitScene) {
          if (nextFruitScene !== cur.scene && routeToScene(nextFruitScene)) return;
        } else {
          const anyRemainingScene = BOT_FRUIT_SCENES.find((sc) => getFruitTargets(sc).length > 0);
          if (anyRemainingScene && bagFull && hasSellables && !isSkipped('pc:trade')) {
            botReturnStageAfterSellRef.current = 'FORAGE_FRUITS';
            botDailyStageRef.current = 'SELLING';
            if (routeToScene('HOUSE')) return;
          }
        }
      }

      botDailyStageRef.current = 'FORAGE_ITEMS';
    }

    // === TAHAP 4: ITEM FORAGING LAINNYA (FOREST -> ORCHARD -> AREA_1D -> AREA_3A -> AREA_3A_WEST) ===
    if (botDailyStageRef.current === 'FORAGE_ITEMS') {
      const itemCapReached =
        botForagePassDoneRef.current ||
        botForageItemTripRef.current >= 14 ||
        (botForageItemTripRef.current >= 4 && cur.timeMinutes >= 1020);
      if (!itemCapReached) {
        const getOtherItemTargets = (sc: SceneId) =>
          cur.worldObjects
            .filter(
              (o) => o.scene === sc && !isSkipped(`obj:${o.id}`) && isBotOtherItemForageObject(o)
            )
            .sort((a, b) => {
              const tierDiff = getBotForagePriorityTier(a) - getBotForagePriorityTier(b);
              if (tierDiff !== 0) return tierDiff;
              return (
                Math.hypot(a.tx - cur.playerX, a.ty - cur.playerY) -
                Math.hypot(b.tx - cur.playerX, b.ty - cur.playerY)
              );
            });

        if (BOT_ITEM_FORAGE_SCENES.includes(cur.scene)) {
          const curTargets = getOtherItemTargets(cur.scene);
          let blockedByBag = false;
          for (const target of curTargets) {
            if (!canBotCarryWorldObject(cur.inventory, cur.bagLevel, target)) {
              if (getBotForagePriorityTier(target) === 0 || !bagFull) {
                blockedByBag = true;
              }
              continue;
            }
            if (
              tryMoveTo(
                target.tx,
                target.ty,
                { type: 'OBJECT', objectId: target.id },
                true,
                `obj:${target.id}`
              )
            ) {
              return;
            }
          }
          if (blockedByBag && bagFull && hasSellables && !isSkipped('pc:trade')) {
            botReturnStageAfterSellRef.current = 'FORAGE_ITEMS';
            botDailyStageRef.current = 'SELLING';
            if (routeToScene('HOUSE')) return;
          }
        }

        const nextItemScene = BOT_ITEM_FORAGE_SCENES.find((sc) =>
          getOtherItemTargets(sc).some((t) => canBotCarryWorldObject(cur.inventory, cur.bagLevel, t))
        );
        if (nextItemScene) {
          if (nextItemScene !== cur.scene && routeToScene(nextItemScene)) return;
        } else {
          const anyRemainingScene = BOT_ITEM_FORAGE_SCENES.find(
            (sc) => getOtherItemTargets(sc).length > 0
          );
          if (anyRemainingScene && bagFull && hasSellables && !isSkipped('pc:trade')) {
            botReturnStageAfterSellRef.current = 'FORAGE_ITEMS';
            botDailyStageRef.current = 'SELLING';
            if (routeToScene('HOUSE')) return;
          }
        }
      }

      botDailyStageRef.current = 'FORAGE_KALABAS';
    }

    // === TAHAP 5: FORAGING BUAH KALABAS (AREA_1D -> ORCHARD -> LAB) ===
    if (botDailyStageRef.current === 'FORAGE_KALABAS') {
      const kalabasCapReached =
        botForagePassDoneRef.current ||
        botForageKalabasTripRef.current >= 14 ||
        (botForageKalabasTripRef.current >= 4 && cur.timeMinutes >= 1170);
      if (!kalabasCapReached) {
        const getKalabasTargets = (sc: SceneId) =>
          cur.worldObjects
            .filter((o) => o.scene === sc && !isSkipped(`obj:${o.id}`) && isBotKalabasObject(o))
            .sort(
              (a, b) =>
                Math.hypot(a.tx - cur.playerX, a.ty - cur.playerY) -
                Math.hypot(b.tx - cur.playerX, b.ty - cur.playerY)
            );

        const curTargets = BOT_KALABAS_SCENES.includes(cur.scene)
          ? getKalabasTargets(cur.scene)
          : [];
        if (curTargets.length > 0) {
          if (!canCarryItem('buah_kalabas')) {
            if (hasSellables && !isSkipped('pc:trade')) {
              botReturnStageAfterSellRef.current = 'FORAGE_KALABAS';
              botDailyStageRef.current = 'SELLING';
              if (routeToScene('HOUSE')) return;
            }
          } else {
            for (const target of curTargets) {
              if (
                tryMoveTo(
                  target.tx,
                  target.ty,
                  { type: 'OBJECT', objectId: target.id },
                  true,
                  `obj:${target.id}`
                )
              ) {
                return;
              }
            }
          }
        }

        const nextKalabasScene = BOT_KALABAS_SCENES.find((sc) => getKalabasTargets(sc).length > 0);
        if (nextKalabasScene) {
          if (!canCarryItem('buah_kalabas') && hasSellables && !isSkipped('pc:trade')) {
            botReturnStageAfterSellRef.current = 'FORAGE_KALABAS';
            botDailyStageRef.current = 'SELLING';
            if (routeToScene('HOUSE')) return;
          }
          if (nextKalabasScene !== cur.scene && canCarryItem('buah_kalabas')) {
            if (routeToScene(nextKalabasScene)) return;
          }
        }
      }

      botForestFishTripRef.current = 0;
      botFishAreaDoneRef.current = { AREA_1A: false, AREA_1D: false, FOREST: false };
      botDailyStageRef.current = 'FISHING';
    }

    // === TAHAP 6: MENCARI IKAN (SUNGAI AREA_1A -> AREA_1D -> FOREST) ===
    if (botDailyStageRef.current === 'FISHING') {
      if (cur.stats.health <= 25) {
        botForagePassDoneRef.current = true;
        botDailyStageRef.current = 'SELL_FORAGE';
      } else {
        const activeFishScene =
          cur.scene === 'AREA_1A' || cur.scene === 'AREA_1D' || cur.scene === 'FOREST'
            ? cur.scene
            : null;

        if (activeFishScene && !botFishAreaDoneRef.current[activeFishScene]) {
          const fishQuota = activeFishScene === 'AREA_1D' ? 5 : activeFishScene === 'FOREST' ? 4 : 3;
          if (botForestFishTripRef.current < fishQuota) {
            const carryableFish = riverFishRef.current.filter((f) => canCarryItem(f.kind));
            if (riverFishRef.current.length > 0 && carryableFish.length === 0) {
              if (hasSellables && !isSkipped('pc:trade')) {
                botReturnStageAfterSellRef.current = 'FISHING';
                botDailyStageRef.current = 'SELLING';
                if (routeToScene('HOUSE')) return;
              }
              botFishAreaDoneRef.current[activeFishScene] = true;
              botForestFishTripRef.current = 0;
            } else {
              const nearFish = carryableFish.find((f) =>
                isPlayerNearFish(cur.playerX, cur.playerY, f.x, f.y)
              );
              if (nearFish) {
                if (catchFishById(nearFish.id)) {
                  botForestFishTripRef.current += 1;
                }
                return;
              }

              const sceneMap = SCENE_MAPS[activeFishScene];
              const sortedFish = [...carryableFish].sort(
                (a, b) =>
                  Math.hypot(a.x - cur.playerX, a.y - cur.playerY) -
                  Math.hypot(b.x - cur.playerX, b.y - cur.playerY)
              );
              for (const fish of sortedFish) {
                const skipKey = `fish:${fish.id}`;
                if (isSkipped(skipKey)) continue;
                const ftx = Math.floor(fish.x);
                const fty = Math.floor(fish.y);
                let bestDryBank: { tx: number; ty: number; d: number } | null = null;
                let bestWaterBank: { tx: number; ty: number; d: number } | null = null;
                for (let dy = -2; dy <= 2; dy++) {
                  for (let dx = -2; dx <= 2; dx++) {
                    const bx = ftx + dx;
                    const by = fty + dy;
                    if (!isTileWalkableForPlayer(activeFishScene, bx, by, cur.worldObjects)) continue;
                    const tile = sceneMap.tiles[by]?.[bx];
                    const fishDist = Math.hypot(bx + 0.5 - fish.x, by + 0.5 - fish.y);
                    if (fishDist <= 1.25) {
                      const playerDist = Math.hypot(bx + 0.5 - cur.playerX, by + 0.5 - cur.playerY);
                      if (tile !== 'RIVER_WATER') {
                        if (!bestDryBank || playerDist < bestDryBank.d) {
                          bestDryBank = { tx: bx, ty: by, d: playerDist };
                        }
                      } else if (!bestWaterBank || playerDist < bestWaterBank.d) {
                        bestWaterBank = { tx: bx, ty: by, d: playerDist };
                      }
                    }
                  }
                }
                const chosenBank = bestDryBank ?? bestWaterBank;
                if (
                  chosenBank &&
                  tryMoveTo(chosenBank.tx, chosenBank.ty, { type: 'FISH', fishId: fish.id }, false, skipKey)
                ) {
                  return;
                }
              }
              botFishAreaDoneRef.current[activeFishScene] = true;
              botForestFishTripRef.current = 0;
            }
          } else {
            botFishAreaDoneRef.current[activeFishScene] = true;
            botForestFishTripRef.current = 0;
          }
        }

        const nextFishScene = BOT_FISH_SCENES.find((sc) => !botFishAreaDoneRef.current[sc]);
        if (nextFishScene) {
          if (bagFull && hasSellables && !isSkipped('pc:trade')) {
            botReturnStageAfterSellRef.current = 'FISHING';
            botDailyStageRef.current = 'SELLING';
            if (routeToScene('HOUSE')) return;
          }
          if (cur.scene !== nextFishScene && routeToScene(nextFishScene)) {
            botForestFishTripRef.current = 0;
            return;
          }
        }

        botForestFishTripRef.current = 0;
        botForagePassDoneRef.current = true;
        botDailyStageRef.current = 'SELL_FORAGE';
      }
    }

    // === TAHAP 6: JUAL SEMUA HASIL FORAGING & IKAN (PRIORITAS VIDIA, SIMPAN BATU) ===
    if (botDailyStageRef.current === 'SELL_FORAGE') {
      if (canSellToVidiaNow && tryRouteSellToVidia()) return;
      if (!cur.soldAssets?.house && hasSellables && !isSkipped('pc:trade')) {
        if (cur.scene !== 'HOUSE') {
          if (routeToScene('HOUSE')) return;
        } else if (tryMoveTo(24, 10, { type: 'BOT_PC_TRADE', buySeeds: false }, true, 'house:pc')) {
          return;
        }
      }
      botForagePassDoneRef.current = true;
      const nextWorkStage = pickResumeWorkStage();
      botDailyStageRef.current = nextWorkStage;
      if (nextWorkStage !== 'DONE_TODAY') {
        botDecisionCooldownRef.current = 0.05;
        return;
      }
    }

    // === TAHAP 7: KEMBALI KE RUMAH / PEKARANGAN & TIDUR MENGAKHIRI HARI ===
    if (cur.soldAssets?.house) {
      if (cur.scene !== 'FARM') {
        routeToScene('FARM');
        return;
      }
      tryMoveTo(5, 6, { type: 'ZONE', zone: { id: 'DOOR_IN', x1: 4.3, y1: 5, x2: 6.7, y2: 6.8 } }, true, 'farm:rest');
      return;
    }
    if (cur.scene !== 'HOUSE') {
      routeToScene('HOUSE');
      return;
    }
    if (hasSellables && !isSkipped('pc:trade') && cur.timeMinutes < 1380) {
      if (tryMoveTo(24, 10, { type: 'BOT_PC_TRADE', buySeeds: false }, true, 'house:pc')) {
        return;
      }
    }
    tryMoveTo(23, 9, { type: 'BOT_SLEEP' }, true, 'house:bed');
  }, [buildSceneColliders, catchFishById, removeItemFromBag, selectBotItemSlot]);

  // Main 60fps Canvas + Physics + Time Loop
  useEffect(() => {
    let animId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const speedMult = phaseRef.current === 'PLAYING' ? timeSpeedRef.current : 1;
      const worldDt = dt * speedMult;
      elapsedRef.current += worldDt;

      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const targetW = Math.max(1, Math.floor(rect.width * dpr));
        const targetH = Math.max(1, Math.floor(rect.height * dpr));
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        let cur = gameRef.current;
        let map = SCENE_MAPS[cur.scene];

        if (phaseRef.current === 'PLAYING' && cur.scene === 'ARCADE_ARENA') {
          keysRef.current.clear();
          const snap = arcadeMatchSnapshotRef.current;
          const ws = arcadeWsRef.current;
          const myUid = auth.currentUser?.uid ?? '';
          if (snap) {
            const myFighter =
              snap.fighters.find((f) => f.uid === myUid) ?? snap.fighters[0];
            let dx = 0;
            let dy = 0;
            const tapTarget = arcadeMoveTargetRef.current;
            if (tapTarget && myFighter) {
              const tdx = tapTarget.x - myFighter.x;
              const tdy = tapTarget.y - myFighter.y;
              const dist = Math.hypot(tdx, tdy);
              if (dist <= 0.25) {
                arcadeMoveTargetRef.current = null;
              } else if (snap.status === 'FIGHTING') {
                dx = tdx / dist;
                dy = tdy / dist;
              }
            }
            const attackPressed = arcadeAttackQueuedRef.current;
            if (attackPressed) {
              arcadeAttackQueuedRef.current = false;
            }
            if (
              ws &&
              ws.readyState === WebSocket.OPEN &&
              (attackPressed || now - arcadeLastInputSentRef.current >= 45)
            ) {
              arcadeLastInputSentRef.current = now;
              const msg: ArcadeClientMessage = {
                type: 'arena:input',
                matchId: snap.matchId,
                dx,
                dy,
                aimX: arcadeAimRef.current.x,
                aimY: arcadeAimRef.current.y,
                activeWeapon: arcadeSelectedWeaponRef.current,
                attackPressed,
              };
              ws.send(JSON.stringify(msg));
            }
            if (myFighter) {
              cur = { ...cur, playerX: myFighter.x, playerY: myFighter.y };
              gameRef.current = cur;
              facingDirRef.current = myFighter.facingDir;
              isMovingRef.current = myFighter.isMoving;
              walkCycleRef.current = myFighter.walkCycle;
            }
          }
        } else if (phaseRef.current === 'PLAYING') {
          // 1. Movement (Keyboard overrides click path, paused during 2s eating animation)
          const isEatingNow =
            actionKindRef.current === 'CONSUME' && actionTimerRef.current > 0;
          const keys = keysRef.current;
          let moveX = 0;
          let moveY = 0;
          if (!isEatingNow) {
            if (keys.has('w') || keys.has('arrowup')) moveY -= 1;
            if (keys.has('s') || keys.has('arrowdown')) moveY += 1;
            if (keys.has('a') || keys.has('arrowleft')) moveX -= 1;
            if (keys.has('d') || keys.has('arrowright')) moveX += 1;
          }

          if (isEatingNow) {
            pathRef.current = [];
            moveTargetRef.current = null;
            pendingGoalRef.current = null;
            consumeParticleTimerRef.current -= dt;
            if (consumeParticleTimerRef.current <= 0) {
              const eatProgress =
                1 - actionTimerRef.current / Math.max(0.01, actionDurationRef.current);
              const consumeProfile = getConsumeProfile(consumingItemIdRef.current);
              const facing = facingDirRef.current;
              const mouthDx = facing === 'LEFT' ? -0.22 : facing === 'RIGHT' ? 0.22 : 0.04;
              const mouthX = cur.playerX + mouthDx;
              const mouthY = cur.playerY - 1.54;

              if (consumeProfile.variant === 'CIGARETTE') {
                const isExhale =
                  (eatProgress >= 0.24 && eatProgress <= 0.44) ||
                  (eatProgress >= 0.76 && eatProgress <= 0.94);
                if (isExhale) {
                  consumeParticleTimerRef.current = 0.11;
                  const exhaleVx = facing === 'LEFT' ? -14 : facing === 'RIGHT' ? 14 : 3;
                  for (let k = 0; k < 2; k++) {
                    const life = 1.25 + Math.random() * 0.42;
                    spawnParticle({
                      x: mouthX * TILE_SIZE + (Math.random() - 0.5) * 4,
                      y: mouthY * TILE_SIZE + (Math.random() - 0.5) * 3,
                      vx: exhaleVx + (Math.random() - 0.5) * 10,
                      vy: -(21 + Math.random() * 12),
                      life,
                      maxLife: life,
                      size: 4.8 + Math.random() * 2.8,
                      color: 'rgba(241, 245, 249, 0.85)',
                      kind: 'SMOKE',
                    });
                  }
                } else if (eatProgress >= 0.06 && eatProgress <= 0.96) {
                  consumeParticleTimerRef.current = 0.34;
                  const isRaised = eatProgress < 0.26 || (eatProgress > 0.52 && eatProgress < 0.80);
                  const handY = cur.playerY - (isRaised ? 1.48 : 1.10);
                  const handX = cur.playerX + (facing === 'LEFT' ? -0.28 : facing === 'RIGHT' ? 0.28 : 0.12);
                  const life = 0.95 + Math.random() * 0.3;
                  spawnParticle({
                    x: handX * TILE_SIZE,
                    y: handY * TILE_SIZE,
                    vx: (Math.random() - 0.5) * 6,
                    vy: -(15 + Math.random() * 7),
                    life,
                    maxLife: life,
                    size: 2.7 + Math.random() * 1.1,
                    color: 'rgba(226, 232, 240, 0.72)',
                    kind: 'SMOKE',
                  });
                } else {
                  consumeParticleTimerRef.current = 0.2;
                }
              } else if (consumeProfile.variant === 'COFFEE') {
                if (eatProgress >= 0.06 && eatProgress <= 0.94) {
                  const isRaised = eatProgress < 0.32 || eatProgress > 0.54;
                  const cupX = cur.playerX + (facing === 'LEFT' ? -0.25 : facing === 'RIGHT' ? 0.25 : 0.06);
                  const cupY = cur.playerY - (isRaised ? 1.50 : 1.12);
                  if (consumeProfile.isHotCoffee) {
                    consumeParticleTimerRef.current = 0.24;
                    const life = 0.95 + Math.random() * 0.35;
                    spawnParticle({
                      x: cupX * TILE_SIZE + (Math.random() - 0.5) * 4,
                      y: cupY * TILE_SIZE - 4,
                      vx: (Math.random() - 0.5) * 6,
                      vy: -(16 + Math.random() * 8),
                      life,
                      maxLife: life,
                      size: 3.1 + Math.random() * 1.3,
                      color: 'rgba(255, 251, 235, 0.82)',
                      kind: 'STEAM',
                    });
                  } else {
                    consumeParticleTimerRef.current = 0.45;
                    const life = 0.65;
                    spawnParticle({
                      x: cupX * TILE_SIZE + (Math.random() - 0.5) * 5,
                      y: cupY * TILE_SIZE,
                      vx: (Math.random() - 0.5) * 8,
                      vy: 6,
                      life,
                      maxLife: life,
                      size: 2.2,
                      color: 'rgba(224, 242, 254, 0.58)',
                      kind: 'STEAM',
                    });
                  }
                } else {
                  consumeParticleTimerRef.current = 0.2;
                }
              } else if (consumeProfile.variant === 'DRINK_OTHER') {
                consumeParticleTimerRef.current = 0.34;
                if (eatProgress >= 0.32 && eatProgress <= 0.72) {
                  spawnBurst(mouthX, mouthY, 'SPARKLE', '#BAE6FD', 2);
                }
              } else {
                // FOOD: tiny falling bite crumbs synced to rhythmic chewing
                consumeParticleTimerRef.current = 0.24;
                if (eatProgress >= 0.20 && eatProgress <= 0.82) {
                  const crumbColor = ITEMS[consumingItemIdRef.current]?.iconColor ?? '#FDE68A';
                  for (let c = 0; c < 2; c++) {
                    const life = 0.34 + Math.random() * 0.16;
                    spawnParticle({
                      x: mouthX * TILE_SIZE + (Math.random() - 0.5) * 5,
                      y: mouthY * TILE_SIZE + 2,
                      vx: (Math.random() - 0.5) * 18,
                      vy: -6 + Math.random() * 10,
                      life,
                      maxLife: life,
                      size: 1.7 + Math.random() * 1.1,
                      color: crumbColor,
                      kind: 'DUST',
                      gravity: 165,
                      groundY: cur.playerY * TILE_SIZE,
                    });
                  }
                }
              }
            }
          } else if (moveX !== 0 || moveY !== 0) {
            pathRef.current = [];
            moveTargetRef.current = null;
            pendingGoalRef.current = null;
            if (actionTimerRef.current > 0) {
              actionTimerRef.current = 0;
              actionKindRef.current = 'NONE';
            }
            if (isBathingRef.current) {
              exitBathing(true);
              cur = gameRef.current;
            }
          }

          const manualMove = !isEatingNow && (moveX !== 0 || moveY !== 0);
          const botActive = autoPlayRef.current;
          const isAiPlayingPlayer = botActive && !manualMove && !isEatingNow;
          const playerActMult = isAiPlayingPlayer ? speedMult : 1;
          const playerActDt = dt * playerActMult;

          // Global Bot AI decision & multi-layer anti-stuck watchdog (handles both active paths & empty-path loops)
          if (isAiPlayingPlayer) {
            if (isBathingRef.current) {
              exitBathing(true);
              cur = gameRef.current;
            }

            if (actionTimerRef.current > 0) {
              botLastCheckPosRef.current.elapsed = 0;
            } else {
              const last = botLastCheckPosRef.current;
              if (last.scene === cur.scene && Math.hypot(cur.playerX - last.x, cur.playerY - last.y) < 0.28) {
                botLastCheckPosRef.current.elapsed += dt;
                if (botLastCheckPosRef.current.elapsed >= 0.95) {
                  // 1. Free player if standing on a blocked/corner tile
                  if (!isTileWalkableForPlayer(cur.scene, Math.floor(cur.playerX), Math.floor(cur.playerY), cur.worldObjects)) {
                    const safeTile = findNearestWalkableTile(cur.scene, cur.playerX, cur.playerY, cur.worldObjects, 4, true);
                    if (safeTile) {
                      const nx = safeTile.tx + 0.5;
                      const ny = safeTile.ty + 0.5;
                      gameRef.current = { ...cur, playerX: nx, playerY: ny };
                      cur = gameRef.current;
                    }
                  }

                  // 2. Blacklist stuck goal so Bot never retries the same blocked target
                  const stuckGoal = pendingGoalRef.current;
                  const exp = elapsedRef.current + 8;
                  if (stuckGoal) {
                    if (stuckGoal.type === 'PLOT') {
                      botSkipTargetsRef.current.set(`plot:${stuckGoal.tx}:${stuckGoal.ty}`, exp);
                      botSkipTargetsRef.current.set(`water:${stuckGoal.tx}:${stuckGoal.ty}`, exp);
                      botSkipTargetsRef.current.set(`plant:${stuckGoal.tx}:${stuckGoal.ty}`, exp);
                      botSkipTargetsRef.current.set(`till:${stuckGoal.tx}:${stuckGoal.ty}`, exp);
                    } else if (stuckGoal.type === 'OBJECT') {
                      botSkipTargetsRef.current.set(`obj:${stuckGoal.objectId}`, exp);
                    } else if (stuckGoal.type === 'FISH') {
                      botSkipTargetsRef.current.set(`fish:${stuckGoal.fishId}`, exp);
                    } else if (stuckGoal.type === 'ZONE') {
                      if (stuckGoal.zone.id === 'WELL') botSkipTargetsRef.current.set('farm:well', exp);
                      else if (stuckGoal.zone.id === 'WC') botSkipTargetsRef.current.set('house:wc', exp);
                    } else if (stuckGoal.type === 'BOT_KBT_TRAVEL') {
                      botSkipTargetsRef.current.set('kbt:travel', exp);
                    } else if (stuckGoal.type === 'ROBOT') {
                      botSkipTargetsRef.current.set('lab:robot', exp);
                    } else if (stuckGoal.type === 'BOT_PC_TRADE') {
                      botSkipTargetsRef.current.set('house:pc', exp);
                      botSkipTargetsRef.current.set('pc:trade', exp);
                    } else if (stuckGoal.type === 'BOT_VIDIA_SELL') {
                      botSkipTargetsRef.current.set('vidia:sell', exp);
                    }
                  } else if (botTargetSceneRef.current && botTargetSceneRef.current !== cur.scene) {
                    const hop = getNextPortalHop(cur.scene, botTargetSceneRef.current);
                    if (hop) {
                      botSkipTargetsRef.current.set(`portal:${cur.scene}:${hop.to}`, exp);
                    }
                    botTargetSceneRef.current = null;
                  }

                  pathRef.current = [];
                  moveTargetRef.current = null;
                  pendingGoalRef.current = null;
                  botLastCheckPosRef.current = { x: cur.playerX, y: cur.playerY, scene: cur.scene, elapsed: 0 };
                  botStuckStreakRef.current += 1;

                  // 3. Escalate stage if consecutive recoveries fail to produce movement
                  if (botStuckStreakRef.current >= 3) {
                    botStuckStreakRef.current = 0;
                    botTargetSceneRef.current = null;
                    if (
                      botDailyStageRef.current === 'FISHING' &&
                      (cur.scene === 'AREA_1A' || cur.scene === 'AREA_1D' || cur.scene === 'FOREST')
                    ) {
                      botFishAreaDoneRef.current[cur.scene] = true;
                    } else {
                      const nextStageMap: Record<BotDailyStage, BotDailyStage> = {
                        PREP_TRADE: 'FARMING',
                        FARMING: 'SELLING',
                        SELLING: 'FORAGE_FRUITS',
                        FORAGE_FRUITS: 'FORAGE_ITEMS',
                        FORAGE_ITEMS: 'FORAGE_KALABAS',
                        FORAGE_KALABAS: 'FISHING',
                        FISHING: 'SELL_FORAGE',
                        SELL_FORAGE: 'DONE_TODAY',
                        DONE_TODAY: 'DONE_TODAY',
                      };
                      if (botDailyStageRef.current === 'FISHING') {
                        botForagePassDoneRef.current = true;
                      }
                      botDailyStageRef.current = nextStageMap[botDailyStageRef.current];
                    }
                  }
                  botDecisionCooldownRef.current = 0.05;
                }
              } else {
                botLastCheckPosRef.current = { x: cur.playerX, y: cur.playerY, scene: cur.scene, elapsed: 0 };
                botStuckStreakRef.current = 0;
              }
            }

            // Segera potong rute aktivitas lain saat jam pulang malam tiba agar jam 00.00 sudah di rumah & tidur
            const returnHomeCutoff = getBotReturnHomeCutoffMinutes(cur);
            if (cur.timeMinutes >= returnHomeCutoff && pathRef.current.length > 0) {
              const activeGoal = pendingGoalRef.current;
              const isHeadingHome =
                activeGoal?.type === 'BOT_SLEEP' ||
                (activeGoal?.type === 'BOT_KBT_TRAVEL' && activeGoal.targetScene === 'FARM') ||
                (activeGoal?.type === 'BOT_PC_TRADE' && cur.timeMinutes < 1380) ||
                botTargetSceneRef.current === 'HOUSE';
              if (!isHeadingHome) {
                pathRef.current = [];
                moveTargetRef.current = null;
                pendingGoalRef.current = null;
                botTargetSceneRef.current = 'HOUSE';
                botDailyStageRef.current = 'DONE_TODAY';
                botReturnStageAfterSellRef.current = null;
                botDecisionCooldownRef.current = 0;
              }
            }

            if (pathRef.current.length === 0 && actionTimerRef.current <= 0) {
              botDecisionCooldownRef.current -= playerActDt;
              if (botDecisionCooldownRef.current <= 0) {
                botDecisionCooldownRef.current = 0.22;
                chooseBotNextAction();
                cur = gameRef.current;
              }
            }
          }

          let px = cur.playerX;
          let py = cur.playerY;
          const speedTiles = getPlayerMoveSpeedTiles(cur.stats.speed, cur.xp);
          let movingNow = false;

          const npcColliders = buildSceneColliders(cur.scene, cur, {
            includePlayer: false,
            playerX: px,
            playerY: py,
          });

          // Auto-recover if player ever rests on an unwalkable tile (e.g. clipped tree/rock edge)
          if (!canStandAtStatic(cur.scene, px, py, cur.worldObjects, PLAYER_COLLISION_RADIUS)) {
            const safeTile = findNearestWalkableTile(cur.scene, px, py, cur.worldObjects, 4, true);
            if (safeTile) {
              px = safeTile.tx + 0.5;
              py = safeTile.ty + 0.5;
            }
          }

          if (manualMove) {
            // Manual player keyboard movement with sub-stepped object/character collision & smooth tangential/corner sliding
            const len = Math.hypot(moveX, moveY);
            const totalVx = (moveX / len) * speedTiles * dt;
            const totalVy = (moveY / len) * speedTiles * dt;

            facingDirRef.current = getFacingFromDelta(moveX, moveY, facingDirRef.current);

            const resolvedStart = resolveEntityOverlap(
              cur.scene,
              px,
              py,
              PLAYER_COLLISION_RADIUS,
              cur.worldObjects,
              npcColliders,
              'player'
            );
            px = resolvedStart.x;
            py = resolvedStart.y;

            const mv = moveWithSlide(
              cur.scene,
              px,
              py,
              totalVx,
              totalVy,
              PLAYER_COLLISION_RADIUS,
              cur.worldObjects,
              npcColliders,
              'player'
            );
            px = mv.x;
            py = mv.y;
            movingNow = mv.movedDist > 0.0004;
            playerBlockedTimerRef.current = 0;
          } else if (!isEatingNow && pathRef.current.length > 0) {
            // Path movement: 1x when manually click-moving, speedMult when driven by AI
            let remainingDist = speedTiles * playerActDt;
            while (remainingDist > 0.0001 && pathRef.current.length > 0) {
              const activeGoal = pendingGoalRef.current;
              if (activeGoal) {
                let npcTargetX = -999;
                let npcTargetY = -999;
                const reachDist = MAX_INTERACTION_STEP_DIST;
                let openModalAction = () => {};

                if (activeGoal.type === 'VIDIA' && vidiaRuntimeRef.current.visible) {
                  npcTargetX = vidiaRuntimeRef.current.x;
                  npcTargetY = vidiaRuntimeRef.current.y;
                  openModalAction = () => openNpcConversation('vidia');
                } else if (activeGoal.type === 'NIDYA' && nidyaRuntimeRef.current.visible) {
                  const nd = nidyaRuntimeRef.current;
                  const dNidya = Math.hypot(nd.x - px, nd.y - py);
                  const dGuard = Math.hypot(nd.guardX - px, nd.guardY - py);
                  if (dGuard < dNidya) {
                    npcTargetX = nd.guardX;
                    npcTargetY = nd.guardY;
                  } else {
                    npcTargetX = nd.x;
                    npcTargetY = nd.y;
                  }
                  openModalAction = () => openNpcConversation('nidya');
                } else if (activeGoal.type === 'BU_NURWATI' && buNurwatiRuntimeRef.current.visible) {
                  const bn = buNurwatiRuntimeRef.current;
                  npcTargetX = bn.x;
                  npcTargetY = bn.y;
                  openModalAction = () => {
                    const dx = bn.x - px;
                    const dy = bn.y - py;
                    bn.facingDir =
                      Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'LEFT' : 'RIGHT') : dy >= 0 ? 'UP' : 'DOWN';
                    openNpcConversation('bu_nurwati');
                  };
                } else if (activeGoal.type === 'JONI' && joniRuntimeRef.current.visible) {
                  const jn = joniRuntimeRef.current;
                  npcTargetX = jn.x;
                  npcTargetY = jn.y;
                  openModalAction = () => {
                    const dx = jn.x - px;
                    const dy = jn.y - py;
                    jn.facingDir =
                      Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'LEFT' : 'RIGHT') : dy >= 0 ? 'UP' : 'DOWN';
                    openNpcConversation('joni');
                  };
                } else if (activeGoal.type === 'PAK_WANDI' && pakWandiRuntimeRef.current.visible) {
                  const pw = pakWandiRuntimeRef.current;
                  npcTargetX = pw.x;
                  npcTargetY = pw.y;
                  openModalAction = () => {
                    const dx = pw.x - px;
                    const dy = pw.y - py;
                    pw.facingDir =
                      Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'LEFT' : 'RIGHT') : dy >= 0 ? 'UP' : 'DOWN';
                    openNpcConversation('pak_wandi');
                  };
                } else if (activeGoal.type === 'MAHARANI' && maharaniRuntimeRef.current.visible) {
                  const mr = maharaniRuntimeRef.current;
                  npcTargetX = mr.x;
                  npcTargetY = mr.y;
                  openModalAction = () => {
                    const dx = mr.x - px;
                    const dy = mr.y - py;
                    mr.facingDir =
                      Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'LEFT' : 'RIGHT') : dy >= 0 ? 'UP' : 'DOWN';
                    openNpcConversation('maharani_cs');
                  };
                } else if (activeGoal.type === 'RIANA' && rianaRuntimeRef.current.visible) {
                  const rr = rianaRuntimeRef.current;
                  npcTargetX = rr.x;
                  npcTargetY = rr.y;
                  openModalAction = () => {
                    const dx = rr.x - px;
                    const dy = rr.y - py;
                    rr.facingDir =
                      Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'LEFT' : 'RIGHT') : dy >= 0 ? 'UP' : 'DOWN';
                    openNpcConversation('riana_gm');
                  };
                } else if (activeGoal.type === 'WAHYU') {
                  if (activeGoal.target === 'NPC' && wahyuRuntimeRef.current.visible) {
                    npcTargetX = wahyuRuntimeRef.current.x;
                    npcTargetY = wahyuRuntimeRef.current.y;
                    openModalAction = () => openNpcConversation('pak_wahyu');
                  } else if (activeGoal.target === 'HOUSE' && cur.scene === 'AREA_3A') {
                    npcTargetX = TAMBAK_MINA_JAYA_LAYOUT.talkPos.x;
                    npcTargetY = TAMBAK_MINA_JAYA_LAYOUT.talkPos.y;
                    openModalAction = () => {
                      facingDirRef.current = 'UP';
                      openNpcConversation('pak_wahyu');
                    };
                  }
                } else if (activeGoal.type === 'BANG_DWI') {
                  if (activeGoal.target === 'NPC' && bangDwiRuntimeRef.current.visible) {
                    npcTargetX = bangDwiRuntimeRef.current.x;
                    npcTargetY = bangDwiRuntimeRef.current.y;
                    openModalAction = () => openNpcConversation('bang_dwi');
                  } else if (activeGoal.target === 'POST' && cur.scene === 'AREA_3A_WEST') {
                    npcTargetX = POS_JAGA_LAYOUT.talkPos.x;
                    npcTargetY = POS_JAGA_LAYOUT.talkPos.y;
                    openModalAction = () => {
                      facingDirRef.current = 'UP';
                      openNpcConversation('bang_dwi');
                    };
                  }
                } else if (activeGoal.type === 'TETEH_TINA' && tetehTinaRuntimeRef.current.visible) {
                  npcTargetX = tetehTinaRuntimeRef.current.x;
                  npcTargetY = tetehTinaRuntimeRef.current.y;
                  openModalAction = () => openNpcConversation('teteh_tina');
                } else if (activeGoal.type === 'HARTO_RINI') {
                  if (activeGoal.target === 'NPC' && hartoRiniRuntimeRef.current.visible) {
                    const hr = hartoRiniRuntimeRef.current;
                    const dH = Math.hypot(hr.hartoX - px, hr.hartoY - py);
                    const dR = Math.hypot(hr.riniX - px, hr.riniY - py);
                    npcTargetX = dH < dR ? hr.hartoX : hr.riniX;
                    npcTargetY = dH < dR ? hr.hartoY : hr.riniY;
                    openModalAction = () => openNpcConversation('harto_rini');
                  } else if (activeGoal.target === 'BALAI' && cur.scene === 'AREA_1A') {
                    npcTargetX = BALAI_DESA_LAYOUT.talkPos.x;
                    npcTargetY = BALAI_DESA_LAYOUT.talkPos.y;
                    openModalAction = () => {
                      facingDirRef.current = 'UP';
                      openNpcConversation('harto_rini');
                    };
                  }
                } else if (activeGoal.type === 'SENO') {
                  const ps = pakSenoRuntimeRef.current;
                  if (cur.scene === 'AREA_3A_WEST') {
                    const dNpc = Math.hypot(ps.x - px, ps.y - py);
                    const dBuilding = Math.hypot(TERNAK_SENO_LAYOUT.talkPos.x - px, TERNAK_SENO_LAYOUT.talkPos.y - py);
                    if (dNpc <= dBuilding) {
                      npcTargetX = ps.x;
                      npcTargetY = ps.y;
                    } else {
                      npcTargetX = TERNAK_SENO_LAYOUT.talkPos.x;
                      npcTargetY = TERNAK_SENO_LAYOUT.talkPos.y;
                    }
                    openModalAction = () => {
                      if (npcTargetX === TERNAK_SENO_LAYOUT.talkPos.x) {
                        facingDirRef.current = 'UP';
                      }
                      openNpcConversation('pak_seno');
                    };
                  }
                } else if (activeGoal.type === 'RUMAH_JONI' && cur.scene === 'AREA_1D') {
                  npcTargetX = RUMAH_JONI_LAYOUT.talkPos.x;
                  npcTargetY = RUMAH_JONI_LAYOUT.talkPos.y;
                  openModalAction = () => {
                    facingDirRef.current = 'UP';
                    const jn = joniRuntimeRef.current;
                    if (jn.visible && jn.scene !== 'AREA_1D') {
                      showToast('Joni sedang riset telemetri di Bukit Kalabas (Area 1C) hingga 16.00.');
                      setPhase('JONI_OPEN');
                    } else {
                      openNpcConversation('joni');
                    }
                  };
                } else if (activeGoal.type === 'RUMAH_PAK_WANDI' && cur.scene === 'FOREST') {
                  npcTargetX = RUMAH_PAK_WANDI_LAYOUT.talkPos.x;
                  npcTargetY = RUMAH_PAK_WANDI_LAYOUT.talkPos.y;
                  openModalAction = () => {
                    facingDirRef.current = 'UP';
                    const pw = pakWandiRuntimeRef.current;
                    if (pw.visible) {
                      showToast('Pak Wandi sedang bertani di kebun Area 2A (06.00–17.00). Membuka Kios Panen.');
                      setPhase('PAK_WANDI_OPEN');
                    } else {
                      openNpcConversation('pak_wandi');
                    }
                  };
                } else if (activeGoal.type === 'RUMAH_BLOK_BARAT' && cur.scene === 'CLIFF') {
                  npcTargetX = RUMAH_BLOK_BARAT_LAYOUT.talkPos.x;
                  npcTargetY = RUMAH_BLOK_BARAT_LAYOUT.talkPos.y;
                  openModalAction = () => {
                    facingDirRef.current = 'UP';
                    const mr = maharaniRuntimeRef.current;
                    if (!mr.visible) {
                      openNpcConversation('maharani_cs');
                    } else {
                      const info = getMaharaniScheduleInfo(
                        game.playerName,
                        game.farmName,
                        game.dayInSeason,
                        game.timeMinutes,
                        mr.phase,
                        mr.scene
                      );
                      showToast(`Rumah Blok Barat · Maharani CS & Riana GM bertugas: ${info.locationLabel}`);
                      setPhase('MAHARANI_OPEN');
                    }
                  };
                } else if (activeGoal.type === 'RUMAH_KOSONG_01' && cur.scene === 'AREA_1A') {
                  npcTargetX = RUMAH_KOSONG_01_LAYOUT.talkPos.x;
                  npcTargetY = RUMAH_KOSONG_01_LAYOUT.talkPos.y;
                  openModalAction = () => {
                    facingDirRef.current = 'UP';
                    showToast('Rumah Kosong 01 · Properti kosong di sisi barat Alun-Alun (belum berpenghuni).');
                  };
                } else if (activeGoal.type === 'PT3' && cur.scene === 'AREA_1A') {
                  npcTargetX = PT3_LAYOUT.talkPos.x;
                  npcTargetY = PT3_LAYOUT.talkPos.y;
                  openModalAction = () => {
                    facingDirRef.current = 'UP';
                    setPhase('PT3_OPEN');
                  };
                } else if (activeGoal.type === 'ARCADE' && cur.scene === 'AREA_1A') {
                  npcTargetX = ARCADE_BUILDING_LAYOUT.talkPos.x;
                  npcTargetY = ARCADE_BUILDING_LAYOUT.talkPos.y;
                  openModalAction = () => {
                    facingDirRef.current = 'UP';
                    setPhase('ARCADE_OPEN');
                  };
                }

                if (npcTargetX !== -999 && Math.hypot(npcTargetX - px, npcTargetY - py) <= reachDist) {
                  const dx = npcTargetX - px;
                  const dy = npcTargetY - py;
                  if (Math.abs(dx) > Math.abs(dy)) {
                    facingDirRef.current = dx >= 0 ? 'RIGHT' : 'LEFT';
                  } else {
                    facingDirRef.current = dy >= 0 ? 'DOWN' : 'UP';
                  }
                  pathRef.current = [];
                  moveTargetRef.current = null;
                  pendingGoalRef.current = null;
                  playerBlockedTimerRef.current = 0;
                  openModalAction();
                  break;
                }
              }

              const wp = pathRef.current[0];
              if (
                pathRef.current.length > 1 &&
                !canStandAtStatic(cur.scene, wp.x, wp.y, cur.worldObjects, PLAYER_COLLISION_RADIUS)
              ) {
                pathRef.current.shift();
                continue;
              }
              const dx = wp.x - px;
              const dy = wp.y - py;
              const dist = Math.hypot(dx, dy);
              if (dist <= 0.08) {
                pathRef.current.shift();
                playerBlockedTimerRef.current = 0;
              } else {
                const step = Math.min(remainingDist, dist);
                const mv = moveWithSlide(
                  cur.scene,
                  px,
                  py,
                  (dx / dist) * step,
                  (dy / dist) * step,
                  PLAYER_COLLISION_RADIUS,
                  cur.worldObjects,
                  npcColliders,
                  'player'
                );
                px = mv.x;
                py = mv.y;
                remainingDist = Math.max(0, remainingDist - step);
                if (mv.movedDist > 0.0004) {
                  movingNow = true;
                  playerBlockedTimerRef.current = 0;
                  if (actionTimerRef.current > 0) {
                    actionTimerRef.current = 0;
                    actionKindRef.current = 'NONE';
                  }
                  facingDirRef.current = getFacingFromDelta(dx, dy, facingDirRef.current);
                }

                const wpReached = Math.hypot(wp.x - px, wp.y - py) <= 0.11;
                if (wpReached) {
                  pathRef.current.shift();
                } else if (mv.movedDist < step * 0.2) {
                  const goal = pendingGoalRef.current;
                  if (goal?.type === 'ROBOT') {
                    const activeRobot = getActiveRobotPos(cur);
                    if (isPlayerNearRobot(cur.scene, px, py, activeRobot)) {
                      pathRef.current = [];
                      moveTargetRef.current = null;
                      pendingGoalRef.current = null;
                      playerBlockedTimerRef.current = 0;
                      if (goal.action === 'ATTACK') attackRobot();
                      else setPhase('ROBOT_RECRUIT');
                      break;
                    }
                  }
                  if (
                    goal?.type === 'SENO' &&
                    cur.scene === 'AREA_3A_WEST' &&
                    Math.hypot(
                      pakSenoRuntimeRef.current.x - px,
                      pakSenoRuntimeRef.current.y - py
                    ) <= 2.5
                  ) {
                    pathRef.current = [];
                    moveTargetRef.current = null;
                    pendingGoalRef.current = null;
                    playerBlockedTimerRef.current = 0;
                    facingDirRef.current = 'UP';
                    openNpcConversation('pak_seno');
                    break;
                  }

                  playerBlockedTimerRef.current += playerActDt;
                  if (
                    mv.blockedByEntity &&
                    playerBlockedTimerRef.current >= 0.26 &&
                    pathRef.current.length > 0
                  ) {
                    playerBlockedTimerRef.current = 0;
                    const lastDest =
                      moveTargetRef.current ?? pathRef.current[pathRef.current.length - 1];
                    const detour = findPathToTile(
                      cur.scene,
                      px,
                      py,
                      Math.floor(lastDest.x),
                      Math.floor(lastDest.y),
                      cur.worldObjects,
                      true,
                      {
                        blockedEntities: npcColliders.map((c) => ({
                          x: c.x,
                          y: c.y,
                          isPlayer: c.isPlayer,
                        })),
                      }
                    );
                    if (detour.length > 0) {
                      pathRef.current = detour;
                    } else {
                      pathRef.current = [];
                      moveTargetRef.current = null;
                      pendingGoalRef.current = null;
                    }
                  } else if (!mv.blockedByEntity && playerBlockedTimerRef.current >= 0.42) {
                    playerBlockedTimerRef.current = 0;
                    const blockedGoal = pendingGoalRef.current;
                    if (autoPlayRef.current && blockedGoal) {
                      const exp = elapsedRef.current + 8;
                      if (blockedGoal.type === 'PLOT') {
                        botSkipTargetsRef.current.set(`plot:${blockedGoal.tx}:${blockedGoal.ty}`, exp);
                        botSkipTargetsRef.current.set(`water:${blockedGoal.tx}:${blockedGoal.ty}`, exp);
                        botSkipTargetsRef.current.set(`plant:${blockedGoal.tx}:${blockedGoal.ty}`, exp);
                        botSkipTargetsRef.current.set(`till:${blockedGoal.tx}:${blockedGoal.ty}`, exp);
                      } else if (blockedGoal.type === 'OBJECT') {
                        botSkipTargetsRef.current.set(`obj:${blockedGoal.objectId}`, exp);
                      } else if (blockedGoal.type === 'FISH') {
                        botSkipTargetsRef.current.set(`fish:${blockedGoal.fishId}`, exp);
                      } else if (blockedGoal.type === 'ZONE') {
                        if (blockedGoal.zone.id === 'WELL') botSkipTargetsRef.current.set('farm:well', exp);
                        else if (blockedGoal.zone.id === 'WC') botSkipTargetsRef.current.set('house:wc', exp);
                      } else if (blockedGoal.type === 'BOT_KBT_TRAVEL') {
                        botSkipTargetsRef.current.set('kbt:travel', exp);
                      } else if (blockedGoal.type === 'BOT_PC_TRADE') {
                        botSkipTargetsRef.current.set('house:pc', exp);
                        botSkipTargetsRef.current.set('pc:trade', exp);
                      } else if (blockedGoal.type === 'BOT_VIDIA_SELL') {
                        botSkipTargetsRef.current.set('vidia:sell', exp);
                      }
                    }
                    pathRef.current = [];
                    moveTargetRef.current = null;
                    pendingGoalRef.current = null;
                  }
                  break;
                } else {
                  continue;
                }
              }

              {
                const activeGoal = pendingGoalRef.current;
                if (activeGoal?.type === 'FISH') {
                  const targetFish = riverFishRef.current.find(
                    (f) => f.id === activeGoal.fishId
                  );
                  if (targetFish && isPlayerNearFish(px, py, targetFish.x, targetFish.y)) {
                    pathRef.current = [];
                    moveTargetRef.current = null;
                    pendingGoalRef.current = null;
                    if (catchFishById(activeGoal.fishId) && autoPlayRef.current) {
                      botForestFishTripRef.current += 1;
                    }
                    break;
                  }
                }
                if (activeGoal?.type === 'ROBOT') {
                  const activeRobot = getActiveRobotPos(cur);
                  if (isPlayerNearRobot(cur.scene, px, py, activeRobot)) {
                    pathRef.current = [];
                    moveTargetRef.current = null;
                    pendingGoalRef.current = null;
                    if (activeGoal.action === 'ATTACK') attackRobot();
                    else setPhase('ROBOT_RECRUIT');
                    break;
                  }
                }
                if (pathRef.current.length === 0) {
                  moveTargetRef.current = null;
                  const goal = pendingGoalRef.current;
                  pendingGoalRef.current = null;
                  if (goal) {
                    if (goal.type === 'ZONE') executeZoneInteraction(goal.zone);
                    else if (goal.type === 'OBJECT') {
                      const targetObj = cur.worldObjects.find(
                        (o) => o.id === goal.objectId && o.scene === cur.scene
                      );
                      const acted = interactWithWorldObject(goal.objectId);
                      if (acted && autoPlayRef.current && targetObj) {
                        if (isBotFruitTreeObject(targetObj)) {
                          botForageFruitTripRef.current += 1;
                        } else if (isBotKalabasObject(targetObj)) {
                          botForageKalabasTripRef.current += 1;
                        } else if (isBotOtherItemForageObject(targetObj)) {
                          botForageItemTripRef.current += 1;
                        }
                      } else if (!acted && autoPlayRef.current) {
                        botSkipTargetsRef.current.set(`obj:${goal.objectId}`, elapsedRef.current + 8);
                      }
                    } else if (goal.type === 'PLOT') {
                      const acted = interactWithPlot(goal.tx, goal.ty);
                      if (!acted && autoPlayRef.current) {
                        const exp = elapsedRef.current + 6;
                        botSkipTargetsRef.current.set(`plot:${goal.tx}:${goal.ty}`, exp);
                        botSkipTargetsRef.current.set(`water:${goal.tx}:${goal.ty}`, exp);
                        botSkipTargetsRef.current.set(`plant:${goal.tx}:${goal.ty}`, exp);
                        botSkipTargetsRef.current.set(`till:${goal.tx}:${goal.ty}`, exp);
                      }
                    } else if (goal.type === 'FISH') {
                      const targetFish = riverFishRef.current.find((f) => f.id === goal.fishId);
                      if (targetFish && isPlayerNearFish(px, py, targetFish.x, targetFish.y)) {
                        if (catchFishById(goal.fishId)) {
                          botForestFishTripRef.current += 1;
                        }
                      } else if (
                        targetFish &&
                        !autoPlayRef.current &&
                        Math.hypot(targetFish.x - px, targetFish.y - py) <= 4.0
                      ) {
                        const retryPath = findPathToTile(
                          cur.scene,
                          px,
                          py,
                          Math.floor(targetFish.x),
                          Math.floor(targetFish.y),
                          cur.worldObjects,
                          true
                        );
                        if (retryPath.length > 0) {
                          pathRef.current = retryPath;
                          moveTargetRef.current = { x: targetFish.x, y: targetFish.y };
                          pendingGoalRef.current = goal;
                        }
                      } else if (autoPlayRef.current) {
                        botSkipTargetsRef.current.set(`fish:${goal.fishId}`, elapsedRef.current + 5);
                      }
                    } else if (goal.type === 'BOT_PC_TRADE') {
                      const shouldBuy = goal.buySeeds ?? true;
                      const tradeRes = performBotPcTrade(shouldBuy);
                      if (tradeRes.soldCount === 0 && tradeRes.boughtTotal === 0) {
                        botSkipTargetsRef.current.set('pc:trade', elapsedRef.current + 12);
                      }
                      if (botReturnStageAfterSellRef.current) {
                        botDailyStageRef.current = botReturnStageAfterSellRef.current;
                        botReturnStageAfterSellRef.current = null;
                      } else if (botDailyStageRef.current === 'PREP_TRADE') {
                        botDailyStageRef.current = 'FARMING';
                      } else if (botDailyStageRef.current === 'SELLING') {
                        const afterTrade = gameRef.current;
                        botDailyStageRef.current = hasBotFarmWork(afterTrade, () => false)
                          ? 'FARMING'
                          : 'FORAGE_FRUITS';
                      } else if (botDailyStageRef.current === 'SELL_FORAGE') {
                        const afterTrade = gameRef.current;
                        botForagePassDoneRef.current = true;
                        const nextStage = pickResumeBotWorkStage(afterTrade, () => false, {
                          includeForaging: false,
                        });
                        if (nextStage === 'FISHING') {
                          botFishAreaDoneRef.current = { AREA_1A: false, AREA_1D: false, FOREST: false };
                          botForestFishTripRef.current = 0;
                        }
                        botDailyStageRef.current = nextStage;
                      }
                    } else if (goal.type === 'BOT_SLEEP') {
                      advanceToNextDay(false);
                    } else if (goal.type === 'BOT_KBT_TRAVEL') {
                      if (isPlayerNearKbt(cur.scene, px, py)) {
                        handleKbtTravelRef.current(goal.targetScene);
                      } else {
                        botSkipTargetsRef.current.set('kbt:travel', elapsedRef.current + 4);
                      }
                    } else if (goal.type === 'ROBOT') {
                      const activeRobot = getActiveRobotPos(cur);
                      if (isPlayerNearRobot(cur.scene, px, py, activeRobot)) {
                        if (goal.action === 'ATTACK') attackRobot();
                        else setPhase('ROBOT_RECRUIT');
                      } else if (
                        !autoPlayRef.current &&
                        cur.scene === activeRobot.scene
                      ) {
                        const retryPath = findPathToTile(
                          cur.scene,
                          px,
                          py,
                          Math.floor(activeRobot.x),
                          Math.floor(activeRobot.y),
                          cur.worldObjects,
                          true
                        );
                        if (retryPath.length > 0) {
                          pathRef.current = retryPath;
                          moveTargetRef.current = { x: activeRobot.x, y: activeRobot.y };
                          pendingGoalRef.current = goal;
                        }
                      }
                    } else if (goal.type === 'KBT') {
                      if (isPlayerNearKbt(cur.scene, px, py)) {
                        facingDirRef.current = 'UP';
                        setPhase('KBT_OPEN');
                      }
                    } else if (goal.type === 'VENDING') {
                      if (isPlayerNearVending(cur.scene, px, py)) {
                        facingDirRef.current = 'UP';
                        setPhase('VENDING_OPEN');
                      }
                    } else if (goal.type === 'VIDIA') {
                      const nr = vidiaRuntimeRef.current;
                      if (
                        cur.scene === 'AREA_1A' &&
                        nr.visible &&
                        Math.hypot(nr.x - px, nr.y - py) <= MAX_INTERACTION_STEP_DIST
                      ) {
                        const dx = nr.x - px;
                        const dy = nr.y - py;
                        facingDirRef.current =
                          Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
                        openNpcConversation('vidia');
                      } else if (!nr.visible) {
                        showToast('Vidia sudah pulang melewati KBT.');
                      }
                    } else if (goal.type === 'NIDYA') {
                      const nd = nidyaRuntimeRef.current;
                      if (
                        nd.visible &&
                        cur.scene === nd.scene &&
                        (Math.hypot(nd.x - px, nd.y - py) <= MAX_INTERACTION_STEP_DIST ||
                          Math.hypot(nd.guardX - px, nd.guardY - py) <= MAX_INTERACTION_STEP_DIST)
                      ) {
                        const targetX =
                          Math.hypot(nd.guardX - px, nd.guardY - py) < Math.hypot(nd.x - px, nd.y - py)
                            ? nd.guardX
                            : nd.x;
                        const targetY =
                          Math.hypot(nd.guardX - px, nd.guardY - py) < Math.hypot(nd.x - px, nd.y - py)
                            ? nd.guardY
                            : nd.y;
                        const dx = targetX - px;
                        const dy = targetY - py;
                        facingDirRef.current =
                          Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
                        openNpcConversation('nidya');
                      } else if (!nd.visible) {
                        showToast('Nidya sudah selesai meninjau hari ini.');
                      }
                    } else if (goal.type === 'BU_NURWATI') {
                      const bn = buNurwatiRuntimeRef.current;
                      if (
                        bn.visible &&
                        cur.scene === bn.scene &&
                        Math.hypot(bn.x - px, bn.y - py) <= MAX_INTERACTION_STEP_DIST
                      ) {
                        const dx = bn.x - px;
                        const dy = bn.y - py;
                        facingDirRef.current =
                          Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
                        bn.facingDir =
                          Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'LEFT' : 'RIGHT') : dy >= 0 ? 'UP' : 'DOWN';
                        openNpcConversation('bu_nurwati');
                      } else if (!bn.visible) {
                        showToast('Bu Nurwati sedang beristirahat atau sudah selesai shift hari ini.');
                      }
                    } else if (goal.type === 'JONI') {
                      const jn = joniRuntimeRef.current;
                      if (
                        jn.visible &&
                        cur.scene === jn.scene &&
                        Math.hypot(jn.x - px, jn.y - py) <= MAX_INTERACTION_STEP_DIST
                      ) {
                        const dx = jn.x - px;
                        const dy = jn.y - py;
                        facingDirRef.current =
                          Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
                        jn.facingDir =
                          Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'LEFT' : 'RIGHT') : dy >= 0 ? 'UP' : 'DOWN';
                        openNpcConversation('joni');
                      } else if (!jn.visible) {
                        showToast('Joni sedang berada di dalam rumah.');
                      }
                    } else if (goal.type === 'PAK_WANDI') {
                      const pw = pakWandiRuntimeRef.current;
                      if (
                        pw.visible &&
                        cur.scene === pw.scene &&
                        Math.hypot(pw.x - px, pw.y - py) <= MAX_INTERACTION_STEP_DIST
                      ) {
                        const dx = pw.x - px;
                        const dy = pw.y - py;
                        facingDirRef.current =
                          Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
                        pw.facingDir =
                          Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'LEFT' : 'RIGHT') : dy >= 0 ? 'UP' : 'DOWN';
                        openNpcConversation('pak_wandi');
                      } else if (!pw.visible) {
                        showToast('Pak Wandi sedang beristirahat di dalam rumah (17.00–06.00).');
                      }
                    } else if (goal.type === 'MAHARANI') {
                      const mr = maharaniRuntimeRef.current;
                      if (
                        mr.visible &&
                        cur.scene === mr.scene &&
                        Math.hypot(mr.x - px, mr.y - py) <= MAX_INTERACTION_STEP_DIST
                      ) {
                        const dx = mr.x - px;
                        const dy = mr.y - py;
                        facingDirRef.current =
                          Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
                        mr.facingDir =
                          Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'LEFT' : 'RIGHT') : dy >= 0 ? 'UP' : 'DOWN';
                        openNpcConversation('maharani_cs');
                      } else if (!mr.visible) {
                        showToast('Maharani CS sudah masuk ke dalam Rumah Blok Barat (18.00–06.30).');
                      }
                    } else if (goal.type === 'RIANA') {
                      const rr = rianaRuntimeRef.current;
                      if (
                        rr.visible &&
                        cur.scene === rr.scene &&
                        Math.hypot(rr.x - px, rr.y - py) <= MAX_INTERACTION_STEP_DIST
                      ) {
                        const dx = rr.x - px;
                        const dy = rr.y - py;
                        facingDirRef.current =
                          Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
                        rr.facingDir =
                          Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'LEFT' : 'RIGHT') : dy >= 0 ? 'UP' : 'DOWN';
                        openNpcConversation('riana_gm');
                      } else if (!rr.visible) {
                        showToast('Riana GM sedang berjaga malam di dalam Rumah Blok Barat (18.00–06.30).');
                      }
                    } else if (goal.type === 'SENO') {
                      const ps = pakSenoRuntimeRef.current;
                      if (
                        cur.scene === 'AREA_3A_WEST' &&
                        (Math.hypot(ps.x - px, ps.y - py) <= MAX_INTERACTION_STEP_DIST ||
                          Math.hypot(TERNAK_SENO_LAYOUT.talkPos.x - px, TERNAK_SENO_LAYOUT.talkPos.y - py) <=
                            MAX_INTERACTION_STEP_DIST)
                      ) {
                        const dNpc = Math.hypot(ps.x - px, ps.y - py);
                        const dBuilding = Math.hypot(
                          TERNAK_SENO_LAYOUT.talkPos.x - px,
                          TERNAK_SENO_LAYOUT.talkPos.y - py
                        );
                        if (dNpc <= dBuilding) {
                          const dx = ps.x - px;
                          const dy = ps.y - py;
                          facingDirRef.current =
                            Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
                        } else {
                          facingDirRef.current = 'UP';
                        }
                        openNpcConversation('pak_seno');
                      }
                    } else if (goal.type === 'WAHYU') {
                      const wh = wahyuRuntimeRef.current;
                      if (goal.target === 'NPC') {
                        if (
                          wh.visible &&
                          cur.scene === wh.scene &&
                          Math.hypot(wh.x - px, wh.y - py) <= MAX_INTERACTION_STEP_DIST
                        ) {
                          const dx = wh.x - px;
                          const dy = wh.y - py;
                          facingDirRef.current =
                            Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
                          openNpcConversation('pak_wahyu');
                        } else if (!wh.visible) {
                          showToast('Pak Wahyu sedang beristirahat di dalam rumah Tambak Mina Jaya.');
                        }
                      } else if (
                        cur.scene === 'AREA_3A' &&
                        Math.hypot(
                          TAMBAK_MINA_JAYA_LAYOUT.talkPos.x - px,
                          TAMBAK_MINA_JAYA_LAYOUT.talkPos.y - py
                        ) <= MAX_INTERACTION_STEP_DIST
                      ) {
                        facingDirRef.current = 'UP';
                        openNpcConversation('pak_wahyu');
                      }
                    } else if (goal.type === 'BANG_DWI') {
                      const bd = bangDwiRuntimeRef.current;
                      if (goal.target === 'NPC') {
                        if (
                          bd.visible &&
                          cur.scene === bd.scene &&
                          Math.hypot(bd.x - px, bd.y - py) <= MAX_INTERACTION_STEP_DIST
                        ) {
                          const dx = bd.x - px;
                          const dy = bd.y - py;
                          facingDirRef.current =
                            Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
                          openNpcConversation('bang_dwi');
                        } else if (!bd.visible) {
                          showToast('Bang Dwi sedang istirahat piket siang di Pos Jaga Area 4B.');
                        }
                      } else if (
                        cur.scene === 'AREA_3A_WEST' &&
                        Math.hypot(
                          POS_JAGA_LAYOUT.talkPos.x - px,
                          POS_JAGA_LAYOUT.talkPos.y - py
                        ) <= MAX_INTERACTION_STEP_DIST
                      ) {
                        facingDirRef.current = 'UP';
                        openNpcConversation('bang_dwi');
                      }
                    } else if (goal.type === 'TETEH_TINA') {
                      const tr = tetehTinaRuntimeRef.current;
                      if (
                        tr.visible &&
                        cur.scene === tr.scene &&
                        Math.hypot(tr.x - px, tr.y - py) <= MAX_INTERACTION_STEP_DIST
                      ) {
                        const dx = tr.x - px;
                        const dy = tr.y - py;
                        facingDirRef.current =
                          Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
                        openNpcConversation('teteh_tina');
                      } else if (!tr.visible) {
                        showToast('Teteh Tina sudah pulang beristirahat dan berkeliling lagi besok pukul 12.00.');
                      }
                    } else if (goal.type === 'HARTO_RINI') {
                      const hr = hartoRiniRuntimeRef.current;
                      if (goal.target === 'NPC') {
                        if (
                          hr.visible &&
                          cur.scene === hr.scene &&
                          (Math.hypot(hr.hartoX - px, hr.hartoY - py) <= MAX_INTERACTION_STEP_DIST ||
                            Math.hypot(hr.riniX - px, hr.riniY - py) <= MAX_INTERACTION_STEP_DIST)
                        ) {
                          const targetX =
                            Math.hypot(hr.riniX - px, hr.riniY - py) < Math.hypot(hr.hartoX - px, hr.hartoY - py)
                              ? hr.riniX
                              : hr.hartoX;
                          const targetY =
                            Math.hypot(hr.riniX - px, hr.riniY - py) < Math.hypot(hr.hartoX - px, hr.hartoY - py)
                              ? hr.riniY
                              : hr.hartoY;
                          const dx = targetX - px;
                          const dy = targetY - py;
                          facingDirRef.current =
                            Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
                          openNpcConversation('harto_rini');
                        } else if (!hr.visible) {
                          showToast('Pak Harto dan Bu Rini sudah masuk ke dalam Balai Desa.');
                        }
                      } else if (
                        cur.scene === 'AREA_1A' &&
                        Math.hypot(
                          BALAI_DESA_LAYOUT.talkPos.x - px,
                          BALAI_DESA_LAYOUT.talkPos.y - py
                        ) <= MAX_INTERACTION_STEP_DIST
                      ) {
                        facingDirRef.current = 'UP';
                        openNpcConversation('harto_rini');
                      }
                    } else if (goal.type === 'RUMAH_JONI') {
                      if (
                        cur.scene === 'AREA_1D' &&
                        Math.hypot(RUMAH_JONI_LAYOUT.talkPos.x - px, RUMAH_JONI_LAYOUT.talkPos.y - py) <=
                          MAX_INTERACTION_STEP_DIST
                      ) {
                        facingDirRef.current = 'UP';
                        const jn = joniRuntimeRef.current;
                        if (jn.visible && jn.scene !== 'AREA_1D') {
                          showToast('Joni sedang riset telemetri di Bukit Kalabas (Area 1C) hingga 16.00.');
                          setPhase('JONI_OPEN');
                        } else {
                          openNpcConversation('joni');
                        }
                      }
                    } else if (goal.type === 'RUMAH_PAK_WANDI') {
                      if (
                        cur.scene === 'FOREST' &&
                        Math.hypot(RUMAH_PAK_WANDI_LAYOUT.talkPos.x - px, RUMAH_PAK_WANDI_LAYOUT.talkPos.y - py) <=
                          MAX_INTERACTION_STEP_DIST
                      ) {
                        facingDirRef.current = 'UP';
                        const pw = pakWandiRuntimeRef.current;
                        if (pw.visible) {
                          showToast('Pak Wandi sedang bertani di kebun Area 2A (06.00–17.00). Membuka Kios Panen.');
                          setPhase('PAK_WANDI_OPEN');
                        } else {
                          openNpcConversation('pak_wandi');
                        }
                      }
                    } else if (goal.type === 'RUMAH_BLOK_BARAT') {
                      if (
                        cur.scene === 'CLIFF' &&
                        Math.hypot(RUMAH_BLOK_BARAT_LAYOUT.talkPos.x - px, RUMAH_BLOK_BARAT_LAYOUT.talkPos.y - py) <=
                          MAX_INTERACTION_STEP_DIST
                      ) {
                        facingDirRef.current = 'UP';
                        const mr = maharaniRuntimeRef.current;
                        if (!mr.visible) {
                          openNpcConversation('maharani_cs');
                        } else {
                          const info = getMaharaniScheduleInfo(
                            cur.playerName,
                            cur.farmName,
                            cur.dayInSeason,
                            cur.timeMinutes,
                            mr.phase,
                            mr.scene
                          );
                          showToast(`Rumah Blok Barat · Maharani CS & Riana GM bertugas: ${info.locationLabel}`);
                          setPhase('MAHARANI_OPEN');
                        }
                      }
                    } else if (goal.type === 'RUMAH_KOSONG_01') {
                      if (
                        cur.scene === 'AREA_1A' &&
                        Math.hypot(RUMAH_KOSONG_01_LAYOUT.talkPos.x - px, RUMAH_KOSONG_01_LAYOUT.talkPos.y - py) <=
                          MAX_INTERACTION_STEP_DIST
                      ) {
                        facingDirRef.current = 'UP';
                        showToast('Rumah Kosong 01 · Properti kosong di sisi barat Alun-Alun (belum berpenghuni).');
                      }
                    } else if (goal.type === 'PT3') {
                      if (
                        cur.scene === 'AREA_1A' &&
                        Math.hypot(PT3_LAYOUT.talkPos.x - px, PT3_LAYOUT.talkPos.y - py) <=
                          MAX_INTERACTION_STEP_DIST
                      ) {
                        facingDirRef.current = 'UP';
                        setPhase('PT3_OPEN');
                      }
                    } else if (goal.type === 'ARCADE') {
                      if (
                        cur.scene === 'AREA_1A' &&
                        Math.hypot(
                          ARCADE_BUILDING_LAYOUT.talkPos.x - px,
                          ARCADE_BUILDING_LAYOUT.talkPos.y - py
                        ) <= MAX_INTERACTION_STEP_DIST
                      ) {
                        facingDirRef.current = 'UP';
                        setPhase('ARCADE_OPEN');
                      }
                    } else if (goal.type === 'BOT_VIDIA_SELL') {
                      const nr = vidiaRuntimeRef.current;
                      if (
                        cur.scene === 'AREA_1A' &&
                        nr.visible &&
                        Math.hypot(nr.x - px, nr.y - py) <= 2.6
                      ) {
                        performBotVidiaSell();
                        botSkipTargetsRef.current.set('vidia:sell', elapsedRef.current + 8);
                        if (botReturnStageAfterSellRef.current) {
                          botDailyStageRef.current = botReturnStageAfterSellRef.current;
                          botReturnStageAfterSellRef.current = null;
                        } else if (botDailyStageRef.current === 'PREP_TRADE') {
                          botDailyStageRef.current = 'FARMING';
                        } else if (botDailyStageRef.current === 'SELLING') {
                          const afterVidia = gameRef.current;
                          botDailyStageRef.current = hasBotFarmWork(afterVidia, () => false)
                            ? 'FARMING'
                            : 'FORAGE_FRUITS';
                        } else if (botDailyStageRef.current === 'SELL_FORAGE') {
                          const afterVidia = gameRef.current;
                          botForagePassDoneRef.current = true;
                          const nextStage = pickResumeBotWorkStage(afterVidia, () => false, {
                            includeForaging: false,
                          });
                          if (nextStage === 'FISHING') {
                            botFishAreaDoneRef.current = { AREA_1A: false, AREA_1D: false, FOREST: false };
                            botForestFishTripRef.current = 0;
                          }
                          botDailyStageRef.current = nextStage;
                        }
                      } else {
                        botSkipTargetsRef.current.set('vidia:sell', elapsedRef.current + 6);
                      }
                    }
                  }
                  break;
                }
                if (
                  map.portals.some(
                    (p) =>
                      !(cur.scene === 'FARM' && p.targetScene === 'HOUSE' && cur.soldAssets?.house) &&
                      px >= p.x1 &&
                      px <= p.x2 &&
                      py >= p.y1 &&
                      py <= p.y2
                  )
                ) {
                  break;
                }
              }
            }
          }

          isMovingRef.current = movingNow;
          if (movingNow) {
            walkCycleRef.current += playerActDt * 10;
          }

          // 2. Portal checks
          const enteredPortal = map.portals.find(
            (p) =>
              !(cur.scene === 'FARM' && p.targetScene === 'HOUSE' && cur.soldAssets?.house) &&
              px >= p.x1 &&
              px <= p.x2 &&
              py >= p.y1 &&
              py <= p.y2
          );
          let transitionedScene = false;
          if (enteredPortal) {
            changeScene(enteredPortal.targetScene, enteredPortal.spawnX, enteredPortal.spawnY);
            cur = gameRef.current;
            map = SCENE_MAPS[cur.scene];
            px = cur.playerX;
            py = cur.playerY;
            transitionedScene = true;
          }

          // 3. Time, Rain & Fishing Stat Ticks (world time scaled by speedMult)
          const gameMinutesDt = GAME_MINUTES_PER_REAL_SEC * worldDt;
          const nextTime = cur.timeMinutes + gameMinutesDt;
          if (!transitionedScene && isAiPlayingPlayer && nextTime >= 1440 && !sleepTriggeredRef.current) {
            pathRef.current = [];
            moveTargetRef.current = null;
            pendingGoalRef.current = null;
            if (cur.soldAssets?.house) {
              if (cur.scene !== 'FARM') {
                changeScene('FARM', 5.5, 6.45);
                cur = gameRef.current;
              } else {
                gameRef.current = { ...cur, playerX: 5.5, playerY: 6.45 };
                cur = gameRef.current;
              }
            } else if (cur.scene !== 'HOUSE') {
              changeScene('HOUSE', 23.5, 9.5);
              cur = gameRef.current;
            } else {
              gameRef.current = { ...cur, playerX: 23.5, playerY: 9.5 };
              cur = gameRef.current;
            }
            sleepTriggeredRef.current = true;
            advanceToNextDay(false);
            transitionedScene = true;
          } else if (!transitionedScene && nextTime >= DAY_MAX_MINUTES && !sleepTriggeredRef.current) {
            sleepTriggeredRef.current = true;
            advanceToNextDay(true);
            transitionedScene = true;
          }

          let statHealthDelta = 0;
          let statMoodDelta = 0;
          let statSpeedDelta = 0;

          // Rain penalty outdoors: -5 Health, -15 Mood, -5 Speed per 10 game mins
          if (
            !transitionedScene &&
            cur.scene !== 'HOUSE' &&
            WEATHER_LABELS[cur.weather].watersCrops
          ) {
            rainPenaltyAccumRef.current += gameMinutesDt;
            const rainTicks = Math.floor(rainPenaltyAccumRef.current / 10);
            if (rainTicks > 0) {
              rainPenaltyAccumRef.current %= 10;
              statHealthDelta -= 5 * rainTicks;
              statMoodDelta -= 15 * rainTicks;
              statSpeedDelta -= 5 * rainTicks;
            }
          } else {
            rainPenaltyAccumRef.current = 0;
          }

          // Active fish foraging penalty over game time:
          // -5 Health per 10 game mins, -10 Mood per 10 game mins, -5 Speed per 20 game mins
          if (
            !transitionedScene &&
            (cur.scene === 'FOREST' || cur.scene === 'AREA_1A' || cur.scene === 'AREA_1D') &&
            pendingGoalRef.current?.type === 'FISH'
          ) {
            fishTenMinAccumRef.current += gameMinutesDt;
            fishTwentyMinAccumRef.current += gameMinutesDt;
            const fishTenTicks = Math.floor(fishTenMinAccumRef.current / 10);
            if (fishTenTicks > 0) {
              fishTenMinAccumRef.current %= 10;
              statHealthDelta -= 5 * fishTenTicks;
              statMoodDelta -= 10 * fishTenTicks;
            }
            const fishTwentyTicks = Math.floor(fishTwentyMinAccumRef.current / 20);
            if (fishTwentyTicks > 0) {
              fishTwentyMinAccumRef.current %= 20;
              statSpeedDelta -= 5 * fishTwentyTicks;
            }
          }

          const hasStatDelta = statHealthDelta !== 0 || statMoodDelta !== 0 || statSpeedDelta !== 0;

          const timeDisplayChanged =
            Math.floor(nextTime / 10) !== Math.floor(cur.timeMinutes / 10) ||
            (nextTime >= DAY_MAX_MINUTES && cur.timeMinutes < DAY_MAX_MINUTES);
          const timeAdvanced = gameMinutesDt > 0 && cur.timeMinutes < DAY_MAX_MINUTES;
          if (
            !transitionedScene &&
            (px !== cur.playerX ||
              py !== cur.playerY ||
              timeAdvanced ||
              timeDisplayChanged ||
              hasStatDelta)
          ) {
            const clampedTime = Math.min(DAY_MAX_MINUTES, nextTime);
            const latest = gameRef.current;
            const nextStats = hasStatDelta
              ? {
                  health: Math.max(5, latest.stats.health + statHealthDelta),
                  mood: Math.max(5, latest.stats.mood + statMoodDelta),
                  speed: Math.max(5, latest.stats.speed + statSpeedDelta),
                }
              : latest.stats;
            gameRef.current = {
              ...latest,
              playerX: px,
              playerY: py,
              timeMinutes: clampedTime,
              stats: nextStats,
            };

            const flooredTime = Math.floor(nextTime);
            if (flooredTime - lastSavedMinuteRef.current >= 30) {
              lastSavedMinuteRef.current = flooredTime;
              persistSave(gameRef.current);
            }

            if (timeDisplayChanged || hasStatDelta) {
              setGame((prev) => {
                if (prev.scene !== latest.scene) return prev;
                return {
                  ...prev,
                  playerX: px,
                  playerY: py,
                  timeMinutes: clampedTime,
                  stats: hasStatDelta
                    ? {
                        health: Math.max(5, prev.stats.health + statHealthDelta),
                        mood: Math.max(5, prev.stats.mood + statMoodDelta),
                        speed: Math.max(5, prev.stats.speed + statSpeedDelta),
                      }
                    : prev.stats,
                };
              });
            }
          }

          // 4. Action animation timer (1x real-time for 2s eating, speedMult when driven by AI for tools)
          if (actionTimerRef.current > 0) {
            const actionStepDt = actionKindRef.current === 'CONSUME' ? dt : playerActDt;
            actionTimerRef.current = Math.max(0, actionTimerRef.current - actionStepDt);
            if (actionTimerRef.current === 0) {
              actionKindRef.current = 'NONE';
              consumingItemIdRef.current = '';
            }
          }

          // 6. River fish swimming (world activity -> scaled by worldDt)
          if (cur.scene === 'FOREST' || cur.scene === 'AREA_1A' || cur.scene === 'AREA_1D') {
            const fishCap = cur.scene === 'AREA_1D' ? 10 : 4;
            if (riverFishRef.current.length < fishCap && Math.random() < worldDt * 0.45) {
              const pool = createRiverFishForScene(cur.scene);
              if (pool.length > 0) {
                riverFishRef.current.push(pool[Math.floor(Math.random() * pool.length)]);
              }
            }
            for (const fish of riverFishRef.current) {
              let nx = fish.x + fish.vx * worldDt;
              let ny = fish.y + fish.vy * worldDt;
              const ftx = Math.floor(nx);
              const fty = Math.floor(ny);
              if (map.tiles[fty]?.[ftx] !== 'RIVER_WATER') {
                fish.vx = -fish.vx;
                fish.vy = -fish.vy;
                nx = fish.x + fish.vx * worldDt;
                ny = fish.y + fish.vy * worldDt;
              }
              fish.x = nx;
              fish.y = ny;
            }
          }

          // 6b. Robot Tanah Daily Schedule (Rented 06:00-18:00 @ Lv.7 Speed) & Nighttime Lab Guardian Patrol (21:00-00:00)
          {
            const latest = gameRef.current;
            const rr = robotRuntimeRef.current;
            const prevRobotScene = rr.scene;
            const prevRobotX = rr.x;
            const prevRobotY = rr.y;

            const moveRobotToward = (
              goalTx: number,
              goalTy: number,
              desiredKey: string,
              moveSpeedTiles: number,
              onArrive?: () => void
            ) => {
              const robotColliders = buildSceneColliders(rr.scene, latest, {
                includePlayer: true,
                playerX: px,
                playerY: py,
              }).filter((c) => c.id !== 'robot');

              if (!canStandAtStatic(rr.scene, rr.x, rr.y, latest.worldObjects, ROBOT_TANAH_COLLISION_RADIUS)) {
                const recovered = resolveEntityOverlap(
                  rr.scene,
                  rr.x,
                  rr.y,
                  ROBOT_TANAH_COLLISION_RADIUS,
                  latest.worldObjects,
                  robotColliders,
                  'robot'
                );
                rr.x = recovered.x;
                rr.y = recovered.y;
              }
              rr.repathTimer -= worldDt;
              if (
                rr.pathScene !== rr.scene ||
                rr.targetKey !== desiredKey ||
                rr.repathTimer <= 0 ||
                rr.path.length === 0
              ) {
                rr.path = findPathToTile(
                  rr.scene,
                  rr.x,
                  rr.y,
                  goalTx,
                  goalTy,
                  latest.worldObjects,
                  true,
                  {
                    blockedEntities: robotColliders.map((c) => ({
                      x: c.x,
                      y: c.y,
                      isPlayer: c.isPlayer,
                    })),
                    riverCost: 28,
                  }
                );
                rr.pathScene = rr.scene;
                rr.targetKey = desiredKey;
                rr.repathTimer = 1.25;
              }
              let rem = moveSpeedTiles * worldDt;
              let movedTotal = 0;
              let hitPlayer = false;
              let hitObstacle = false;
              while (rem > 0.0001 && rr.path.length > 0) {
                const wp = rr.path[0];
                const dx = wp.x - rr.x;
                const dy = wp.y - rr.y;
                const dist = Math.hypot(dx, dy);
                if (dist <= 0.08) {
                  rr.path.shift();
                  continue;
                }
                const step = Math.min(rem, dist);
                const mv = moveWithSlide(
                  rr.scene,
                  rr.x,
                  rr.y,
                  (dx / dist) * step,
                  (dy / dist) * step,
                  ROBOT_TANAH_COLLISION_RADIUS,
                  latest.worldObjects,
                  robotColliders,
                  'robot'
                );
                rr.x = mv.x;
                rr.y = mv.y;
                movedTotal += mv.movedDist;
                rem = Math.max(0, rem - step);

                if (Math.hypot(wp.x - rr.x, wp.y - rr.y) <= 0.11) {
                  rr.path.shift();
                } else if (mv.movedDist < step * 0.2) {
                  if (mv.blockedByPlayer) hitPlayer = true;
                  if (mv.blockedByStatic || mv.blockedByEntity) hitObstacle = true;
                  break;
                }
              }

              if (hitPlayer && movedTotal < moveSpeedTiles * worldDt * 0.25) {
                rr.blockedTimer = (rr.blockedTimer ?? 0) + worldDt;
                if (rr.blockedTimer >= 0.7) {
                  rr.blockedTimer = 0;
                  rr.repathTimer = 0;
                }
              } else if (hitObstacle && movedTotal < moveSpeedTiles * worldDt * 0.2) {
                rr.blockedTimer = (rr.blockedTimer ?? 0) + worldDt;
                if (rr.blockedTimer >= 0.25) {
                  rr.blockedTimer = 0;
                  rr.repathTimer = 0;
                }
              } else {
                rr.blockedTimer = 0;
              }

              if (rr.path.length === 0 && onArrive) {
                onArrive();
              }
            };

            const stepRobotToScene = (destScene: SceneId, moveSpeedTiles: number): boolean => {
              if (rr.scene === destScene) return true;
              const hop = getNextPortalHop(rr.scene, destScene);
              if (!hop) return false;
              const rMap = SCENE_MAPS[rr.scene];
              const portal = rMap.portals.find((p) => p.targetScene === hop.to);
              const tryPortalCross = () => {
                const inPortal = portal
                  ? rr.x >= portal.x1 - 0.65 &&
                    rr.x <= portal.x2 + 0.65 &&
                    rr.y >= portal.y1 - 0.65 &&
                    rr.y <= portal.y2 + 0.65
                  : Math.hypot(hop.tx + 0.5 - rr.x, hop.ty + 0.5 - rr.y) <= 1.05;
                if (inPortal) {
                  rr.scene = portal ? portal.targetScene : hop.to;
                  rr.x = portal ? portal.spawnX : SAFE_SCENE_SPAWNS[hop.to][0];
                  rr.y = portal ? portal.spawnY : SAFE_SCENE_SPAWNS[hop.to][1];
                  rr.path = [];
                  rr.pathScene = null;
                  rr.targetKey = null;
                  rr.repathTimer = 0;
                  if (latest.scene === rr.scene) {
                    robotInCombatRef.current = false;
                  }
                }
              };

              let goalTx = hop.tx;
              let goalTy = hop.ty;
              if (portal) {
                const minPtx = Math.max(0, Math.floor(portal.x1));
                const maxPtx = Math.min(rMap.width - 1, Math.floor(Math.max(portal.x1, portal.x2 - 0.01)));
                const minPty = Math.max(0, Math.floor(portal.y1));
                const maxPty = Math.min(rMap.height - 1, Math.floor(Math.max(portal.y1, portal.y2 - 0.01)));
                let bestD = Infinity;
                for (let ty = minPty; ty <= maxPty; ty++) {
                  for (let tx = minPtx; tx <= maxPtx; tx++) {
                    if (!isTileWalkableForPlayer(rr.scene, tx, ty, latest.worldObjects)) continue;
                    const d = Math.hypot(tx + 0.5 - rr.x, ty + 0.5 - rr.y);
                    if (d < bestD) {
                      bestD = d;
                      goalTx = tx;
                      goalTy = ty;
                    }
                  }
                }
              }

              moveRobotToward(goalTx, goalTy, `portal:${rr.scene}:${hop.to}`, moveSpeedTiles, tryPortalCross);
              if (portal && rr.path.length > 0 && rr.targetKey === `portal:${rr.scene}:${hop.to}`) {
                const lastWp = rr.path[rr.path.length - 1];
                rr.path[rr.path.length - 1] = {
                  x: Math.max(portal.x1 + 0.05, Math.min(portal.x2 - 0.05, lastWp.x)),
                  y: Math.max(portal.y1 + 0.05, Math.min(portal.y2 - 0.05, lastWp.y)),
                };
              }
              tryPortalCross();
              return false;
            };

            if (latest.robot.owned) {
              rr.scene = 'FARM';
              rr.x = ROBOT_FARM_POS.x;
              rr.y = ROBOT_FARM_POS.y;
              rr.mode = 'LAB_GUARD';
              rr.path = [];
              rr.targetKey = null;
            } else if (isRobotHelpingFarm(latest.robot)) {
              const shiftActiveToday = hasActiveRentedShiftToday(latest.robot);
              const inWorkHours =
                latest.timeMinutes >= ROBOT_WORK_START_MINUTES &&
                latest.timeMinutes < ROBOT_WORK_END_MINUTES;
              const shouldWorkNow = shiftActiveToday && inWorkHours;

              if (shouldWorkNow) {
                if (
                  rr.mode !== 'RENTED_TO_FARM' &&
                  rr.mode !== 'RENTED_WORKING_FARM'
                ) {
                  rr.mode = rr.scene === 'FARM' ? 'RENTED_WORKING_FARM' : 'RENTED_TO_FARM';
                  rr.path = [];
                  rr.targetKey = null;
                  rr.actionCooldown = 0;
                }
              } else {
                const atLabHome =
                  rr.scene === 'LAB' &&
                  Math.hypot(ROBOT_LAB_POS.x - rr.x, ROBOT_LAB_POS.y - rr.y) <= 0.35;
                if (atLabHome) {
                  rr.x = ROBOT_LAB_POS.x;
                  rr.y = ROBOT_LAB_POS.y;
                  rr.mode = 'RENTED_REST_LAB';
                  rr.path = [];
                  rr.targetKey = null;
                } else if (rr.mode !== 'RENTED_TO_LAB') {
                  rr.mode = 'RENTED_TO_LAB';
                  rr.path = [];
                  rr.targetKey = null;
                  rr.actionCooldown = 0;
                }
              }

              if (rr.actionCooldown > 0) {
                rr.actionCooldown = Math.max(0, rr.actionCooldown - worldDt);
              } else if (rr.mode === 'RENTED_TO_FARM') {
                if (stepRobotToScene('FARM', ROBOT_CARE_SPEED_TILES)) {
                  rr.mode = 'RENTED_WORKING_FARM';
                  rr.path = [];
                  rr.targetKey = null;
                }
              } else if (rr.mode === 'RENTED_WORKING_FARM') {
                if (rr.scene !== 'FARM') {
                  rr.mode = 'RENTED_TO_FARM';
                  rr.path = [];
                  rr.targetKey = null;
                } else {
                  const careToday = hasActiveRentedCareToday(latest.robot);
                  const buildToday =
                    hasActiveRentedBuildToday(latest.robot) && !latest.robot.expandedFarmBuilt;
                  let acted = false;

                  if (careToday && latest.robot.rentedCareMode === 'WATER') {
                    const dryPlots = Object.values(latest.plots).filter(
                      (p) => p.scene === 'FARM' && p.tilled && !p.watered
                    );
                    if (dryPlots.length > 0) {
                      acted = true;
                      const targetPlot = [...dryPlots].sort(
                        (a, b) =>
                          Math.hypot(a.tx + 0.5 - rr.x, a.ty + 0.5 - rr.y) -
                          Math.hypot(b.tx + 0.5 - rr.x, b.ty + 0.5 - rr.y)
                      )[0];
                      const dist = Math.hypot(
                        targetPlot.tx + 0.5 - rr.x,
                        targetPlot.ty + 0.5 - rr.y
                      );
                      if (dist <= 1.15) {
                        const wateredPlot: PlotState = {
                          ...targetPlot,
                          watered: true,
                          dryDays: 0,
                        };
                        gameRef.current = {
                          ...latest,
                          plots: { ...latest.plots, [targetPlot.key]: wateredPlot },
                        };
                        setGame((prev) => {
                          const curPlot = prev.plots[targetPlot.key];
                          if (!curPlot || curPlot.watered) return prev;
                          return {
                            ...prev,
                            plots: {
                              ...prev.plots,
                              [targetPlot.key]: { ...curPlot, watered: true, dryDays: 0 },
                            },
                          };
                        });
                        robotWateredTodayRef.current += 1;
                        if (latest.scene === 'FARM') {
                          spawnTileEffect(targetPlot.tx, targetPlot.ty, 'WATER', 0.36);
                          spawnFarmBurst(targetPlot.tx, targetPlot.ty, 'WATER', '#38BDF8', 6);
                        }
                        rr.actionCooldown = 0.22;
                        rr.path = [];
                        rr.targetKey = null;
                      } else {
                        moveRobotToward(
                          targetPlot.tx,
                          targetPlot.ty,
                          `rented:water:${targetPlot.key}`,
                          ROBOT_CARE_SPEED_TILES
                        );
                      }
                    }
                  } else if (careToday && latest.robot.rentedCareMode === 'HARVEST') {
                    const readyPlots = Object.values(latest.plots).filter(
                      (p) => p.scene === 'FARM' && p.readyToHarvest && p.cropId && !p.wilted
                    );
                    if (readyPlots.length > 0) {
                      acted = true;
                      const targetPlot = [...readyPlots].sort(
                        (a, b) =>
                          Math.hypot(a.tx + 0.5 - rr.x, a.ty + 0.5 - rr.y) -
                          Math.hypot(b.tx + 0.5 - rr.x, b.ty + 0.5 - rr.y)
                      )[0];
                      const dist = Math.hypot(
                        targetPlot.tx + 0.5 - rr.x,
                        targetPlot.ty + 0.5 - rr.y
                      );
                      if (dist <= 1.15) {
                        const crop = targetPlot.cropId ? CROPS[targetPlot.cropId] : null;
                        if (crop) {
                          const yieldQty = targetPlot.fertilized ? 2 : 1;
                          const bagRes = addBagItemPure(
                            latest.inventory,
                            latest.bagLevel,
                            crop.harvestId,
                            yieldQty
                          );
                          let storedTotal = bagRes.added;
                          let nextInventory = bagRes.nextInventory;
                          let nextFridgeSlots =
                            latest.fridgeSlots ?? Array(FRIDGE_TOTAL_SLOTS).fill(null);

                          if (storedTotal < yieldQty && isFridgeFoodItem(crop.harvestId)) {
                            const rem = yieldQty - storedTotal;
                            const fridgeRes = storeSlotsPure(
                              nextFridgeSlots,
                              crop.harvestId,
                              rem
                            );
                            nextFridgeSlots = fridgeRes.nextSlots;
                            storedTotal += fridgeRes.stored;
                          }

                          if (storedTotal > 0) {
                            const updatedPlot: PlotState = crop.regrowDays
                              ? {
                                  ...targetPlot,
                                  readyToHarvest: false,
                                  growthProgress: Math.max(
                                    0,
                                    crop.growthDays - crop.regrowDays
                                  ),
                                }
                              : {
                                  ...targetPlot,
                                  cropId: null,
                                  growthProgress: 0,
                                  readyToHarvest: false,
                                  fertilized: false,
                                };
                            const nextPlots = {
                              ...latest.plots,
                              [targetPlot.key]: updatedPlot,
                            };
                            gameRef.current = {
                              ...latest,
                              plots: nextPlots,
                              inventory: nextInventory,
                              fridgeSlots: nextFridgeSlots,
                            };
                            setGame((prev) => ({
                              ...prev,
                              plots: { ...prev.plots, [targetPlot.key]: updatedPlot },
                              inventory: nextInventory,
                              fridgeSlots: nextFridgeSlots,
                            }));
                            robotHarvestedTodayRef.current += 1;
                            if (latest.scene === 'FARM') {
                              spawnTileEffect(targetPlot.tx, targetPlot.ty, 'HARVEST', 0.36);
                              spawnFarmBurst(targetPlot.tx, targetPlot.ty, 'LEAF', '#4ADE80', 7);
                              spawnFloatingText(
                                targetPlot.tx + 0.5,
                                targetPlot.ty - 0.1,
                                `+${storedTotal} ${ITEMS[crop.harvestId]?.name ?? 'Panen'}`,
                                '#BEF264'
                              );
                            }
                            rr.actionCooldown = 0.24;
                          } else {
                            rr.actionCooldown = 1.5;
                          }
                        } else {
                          rr.actionCooldown = 0.25;
                        }
                        rr.path = [];
                        rr.targetKey = null;
                      } else {
                        moveRobotToward(
                          targetPlot.tx,
                          targetPlot.ty,
                          `rented:harvest:${targetPlot.key}`,
                          ROBOT_CARE_SPEED_TILES
                        );
                      }
                    }
                  }

                  if (!acted) {
                    const standbyPos = buildToday
                      ? { x: 7.5, y: 24.5, key: 'rented:build:standby' }
                      : { x: ROBOT_FARM_POS.x, y: ROBOT_FARM_POS.y, key: 'rented:farm:standby' };
                    const distStandby = Math.hypot(standbyPos.x - rr.x, standbyPos.y - rr.y);
                    if (distStandby > 0.35) {
                      moveRobotToward(
                        Math.floor(standbyPos.x),
                        Math.floor(standbyPos.y),
                        standbyPos.key,
                        ROBOT_CARE_SPEED_TILES,
                        () => {
                          rr.x = standbyPos.x;
                          rr.y = standbyPos.y;
                        }
                      );
                    }
                  }
                }
              } else if (rr.mode === 'RENTED_TO_LAB') {
                if (stepRobotToScene('LAB', ROBOT_CARE_SPEED_TILES)) {
                  const distHome = Math.hypot(ROBOT_LAB_POS.x - rr.x, ROBOT_LAB_POS.y - rr.y);
                  if (distHome <= 0.35) {
                    rr.x = ROBOT_LAB_POS.x;
                    rr.y = ROBOT_LAB_POS.y;
                    rr.mode = 'RENTED_REST_LAB';
                    rr.path = [];
                    rr.targetKey = null;
                  } else {
                    moveRobotToward(
                      Math.floor(ROBOT_LAB_POS.x),
                      Math.floor(ROBOT_LAB_POS.y),
                      'rented:return:lab',
                      ROBOT_CARE_SPEED_TILES,
                      () => {
                        rr.x = ROBOT_LAB_POS.x;
                        rr.y = ROBOT_LAB_POS.y;
                        rr.mode = 'RENTED_REST_LAB';
                      }
                    );
                  }
                }
              }
            } else if (!latest.robot.defeatedToday) {
              if (latest.timeMinutes < NIGHT_PATROL_START_MINUTES) {
                if (rr.scene !== 'LAB' || rr.mode !== 'LAB_GUARD') {
                  robotRuntimeRef.current = createInitialRobotRuntime();
                }
              } else if (!transitionedScene) {
                const inMeleeOrFight =
                  latest.scene === rr.scene &&
                  robotInCombatRef.current &&
                  getDistanceToRobot(latest.scene, px, py, { scene: rr.scene, x: rr.x, y: rr.y }) <= 3.0;
                if (!inMeleeOrFight) {
                  if (rr.actionCooldown > 0) {
                    rr.actionCooldown = Math.max(0, rr.actionCooldown - worldDt);
                  } else {
                    const labKalabas = latest.worldObjects.filter(
                      (o) =>
                        o.scene === 'LAB' &&
                        ((o.kind === 'FORAGE' && o.itemId === 'buah_kalabas') ||
                          (o.kind === 'FRUIT_TREE' && o.itemId === 'buah_kalabas' && o.harvestReady))
                    );
                    const orchardKalabas = latest.worldObjects.filter(
                      (o) =>
                        o.scene === 'ORCHARD' &&
                        o.kind === 'FRUIT_TREE' &&
                        o.itemId === 'buah_kalabas' &&
                        o.harvestReady
                    );

                    if (rr.mode === 'LAB_GUARD') {
                      if (labKalabas.length > 0 || orchardKalabas.length > 0) {
                        rr.mode = 'FORAGING_KALABAS';
                      } else if (!rr.raidDoneTonight) {
                        rr.mode = 'MARCHING_TO_FARM';
                      }
                      rr.path = [];
                      rr.targetKey = null;
                    }

                    if (rr.mode === 'FORAGING_KALABAS') {
                      if (rr.scene === 'LAB' && labKalabas.length > 0) {
                        const nearest = [...labKalabas].sort(
                          (a, b) =>
                            Math.hypot(a.tx + 0.5 - rr.x, a.ty + 0.5 - rr.y) -
                            Math.hypot(b.tx + 0.5 - rr.x, b.ty + 0.5 - rr.y)
                        )[0];
                        const distToObj = Math.hypot(nearest.tx + 0.5 - rr.x, nearest.ty + 0.5 - rr.y);
                        if (distToObj <= 1.38) {
                          const nextObjects =
                            nearest.kind === 'FORAGE'
                              ? latest.worldObjects.filter((o) => o.id !== nearest.id)
                              : latest.worldObjects.map((o) =>
                                  o.id === nearest.id ? { ...o, harvestReady: false, regrowTimer: 0 } : o
                                );
                          const nextSave: SaveData = { ...latest, worldObjects: nextObjects };
                          gameRef.current = nextSave;
                          setGame((prev) => ({ ...prev, worldObjects: nextObjects }));
                          if (latest.scene === 'LAB') {
                            spawnBurst(nearest.tx + 0.5, nearest.ty + 0.4, 'LEAF', '#BEF264', 7);
                            spawnFloatingText(nearest.tx + 0.5, nearest.ty, 'Kalabas diambil Robot!', '#FDE047');
                          }
                          rr.foragedCount += 1;
                          rr.actionCooldown = 0.55;
                          rr.path = [];
                          rr.targetKey = null;
                        } else {
                          moveRobotToward(nearest.tx, nearest.ty, `forage:${nearest.id}`, 2.9);
                        }
                      } else if (orchardKalabas.length > 0) {
                        if (stepRobotToScene('ORCHARD', 2.9)) {
                          const nearest = [...orchardKalabas].sort(
                            (a, b) =>
                              Math.hypot(a.tx + 0.5 - rr.x, a.ty + 0.5 - rr.y) -
                              Math.hypot(b.tx + 0.5 - rr.x, b.ty + 0.5 - rr.y)
                          )[0];
                          const distToObj = Math.hypot(nearest.tx + 0.5 - rr.x, nearest.ty + 0.5 - rr.y);
                          if (distToObj <= 1.38) {
                            const nextObjects = latest.worldObjects.map((o) =>
                              o.id === nearest.id ? { ...o, harvestReady: false, regrowTimer: 0 } : o
                            );
                            const nextSave: SaveData = { ...latest, worldObjects: nextObjects };
                            gameRef.current = nextSave;
                            setGame((prev) => ({ ...prev, worldObjects: nextObjects }));
                            if (latest.scene === 'ORCHARD') {
                              spawnBurst(nearest.tx + 0.5, nearest.ty + 0.4, 'LEAF', '#BEF264', 7);
                              spawnFloatingText(nearest.tx + 0.5, nearest.ty, 'Kalabas diambil Robot!', '#FDE047');
                            }
                            rr.foragedCount += 1;
                            rr.actionCooldown = 0.55;
                            rr.path = [];
                            rr.targetKey = null;
                          } else {
                            moveRobotToward(nearest.tx, nearest.ty, `forage:${nearest.id}`, 2.9);
                          }
                        }
                      } else {
                        rr.mode = rr.raidDoneTonight ? 'RETURNING_TO_LAB' : 'MARCHING_TO_FARM';
                        rr.path = [];
                        rr.targetKey = null;
                      }
                    } else if (rr.mode === 'MARCHING_TO_FARM') {
                      if (rr.raidDoneTonight) {
                        rr.mode = 'RETURNING_TO_LAB';
                        rr.path = [];
                        rr.targetKey = null;
                      } else if (stepRobotToScene('FARM', 2.9)) {
                        rr.mode = 'STEALING_CROPS';
                        rr.path = [];
                        rr.targetKey = null;
                      }
                    } else if (rr.mode === 'STEALING_CROPS') {
                      if (rr.stolenReadyCount >= 1 || rr.stolenGrowingCount >= 3 || rr.raidDoneTonight) {
                        rr.raidDoneTonight = true;
                        rr.mode = 'RETURNING_TO_LAB';
                        rr.path = [];
                        rr.targetKey = null;
                      } else {
                        const farmCrops = Object.values(latest.plots).filter(
                          (p) => p.scene === 'FARM' && p.cropId && !p.wilted
                        );
                        const readyCrops = farmCrops.filter((p) => p.readyToHarvest);
                        const growingCrops = farmCrops.filter((p) => !p.readyToHarvest);
                        const candidates =
                          rr.stolenGrowingCount === 0 && readyCrops.length > 0
                            ? readyCrops
                            : growingCrops;
                        if (candidates.length === 0) {
                          rr.raidDoneTonight = true;
                          rr.mode = 'RETURNING_TO_LAB';
                          rr.path = [];
                          rr.targetKey = null;
                        } else {
                          const targetPlot = [...candidates].sort(
                            (a, b) =>
                              Math.hypot(a.tx + 0.5 - rr.x, a.ty + 0.5 - rr.y) -
                              Math.hypot(b.tx + 0.5 - rr.x, b.ty + 0.5 - rr.y)
                          )[0];
                          const distToPlot = Math.hypot(
                            targetPlot.tx + 0.5 - rr.x,
                            targetPlot.ty + 0.5 - rr.y
                          );
                          if (distToPlot <= 1.15) {
                            const wasReady = targetPlot.readyToHarvest;
                            const clearedPlot: PlotState = {
                              ...targetPlot,
                              cropId: null,
                              growthProgress: 0,
                              readyToHarvest: false,
                              wilted: false,
                            };
                            const nextPlots = { ...latest.plots, [targetPlot.key]: clearedPlot };
                            const nextSave: SaveData = { ...latest, plots: nextPlots };
                            gameRef.current = nextSave;
                            setGame((prev) => ({
                              ...prev,
                              plots: { ...prev.plots, [targetPlot.key]: clearedPlot },
                            }));
                            if (wasReady) rr.stolenReadyCount += 1;
                            else rr.stolenGrowingCount += 1;
                            if (latest.scene === 'FARM') {
                              spawnFarmBurst(targetPlot.tx, targetPlot.ty, 'LEAF', '#F87171', 8);
                              spawnFloatingText(
                                targetPlot.tx + 0.5,
                                targetPlot.ty,
                                'Tanaman Dicuri!',
                                '#F87171'
                              );
                            }
                            showToast(
                              wasReady
                                ? 'Robot Penjaga Lab mencuri 1 tanaman siap panen di kebun!'
                                : `Robot Penjaga Lab mencuri tanaman muda di kebun (${rr.stolenGrowingCount}/3)!`
                            );
                            rr.actionCooldown = 0.65;
                            rr.path = [];
                            rr.targetKey = null;
                            if (rr.stolenReadyCount >= 1 || rr.stolenGrowingCount >= 3) {
                              rr.raidDoneTonight = true;
                              rr.mode = 'RETURNING_TO_LAB';
                            }
                          } else {
                            moveRobotToward(targetPlot.tx, targetPlot.ty, `steal:${targetPlot.key}`, 2.9);
                          }
                        }
                      }
                    } else if (rr.mode === 'RETURNING_TO_LAB') {
                      if (stepRobotToScene('LAB', 2.9)) {
                        const distHome = Math.hypot(ROBOT_LAB_POS.x - rr.x, ROBOT_LAB_POS.y - rr.y);
                        if (distHome <= 0.35) {
                          rr.x = ROBOT_LAB_POS.x;
                          rr.y = ROBOT_LAB_POS.y;
                          rr.mode = 'LAB_GUARD';
                          rr.path = [];
                          rr.targetKey = null;
                        } else {
                          moveRobotToward(
                            Math.floor(ROBOT_LAB_POS.x),
                            Math.floor(ROBOT_LAB_POS.y),
                            'return:lab',
                            2.9
                          );
                        }
                      }
                    }
                  }
                }
              }
            }

            const finalRr = robotRuntimeRef.current;
            if (latest.robot.owned || latest.robot.defeatedToday) {
              finalRr.isMoving = false;
              if (latest.robot.owned) finalRr.facingDir = 'DOWN';
            } else if (
              latest.scene === finalRr.scene &&
              robotInCombatRef.current &&
              getDistanceToRobot(latest.scene, px, py, { scene: finalRr.scene, x: finalRr.x, y: finalRr.y }) <= 3.0
            ) {
              finalRr.isMoving = false;
              finalRr.facingDir = getFacingFromDelta(px - finalRr.x, py - finalRr.y, finalRr.facingDir);
            } else if (finalRr.scene === prevRobotScene) {
              const rDx = finalRr.x - prevRobotX;
              const rDy = finalRr.y - prevRobotY;
              const rMoved = Math.hypot(rDx, rDy);
              if (rMoved > 0.0008) {
                finalRr.isMoving = true;
                finalRr.walkCycle += rMoved * 2.15;
                finalRr.facingDir = getFacingFromDelta(rDx, rDy, finalRr.facingDir);
              } else {
                finalRr.isMoving = false;
                if (
                  (finalRr.mode === 'LAB_GUARD' || finalRr.mode === 'RENTED_REST_LAB') &&
                  Math.hypot(finalRr.x - ROBOT_LAB_POS.x, finalRr.y - ROBOT_LAB_POS.y) < 0.45
                ) {
                  finalRr.facingDir = 'DOWN';
                }
              }
            } else {
              finalRr.isMoving = true;
              finalRr.walkCycle += 0.25;
            }
          }

          // 6b. Update Vidia & Nidya daily scheduled positions
          {
            const latestNpcState = gameRef.current;
            const frameColliders: Partial<Record<SceneId, DynamicCollider[]>> = {};
            const getNpcColliders = (scene: SceneId): DynamicCollider[] => {
              let cached = frameColliders[scene];
              if (!cached) {
                cached = buildSceneColliders(scene, latestNpcState, {
                  includePlayer: true,
                  playerX: px,
                  playerY: py,
                });
                frameColliders[scene] = cached;
              }
              return cached;
            };

            stepVidiaRuntime(
              vidiaRuntimeRef.current,
              latestNpcState.year,
              latestNpcState.season,
              latestNpcState.timeMinutes,
              worldDt,
              latestNpcState.worldObjects,
              getNpcColliders('AREA_1A')
            );
            stepNidyaRuntime(
              nidyaRuntimeRef.current,
              latestNpcState.year,
              latestNpcState.season,
              latestNpcState.timeMinutes,
              worldDt,
              latestNpcState.worldObjects,
              getNpcColliders(nidyaRuntimeRef.current.scene)
            );
            stepBuNurwatiRuntime(
              buNurwatiRuntimeRef.current,
              latestNpcState.timeMinutes,
              worldDt,
              latestNpcState.worldObjects,
              getNpcColliders(buNurwatiRuntimeRef.current.scene)
            );
            stepJoniRuntime(
              joniRuntimeRef.current,
              latestNpcState.timeMinutes,
              worldDt,
              latestNpcState.worldObjects,
              getNpcColliders(joniRuntimeRef.current.scene),
              activeNpcTalk === 'joni'
            );
            stepPakWandiRuntime(
              pakWandiRuntimeRef.current,
              latestNpcState.timeMinutes,
              worldDt,
              latestNpcState.worldObjects,
              getNpcColliders('FOREST'),
              activeNpcTalk === 'pak_wandi'
            );
            stepMaharaniRuntime(
              maharaniRuntimeRef.current,
              latestNpcState.dayInSeason,
              latestNpcState.timeMinutes,
              worldDt,
              latestNpcState.worldObjects,
              getNpcColliders(maharaniRuntimeRef.current.scene),
              activeNpcTalk === 'maharani_cs'
            );
            stepRianaRuntime(
              rianaRuntimeRef.current,
              latestNpcState.dayInSeason,
              latestNpcState.timeMinutes,
              worldDt,
              latestNpcState.worldObjects,
              getNpcColliders(rianaRuntimeRef.current.scene),
              activeNpcTalk === 'riana_gm'
            );
            stepWahyuRuntime(
              wahyuRuntimeRef.current,
              latestNpcState.year,
              latestNpcState.season,
              latestNpcState.dayInSeason,
              latestNpcState.timeMinutes,
              worldDt,
              latestNpcState.worldObjects,
              getNpcColliders(wahyuRuntimeRef.current.scene)
            );
            stepBangDwiRuntime(
              bangDwiRuntimeRef.current,
              latestNpcState.timeMinutes,
              worldDt,
              latestNpcState.worldObjects,
              getNpcColliders(bangDwiRuntimeRef.current.scene)
            );
            stepTetehTinaRuntime(
              tetehTinaRuntimeRef.current,
              latestNpcState.timeMinutes,
              worldDt,
              latestNpcState.worldObjects,
              getNpcColliders('AREA_1A')
            );
            stepHartoRiniRuntime(
              hartoRiniRuntimeRef.current,
              latestNpcState.timeMinutes,
              worldDt,
              latestNpcState.worldObjects,
              getNpcColliders('AREA_1A')
            );
            if (latestNpcState.scene === 'AREA_3A_WEST') {
              stepSenoAnimals(senoAnimalsRef.current, worldDt);
              stepSenoRuntime(
                pakSenoRuntimeRef.current,
                worldDt,
                latestNpcState.worldObjects,
                getNpcColliders('AREA_3A_WEST')
              );
            }
          }

          // 7. Robot combat & projectiles
          if (robotHitFlashRef.current > 0) {
            robotHitFlashRef.current = Math.max(0, robotHitFlashRef.current - worldDt * 4);
          }
          if (robotAttackAnimRef.current > 0) {
            robotAttackAnimRef.current = Math.max(0, robotAttackAnimRef.current - worldDt * 3);
          }
          const activeRobot = getActiveRobotPos(cur);
          if (cur.scene === activeRobot.scene && !isRobotHelpingFarm(cur.robot) && !cur.robot.defeatedToday) {
            const selectedSlot = cur.inventory[cur.hotbarSelected];
            const selectedItem = selectedSlot ? ITEMS[selectedSlot.itemId] : null;
            if (isPlayerNearRobot(cur.scene, px, py, activeRobot)) {
              robotInCombatRef.current = true;
              robotAutoAttackCooldownRef.current -= playerActDt;
              if (robotAutoAttackCooldownRef.current <= 0) {
                robotAutoAttackCooldownRef.current = selectedItem?.weaponKind === 'RIFLE' ? 0.88 : 0.96;
                attackRobot();
              }
            } else {
              if (getDistanceToRobot(cur.scene, px, py, activeRobot) > 1.35) {
                robotInCombatRef.current = false;
              }
              robotAutoAttackCooldownRef.current = Math.min(robotAutoAttackCooldownRef.current, 0.08);
            }
          }
          if (
            cur.scene === activeRobot.scene &&
            !isRobotHelpingFarm(cur.robot) &&
            !cur.robot.defeatedToday &&
            robotInCombatRef.current
          ) {
            robotAttackCooldownRef.current -= worldDt;
            if (robotAttackCooldownRef.current <= 0) {
              robotAttackCooldownRef.current = 2.0;
              robotAttackAnimRef.current = 1;
              const dx = px - activeRobot.x;
              const dy = py - activeRobot.y;
              const dist = Math.max(0.1, Math.hypot(dx, dy));
              if (getDistanceToRobot(cur.scene, px, py, activeRobot) <= 1.35) {
                projectilesRef.current.push({
                  x: activeRobot.x,
                  y: activeRobot.y - 0.8,
                  vx: (dx / dist) * 8.5,
                  vy: (dy / dist) * 8.5,
                  life: 1.4,
                  fromPlayer: false,
                  damage: 10,
                  color: '#EF4444',
                });
              } else {
                robotInCombatRef.current = false;
              }
            }
          }

          // Update projectiles
          if (projectilesRef.current.length > 0) {
            const nextProj: CombatProjectile[] = [];
            const projRobot = getActiveRobotPos(gameRef.current);
            for (const proj of projectilesRef.current) {
              const pDt = proj.fromPlayer ? playerActDt : worldDt;
              const nx = proj.x + proj.vx * pDt;
              const ny = proj.y + proj.vy * pDt;
              const nLife = proj.life - pDt;
              if (nLife <= 0) continue;

              if (
                proj.fromPlayer &&
                cur.scene === projRobot.scene &&
                !isRobotHelpingFarm(cur.robot) &&
                !cur.robot.defeatedToday
              ) {
                if (Math.hypot(nx - projRobot.x, ny - (projRobot.y - 0.6)) <= 1.2) {
                  soundEngine.playRobotHit();
                  robotHitFlashRef.current = 1;
                  shakeRef.current = 4;
                  spawnFloatingText(projRobot.x, projRobot.y - 1.2, `-${proj.damage}`, '#38BDF8');
                  applyRobotDamage(proj.damage);
                  continue;
                }
              } else if (!proj.fromPlayer) {
                if (Math.hypot(nx - px, ny - py) <= 0.7) {
                  const playerDmg = roundUpToFive(proj.damage);
                  shakeRef.current = 5;
                  spawnFloatingText(px, py - 0.5, `-${playerDmg} HP`, '#F87171');
                  const latest = gameRef.current;
                  const nextHealth = Math.max(5, latest.stats.health - playerDmg);
                  gameRef.current = {
                    ...latest,
                    stats: { ...latest.stats, health: nextHealth },
                  };
                  setGame((prev) => ({
                    ...prev,
                    stats: {
                      ...prev.stats,
                      health: Math.max(5, prev.stats.health - playerDmg),
                    },
                  }));
                  continue;
                }
              }
              nextProj.push({ ...proj, x: nx, y: ny, life: nLife });
            }
            projectilesRef.current = nextProj;
          }

          // 8. Particles & Tile Ground Effects (world speed, updated in-place)
          const particles = particlesRef.current;
          if (particles.length > 0) {
            let writeIdx = 0;
            for (let i = 0; i < particles.length; i++) {
              const p = particles[i];
              if (p.gravity) {
                p.vy += p.gravity * worldDt;
              }
              p.x += p.vx * worldDt;
              p.y += p.vy * worldDt;
              if (p.groundY !== undefined && p.y > p.groundY && p.vy > 0) {
                p.y = p.groundY;
                p.vy = -p.vy * 0.28;
                p.vx *= 0.65;
              }
              p.life -= worldDt;
              if (p.life > 0) {
                particles[writeIdx++] = p;
              }
            }
            particles.length = writeIdx;
          }

          const tileEffects = tileEffectsRef.current;
          if (tileEffects.length > 0) {
            let writeIdx = 0;
            for (let i = 0; i < tileEffects.length; i++) {
              const eff = tileEffects[i];
              eff.life -= worldDt;
              if (eff.life > 0) {
                tileEffects[writeIdx++] = eff;
              }
            }
            tileEffects.length = writeIdx;
          }
        }

        // Camera follow & clamp
        const viewW = rect.width / zoomRef.current;
        const viewH = rect.height / zoomRef.current;
        const worldW = map.width * TILE_SIZE;
        const worldH = map.height * TILE_SIZE;
        const targetCamX =
          worldW <= viewW
            ? worldW / 2
            : clamp(cur.playerX * TILE_SIZE, viewW / 2, worldW - viewW / 2);
        const targetCamY =
          worldH <= viewH
            ? worldH / 2
            : clamp(cur.playerY * TILE_SIZE, viewH / 2, worldH - viewH / 2);
        cameraRef.current.x += (targetCamX - cameraRef.current.x) * Math.min(1, dt * 10);
        cameraRef.current.y += (targetCamY - cameraRef.current.y) * Math.min(1, dt * 10);
        shakeRef.current = Math.max(0, shakeRef.current - dt * 18);

        const ctx = rect.width > 0 && rect.height > 0 ? canvas.getContext('2d') : null;
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);

          const ptx = Math.max(0, Math.min(map.width - 1, Math.floor(cur.playerX)));
          const pty = Math.max(0, Math.min(map.height - 1, Math.floor(cur.playerY)));
          const standingTile = map.tiles[pty]?.[ptx];
          const isWading = standingTile === 'RIVER_WATER' || standingTile === 'WATER';

          const robotCalm = isRobotHelpingFarm(cur.robot);
          const activeRenderRobot = getActiveRobotPos(cur);
          const robotState = robotRuntimeRef.current;
          const robotFacing: FacingDir = cur.robot.owned ? 'DOWN' : robotState.facingDir;
          const robotMoving = !cur.robot.owned && !cur.robot.defeatedToday && robotState.isMoving;
          const robotParams =
            cur.scene === activeRenderRobot.scene
              ? {
                  x: activeRenderRobot.x,
                  y: activeRenderRobot.y,
                  facingDir: robotFacing,
                  isMoving: robotMoving,
                  walkCycle: robotState.walkCycle,
                  hp: robotCalm ? cur.robot.maxHp : cur.robot.hp,
                  maxHp: cur.robot.maxHp,
                  owned: robotCalm,
                  defeatedToday: robotCalm ? false : cur.robot.defeatedToday,
                  inCombat: robotCalm ? false : robotInCombatRef.current,
                  hitFlash: robotCalm ? 0 : robotHitFlashRef.current,
                  attackAnim: robotCalm ? 0 : robotAttackAnimRef.current,
                  elapsedTime: elapsedRef.current,
                }
              : null;

          const nr = vidiaRuntimeRef.current;
          const vidiaParams =
            cur.scene === 'AREA_1A' && nr.visible
              ? {
                  x: nr.x,
                  y: nr.y,
                  facingDir: nr.facingDir,
                  isMoving: nr.isMoving,
                  walkCycle: nr.walkCycle,
                  elapsedTime: elapsedRef.current,
                }
              : null;

          const nd = nidyaRuntimeRef.current;
          const nidyaParams =
            nd.visible && cur.scene === nd.scene
              ? {
                  x: nd.x,
                  y: nd.y,
                  facingDir: nd.facingDir,
                  isMoving: nd.isMoving,
                  walkCycle: nd.walkCycle,
                  elapsedTime: elapsedRef.current,
                }
              : null;
          const robotApiParams =
            nd.visible && cur.scene === nd.scene
              ? {
                  x: nd.guardX,
                  y: nd.guardY,
                  facingDir: nd.guardFacingDir,
                  isMoving: nd.guardIsMoving,
                  walkCycle: nd.guardWalkCycle,
                  elapsedTime: elapsedRef.current,
                }
              : null;

          const wh = wahyuRuntimeRef.current;
          const wahyuParams =
            wh.visible && cur.scene === wh.scene
              ? {
                  x: wh.x,
                  y: wh.y,
                  facingDir: wh.facingDir,
                  isMoving: wh.isMoving,
                  walkCycle: wh.walkCycle,
                  elapsedTime: elapsedRef.current,
                }
              : null;

          const bd = bangDwiRuntimeRef.current;
          const bangDwiParams =
            bd.visible && cur.scene === bd.scene
              ? {
                  x: bd.x,
                  y: bd.y,
                  facingDir: bd.facingDir,
                  isMoving: bd.isMoving,
                  walkCycle: bd.walkCycle,
                  elapsedTime: elapsedRef.current,
                  isNight: cur.timeMinutes >= 1060 || cur.weather === 'HUJAN_DERAS',
                }
              : null;

          const tr = tetehTinaRuntimeRef.current;
          const tetehTinaParams =
            tr.visible && cur.scene === tr.scene
              ? {
                  x: tr.x,
                  y: tr.y,
                  facingDir: tr.facingDir,
                  isMoving: tr.isMoving,
                  walkCycle: tr.walkCycle,
                  elapsedTime: elapsedRef.current,
                }
              : null;

          const hr = hartoRiniRuntimeRef.current;
          const pakHartoParams =
            hr.visible && cur.scene === hr.scene
              ? {
                  x: hr.hartoX,
                  y: hr.hartoY,
                  facingDir: hr.facingDir,
                  isMoving: hr.isMoving,
                  walkCycle: hr.walkCycle,
                  elapsedTime: elapsedRef.current,
                }
              : null;
          const buRiniParams =
            hr.visible && cur.scene === hr.scene
              ? {
                  x: hr.riniX,
                  y: hr.riniY,
                  facingDir: hr.facingDir,
                  isMoving: hr.isMoving,
                  walkCycle: hr.walkCycle,
                  elapsedTime: elapsedRef.current,
                }
              : null;

          const bn = buNurwatiRuntimeRef.current;
          const buNurwatiParams =
            bn.visible && cur.scene === bn.scene
              ? {
                  x: bn.x,
                  y: bn.y,
                  facingDir: bn.facingDir,
                  isMoving: bn.isMoving,
                  walkCycle: bn.walkCycle,
                  elapsedTime: elapsedRef.current,
                }
              : null;

          const jn = joniRuntimeRef.current;
          const joniParams =
            jn.visible && cur.scene === jn.scene
              ? {
                  x: jn.x,
                  y: jn.y,
                  facingDir: jn.facingDir,
                  isMoving: jn.isMoving,
                  walkCycle: jn.walkCycle,
                  elapsedTime: elapsedRef.current,
                }
              : null;

          const pw = pakWandiRuntimeRef.current;
          const pakWandiParams =
            pw.visible && cur.scene === pw.scene
              ? {
                  x: pw.x,
                  y: pw.y,
                  facingDir: pw.facingDir,
                  isMoving: pw.isMoving,
                  walkCycle: pw.walkCycle,
                  elapsedTime: elapsedRef.current,
                }
              : null;

          const mr = maharaniRuntimeRef.current;
          const maharaniParams =
            mr.visible && cur.scene === mr.scene
              ? {
                  x: mr.x,
                  y: mr.y,
                  facingDir: mr.facingDir,
                  isMoving: mr.isMoving,
                  walkCycle: mr.walkCycle,
                  elapsedTime: elapsedRef.current,
                }
              : null;

          const rr = rianaRuntimeRef.current;
          const rianaParams =
            rr.visible && cur.scene === rr.scene
              ? {
                  x: rr.x,
                  y: rr.y,
                  facingDir: rr.facingDir,
                  isMoving: rr.isMoving,
                  walkCycle: rr.walkCycle,
                  elapsedTime: elapsedRef.current,
                }
              : null;

          const ps = pakSenoRuntimeRef.current;
          const pakSenoParams =
            cur.scene === 'AREA_3A_WEST'
              ? {
                  x: ps.x,
                  y: ps.y,
                  facingDir: ps.facingDir,
                  isMoving: ps.isMoving,
                  walkCycle: ps.walkCycle,
                  elapsedTime: elapsedRef.current,
                  showLabel: true,
                }
              : null;

          const actionProgress =
            actionTimerRef.current > 0
              ? 1 - actionTimerRef.current / Math.max(0.01, actionDurationRef.current)
              : 0;

          renderGameWorld(ctx, rect.width, rect.height, {
            scene: cur.scene,
            season: cur.season,
            dayInSeason: cur.dayInSeason,
            weather: cur.weather,
            timeMinutes: cur.timeMinutes,
            playerX: cur.playerX,
            playerY: cur.playerY,
            facingDir: facingDirRef.current,
            isMoving: isMovingRef.current,
            walkCycle: walkCycleRef.current,
            actionKind: actionKindRef.current,
            actionProgress,
            isBathing: isBathingRef.current,
            isWading,
            selectedItemId:
              actionKindRef.current === 'CONSUME' && consumingItemIdRef.current
                ? consumingItemIdRef.current
                : cur.inventory[cur.hotbarSelected]?.itemId ?? '',
            plots: cur.plots,
            worldObjects: cur.worldObjects,
            particles: particlesRef.current,
            tileEffects: tileEffectsRef.current,
            hoveredTile:
              cur.scene === 'ARCADE_ARENA'
                ? null
                : hoveredTileRef.current,
            moveTarget:
              cur.scene === 'ARCADE_ARENA'
                ? arcadeMoveTargetRef.current
                : moveTargetRef.current,
            cameraX: cameraRef.current.x,
            cameraY: cameraRef.current.y,
            zoom: zoomRef.current,
            shakeAmount: shakeRef.current,
            elapsedTime: elapsedRef.current,
            robot: robotParams,
            vidia: vidiaParams,
            nidya: nidyaParams,
            robotApi: robotApiParams,
            wahyu: wahyuParams,
            bangDwi: bangDwiParams,
            tetehTina: tetehTinaParams,
            pakHarto: pakHartoParams,
            buRini: buRiniParams,
            buNurwati: buNurwatiParams,
            joni: joniParams,
            pakWandi: pakWandiParams,
            maharani: maharaniParams,
            riana: rianaParams,
            pakSeno: pakSenoParams,
            projectiles: projectilesRef.current,
            riverFish: riverFishRef.current,
            senoAnimals: cur.scene === 'AREA_3A_WEST' ? senoAnimalsRef.current : undefined,
            expandedFarmBuilt: Boolean(cur.robot.expandedFarmBuilt),
            buildFarmDaysLeft: cur.robot.buildFarmDaysLeft ?? 0,
            soldAssets: cur.soldAssets,
            arcadeArena:
              cur.scene === 'ARCADE_ARENA' &&
              arcadeMatchSnapshotRef.current
                ? {
                    snapshot: arcadeMatchSnapshotRef.current,
                    localUid: auth.currentUser?.uid ?? '',
                  }
                : null,
          });
          ctx.restore();
        }
      }

      animId = window.requestAnimationFrame(step);
    };

    animId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(animId);
  }, [
    advanceToNextDay,
    applyRobotDamage,
    attackRobot,
    buildSceneColliders,
    catchFishById,
    changeScene,
    chooseBotNextAction,
    executeZoneInteraction,
    exitBathing,
    getActiveRobotPos,
    interactWithPlot,
    interactWithWorldObject,
    performBotVidiaSell,
    performBotPcTrade,
    persistSave,
    showToast,
    spawnBurst,
    spawnFarmBurst,
    spawnFloatingText,
  ]);

  // Convert screen coordinates to world tile coordinates
  const screenToWorldTile = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const worldPxX = (sx - rect.width / 2) / zoomRef.current + cameraRef.current.x;
    const worldPxY = (sy - rect.height / 2) / zoomRef.current + cameraRef.current.y;
    const wx = worldPxX / TILE_SIZE;
    const wy = worldPxY / TILE_SIZE;
    const tx = Math.floor(wx);
    const ty = Math.floor(wy);
    return { wx, wy, tx, ty };
  }, []);

  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (phaseRef.current !== 'PLAYING') return;
      soundEngine.startBgm();
      pointerDownRef.current = true;
      const hit = screenToWorldTile(e.clientX, e.clientY);
      if (!hit) return;

      const cur = gameRef.current;
      const map = SCENE_MAPS[cur.scene];
      if (hit.tx < 0 || hit.ty < 0 || hit.tx >= map.width || hit.ty >= map.height) return;
      hoveredTileRef.current = { tx: hit.tx, ty: hit.ty };

      if (cur.scene === 'ARCADE_ARENA') {
        const clampedX = Math.max(
          ARCADE_ARENA_BOUNDS.ringMinX + 0.55,
          Math.min(ARCADE_ARENA_BOUNDS.ringMaxX - 0.55, hit.wx)
        );
        const clampedY = Math.max(
          ARCADE_ARENA_BOUNDS.ringMinY + 0.65,
          Math.min(ARCADE_ARENA_BOUNDS.ringMaxY - 0.65, hit.wy)
        );
        arcadeMoveTargetRef.current = { x: clampedX, y: clampedY };
        arcadeAimRef.current = { x: clampedX, y: clampedY };
        return;
      }

      if (actionKindRef.current === 'CONSUME' && actionTimerRef.current > 0) {
        return;
      }

      // 1. Check River Fish click (strictly <= 1 step before catching)
      if (cur.scene === 'FOREST' || cur.scene === 'AREA_1A' || cur.scene === 'AREA_1D') {
        const clickedFish = riverFishRef.current.find(
          (f) => Math.hypot(f.x - hit.wx, f.y - hit.wy) <= 1.2
        );
        if (clickedFish) {
          if (isPlayerNearFish(cur.playerX, cur.playerY, clickedFish.x, clickedFish.y)) {
            catchFishById(clickedFish.id);
          } else {
            const p = findPathToTile(
              cur.scene,
              cur.playerX,
              cur.playerY,
              Math.floor(clickedFish.x),
              Math.floor(clickedFish.y),
              cur.worldObjects,
              true
            );
            if (p.length > 0) {
              pathRef.current = p;
              moveTargetRef.current = { x: clickedFish.x, y: clickedFish.y };
              pendingGoalRef.current = { type: 'FISH', fishId: clickedFish.id };
            }
          }
          return;
        }
      }

      // 2. Check Robot click (live runtime position for rented/unowned & FARM for owned)
      const robotCalmClick = isRobotHelpingFarm(cur.robot);
      const activeRobot = getActiveRobotPos(cur);
      if (
        cur.scene === activeRobot.scene &&
        hit.wx >= activeRobot.x - 2.0 &&
        hit.wx <= activeRobot.x + 2.0 &&
        hit.wy >= activeRobot.y - 3.8 &&
        hit.wy <= activeRobot.y + 0.6
      ) {
        const wantsAttack = !robotCalmClick && !cur.robot.defeatedToday;
        const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
        if (isPlayerNearRobot(cur.scene, startPos.x, startPos.y, activeRobot)) {
          if (wantsAttack) attackRobot();
          else setPhase('ROBOT_RECRUIT');
        } else {
          const targetTx = Math.floor(activeRobot.x);
          const targetTy = Math.floor(activeRobot.y + (cur.robot.owned ? 1 : 0));
          const p = findPathToTile(
            cur.scene,
            startPos.x,
            startPos.y,
            targetTx,
            targetTy,
            cur.worldObjects,
            true
          );
          if (p.length > 0) {
            if (cur.robot.owned) {
              p[p.length - 1] = { x: activeRobot.x, y: activeRobot.y + 1.0 };
            }
            pathRef.current = p;
            moveTargetRef.current = {
              x: activeRobot.x,
              y: activeRobot.y + (cur.robot.owned ? 1.0 : 0),
            };
            pendingGoalRef.current = {
              type: 'ROBOT',
              action: wantsAttack ? 'ATTACK' : 'TALK',
            };
          }
        }
        return;
      }

      // 2a. Check Vidia NPC click in AREA_1A
      const vidiaLive = vidiaRuntimeRef.current;
      if (
        cur.scene === 'AREA_1A' &&
        vidiaLive.visible &&
        hit.wx >= vidiaLive.x - 0.85 &&
        hit.wx <= vidiaLive.x + 0.85 &&
        hit.wy >= vidiaLive.y - 2.15 &&
        hit.wy <= vidiaLive.y + 0.35
      ) {
        const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
        if (Math.hypot(vidiaLive.x - startPos.x, vidiaLive.y - startPos.y) <= MAX_INTERACTION_STEP_DIST) {
          const dx = vidiaLive.x - startPos.x;
          const dy = vidiaLive.y - startPos.y;
          facingDirRef.current = Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
          pathRef.current = [];
          moveTargetRef.current = null;
          pendingGoalRef.current = null;
          openNpcConversation('vidia');
        } else {
          const p = findPathToTile(
            cur.scene,
            startPos.x,
            startPos.y,
            Math.floor(vidiaLive.x),
            Math.floor(vidiaLive.y),
            cur.worldObjects,
            true
          );
          if (p.length > 0) {
            pathRef.current = p;
            moveTargetRef.current = { x: vidiaLive.x, y: vidiaLive.y };
            pendingGoalRef.current = { type: 'VIDIA' };
          }
        }
        return;
      }

      // 2a2. Check Nidya & Robot Api bodyguard click in active scene
      const nidyaLive = nidyaRuntimeRef.current;
      const clickedNidya =
        nidyaLive.visible &&
        cur.scene === nidyaLive.scene &&
        hit.wx >= nidyaLive.x - 0.85 &&
        hit.wx <= nidyaLive.x + 0.85 &&
        hit.wy >= nidyaLive.y - 2.15 &&
        hit.wy <= nidyaLive.y + 0.35;
      const clickedRobotApi =
        nidyaLive.visible &&
        cur.scene === nidyaLive.scene &&
        hit.wx >= nidyaLive.guardX - 3.6 &&
        hit.wx <= nidyaLive.guardX + 3.6 &&
        hit.wy >= nidyaLive.guardY - 5.8 &&
        hit.wy <= nidyaLive.guardY + 0.5;
      if (clickedNidya || clickedRobotApi) {
        const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
        const nearNidya = Math.hypot(nidyaLive.x - startPos.x, nidyaLive.y - startPos.y) <= MAX_INTERACTION_STEP_DIST;
        const nearGuard =
          clickedRobotApi &&
          Math.hypot(nidyaLive.guardX - startPos.x, nidyaLive.guardY - startPos.y) <= MAX_INTERACTION_STEP_DIST;
        if (nearNidya || nearGuard) {
          const targetX = nearGuard ? nidyaLive.guardX : nidyaLive.x;
          const targetY = nearGuard ? nidyaLive.guardY : nidyaLive.y;
          const dx = targetX - startPos.x;
          const dy = targetY - startPos.y;
          facingDirRef.current = Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
          pathRef.current = [];
          moveTargetRef.current = null;
          pendingGoalRef.current = null;
          openNpcConversation('nidya');
        } else {
          const targetX = clickedRobotApi && !clickedNidya ? nidyaLive.guardX : nidyaLive.x;
          const targetY = clickedRobotApi && !clickedNidya ? nidyaLive.guardY : nidyaLive.y;
          const p = findPathToTile(
            cur.scene,
            startPos.x,
            startPos.y,
            Math.floor(targetX),
            Math.floor(targetY),
            cur.worldObjects,
            true
          );
          if (p.length > 0) {
            pathRef.current = p;
            moveTargetRef.current = { x: targetX, y: targetY };
            pendingGoalRef.current = { type: 'NIDYA' };
          }
        }
        return;
      }

      // 2a2b. Check Bu Nurwati roaming NPC click in active scene (LAB, ORCHARD, AREA_1A)
      const buNurwatiLive = buNurwatiRuntimeRef.current;
      if (
        buNurwatiLive.visible &&
        cur.scene === buNurwatiLive.scene &&
        hit.wx >= buNurwatiLive.x - 0.85 &&
        hit.wx <= buNurwatiLive.x + 0.85 &&
        hit.wy >= buNurwatiLive.y - 2.15 &&
        hit.wy <= buNurwatiLive.y + 0.35
      ) {
        const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
        if (Math.hypot(buNurwatiLive.x - startPos.x, buNurwatiLive.y - startPos.y) <= MAX_INTERACTION_STEP_DIST) {
          const dx = buNurwatiLive.x - startPos.x;
          const dy = buNurwatiLive.y - startPos.y;
          facingDirRef.current =
            Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
          buNurwatiLive.facingDir =
            Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'LEFT' : 'RIGHT') : dy >= 0 ? 'UP' : 'DOWN';
          pathRef.current = [];
          moveTargetRef.current = null;
          pendingGoalRef.current = null;
          openNpcConversation('bu_nurwati');
        } else {
          const p = findPathToTile(
            cur.scene,
            startPos.x,
            startPos.y,
            Math.floor(buNurwatiLive.x),
            Math.floor(buNurwatiLive.y),
            cur.worldObjects,
            true
          );
          if (p.length > 0) {
            pathRef.current = p;
            moveTargetRef.current = { x: buNurwatiLive.x, y: buNurwatiLive.y };
            pendingGoalRef.current = { type: 'BU_NURWATI' };
          }
        }
        return;
      }

      // 2a2c. Check Joni roaming NPC click in active scene (LAB or AREA_1D)
      const joniLive = joniRuntimeRef.current;
      if (
        joniLive.visible &&
        cur.scene === joniLive.scene &&
        hit.wx >= joniLive.x - 0.85 &&
        hit.wx <= joniLive.x + 0.85 &&
        hit.wy >= joniLive.y - 2.15 &&
        hit.wy <= joniLive.y + 0.35
      ) {
        const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
        if (Math.hypot(joniLive.x - startPos.x, joniLive.y - startPos.y) <= MAX_INTERACTION_STEP_DIST) {
          const dx = joniLive.x - startPos.x;
          const dy = joniLive.y - startPos.y;
          facingDirRef.current =
            Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
          joniLive.facingDir =
            Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'LEFT' : 'RIGHT') : dy >= 0 ? 'UP' : 'DOWN';
          pathRef.current = [];
          moveTargetRef.current = null;
          pendingGoalRef.current = null;
          openNpcConversation('joni');
        } else {
          const p = findPathToTile(
            cur.scene,
            startPos.x,
            startPos.y,
            Math.floor(joniLive.x),
            Math.floor(joniLive.y),
            cur.worldObjects,
            true
          );
          if (p.length > 0) {
            pathRef.current = p;
            moveTargetRef.current = { x: joniLive.x, y: joniLive.y };
            pendingGoalRef.current = { type: 'JONI' };
          }
        }
        return;
      }

      // 2a2d. Check Pak Wandi roaming NPC click in Area 2A (FOREST)
      const pakWandiLive = pakWandiRuntimeRef.current;
      if (
        pakWandiLive.visible &&
        cur.scene === pakWandiLive.scene &&
        hit.wx >= pakWandiLive.x - 0.85 &&
        hit.wx <= pakWandiLive.x + 0.85 &&
        hit.wy >= pakWandiLive.y - 2.15 &&
        hit.wy <= pakWandiLive.y + 0.35
      ) {
        const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
        if (Math.hypot(pakWandiLive.x - startPos.x, pakWandiLive.y - startPos.y) <= MAX_INTERACTION_STEP_DIST) {
          const dx = pakWandiLive.x - startPos.x;
          const dy = pakWandiLive.y - startPos.y;
          facingDirRef.current =
            Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
          pakWandiLive.facingDir =
            Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'LEFT' : 'RIGHT') : dy >= 0 ? 'UP' : 'DOWN';
          pathRef.current = [];
          moveTargetRef.current = null;
          pendingGoalRef.current = null;
          openNpcConversation('pak_wandi');
        } else {
          const p = findPathToTile(
            cur.scene,
            startPos.x,
            startPos.y,
            Math.floor(pakWandiLive.x),
            Math.floor(pakWandiLive.y),
            cur.worldObjects,
            true
          );
          if (p.length > 0) {
            pathRef.current = p;
            moveTargetRef.current = { x: pakWandiLive.x, y: pakWandiLive.y };
            pendingGoalRef.current = { type: 'PAK_WANDI' };
          }
        }
        return;
      }

      // 2a2e. Check Maharani CS roaming NPC click in CLIFF / FOREST
      const maharaniLive = maharaniRuntimeRef.current;
      if (
        maharaniLive.visible &&
        cur.scene === maharaniLive.scene &&
        hit.wx >= maharaniLive.x - 0.85 &&
        hit.wx <= maharaniLive.x + 0.85 &&
        hit.wy >= maharaniLive.y - 2.15 &&
        hit.wy <= maharaniLive.y + 0.35
      ) {
        const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
        if (Math.hypot(maharaniLive.x - startPos.x, maharaniLive.y - startPos.y) <= MAX_INTERACTION_STEP_DIST) {
          const dx = maharaniLive.x - startPos.x;
          const dy = maharaniLive.y - startPos.y;
          facingDirRef.current =
            Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
          maharaniLive.facingDir =
            Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'LEFT' : 'RIGHT') : dy >= 0 ? 'UP' : 'DOWN';
          pathRef.current = [];
          moveTargetRef.current = null;
          pendingGoalRef.current = null;
          openNpcConversation('maharani_cs');
        } else {
          const p = findPathToTile(
            cur.scene,
            startPos.x,
            startPos.y,
            Math.floor(maharaniLive.x),
            Math.floor(maharaniLive.y),
            cur.worldObjects,
            true
          );
          if (p.length > 0) {
            pathRef.current = p;
            moveTargetRef.current = { x: maharaniLive.x, y: maharaniLive.y };
            pendingGoalRef.current = { type: 'MAHARANI' };
          }
        }
        return;
      }

      // 2a2f. Check Riana GM roaming NPC click in CLIFF / FOREST
      const rianaLive = rianaRuntimeRef.current;
      if (
        rianaLive.visible &&
        cur.scene === rianaLive.scene &&
        hit.wx >= rianaLive.x - 0.85 &&
        hit.wx <= rianaLive.x + 0.85 &&
        hit.wy >= rianaLive.y - 2.15 &&
        hit.wy <= rianaLive.y + 0.35
      ) {
        const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
        if (Math.hypot(rianaLive.x - startPos.x, rianaLive.y - startPos.y) <= MAX_INTERACTION_STEP_DIST) {
          const dx = rianaLive.x - startPos.x;
          const dy = rianaLive.y - startPos.y;
          facingDirRef.current =
            Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
          rianaLive.facingDir =
            Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'LEFT' : 'RIGHT') : dy >= 0 ? 'UP' : 'DOWN';
          pathRef.current = [];
          moveTargetRef.current = null;
          pendingGoalRef.current = null;
          openNpcConversation('riana_gm');
        } else {
          const p = findPathToTile(
            cur.scene,
            startPos.x,
            startPos.y,
            Math.floor(rianaLive.x),
            Math.floor(rianaLive.y),
            cur.worldObjects,
            true
          );
          if (p.length > 0) {
            pathRef.current = p;
            moveTargetRef.current = { x: rianaLive.x, y: rianaLive.y };
            pendingGoalRef.current = { type: 'RIANA' };
          }
        }
        return;
      }

      // 2a3. Check Pak Wahyu roaming NPC click in active scene (AREA_3A, FARM, or FOREST)
      const wahyuLive = wahyuRuntimeRef.current;
      if (
        wahyuLive.visible &&
        cur.scene === wahyuLive.scene &&
        hit.wx >= wahyuLive.x - 0.85 &&
        hit.wx <= wahyuLive.x + 0.85 &&
        hit.wy >= wahyuLive.y - 2.15 &&
        hit.wy <= wahyuLive.y + 0.35
      ) {
        const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
        if (Math.hypot(wahyuLive.x - startPos.x, wahyuLive.y - startPos.y) <= MAX_INTERACTION_STEP_DIST) {
          const dx = wahyuLive.x - startPos.x;
          const dy = wahyuLive.y - startPos.y;
          facingDirRef.current = Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
          pathRef.current = [];
          moveTargetRef.current = null;
          pendingGoalRef.current = null;
          openNpcConversation('pak_wahyu');
        } else {
          const p = findPathToTile(
            cur.scene,
            startPos.x,
            startPos.y,
            Math.floor(wahyuLive.x),
            Math.floor(wahyuLive.y),
            cur.worldObjects,
            true
          );
          if (p.length > 0) {
            pathRef.current = p;
            moveTargetRef.current = { x: wahyuLive.x, y: wahyuLive.y };
            pendingGoalRef.current = { type: 'WAHYU', target: 'NPC' };
          }
        }
        return;
      }

      // 2a4. Check Bang Dwi roaming night-patrol NPC click in active scene
      const bangDwiLive = bangDwiRuntimeRef.current;
      if (
        bangDwiLive.visible &&
        cur.scene === bangDwiLive.scene &&
        hit.wx >= bangDwiLive.x - 0.85 &&
        hit.wx <= bangDwiLive.x + 0.85 &&
        hit.wy >= bangDwiLive.y - 2.15 &&
        hit.wy <= bangDwiLive.y + 0.35
      ) {
        const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
        if (Math.hypot(bangDwiLive.x - startPos.x, bangDwiLive.y - startPos.y) <= MAX_INTERACTION_STEP_DIST) {
          const dx = bangDwiLive.x - startPos.x;
          const dy = bangDwiLive.y - startPos.y;
          facingDirRef.current = Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
          pathRef.current = [];
          moveTargetRef.current = null;
          pendingGoalRef.current = null;
          openNpcConversation('bang_dwi');
        } else {
          const p = findPathToTile(
            cur.scene,
            startPos.x,
            startPos.y,
            Math.floor(bangDwiLive.x),
            Math.floor(bangDwiLive.y),
            cur.worldObjects,
            true
          );
          if (p.length > 0) {
            pathRef.current = p;
            moveTargetRef.current = { x: bangDwiLive.x, y: bangDwiLive.y };
            pendingGoalRef.current = { type: 'BANG_DWI', target: 'NPC' };
          }
        }
        return;
      }

      // 2a5. Check Teteh Tina roaming NPC click in AREA_1A (12:00-19:00)
      const tetehLive = tetehTinaRuntimeRef.current;
      if (
        tetehLive.visible &&
        cur.scene === tetehLive.scene &&
        hit.wx >= tetehLive.x - 0.85 &&
        hit.wx <= tetehLive.x + 0.85 &&
        hit.wy >= tetehLive.y - 2.15 &&
        hit.wy <= tetehLive.y + 0.35
      ) {
        const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
        if (Math.hypot(tetehLive.x - startPos.x, tetehLive.y - startPos.y) <= MAX_INTERACTION_STEP_DIST) {
          const dx = tetehLive.x - startPos.x;
          const dy = tetehLive.y - startPos.y;
          facingDirRef.current = Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
          pathRef.current = [];
          moveTargetRef.current = null;
          pendingGoalRef.current = null;
          openNpcConversation('teteh_tina');
        } else {
          const p = findPathToTile(
            cur.scene,
            startPos.x,
            startPos.y,
            Math.floor(tetehLive.x),
            Math.floor(tetehLive.y),
            cur.worldObjects,
            true
          );
          if (p.length > 0) {
            pathRef.current = p;
            moveTargetRef.current = { x: tetehLive.x, y: tetehLive.y };
            pendingGoalRef.current = { type: 'TETEH_TINA' };
          }
        }
        return;
      }

      // 2a6. Check Pak Harto & Bu Rini joint roaming NPC click in AREA_1A (05:00-07:00 & 15:00-16:00)
      const hrLive = hartoRiniRuntimeRef.current;
      if (hrLive.visible && cur.scene === hrLive.scene) {
        const hitHarto =
          hit.wx >= hrLive.hartoX - 0.85 &&
          hit.wx <= hrLive.hartoX + 0.85 &&
          hit.wy >= hrLive.hartoY - 2.15 &&
          hit.wy <= hrLive.hartoY + 0.35;
        const hitRini =
          hit.wx >= hrLive.riniX - 0.85 &&
          hit.wx <= hrLive.riniX + 0.85 &&
          hit.wy >= hrLive.riniY - 2.15 &&
          hit.wy <= hrLive.riniY + 0.35;
        if (hitHarto || hitRini) {
          const targetNpcX = hitHarto ? hrLive.hartoX : hrLive.riniX;
          const targetNpcY = hitHarto ? hrLive.hartoY : hrLive.riniY;
          const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
          if (Math.hypot(targetNpcX - startPos.x, targetNpcY - startPos.y) <= MAX_INTERACTION_STEP_DIST) {
            const dx = targetNpcX - startPos.x;
            const dy = targetNpcY - startPos.y;
            facingDirRef.current = Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'RIGHT' : 'LEFT') : dy >= 0 ? 'DOWN' : 'UP';
            pathRef.current = [];
            moveTargetRef.current = null;
            pendingGoalRef.current = null;
            openNpcConversation('harto_rini');
          } else {
            const p = findPathToTile(
              cur.scene,
              startPos.x,
              startPos.y,
              Math.floor(targetNpcX),
              Math.floor(targetNpcY),
              cur.worldObjects,
              true
            );
            if (p.length > 0) {
              pathRef.current = p;
              moveTargetRef.current = { x: targetNpcX, y: targetNpcY };
              pendingGoalRef.current = { type: 'HARTO_RINI', target: 'NPC' };
            }
          }
          return;
        }
      }

      // 2b. Check KBT1 / KBT2 transport booth click
      const kbtStation = getKbtStationForScene(cur.scene);
      if (kbtStation && isPointInKbtClickBounds(cur.scene, hit.wx, hit.wy)) {
        const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
        if (isPlayerNearKbt(cur.scene, startPos.x, startPos.y)) {
          facingDirRef.current = 'UP';
          pathRef.current = [];
          moveTargetRef.current = null;
          pendingGoalRef.current = null;
          setPhase('KBT_OPEN');
        } else {
          const targetTx = Math.floor(kbtStation.spawnX);
          const targetTy = Math.floor(kbtStation.spawnY);
          let p = findPathToTile(
            cur.scene,
            startPos.x,
            startPos.y,
            targetTx,
            targetTy,
            cur.worldObjects,
            false
          );
          if (p.length === 0) {
            p = findPathToTile(
              cur.scene,
              startPos.x,
              startPos.y,
              targetTx,
              targetTy,
              cur.worldObjects,
              true
            );
          }
          if (p.length > 0) {
            p[p.length - 1] = { x: kbtStation.spawnX, y: kbtStation.spawnY };
            pathRef.current = p;
            moveTargetRef.current = { x: kbtStation.spawnX, y: kbtStation.spawnY };
            pendingGoalRef.current = { type: 'KBT' };
          }
        }
        return;
      }

      // 2c. Check Vending Machine TMD click
      if (isPointInVendingClickBounds(cur.scene, hit.wx, hit.wy)) {
        const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
        if (isPlayerNearVending(cur.scene, startPos.x, startPos.y)) {
          facingDirRef.current = 'UP';
          pathRef.current = [];
          moveTargetRef.current = null;
          pendingGoalRef.current = null;
          setPhase('VENDING_OPEN');
        } else {
          const targetTx = Math.floor(VENDING_MACHINE_FOOTPRINT.spawnX);
          const targetTy = Math.floor(VENDING_MACHINE_FOOTPRINT.spawnY);
          let p = findPathToTile(
            cur.scene,
            startPos.x,
            startPos.y,
            targetTx,
            targetTy,
            cur.worldObjects,
            false
          );
          if (p.length === 0) {
            p = findPathToTile(
              cur.scene,
              startPos.x,
              startPos.y,
              targetTx,
              targetTy,
              cur.worldObjects,
              true
            );
          }
          if (p.length > 0) {
            p[p.length - 1] = {
              x: VENDING_MACHINE_FOOTPRINT.spawnX,
              y: VENDING_MACHINE_FOOTPRINT.spawnY,
            };
            pathRef.current = p;
            moveTargetRef.current = {
              x: VENDING_MACHINE_FOOTPRINT.spawnX,
              y: VENDING_MACHINE_FOOTPRINT.spawnY,
            };
            pendingGoalRef.current = { type: 'VENDING' };
          }
        }
        return;
      }

      // 2d. Check Ternak Seno animals, Pak Seno NPC, and Ternak Seno building click (AREA_3A_WEST)
      if (cur.scene === 'AREA_3A_WEST') {
        const clickedAnimal = senoAnimalsRef.current.find(
          (a) => Math.hypot(a.x - hit.wx, a.y - 0.25 - hit.wy) <= 0.72
        );
        if (clickedAnimal) {
          clickedAnimal.reactTimer = 0.65;
          soundEngine.playLivestockSound(clickedAnimal.species);
          spawnFloatingText(
            clickedAnimal.x,
            clickedAnimal.y - 0.85,
            clickedAnimal.soundText,
            '#FDE68A'
          );
          return;
        }

        const psLive = pakSenoRuntimeRef.current;
        const bb = TERNAK_SENO_LAYOUT.buildingClickBounds;
        const clickedSenoNpc =
          hit.wx >= psLive.x - 0.85 &&
          hit.wx <= psLive.x + 0.85 &&
          hit.wy >= psLive.y - 2.15 &&
          hit.wy <= psLive.y + 0.35;
        const clickedSenoBuilding =
          hit.wx >= bb.x1 && hit.wx <= bb.x2 && hit.wy >= bb.y1 && hit.wy <= bb.y2;

        if (clickedSenoNpc || clickedSenoBuilding) {
          const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
          const talkAnchorX = clickedSenoNpc ? psLive.x : TERNAK_SENO_LAYOUT.talkPos.x;
          const talkAnchorY = clickedSenoNpc ? psLive.y : TERNAK_SENO_LAYOUT.talkPos.y;
          if (Math.hypot(talkAnchorX - startPos.x, talkAnchorY - startPos.y) <= MAX_INTERACTION_STEP_DIST) {
            if (clickedSenoNpc) {
              const dx = psLive.x - startPos.x;
              const dy = psLive.y - startPos.y;
              if (Math.abs(dx) > Math.abs(dy)) {
                facingDirRef.current = dx >= 0 ? 'RIGHT' : 'LEFT';
              } else {
                facingDirRef.current = dy >= 0 ? 'DOWN' : 'UP';
              }
            } else {
              facingDirRef.current = 'UP';
            }
            pathRef.current = [];
            moveTargetRef.current = null;
            pendingGoalRef.current = null;
            openNpcConversation('pak_seno');
          } else {
            const targetTx = Math.floor(talkAnchorX);
            const targetTy = Math.floor(talkAnchorY);
            const p = findPathToTile(
              cur.scene,
              startPos.x,
              startPos.y,
              targetTx,
              targetTy,
              cur.worldObjects,
              true
            );
            if (p.length > 0) {
              p[p.length - 1] = {
                x: talkAnchorX,
                y: talkAnchorY,
              };
              pathRef.current = p;
              moveTargetRef.current = {
                x: talkAnchorX,
                y: talkAnchorY,
              };
              pendingGoalRef.current = { type: 'SENO' };
            }
          }
          return;
        }
      }

      // 2e. Check Tambak Mina Jaya building click (AREA_3A)
      if (cur.scene === 'AREA_3A') {
        const tb = TAMBAK_MINA_JAYA_LAYOUT.buildingClickBounds;
        const clickedTambakBuilding =
          hit.wx >= tb.x1 && hit.wx <= tb.x2 && hit.wy >= tb.y1 && hit.wy <= tb.y2;

        if (clickedTambakBuilding) {
          const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
          if (
            Math.hypot(
              TAMBAK_MINA_JAYA_LAYOUT.talkPos.x - startPos.x,
              TAMBAK_MINA_JAYA_LAYOUT.talkPos.y - startPos.y
            ) <= MAX_INTERACTION_STEP_DIST
          ) {
            facingDirRef.current = 'UP';
            pathRef.current = [];
            moveTargetRef.current = null;
            pendingGoalRef.current = null;
            openNpcConversation('pak_wahyu');
          } else {
            const targetTx = Math.floor(TAMBAK_MINA_JAYA_LAYOUT.talkPos.x);
            const targetTy = Math.floor(TAMBAK_MINA_JAYA_LAYOUT.talkPos.y);
            const p = findPathToTile(
              cur.scene,
              startPos.x,
              startPos.y,
              targetTx,
              targetTy,
              cur.worldObjects,
              true
            );
            if (p.length > 0) {
              p[p.length - 1] = {
                x: TAMBAK_MINA_JAYA_LAYOUT.talkPos.x,
                y: TAMBAK_MINA_JAYA_LAYOUT.talkPos.y,
              };
              pathRef.current = p;
              moveTargetRef.current = {
                x: TAMBAK_MINA_JAYA_LAYOUT.talkPos.x,
                y: TAMBAK_MINA_JAYA_LAYOUT.talkPos.y,
              };
              pendingGoalRef.current = { type: 'WAHYU', target: 'HOUSE' };
            }
          }
          return;
        }
      }

      // 2f. Check Pos Jaga Bukit Kalabas click (AREA_3A_WEST)
      if (cur.scene === 'AREA_3A_WEST') {
        const pb = POS_JAGA_LAYOUT.buildingClickBounds;
        const clickedPosJaga =
          hit.wx >= pb.x1 && hit.wx <= pb.x2 && hit.wy >= pb.y1 && hit.wy <= pb.y2;

        if (clickedPosJaga) {
          const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
          if (
            Math.hypot(
              POS_JAGA_LAYOUT.talkPos.x - startPos.x,
              POS_JAGA_LAYOUT.talkPos.y - startPos.y
            ) <= MAX_INTERACTION_STEP_DIST
          ) {
            facingDirRef.current = 'UP';
            pathRef.current = [];
            moveTargetRef.current = null;
            pendingGoalRef.current = null;
            openNpcConversation('bang_dwi');
          } else {
            const targetTx = Math.floor(POS_JAGA_LAYOUT.talkPos.x);
            const targetTy = Math.floor(POS_JAGA_LAYOUT.talkPos.y);
            const p = findPathToTile(
              cur.scene,
              startPos.x,
              startPos.y,
              targetTx,
              targetTy,
              cur.worldObjects,
              true
            );
            if (p.length > 0) {
              p[p.length - 1] = {
                x: POS_JAGA_LAYOUT.talkPos.x,
                y: POS_JAGA_LAYOUT.talkPos.y,
              };
              pathRef.current = p;
              moveTargetRef.current = {
                x: POS_JAGA_LAYOUT.talkPos.x,
                y: POS_JAGA_LAYOUT.talkPos.y,
              };
              pendingGoalRef.current = { type: 'BANG_DWI', target: 'POST' };
            }
          }
          return;
        }
      }

      // 2g. Check Balai Desa click (AREA_1A)
      if (cur.scene === 'AREA_1A') {
        const bdBounds = BALAI_DESA_LAYOUT.buildingClickBounds;
        const clickedBalai =
          hit.wx >= bdBounds.x1 &&
          hit.wx <= bdBounds.x2 &&
          hit.wy >= bdBounds.y1 &&
          hit.wy <= bdBounds.y2;
        if (clickedBalai) {
          const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
          if (
            Math.hypot(
              BALAI_DESA_LAYOUT.talkPos.x - startPos.x,
              BALAI_DESA_LAYOUT.talkPos.y - startPos.y
            ) <= MAX_INTERACTION_STEP_DIST
          ) {
            facingDirRef.current = 'UP';
            pathRef.current = [];
            moveTargetRef.current = null;
            pendingGoalRef.current = null;
            openNpcConversation('harto_rini');
          } else {
            const targetTx = Math.floor(BALAI_DESA_LAYOUT.talkPos.x);
            const targetTy = Math.floor(BALAI_DESA_LAYOUT.talkPos.y);
            const p = findPathToTile(
              cur.scene,
              startPos.x,
              startPos.y,
              targetTx,
              targetTy,
              cur.worldObjects,
              true
            );
            if (p.length > 0) {
              p[p.length - 1] = {
                x: BALAI_DESA_LAYOUT.talkPos.x,
                y: BALAI_DESA_LAYOUT.talkPos.y,
              };
              pathRef.current = p;
              moveTargetRef.current = {
                x: BALAI_DESA_LAYOUT.talkPos.x,
                y: BALAI_DESA_LAYOUT.talkPos.y,
              };
              pendingGoalRef.current = { type: 'HARTO_RINI', target: 'BALAI' };
            }
          }
          return;
        }
      }

      // 2g2. Check Rumah Bu Nurwati & Joni click (AREA_1D / Area 1B)
      if (cur.scene === 'AREA_1D') {
        const rjBounds = RUMAH_JONI_LAYOUT.buildingClickBounds;
        const clickedRumahJoni =
          hit.wx >= rjBounds.x1 &&
          hit.wx <= rjBounds.x2 &&
          hit.wy >= rjBounds.y1 &&
          hit.wy <= rjBounds.y2;
        if (clickedRumahJoni) {
          const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
          if (
            Math.hypot(
              RUMAH_JONI_LAYOUT.talkPos.x - startPos.x,
              RUMAH_JONI_LAYOUT.talkPos.y - startPos.y
            ) <= MAX_INTERACTION_STEP_DIST
          ) {
            facingDirRef.current = 'UP';
            pathRef.current = [];
            moveTargetRef.current = null;
            pendingGoalRef.current = null;
            const jn = joniRuntimeRef.current;
            if (jn.visible && jn.scene !== 'AREA_1D') {
              showToast('Joni sedang riset telemetri di Bukit Kalabas (Area 1C) hingga 16.00.');
              setPhase('JONI_OPEN');
            } else {
              openNpcConversation('joni');
            }
          } else {
            const targetTx = Math.floor(RUMAH_JONI_LAYOUT.talkPos.x);
            const targetTy = Math.floor(RUMAH_JONI_LAYOUT.talkPos.y);
            const p = findPathToTile(
              cur.scene,
              startPos.x,
              startPos.y,
              targetTx,
              targetTy,
              cur.worldObjects,
              true
            );
            if (p.length > 0) {
              p[p.length - 1] = {
                x: RUMAH_JONI_LAYOUT.talkPos.x,
                y: RUMAH_JONI_LAYOUT.talkPos.y,
              };
              pathRef.current = p;
              moveTargetRef.current = {
                x: RUMAH_JONI_LAYOUT.talkPos.x,
                y: RUMAH_JONI_LAYOUT.talkPos.y,
              };
              pendingGoalRef.current = { type: 'RUMAH_JONI' };
            }
          }
          return;
        }
      }

      // 2g3. Check Rumah Pak Wandi & twin 6x6 Kopi Arabika / Tembakau Lokal plots (FOREST / Area 2A)
      if (cur.scene === 'FOREST') {
        const pwBounds = RUMAH_PAK_WANDI_LAYOUT.buildingClickBounds;
        const clickedRumahPakWandi =
          hit.wx >= pwBounds.x1 &&
          hit.wx <= pwBounds.x2 &&
          hit.wy >= pwBounds.y1 &&
          hit.wy <= pwBounds.y2;
        if (clickedRumahPakWandi) {
          const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
          if (
            Math.hypot(
              RUMAH_PAK_WANDI_LAYOUT.talkPos.x - startPos.x,
              RUMAH_PAK_WANDI_LAYOUT.talkPos.y - startPos.y
            ) <= MAX_INTERACTION_STEP_DIST
          ) {
            facingDirRef.current = 'UP';
            pathRef.current = [];
            moveTargetRef.current = null;
            pendingGoalRef.current = null;
            const pw = pakWandiRuntimeRef.current;
            if (pw.visible) {
              showToast('Pak Wandi sedang bertani di kebun Area 2A (06.00–17.00). Membuka Kios Panen.');
              setPhase('PAK_WANDI_OPEN');
            } else {
              openNpcConversation('pak_wandi');
            }
          } else {
            const targetTx = Math.floor(RUMAH_PAK_WANDI_LAYOUT.talkPos.x);
            const targetTy = Math.floor(RUMAH_PAK_WANDI_LAYOUT.talkPos.y);
            const p = findPathToTile(
              cur.scene,
              startPos.x,
              startPos.y,
              targetTx,
              targetTy,
              cur.worldObjects,
              true
            );
            if (p.length > 0) {
              p[p.length - 1] = {
                x: RUMAH_PAK_WANDI_LAYOUT.talkPos.x,
                y: RUMAH_PAK_WANDI_LAYOUT.talkPos.y,
              };
              pathRef.current = p;
              moveTargetRef.current = {
                x: RUMAH_PAK_WANDI_LAYOUT.talkPos.x,
                y: RUMAH_PAK_WANDI_LAYOUT.talkPos.y,
              };
              pendingGoalRef.current = { type: 'RUMAH_PAK_WANDI' };
            }
          }
          return;
        }

        const lpBounds = RUMAH_PAK_WANDI_LAYOUT.leftPlotClickBounds;
        if (
          hit.wx >= lpBounds.x1 &&
          hit.wx <= lpBounds.x2 &&
          hit.wy >= lpBounds.y1 &&
          hit.wy <= lpBounds.y2
        ) {
          const cycle = getPakWandiEstateCycleInfo(cur.season, cur.dayInSeason);
          showToast(
            cycle.leftField.mode === 'TEMBAKAU'
              ? `Lahan 6×6 Tembakau Lokal Pak Wandi: ${cycle.leftField.statusLabel}`
              : `Lahan 6×6 Rotasi Musiman Pak Wandi: ${cycle.leftField.statusLabel}`
          );
          return;
        }

        const rpBounds = RUMAH_PAK_WANDI_LAYOUT.rightPlotClickBounds;
        if (
          hit.wx >= rpBounds.x1 &&
          hit.wx <= rpBounds.x2 &&
          hit.wy >= rpBounds.y1 &&
          hit.wy <= rpBounds.y2
        ) {
          const cycle = getPakWandiEstateCycleInfo(cur.season, cur.dayInSeason);
          showToast(`Lahan 6×6 Kopi Arabika Pak Wandi: ${cycle.coffee.statusLabel}`);
          return;
        }
      }

      // 2g2. Check Pak Wahyu's 12x5 wet-season plot & signboard click (AREA 0 / FARM bottom-right)
      if (cur.scene === 'FARM') {
        const wPlot = PAK_WAHYU_AREA0_PLOT_LAYOUT.plotClickBounds;
        const wSign = PAK_WAHYU_AREA0_PLOT_LAYOUT.signClickBounds;
        const clickedPlot =
          hit.wx >= wPlot.x1 &&
          hit.wx <= wPlot.x2 &&
          hit.wy >= wPlot.y1 &&
          hit.wy <= wPlot.y2;
        const clickedSign =
          hit.wx >= wSign.x1 &&
          hit.wx <= wSign.x2 &&
          hit.wy >= wSign.y1 &&
          hit.wy <= wSign.y2;
        if (clickedPlot || clickedSign) {
          showToast(getPakWahyuArea0PlotStatusText(cur.season, cur.dayInSeason));
          return;
        }
      }

      // 2g4. Check Rumah Blok Barat & signboard click (CLIFF / Area 2B before KBT1)
      if (cur.scene === 'CLIFF') {
        const rmBounds = RUMAH_BLOK_BARAT_LAYOUT.buildingClickBounds;
        const rmSign = RUMAH_BLOK_BARAT_LAYOUT.signClickBounds;
        const clickedRumahBlokBarat =
          (hit.wx >= rmBounds.x1 &&
            hit.wx <= rmBounds.x2 &&
            hit.wy >= rmBounds.y1 &&
            hit.wy <= rmBounds.y2) ||
          (hit.wx >= rmSign.x1 &&
            hit.wx <= rmSign.x2 &&
            hit.wy >= rmSign.y1 &&
            hit.wy <= rmSign.y2);
        if (clickedRumahBlokBarat) {
          const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
          if (
            Math.hypot(
              RUMAH_BLOK_BARAT_LAYOUT.talkPos.x - startPos.x,
              RUMAH_BLOK_BARAT_LAYOUT.talkPos.y - startPos.y
            ) <= MAX_INTERACTION_STEP_DIST
          ) {
            facingDirRef.current = 'UP';
            pathRef.current = [];
            moveTargetRef.current = null;
            pendingGoalRef.current = null;
            const mr = maharaniRuntimeRef.current;
            if (!mr.visible) {
              openNpcConversation('maharani_cs');
            } else {
              const info = getMaharaniScheduleInfo(
                cur.playerName,
                cur.farmName,
                cur.dayInSeason,
                cur.timeMinutes,
                mr.phase,
                mr.scene
              );
              showToast(`Rumah Blok Barat · Maharani CS & Riana GM bertugas: ${info.locationLabel}`);
              setPhase('MAHARANI_OPEN');
            }
          } else {
            const targetTx = Math.floor(RUMAH_BLOK_BARAT_LAYOUT.talkPos.x);
            const targetTy = Math.floor(RUMAH_BLOK_BARAT_LAYOUT.talkPos.y);
            const p = findPathToTile(
              cur.scene,
              startPos.x,
              startPos.y,
              targetTx,
              targetTy,
              cur.worldObjects,
              true
            );
            if (p.length > 0) {
              p[p.length - 1] = {
                x: RUMAH_BLOK_BARAT_LAYOUT.talkPos.x,
                y: RUMAH_BLOK_BARAT_LAYOUT.talkPos.y,
              };
              pathRef.current = p;
              moveTargetRef.current = {
                x: RUMAH_BLOK_BARAT_LAYOUT.talkPos.x,
                y: RUMAH_BLOK_BARAT_LAYOUT.talkPos.y,
              };
              pendingGoalRef.current = { type: 'RUMAH_BLOK_BARAT' };
            }
          }
          return;
        }
      }

      // 2g5. Check Rumah Kosong 01 & signboard click (AREA_1A west Alun-Alun)
      if (cur.scene === 'AREA_1A') {
        const rkBounds = RUMAH_KOSONG_01_LAYOUT.buildingClickBounds;
        const rkSign = RUMAH_KOSONG_01_LAYOUT.signClickBounds;
        const clickedRumahKosong01 =
          (hit.wx >= rkBounds.x1 &&
            hit.wx <= rkBounds.x2 &&
            hit.wy >= rkBounds.y1 &&
            hit.wy <= rkBounds.y2) ||
          (hit.wx >= rkSign.x1 &&
            hit.wx <= rkSign.x2 &&
            hit.wy >= rkSign.y1 &&
            hit.wy <= rkSign.y2);
        if (clickedRumahKosong01) {
          const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
          if (
            Math.hypot(
              RUMAH_KOSONG_01_LAYOUT.talkPos.x - startPos.x,
              RUMAH_KOSONG_01_LAYOUT.talkPos.y - startPos.y
            ) <= MAX_INTERACTION_STEP_DIST
          ) {
            facingDirRef.current = 'UP';
            pathRef.current = [];
            moveTargetRef.current = null;
            pendingGoalRef.current = null;
            showToast('Rumah Kosong 01 · Properti kosong di sisi barat Alun-Alun (belum berpenghuni).');
          } else {
            const targetTx = Math.floor(RUMAH_KOSONG_01_LAYOUT.talkPos.x);
            const targetTy = Math.floor(RUMAH_KOSONG_01_LAYOUT.talkPos.y);
            const p = findPathToTile(
              cur.scene,
              startPos.x,
              startPos.y,
              targetTx,
              targetTy,
              cur.worldObjects,
              true
            );
            if (p.length > 0) {
              p[p.length - 1] = {
                x: RUMAH_KOSONG_01_LAYOUT.talkPos.x,
                y: RUMAH_KOSONG_01_LAYOUT.talkPos.y,
              };
              pathRef.current = p;
              moveTargetRef.current = {
                x: RUMAH_KOSONG_01_LAYOUT.talkPos.x,
                y: RUMAH_KOSONG_01_LAYOUT.talkPos.y,
              };
              pendingGoalRef.current = { type: 'RUMAH_KOSONG_01' };
            }
          }
          return;
        }
      }

      // 2h. Check PT3 (Paguyuban Tani Ternak & Tambak) building click (AREA_1A)
      if (cur.scene === 'AREA_1A') {
        const pt3Bounds = PT3_LAYOUT.buildingClickBounds;
        const clickedPt3 =
          hit.wx >= pt3Bounds.x1 &&
          hit.wx <= pt3Bounds.x2 &&
          hit.wy >= pt3Bounds.y1 &&
          hit.wy <= pt3Bounds.y2;
        if (clickedPt3) {
          const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
          if (
            Math.hypot(PT3_LAYOUT.talkPos.x - startPos.x, PT3_LAYOUT.talkPos.y - startPos.y) <=
            MAX_INTERACTION_STEP_DIST
          ) {
            facingDirRef.current = 'UP';
            pathRef.current = [];
            moveTargetRef.current = null;
            pendingGoalRef.current = null;
            setPhase('PT3_OPEN');
          } else {
            const targetTx = Math.floor(PT3_LAYOUT.talkPos.x);
            const targetTy = Math.floor(PT3_LAYOUT.talkPos.y);
            const p = findPathToTile(
              cur.scene,
              startPos.x,
              startPos.y,
              targetTx,
              targetTy,
              cur.worldObjects,
              true
            );
            if (p.length > 0) {
              p[p.length - 1] = {
                x: PT3_LAYOUT.talkPos.x,
                y: PT3_LAYOUT.talkPos.y,
              };
              pathRef.current = p;
              moveTargetRef.current = {
                x: PT3_LAYOUT.talkPos.x,
                y: PT3_LAYOUT.talkPos.y,
              };
              pendingGoalRef.current = { type: 'PT3' };
            }
          }
          return;
        }
      }

      // 2i. Check Arcade (AVG by TMD) building click (AREA_1A)
      if (cur.scene === 'AREA_1A') {
        const arcBounds = ARCADE_BUILDING_LAYOUT.buildingClickBounds;
        const clickedArcade =
          hit.wx >= arcBounds.x1 &&
          hit.wx <= arcBounds.x2 &&
          hit.wy >= arcBounds.y1 &&
          hit.wy <= arcBounds.y2;
        if (clickedArcade) {
          const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
          if (
            Math.hypot(
              ARCADE_BUILDING_LAYOUT.talkPos.x - startPos.x,
              ARCADE_BUILDING_LAYOUT.talkPos.y - startPos.y
            ) <= MAX_INTERACTION_STEP_DIST
          ) {
            facingDirRef.current = 'UP';
            pathRef.current = [];
            moveTargetRef.current = null;
            pendingGoalRef.current = null;
            setPhase('ARCADE_OPEN');
          } else {
            const targetTx = Math.floor(ARCADE_BUILDING_LAYOUT.talkPos.x);
            const targetTy = Math.floor(ARCADE_BUILDING_LAYOUT.talkPos.y);
            const p = findPathToTile(
              cur.scene,
              startPos.x,
              startPos.y,
              targetTx,
              targetTy,
              cur.worldObjects,
              true
            );
            if (p.length > 0) {
              p[p.length - 1] = {
                x: ARCADE_BUILDING_LAYOUT.talkPos.x,
                y: ARCADE_BUILDING_LAYOUT.talkPos.y,
              };
              pathRef.current = p;
              moveTargetRef.current = {
                x: ARCADE_BUILDING_LAYOUT.talkPos.x,
                y: ARCADE_BUILDING_LAYOUT.talkPos.y,
              };
              pendingGoalRef.current = { type: 'ARCADE' };
            }
          }
          return;
        }
      }

      // 3. Check InteractZone click (strictly <= 1 step)
      const clickedZone = map.interactZones.find(
        (z) => hit.wx >= z.x1 && hit.wx <= z.x2 && hit.wy >= z.y1 && hit.wy <= z.y2
      );
      if (clickedZone) {
        if (clickedZone.id === 'BATH' && isBathingRef.current) {
          executeZoneInteraction(clickedZone);
          return;
        }
        const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
        if (isPlayerNearZone(cur.scene, startPos.x, startPos.y, clickedZone, isBathingRef.current)) {
          executeZoneInteraction(clickedZone);
        } else {
          let destTx = hit.tx;
          let destTy = hit.ty;
          let p = findPathToTile(
            cur.scene,
            startPos.x,
            startPos.y,
            destTx,
            destTy,
            cur.worldObjects,
            true
          );
          if (
            p.length === 0 ||
            !isPlayerNearZone(cur.scene, destTx + 0.5, destTy + 0.5, clickedZone, false)
          ) {
            const nearTile = findWalkableTileNearZone(
              cur.scene,
              clickedZone,
              hit.wx,
              hit.wy,
              cur.worldObjects
            );
            if (nearTile) {
              destTx = nearTile.tx;
              destTy = nearTile.ty;
              p = findPathToTile(
                cur.scene,
                startPos.x,
                startPos.y,
                destTx,
                destTy,
                cur.worldObjects,
                true
              );
            }
          }
          if (p.length > 0) {
            pathRef.current = p;
            moveTargetRef.current = { x: destTx + 0.5, y: destTy + 0.5 };
            pendingGoalRef.current = { type: 'ZONE', zone: clickedZone };
          }
        }
        return;
      }

      const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };

      // 4. Check WorldObject click (strictly <= 1 step)
      const clickedObj = cur.worldObjects.find(
        (o) => o.scene === cur.scene && o.tx === hit.tx && o.ty === hit.ty
      );
      if (clickedObj) {
        if (isWithinOneStepOfTile(startPos.x, startPos.y, clickedObj.tx, clickedObj.ty)) {
          interactWithWorldObject(clickedObj.id);
        } else {
          const p = findPathToTile(
            cur.scene,
            startPos.x,
            startPos.y,
            clickedObj.tx,
            clickedObj.ty,
            cur.worldObjects,
            true
          );
          if (p.length > 0) {
            pathRef.current = p;
            moveTargetRef.current = { x: clickedObj.tx + 0.5, y: clickedObj.ty + 0.5 };
            pendingGoalRef.current = { type: 'OBJECT', objectId: clickedObj.id };
          }
        }
        return;
      }

      // 5. Check Farmable Tile click (strictly <= 1 step; only intercept when an action applies)
      const tile = map.tiles[hit.ty]?.[hit.tx];
      const isFarmTile =
        (cur.scene === 'FARM' && tile === 'FARM_ZONE') ||
        (cur.scene === 'ORCHARD' && tile === 'VOLCANIC_ZONE');
      if (isFarmTile) {
        const nearPlot = isWithinOneStepOfTile(startPos.x, startPos.y, hit.tx, hit.ty);
        const dist = Math.hypot(hit.tx + 0.5 - startPos.x, hit.ty + 0.5 - startPos.y);
        const intent = getPlotActionIntent(cur, hit.tx, hit.ty, dist);
        if (intent === 'ACT') {
          if (nearPlot) {
            interactWithPlot(hit.tx, hit.ty);
          } else {
            const p = findPathToTile(
              cur.scene,
              startPos.x,
              startPos.y,
              hit.tx,
              hit.ty,
              cur.worldObjects,
              false
            );
            if (p.length > 0) {
              pathRef.current = p;
              moveTargetRef.current = { x: hit.tx + 0.5, y: hit.ty + 0.5 };
              pendingGoalRef.current = { type: 'PLOT', tx: hit.tx, ty: hit.ty };
            }
          }
          return;
        }
        if (intent === 'ERROR_FEEDBACK' && nearPlot) {
          interactWithPlot(hit.tx, hit.ty);
          return;
        }
      }

      // 6. Regular click-to-move
      const clickNpcColliders = buildSceneColliders(cur.scene, cur, { includePlayer: false });
      const path = findPathToTile(
        cur.scene,
        startPos.x,
        startPos.y,
        hit.tx,
        hit.ty,
        cur.worldObjects,
        true,
        {
          blockedEntities: clickNpcColliders.map((c) => ({ x: c.x, y: c.y, isPlayer: c.isPlayer })),
        }
      );
      if (path.length > 0) {
        pathRef.current = path;
        moveTargetRef.current = { x: hit.tx + 0.5, y: hit.ty + 0.5 };
        pendingGoalRef.current = null;
      }
    },
    [
      attackRobot,
      buildSceneColliders,
      catchFishById,
      executeZoneInteraction,
      exitBathing,
      getActiveRobotPos,
      getPlotActionIntent,
      interactWithPlot,
      interactWithWorldObject,
      screenToWorldTile,
    ]
  );

  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const hit = screenToWorldTile(e.clientX, e.clientY);
      if (!hit) {
        hoveredTileRef.current = null;
        return;
      }
      const prevHover = hoveredTileRef.current;
      const tileChanged = !prevHover || prevHover.tx !== hit.tx || prevHover.ty !== hit.ty;
      hoveredTileRef.current = { tx: hit.tx, ty: hit.ty };
      if (gameRef.current.scene === 'ARCADE_ARENA') {
        if (pointerDownRef.current && phaseRef.current === 'PLAYING') {
          const clampedX = Math.max(
            ARCADE_ARENA_BOUNDS.ringMinX + 0.55,
            Math.min(ARCADE_ARENA_BOUNDS.ringMaxX - 0.55, hit.wx)
          );
          const clampedY = Math.max(
            ARCADE_ARENA_BOUNDS.ringMinY + 0.65,
            Math.min(ARCADE_ARENA_BOUNDS.ringMaxY - 0.65, hit.wy)
          );
          arcadeMoveTargetRef.current = { x: clampedX, y: clampedY };
          arcadeAimRef.current = { x: clampedX, y: clampedY };
        }
        return;
      }

      if (actionKindRef.current === 'CONSUME' && actionTimerRef.current > 0) {
        return;
      }
      if (tileChanged && pointerDownRef.current && phaseRef.current === 'PLAYING') {
        const cur = gameRef.current;
        const startPos = isBathingRef.current ? exitBathing(true) : { x: cur.playerX, y: cur.playerY };
        const dragNpcColliders = buildSceneColliders(cur.scene, cur, { includePlayer: false });
        const path = findPathToTile(
          cur.scene,
          startPos.x,
          startPos.y,
          hit.tx,
          hit.ty,
          cur.worldObjects,
          true,
          {
            blockedEntities: dragNpcColliders.map((c) => ({ x: c.x, y: c.y, isPlayer: c.isPlayer })),
          }
        );
        if (path.length > 0) {
          pathRef.current = path;
          moveTargetRef.current = { x: hit.tx + 0.5, y: hit.ty + 0.5 };
          pendingGoalRef.current = null;
        }
      }
    },
    [buildSceneColliders, exitBathing, screenToWorldTile]
  );

  const handleCanvasPointerUp = useCallback(() => {
    pointerDownRef.current = false;
  }, []);

  // Save slot & Title/Pause callbacks
  const handleSelectContinueSlot = useCallback(
    (slotId: SaveSlotId) => {
      const saved = loadSaveFromSlot(slotId);
      if (!saved) {
        soundEngine.playError();
        showToast(`Slot ${slotId} masih kosong.`);
        return;
      }
      activeSlotRef.current = slotId;
      setActiveSlotState(slotId);
      setActiveSaveSlot(slotId);
      sleepTriggeredRef.current = false;
      pendingSceneRef.current = null;
      forceGameRefSyncRef.current = true;
      botDailyStageRef.current = 'PREP_TRADE';
      botTargetSceneRef.current = null;
      botReturnStageAfterSellRef.current = null;
      botForestFishTripRef.current = 0;
      botForageFruitTripRef.current = 0;
      botForageItemTripRef.current = 0;
      botForageKalabasTripRef.current = 0;
      botForagePassDoneRef.current = false;
      botSkipTargetsRef.current.clear();
      botFishAreaDoneRef.current = { AREA_1A: false, AREA_1D: false, FOREST: false };
      robotRuntimeRef.current = createInitialRobotRuntime();
      pakSenoRuntimeRef.current = createInitialSenoRuntime();
      syncVidiaRuntimeToTime(
        vidiaRuntimeRef.current,
        saved.year,
        saved.season,
        saved.timeMinutes,
        saved.worldObjects
      );
      syncNidyaRuntimeToTime(
        nidyaRuntimeRef.current,
        saved.year,
        saved.season,
        saved.timeMinutes,
        saved.worldObjects
      );
      syncWahyuRuntimeToTime(
        wahyuRuntimeRef.current,
        saved.year,
        saved.season,
        saved.dayInSeason,
        saved.timeMinutes,
        saved.worldObjects
      );
      syncBangDwiRuntimeToTime(
        bangDwiRuntimeRef.current,
        saved.timeMinutes,
        saved.worldObjects
      );
      syncTetehTinaRuntimeToTime(
        tetehTinaRuntimeRef.current,
        saved.timeMinutes,
        saved.worldObjects
      );
      syncHartoRiniRuntimeToTime(
        hartoRiniRuntimeRef.current,
        saved.timeMinutes,
        saved.worldObjects
      );
      syncBuNurwatiRuntimeToTime(
        buNurwatiRuntimeRef.current,
        saved.timeMinutes,
        saved.worldObjects
      );
      syncJoniRuntimeToTime(
        joniRuntimeRef.current,
        saved.timeMinutes,
        saved.worldObjects
      );
      syncPakWandiRuntimeToTime(
        pakWandiRuntimeRef.current,
        saved.timeMinutes,
        saved.worldObjects
      );
      syncMaharaniRuntimeToTime(
        maharaniRuntimeRef.current,
        saved.dayInSeason,
        saved.timeMinutes,
        saved.worldObjects
      );
      syncRianaRuntimeToTime(
        rianaRuntimeRef.current,
        saved.dayInSeason,
        saved.timeMinutes,
        saved.worldObjects
      );
      robotWateredTodayRef.current = 0;
      robotHarvestedTodayRef.current = 0;
      robotInCombatRef.current = false;
      lastSavedMinuteRef.current = Math.floor(saved.timeMinutes);
      gameRef.current = saved;
      setGame(saved);
      pathRef.current = [];
      moveTargetRef.current = null;
      pendingGoalRef.current = null;
      cameraRef.current = {
        x: saved.playerX * TILE_SIZE,
        y: saved.playerY * TILE_SIZE,
      };
      refreshSaveSlots();
      soundEngine.startBgm();
      phaseRef.current = 'PLAYING';
      setPhase('PLAYING');
      showToast(`Melanjutkan dari Slot ${slotId}.`);
    },
    [refreshSaveSlots, showToast]
  );

  const handleSelectNewGameSlot = useCallback(
    (slotId: SaveSlotId, identity: PlayerFarmIdentity) => {
      const fresh = createInitialSaveData(identity);
      syncExpandedFarmZone(false);
      activeSlotRef.current = slotId;
      setActiveSlotState(slotId);
      sleepTriggeredRef.current = false;
      pendingSceneRef.current = null;
      forceGameRefSyncRef.current = true;
      botDailyStageRef.current = 'PREP_TRADE';
      botTargetSceneRef.current = null;
      botReturnStageAfterSellRef.current = null;
      botForestFishTripRef.current = 0;
      botForageFruitTripRef.current = 0;
      botForageItemTripRef.current = 0;
      botForageKalabasTripRef.current = 0;
      botForagePassDoneRef.current = false;
      botSkipTargetsRef.current.clear();
      botFishAreaDoneRef.current = { AREA_1A: false, AREA_1D: false, FOREST: false };
      robotRuntimeRef.current = createInitialRobotRuntime();
      vidiaRuntimeRef.current = createInitialVidiaRuntime();
      nidyaRuntimeRef.current = createInitialNidyaRuntime();
      buNurwatiRuntimeRef.current = createInitialBuNurwatiRuntime();
      joniRuntimeRef.current = createInitialJoniRuntime();
      pakWandiRuntimeRef.current = createInitialPakWandiRuntime();
      maharaniRuntimeRef.current = createInitialMaharaniRuntime();
      rianaRuntimeRef.current = createInitialRianaRuntime();
      wahyuRuntimeRef.current = createInitialWahyuRuntime();
      bangDwiRuntimeRef.current = createInitialBangDwiRuntime();
      tetehTinaRuntimeRef.current = createInitialTetehTinaRuntime();
      hartoRiniRuntimeRef.current = createInitialHartoRiniRuntime();
      pakSenoRuntimeRef.current = createInitialSenoRuntime();
      robotWateredTodayRef.current = 0;
      robotHarvestedTodayRef.current = 0;
      robotInCombatRef.current = false;
      lastSavedMinuteRef.current = DAY_START_MINUTES;
      gameRef.current = fresh;
      setGame(fresh);
      pathRef.current = [];
      moveTargetRef.current = null;
      pendingGoalRef.current = null;
      persistSave(fresh, slotId);
      cameraRef.current = {
        x: fresh.playerX * TILE_SIZE,
        y: fresh.playerY * TILE_SIZE,
      };
      soundEngine.startBgm();
      phaseRef.current = 'PLAYING';
      setPhase('PLAYING');
      showToast(
        `Permainan baru "${formatSaveFileDisplayName(fresh.playerName, fresh.farmName)}" dimulai di Slot ${slotId}.`
      );
    },
    [persistSave, showToast]
  );

  const handleSaveToSlot = useCallback(
    async (slotId: SaveSlotId) => {
      const dataToSave = gameRef.current;
      const uid = auth.currentUser?.uid;
      const savedAt = writeRawSaveSlot(slotId, dataToSave, uid);
      setActiveSaveSlot(slotId);
      activeSlotRef.current = slotId;
      setActiveSlotState(slotId);
      lastCloudSyncTimeRef.current = Date.now();
      setSaveSlots(getSaveSlotSummaries());
      soundEngine.playHarvest();

      if (uid) {
        try {
          const res = await uploadSlotToCloud(
            uid,
            slotId,
            { ...dataToSave, savedAt },
            { forceRetryWrites: true }
          );
          if (res.firestoreOk) {
            updateCloudSlotState(slotId, buildCloudSlotMetadata(slotId, dataToSave, res.savedAt));
            showToast(`Progres disimpan ke Slot ${slotId} (Perangkat & Cloud Google)!`);
          } else {
            showToast(
              `Tersimpan di perangkat (Slot ${slotId}), Cloud gagal: ${
                res.errorMessage || 'Coba sinkronkan lagi.'
              }`
            );
          }
        } catch (err) {
          console.error('Failed to save slot to cloud:', err);
          showToast(`Tersimpan di perangkat (Slot ${slotId}), gagal mengunggah ke Cloud Google.`);
        }
      } else {
        showToast(`Progres disimpan ke Slot ${slotId} di perangkat ini!`);
      }
      setPhase('PLAYING');
    },
    [showToast, updateCloudSlotState]
  );

  const handleLoadCloudSlot = useCallback(
    async (slotId: SaveSlotId) => {
      const ok = await restoreSlotFromCloud(slotId);
      if (ok) {
        handleSelectContinueSlot(slotId);
        showToast(`Slot ${slotId} berhasil dimuat dari Cloud Google!`);
      } else {
        soundEngine.playError();
        showToast(`Gagal memuat Slot ${slotId} dari Cloud Google.`);
      }
    },
    [handleSelectContinueSlot, restoreSlotFromCloud, showToast]
  );

  const handleDeleteSaveSlot = useCallback(
    (slotId: SaveSlotId) => {
      deleteSaveSlot(slotId);
      if (auth.currentUser) {
        deleteCloudSlot(auth.currentUser.uid, slotId)
          .then((ok) => {
            if (ok) {
              updateCloudSlotState(slotId, { slotId, exists: false, savedAt: null });
            }
          })
          .catch((err) => {
            console.warn('Failed to delete cloud slot:', err);
          });
      }
      refreshSaveSlots();
      showToast(`Simpanan di Slot ${slotId} dihapus.`);
    },
    [refreshSaveSlots, showToast, updateCloudSlotState]
  );

  const handleExportSaveSlot = useCallback(
    (slotId: SaveSlotId) => {
      try {
        const dataToExport =
          phaseRef.current !== 'TITLE_MENU' && slotId === activeSlotRef.current
            ? gameRef.current
            : loadSaveFromSlot(slotId);
        if (!dataToExport) {
          soundEngine.playError();
          showToast(`Slot ${slotId} kosong.`);
          return;
        }
        const exportPayload = {
          ...dataToExport,
          treeLayoutVersion: TREE_LAYOUT_VERSION,
        };
        const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
          type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const exportFilename = formatSaveExportFileName(dataToExport.playerName, dataToExport.farmName);
        const link = document.createElement('a');
        link.href = url;
        link.download = exportFilename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showToast(`File simpanan "${exportFilename}" diunduh ke perangkat.`);
      } catch (err) {
        console.error('Failed to export save slot:', err);
        soundEngine.playError();
        showToast('Gagal mengunduh file simpanan.');
      }
    },
    [showToast]
  );

  const handleImportSaveSlot = useCallback(
    async (slotId: SaveSlotId, file: File) => {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as Partial<SaveData>;
        if (!parsed || typeof parsed !== 'object' || (!parsed.stats && !parsed.inventory && !parsed.scene)) {
          soundEngine.playError();
          showToast('Format file simpanan tidak valid.');
          return;
        }
        const normalized = normalizeSaveData(parsed);
        const uid = auth.currentUser?.uid;
        const savedAt = writeRawSaveSlot(slotId, normalized, uid);
        let cloudSaved = false;
        if (uid) {
          try {
            const res = await uploadSlotToCloud(
              uid,
              slotId,
              { ...normalized, savedAt },
              { forceRetryWrites: true }
            );
            if (res.firestoreOk) {
              cloudSaved = true;
              updateCloudSlotState(slotId, buildCloudSlotMetadata(slotId, normalized, res.savedAt));
            }
          } catch (err) {
            console.warn('Failed to upload imported slot to cloud:', err);
          }
        }
        if (phaseRef.current === 'PAUSED' && slotId === activeSlotRef.current) {
          forceGameRefSyncRef.current = true;
          gameRef.current = normalized;
          setGame(normalized);
          cameraRef.current = {
            x: normalized.playerX * TILE_SIZE,
            y: normalized.playerY * TILE_SIZE,
          };
        }
        refreshSaveSlots();
        soundEngine.playHarvest();
        showToast(
          uid
            ? cloudSaved
              ? `File simpanan dimuat ke Slot ${slotId} & disimpan ke Cloud Google!`
              : `File dimuat ke Slot ${slotId} di perangkat (gagal unggah Cloud).`
            : `File simpanan berhasil dimuat ke Slot ${slotId}!`
        );
      } catch {
        soundEngine.playError();
        showToast('Gagal membaca file simpanan (.json).');
      }
    },
    [refreshSaveSlots, showToast, updateCloudSlotState]
  );

  const handleBuyItem = useCallback(
    (itemId: string, qty: number) => {
      const def = ITEMS[itemId];
      if (!def || def.buyPrice === undefined) return;
      const unitPrice = getOnlineBuyPrice(def.buyPrice);
      const totalCost = unitPrice * qty;
      const prev = gameRef.current;
      if (prev.gold < totalCost) {
        soundEngine.playError();
        showToast('Emas Game tidak cukup!');
        return;
      }
      const { nextInventory, added } = addItemToBag(prev.inventory, prev.bagLevel, itemId, qty);
      if (added === 0) {
        soundEngine.playError();
        showToast('Tas penuh!');
        return;
      }
      const next = { ...prev, ...spendGold(prev, totalCost), inventory: nextInventory };
      gameRef.current = next;
      setGame(next);
      soundEngine.playCoin();
      showToast(`Membeli ${qty}× ${def.name} (${totalCost.toLocaleString('id-ID')} EG · pajak online 15%)`);
      persistSave(next);
    },
    [addItemToBag, persistSave, showToast, spendGold]
  );

  const handleBuyPakWandiHarvest = useCallback(
    (itemId: string, qty: number, unitPrice: number) => {
      const def = ITEMS[itemId];
      if (!def || qty <= 0) return;
      const prev = gameRef.current;
      const cycle = getPakWandiEstateCycleInfo(prev.season, prev.dayInSeason);
      const stockMax =
        itemId === 'panen_kopi_arabika'
          ? cycle.coffee.isHarvestDay
            ? cycle.coffee.stockAvailable
            : 0
          : (() => {
              const found = cycle.leftField.stockItems.find((s) => s.itemId === itemId);
              return found && found.readyNow ? found.stockMax : 0;
            })();
      const purchaseKey = `Y${prev.year}_${prev.season}_D${prev.dayInSeason}:${itemId}`;
      const alreadyBought = prev.pakWandiShopPurchases?.[purchaseKey] ?? 0;
      if (alreadyBought + qty > stockMax) {
        soundEngine.playError();
        showToast('Stok hasil panen Pak Wandi untuk hari ini sudah habis atau belum panen.');
        return;
      }
      const totalCost = unitPrice * qty;
      if (prev.gold < totalCost) {
        soundEngine.playError();
        showToast('Emas Game tidak cukup!');
        return;
      }
      const { nextInventory, added } = addItemToBag(prev.inventory, prev.bagLevel, itemId, qty);
      if (added === 0) {
        soundEngine.playError();
        showToast('Tas penuh!');
        return;
      }
      const nextPurchases = {
        ...(prev.pakWandiShopPurchases ?? {}),
        [purchaseKey]: alreadyBought + qty,
      };
      const next: SaveData = {
        ...prev,
        ...spendGold(prev, totalCost),
        inventory: nextInventory,
        pakWandiShopPurchases: nextPurchases,
      };
      gameRef.current = next;
      setGame(next);
      soundEngine.playCoin();
      showToast(`Membeli ${qty}× ${def.name} dari Kebun Pak Wandi (${totalCost.toLocaleString('id-ID')} EG)`);
      persistSave(next);
      awardNpcRelationXp('pak_wandi', RELATION_DAILY_TRADE_XP, 'TRADE');
    },
    [addItemToBag, awardNpcRelationXp, persistSave, showToast, spendGold]
  );

  const handleConsumeEffects = useCallback(
    (prev: SaveData, itemId: string): SaveData => {
      const def = ITEMS[itemId];
      if (!def) return prev;
      const maxStat = getMaxPlayerStat(getPlayerLevel(prev.xp));
      return {
        ...prev,
        stats: {
          health: Math.max(5, Math.min(maxStat, prev.stats.health + roundUpToFive(def.restoreHealth ?? 0))),
          mood: Math.max(5, Math.min(maxStat, prev.stats.mood + roundUpToFive(def.restoreMood ?? 0))),
          speed: Math.max(5, Math.min(maxStat, prev.stats.speed + roundUpToFive(def.boostSpeed ?? 0))),
        },
      };
    },
    []
  );

  const handleBuyVendingItem = useCallback(
    (itemId: string, consumeNow: boolean) => {
      const def = ITEMS[itemId];
      if (!def || def.buyPrice === undefined) return;
      const prev = gameRef.current;
      if (prev.gold < def.buyPrice) {
        soundEngine.playError();
        showToast('Emas Game tidak cukup!');
        return;
      }
      if (consumeNow) {
        if (actionKindRef.current === 'CONSUME' && actionTimerRef.current > 0) {
          showToast('Tunggu animasi konsumsi selesai dulu...');
          return;
        }
        const next = handleConsumeEffects(
          { ...prev, ...spendGold(prev, def.buyPrice) },
          itemId
        );
        gameRef.current = next;
        setGame(next);
        pathRef.current = [];
        moveTargetRef.current = null;
        pendingGoalRef.current = null;
        keysRef.current.clear();
        const consumeProfile = getConsumeProfile(itemId);
        consumingItemIdRef.current = itemId;
        consumeParticleTimerRef.current = 0.14;
        soundEngine.playEat();
        triggerPlayerAction('CONSUME', consumeProfile.durationSec, true);
        phaseRef.current = 'PLAYING';
        setPhase('PLAYING');
        showToast(`Membeli & ${consumeProfile.toastVerb.toLowerCase()} ${def.name}!`);
        persistSave(next);
        return;
      }
      const { nextInventory, added } = addItemToBag(prev.inventory, prev.bagLevel, itemId, 1);
      if (added === 0) {
        soundEngine.playError();
        showToast('Tas penuh!');
        return;
      }
      const next = { ...prev, ...spendGold(prev, def.buyPrice), inventory: nextInventory };
      gameRef.current = next;
      setGame(next);
      soundEngine.playCoin();
      showToast(`Membeli ${def.name} dan disimpan ke tas!`);
      persistSave(next);
    },
    [addItemToBag, handleConsumeEffects, persistSave, showToast, spendGold, triggerPlayerAction]
  );

  const handleSellItem = useCallback(
    (itemId: string, qty: number) => {
      const def = ITEMS[itemId];
      const baseUnit = def?.sellPrice ?? 0;
      const unit = getOnlineSellPrice(baseUnit);
      if (!def || unit <= 0) return;
      const prev = gameRef.current;
      const owned = prev.inventory.find((s) => s.itemId === itemId)?.quantity ?? 0;
      const sellQty = Math.min(owned, qty);
      if (sellQty <= 0) return;
      const revenue = unit * sellQty;
      const money = addMoneyAndXp(prev, revenue);
      const gainedXp = money.xp - prev.xp;
      const nextLv = getPlayerLevel(money.xp);
      const prevLv = getPlayerLevel(prev.xp);
      const next = {
        ...prev,
        ...money,
        inventory: removeItemFromBag(prev.inventory, itemId, sellQty),
      };
      gameRef.current = next;
      setGame(next);
      soundEngine.playCoin();
      if (nextLv > prevLv) {
        showToast(`Naik ke Level ${nextLv}! (+${revenue.toLocaleString('id-ID')} EG bersih pajak 15%, +${gainedXp} XP)`);
      } else if (gainedXp > 0) {
        showToast(`Terjual online ${sellQty}× ${def.name} (+${revenue.toLocaleString('id-ID')} EG, -15% pajak, +${gainedXp} XP)`);
      } else {
        showToast(`Terjual online ${sellQty}× ${def.name} (+${revenue.toLocaleString('id-ID')} EG, -15% pajak)`);
      }
      persistSave(next);
    },
    [addMoneyAndXp, persistSave, removeItemFromBag, showToast]
  );

  const handleSellToVidia = useCallback(
    (itemId: string, qty: number) => {
      if (!isVidiaBuyableItem(itemId)) return;
      const def = ITEMS[itemId];
      const unit = def?.sellPrice ?? 0;
      if (!def || unit <= 0) return;
      const prev = gameRef.current;
      const owned = prev.inventory.find((s) => s.itemId === itemId)?.quantity ?? 0;
      const sellQty = Math.min(owned, qty);
      if (sellQty <= 0) return;
      const revenue = unit * sellQty;
      const money = addMoneyAndXp(prev, revenue);
      const gainedXp = money.xp - prev.xp;
      const nextLv = getPlayerLevel(money.xp);
      const prevLv = getPlayerLevel(prev.xp);
      const next = {
        ...prev,
        ...money,
        inventory: removeItemFromBag(prev.inventory, itemId, sellQty),
      };
      gameRef.current = next;
      setGame(next);
      soundEngine.playCoin();
      if (nextLv > prevLv) {
        showToast(`Vidia: Naik Level ${nextLv}! (+${revenue.toLocaleString('id-ID')} EG penuh, +${gainedXp} XP)`);
      } else if (gainedXp > 0) {
        showToast(`Dijual ke Vidia ${sellQty}× ${def.name} (+${revenue.toLocaleString('id-ID')} EG tanpa pajak, +${gainedXp} XP)`);
      } else {
        showToast(`Dijual ke Vidia ${sellQty}× ${def.name} (+${revenue.toLocaleString('id-ID')} EG tanpa pajak)`);
      }
      persistSave(next);
      awardNpcRelationXp('vidia', RELATION_DAILY_TRADE_XP, 'TRADE');
    },
    [addMoneyAndXp, awardNpcRelationXp, persistSave, removeItemFromBag, showToast]
  );

  const handleSellAllToVidia = useCallback(() => {
    const prev = gameRef.current;
    let nextInv = prev.inventory.map((s) => ({ ...s }));
    let soldCount = 0;
    let revenue = 0;
    for (const slot of prev.inventory) {
      if (slot.itemId === 'buah_kalabas' || slot.itemId === 'batu_alam') continue;
      if (!isVidiaBuyableItem(slot.itemId)) continue;
      const unit = ITEMS[slot.itemId]?.sellPrice ?? 0;
      if (unit <= 0) continue;
      revenue += unit * slot.quantity;
      soldCount += slot.quantity;
      nextInv = removeItemFromBag(nextInv, slot.itemId, slot.quantity);
    }
    if (soldCount === 0 || revenue <= 0) return;
    const money = addMoneyAndXp(prev, revenue);
    const gainedXp = money.xp - prev.xp;
    const nextLv = getPlayerLevel(money.xp);
    const prevLv = getPlayerLevel(prev.xp);
    const next = {
      ...prev,
      ...money,
      inventory: nextInv,
    };
    gameRef.current = next;
    setGame(next);
    soundEngine.playCoin();
    if (nextLv > prevLv) {
      showToast(`Vidia memborong ${soldCount} hasil (+${revenue.toLocaleString('id-ID')} EG)! Naik Level ${nextLv}!`);
    } else {
      const xpSuffix = gainedXp > 0 ? `, +${gainedXp} XP` : '';
      showToast(`Vidia membeli ${soldCount} hasil panen (+${revenue.toLocaleString('id-ID')} EG penuh${xpSuffix})!`);
    }
    persistSave(next);
    awardNpcRelationXp('vidia', RELATION_DAILY_TRADE_XP, 'TRADE');
  }, [addMoneyAndXp, awardNpcRelationXp, persistSave, removeItemFromBag, showToast]);

  const handleDeliverOrder = useCallback(() => {
    const prev = gameRef.current;
    const order = prev.dailyOrder;
    if (!order || order.completed) return;
    const owned = prev.inventory.find((s) => s.itemId === order.itemId)?.quantity ?? 0;
    const needed = order.requiredQty - order.deliveredQty;
    const deliver = Math.min(owned, needed);
    if (deliver <= 0) return;

    const unitPrice = (ITEMS[order.itemId]?.sellPrice ?? 0) + order.bonusPerUnit;
    const payout = unitPrice * deliver;
    const money = addMoneyAndXp(prev, payout);
    const gainedXp = money.xp - prev.xp;
    const nextLv = getPlayerLevel(money.xp);
    const prevLv = getPlayerLevel(prev.xp);
    const nextDelivered = order.deliveredQty + deliver;
    const completed = nextDelivered >= order.requiredQty;

    const next = {
      ...prev,
      ...money,
      inventory: removeItemFromBag(prev.inventory, order.itemId, deliver),
      dailyOrder: { ...order, deliveredQty: nextDelivered, completed },
    };
    gameRef.current = next;
    setGame(next);
    soundEngine.playCoin();
    const xpSuffix = gainedXp > 0 ? `, +${gainedXp} XP` : '';
    const lvPrefix = nextLv > prevLv ? `Naik Level ${nextLv}! ` : '';
    showToast(
      completed
        ? `${lvPrefix}Kontrak selesai! +${payout.toLocaleString('id-ID')} EG${xpSuffix}`
        : `${lvPrefix}Terkirim ${deliver}× ${order.itemName} (+${payout.toLocaleString('id-ID')} EG${xpSuffix})`
    );
    persistSave(next);
  }, [addMoneyAndXp, persistSave, removeItemFromBag, showToast]);

  const handleConsumeBackpackItem = useCallback(
    (itemId: string) => {
      if (itemId === 'buah_kalabas') return;
      if (actionKindRef.current === 'CONSUME' && actionTimerRef.current > 0) {
        showToast('Tunggu animasi konsumsi selesai dulu...');
        return;
      }
      const prev = gameRef.current;
      const owned = prev.inventory.find((s) => s.itemId === itemId)?.quantity ?? 0;
      if (owned <= 0) return;
      const def = ITEMS[itemId];
      const next = handleConsumeEffects(
        { ...prev, inventory: removeItemFromBag(prev.inventory, itemId, 1) },
        itemId
      );
      gameRef.current = next;
      setGame(next);

      pathRef.current = [];
      moveTargetRef.current = null;
      pendingGoalRef.current = null;
      keysRef.current.clear();
      const consumeProfile = getConsumeProfile(itemId);
      consumingItemIdRef.current = itemId;
      consumeParticleTimerRef.current = 0.14;
      triggerPlayerAction('CONSUME', consumeProfile.durationSec, true);
      phaseRef.current = 'PLAYING';
      setPhase('PLAYING');

      soundEngine.playEat();
      if (consumeProfile.variant === 'CIGARETTE') {
        spawnBurst(prev.playerX, prev.playerY - 1.45, 'SMOKE', 'rgba(241, 245, 249, 0.78)', 3);
      } else if (consumeProfile.variant === 'COFFEE') {
        spawnBurst(
          prev.playerX,
          prev.playerY - 1.45,
          'STEAM',
          consumeProfile.isHotCoffee ? 'rgba(255, 251, 235, 0.8)' : 'rgba(224, 242, 254, 0.65)',
          4
        );
      } else {
        spawnBurst(prev.playerX, prev.playerY - 1.45, 'SPARKLE', '#FCD34D', 5);
      }

      const gainedHp = Math.round(next.stats.health - prev.stats.health);
      const gainedMood = Math.round(next.stats.mood - prev.stats.mood);
      const gainedSpd = Math.round(next.stats.speed - prev.stats.speed);
      const statParts: string[] = [];
      if (gainedHp > 0) statParts.push(`+${gainedHp} HP`);
      if (gainedMood > 0) statParts.push(`+${gainedMood} Mood`);
      if (gainedSpd > 0) statParts.push(`+${gainedSpd} Speed`);
      if (statParts.length > 0) {
        spawnFloatingText(prev.playerX, prev.playerY - 1.55, statParts.join(' · '), '#4ADE80');
      }

      persistSave(next);
      showToast(`${consumeProfile.toastVerb} ${def?.name ?? itemId}`);
    },
    [
      handleConsumeEffects,
      persistSave,
      removeItemFromBag,
      showToast,
      spawnBurst,
      spawnFloatingText,
      triggerPlayerAction,
    ]
  );

  const handleSwapSlots = useCallback((idxA: number, idxB: number) => {
    const prev = gameRef.current;
    const maxCap = getBagCapacity(prev.bagLevel);
    if (idxA < 0 || idxB < 0 || idxA >= prev.inventory.length || idxB >= maxCap) {
      return;
    }
    const nextInv = prev.inventory.map((s) => ({ ...s }));
    if (idxB < nextInv.length) {
      const tmp = nextInv[idxA];
      nextInv[idxA] = nextInv[idxB];
      nextInv[idxB] = tmp;
    } else {
      const [moved] = nextInv.splice(idxA, 1);
      if (moved) nextInv.push(moved);
    }
    const nextHotbar = idxB < nextInv.length ? idxB : nextInv.length - 1;
    const next = { ...prev, inventory: nextInv, hotbarSelected: Math.max(0, nextHotbar) };
    gameRef.current = next;
    setGame(next);
  }, []);

  const handleUpgradeBag = useCallback(() => {
    const prev = gameRef.current;
    if (prev.bagLevel >= MAX_PLAYER_LEVEL) return;
    const nextBagLevel = prev.bagLevel + 1;
    const next = { ...prev, bagLevel: nextBagLevel };
    gameRef.current = next;
    setGame(next);
    soundEngine.playHarvest();
    showToast(`Tas diperbesar menjadi ${getBagCapacity(nextBagLevel)} slot (+${SLOTS_PER_BAG_UPGRADE})!`);
    persistSave(next);
  }, [persistSave, showToast]);

  // Storage helpers (Fridge & Cabinet)
  const storeToSlots = useCallback(
    (
      slots: (InventorySlot | null)[],
      itemId: string,
      qty: number,
      preferredIdx?: number
    ): { nextSlots: (InventorySlot | null)[]; stored: number } => {
      const next = slots.map((s) => (s ? { ...s } : null));
      if (preferredIdx !== undefined && preferredIdx >= 0 && preferredIdx < next.length) {
        const target = next[preferredIdx];
        if (!target) {
          next[preferredIdx] = { itemId, quantity: qty };
          return { nextSlots: next, stored: qty };
        }
        if (target.itemId === itemId) {
          target.quantity += qty;
          return { nextSlots: next, stored: qty };
        }
      }
      const existingIdx = next.findIndex((s) => s?.itemId === itemId);
      if (existingIdx >= 0 && next[existingIdx]) {
        next[existingIdx]!.quantity += qty;
        return { nextSlots: next, stored: qty };
      }
      const emptyIdx = next.findIndex((s) => s === null);
      if (emptyIdx >= 0) {
        next[emptyIdx] = { itemId, quantity: qty };
        return { nextSlots: next, stored: qty };
      }
      return { nextSlots: next, stored: 0 };
    },
    []
  );

  const handleStoreFridge = useCallback(
    (itemId: string, qty: number, preferredIdx?: number) => {
      if (!isFridgeFoodItem(itemId)) {
        soundEngine.playError();
        showToast('Kulkas hanya dapat menyimpan makanan & minuman!');
        return;
      }
      const prev = gameRef.current;
      const owned = prev.inventory.find((s) => s.itemId === itemId)?.quantity ?? 0;
      const moveQty = Math.min(owned, qty);
      if (moveQty <= 0) return;
      const currentSlots = prev.fridgeSlots ?? Array(FRIDGE_TOTAL_SLOTS).fill(null);
      const { nextSlots, stored } = storeToSlots(currentSlots, itemId, moveQty, preferredIdx);
      if (stored === 0) {
        soundEngine.playError();
        showToast('Kulkas penuh!');
        return;
      }
      const next = {
        ...prev,
        fridgeSlots: nextSlots,
        inventory: removeItemFromBag(prev.inventory, itemId, stored),
      };
      gameRef.current = next;
      setGame(next);
      soundEngine.playHarvest();
      persistSave(next);
    },
    [persistSave, removeItemFromBag, showToast, storeToSlots]
  );

  const handleWithdrawFridge = useCallback(
    (slotIdx: number, qty: number) => {
      const prev = gameRef.current;
      const currentSlots = [...(prev.fridgeSlots ?? Array(FRIDGE_TOTAL_SLOTS).fill(null))];
      const slot = currentSlots[slotIdx];
      if (!slot) return;
      const take = Math.min(slot.quantity, qty);
      const { nextInventory, added } = addItemToBag(prev.inventory, prev.bagLevel, slot.itemId, take);
      if (added === 0) {
        soundEngine.playError();
        showToast('Tas penuh!');
        return;
      }
      currentSlots[slotIdx] =
        slot.quantity - added > 0 ? { ...slot, quantity: slot.quantity - added } : null;
      const next = { ...prev, fridgeSlots: currentSlots, inventory: nextInventory };
      gameRef.current = next;
      setGame(next);
      soundEngine.playHarvest();
      persistSave(next);
    },
    [addItemToBag, persistSave, showToast]
  );

  const handleEatFromFridge = useCallback(
    (slotIdx: number) => {
      const prev = gameRef.current;
      const currentSlots = [...(prev.fridgeSlots ?? Array(FRIDGE_TOTAL_SLOTS).fill(null))];
      const slot = currentSlots[slotIdx];
      if (!slot) return;
      const itemId = slot.itemId;
      currentSlots[slotIdx] =
        slot.quantity > 1 ? { ...slot, quantity: slot.quantity - 1 } : null;
      const next = handleConsumeEffects({ ...prev, fridgeSlots: currentSlots }, itemId);
      gameRef.current = next;
      setGame(next);
      soundEngine.playEat();
      persistSave(next);
      showToast(`Menyantap ${ITEMS[itemId]?.name ?? itemId} dari kulkas!`);
    },
    [handleConsumeEffects, persistSave, showToast]
  );

  const handleSwapFridgeSlots = useCallback(
    (idxA: number, idxB: number) => {
      if (idxA === idxB) return;
      const prev = gameRef.current;
      const currentSlots = (prev.fridgeSlots ?? Array(FRIDGE_TOTAL_SLOTS).fill(null)).map((s) =>
        s ? { ...s } : null
      );
      const slotA = currentSlots[idxA] ?? null;
      const slotB = currentSlots[idxB] ?? null;
      if (!slotA && !slotB) return;
      if (slotA && slotB && slotA.itemId === slotB.itemId) {
        currentSlots[idxB] = { itemId: slotB.itemId, quantity: slotB.quantity + slotA.quantity };
        currentSlots[idxA] = null;
      } else {
        currentSlots[idxA] = slotB;
        currentSlots[idxB] = slotA;
      }
      const next = { ...prev, fridgeSlots: currentSlots };
      gameRef.current = next;
      setGame(next);
      persistSave(next);
    },
    [persistSave]
  );

  const handleStoreCabinet = useCallback(
    (itemId: string, qty: number, preferredIdx?: number) => {
      if (!isCabinetNonFoodItem(itemId)) {
        soundEngine.playError();
        showToast('Lemari hanya untuk item non-makanan! Simpan makanan di Kulkas.');
        return;
      }
      const prev = gameRef.current;
      const owned = prev.inventory.find((s) => s.itemId === itemId)?.quantity ?? 0;
      const moveQty = Math.min(owned, qty);
      if (moveQty <= 0) return;
      const currentSlots = prev.cabinetSlots ?? Array(CABINET_TOTAL_SLOTS).fill(null);
      const { nextSlots, stored } = storeToSlots(currentSlots, itemId, moveQty, preferredIdx);
      if (stored === 0) {
        soundEngine.playError();
        showToast('Lemari penuh!');
        return;
      }
      const next = {
        ...prev,
        cabinetSlots: nextSlots,
        inventory: removeItemFromBag(prev.inventory, itemId, stored),
      };
      gameRef.current = next;
      setGame(next);
      soundEngine.playHarvest();
      persistSave(next);
    },
    [persistSave, removeItemFromBag, showToast, storeToSlots]
  );

  const handleWithdrawCabinet = useCallback(
    (slotIdx: number, qty: number) => {
      const prev = gameRef.current;
      const currentSlots = [...(prev.cabinetSlots ?? Array(CABINET_TOTAL_SLOTS).fill(null))];
      const slot = currentSlots[slotIdx];
      if (!slot) return;
      const take = Math.min(slot.quantity, qty);
      const { nextInventory, added } = addItemToBag(prev.inventory, prev.bagLevel, slot.itemId, take);
      if (added === 0) {
        soundEngine.playError();
        showToast('Tas penuh!');
        return;
      }
      currentSlots[slotIdx] =
        slot.quantity - added > 0 ? { ...slot, quantity: slot.quantity - added } : null;
      const next = { ...prev, cabinetSlots: currentSlots, inventory: nextInventory };
      gameRef.current = next;
      setGame(next);
      soundEngine.playHarvest();
      persistSave(next);
    },
    [addItemToBag, persistSave, showToast]
  );

  const handleSwapCabinetSlots = useCallback(
    (idxA: number, idxB: number) => {
      if (idxA === idxB) return;
      const prev = gameRef.current;
      const currentSlots = (prev.cabinetSlots ?? Array(CABINET_TOTAL_SLOTS).fill(null)).map((s) =>
        s ? { ...s } : null
      );
      const slotA = currentSlots[idxA] ?? null;
      const slotB = currentSlots[idxB] ?? null;
      if (!slotA && !slotB) return;
      if (slotA && slotB && slotA.itemId === slotB.itemId) {
        currentSlots[idxB] = { itemId: slotB.itemId, quantity: slotB.quantity + slotA.quantity };
        currentSlots[idxA] = null;
      } else {
        currentSlots[idxA] = slotB;
        currentSlots[idxB] = slotA;
      }
      const next = { ...prev, cabinetSlots: currentSlots };
      gameRef.current = next;
      setGame(next);
      persistSave(next);
    },
    [persistSave]
  );

  // Hire Robot Tanah (Water / Harvest) using Buah Kalabas — new contracts always start tomorrow 06:00 from Lab
  const handleHireRobotCare = useCallback(
    (mode: RobotCareMode, days: 3 | 5 | 7, cost: number) => {
      const prev = gameRef.current;
      const kalabas = prev.inventory.find((s) => s.itemId === 'buah_kalabas')?.quantity ?? 0;
      if (kalabas < cost) {
        soundEngine.playError();
        showToast(`Buah Kalabas tidak cukup (butuh ${cost} Buah Kalabas).`);
        return;
      }
      if (!prev.robot.owned && !prev.robot.defeatedToday && (prev.robot.rentedCareDaysLeft ?? 0) <= 0 && (prev.robot.buildFarmDaysLeft ?? 0) <= 0) {
        soundEngine.playError();
        showToast('Kalahkan Robot Tanah di Lab PT TMD terlebih dahulu!');
        return;
      }

      const nextInventory = removeItemFromBag(prev.inventory, 'buah_kalabas', cost);
      const isSameMode = prev.robot.rentedCareMode === mode && (prev.robot.rentedCareDaysLeft ?? 0) > 0;
      const nextDaysLeft = isSameMode ? (prev.robot.rentedCareDaysLeft ?? 0) + days : days;
      const startsTomorrow = isSameMode ? Boolean(prev.robot.rentedCareStartsTomorrow) : true;

      const next: SaveData = {
        ...prev,
        inventory: nextInventory,
        robot: {
          ...prev.robot,
          rentedCareDaysLeft: nextDaysLeft,
          rentedCareMode: mode,
          rentedCareStartsTomorrow: startsTomorrow,
        },
      };
      gameRef.current = next;
      setGame(next);
      soundEngine.playHarvest();
      persistSave(next);
      showToast(
        startsTomorrow
          ? `Robot Tanah disewa ${mode === 'WATER' ? 'menyiram' : 'memanen'} ${nextDaysLeft} hari (-${cost} Kalabas) · Mulai besok jam 06:00 dari Lab!`
          : `Kontrak ${mode === 'WATER' ? 'menyiram' : 'memanen'} Robot diperpanjang jadi ${nextDaysLeft} hari (-${cost} Kalabas)!`
      );
      phaseRef.current = 'PLAYING';
      setPhase('PLAYING');
    },
    [persistSave, removeItemFromBag, showToast]
  );

  // Hire Robot Tanah to build new 10x8 farm area below lower bed (5 days, 900 Buah Kalabas)
  const handleHireRobotBuildFarm = useCallback(() => {
    const prev = gameRef.current;
    const kalabas = prev.inventory.find((s) => s.itemId === 'buah_kalabas')?.quantity ?? 0;
    if (prev.robot.expandedFarmBuilt || (prev.robot.buildFarmDaysLeft ?? 0) > 0) {
      soundEngine.playError();
      return;
    }
    if (!prev.robot.owned && !prev.robot.defeatedToday && (prev.robot.rentedCareDaysLeft ?? 0) <= 0) {
      soundEngine.playError();
      showToast('Kalahkan Robot Tanah di Lab PT TMD terlebih dahulu!');
      return;
    }
    if (kalabas < 900) {
      soundEngine.playError();
      showToast('Buah Kalabas tidak cukup (butuh 900 Buah Kalabas).');
      return;
    }
    const next: SaveData = {
      ...prev,
      inventory: removeItemFromBag(prev.inventory, 'buah_kalabas', 900),
      robot: {
        ...prev.robot,
        buildFarmDaysLeft: 5,
        buildFarmStartsTomorrow: true,
      },
    };
    gameRef.current = next;
    setGame(next);
    soundEngine.playHarvest();
    persistSave(next);
    showToast('Proyek lahan baru 10×8 dijadwalkan (5 hari) · Robot mulai besok jam 06:00 dari Lab!');
    phaseRef.current = 'PLAYING';
    setPhase('PLAYING');
  }, [persistSave, removeItemFromBag, showToast]);

  // Recruit Robot Mecha
  const handleRecruitRobot = useCallback(() => {
    const prev = gameRef.current;
    const lv = getPlayerLevel(prev.xp);
    const kalabas = prev.inventory.find((s) => s.itemId === 'buah_kalabas')?.quantity ?? 0;
    if (prev.robot.owned || lv < 7 || kalabas < 100 || prev.gold < 1_000_000) {
      soundEngine.playError();
      return;
    }
    const next: SaveData = {
      ...prev,
      ...spendGold(prev, 1_000_000),
      inventory: removeItemFromBag(prev.inventory, 'buah_kalabas', 100),
      upgrades: { ...prev.upgrades, peakGateOpened: true },
      robot: { ...prev.robot, owned: true, defeatedToday: false },
    };
    gameRef.current = next;
    setGame(next);
    soundEngine.playRobotDefeat();
    persistSave(next);
    showToast('Robot Mecha kini menjadi rekanmu!');
    phaseRef.current = 'PLAYING';
    setPhase('PLAYING');
  }, [persistSave, removeItemFromBag, showToast, spendGold]);

  // KBT1 / KBT2 Fast Travel (750 EG)
  const handleKbtTravel = useCallback(
    (targetScene: OutdoorSceneId) => {
      const cur = gameRef.current;
      if (targetScene === cur.scene) {
        setPhase('PLAYING');
        return;
      }
      if (cur.gold < KBT_TRAVEL_COST) {
        soundEngine.playError();
        showToast(`Saldo EG tidak cukup (butuh ${KBT_TRAVEL_COST} EG).`);
        return;
      }

      const targetStation = KBT_STATIONS[targetScene];
      keysRef.current.clear();
      facingDirRef.current = 'DOWN';
      changeScene(targetScene, targetStation.spawnX, targetStation.spawnY);
      soundEngine.playCoin();

      const spentCur = spendGold(cur, KBT_TRAVEL_COST);
      const nextSave: SaveData = {
        ...gameRef.current,
        ...spentCur,
      };
      gameRef.current = nextSave;
      setGame(nextSave);
      persistSave(nextSave);
      phaseRef.current = 'PLAYING';
      setPhase('PLAYING');
      showToast(
        `Tiba di ${targetStation.areaTitle} via ${targetStation.boothName} (-${KBT_TRAVEL_COST} EG)`
      );
    },
    [changeScene, persistSave, showToast, spendGold]
  );
  handleKbtTravelRef.current = handleKbtTravel;

  // Redeem Code
  const handleRedeemCode = useCallback(
    (rawCode: string): { ok: boolean; message: string } => {
      const parsed = validateRedeemCode(rawCode);
      if (!parsed.valid) {
        return { ok: false, message: 'Kode tidak valid. Periksa kembali penulisan kode.' };
      }
      if (parsed.alreadyUsed) {
        return { ok: false, message: 'Kode ini sudah pernah digunakan sebelumnya.' };
      }

      const prev = gameRef.current;
      let nextInventory = prev.inventory;
      let nextXpKalabasRemainder = prev.xpKalabasRemainder;
      let addedItemQty = 0;

      if (parsed.itemId && parsed.itemQuantity && parsed.itemQuantity > 0) {
        const bagRes = addItemToBag(prev.inventory, prev.bagLevel, parsed.itemId, parsed.itemQuantity);
        if (bagRes.added === 0) {
          soundEngine.playError();
          return { ok: false, message: 'Tas penuh! Kosongkan 1 slot Tas terlebih dahulu.' };
        }
        nextInventory = bagRes.nextInventory;
        addedItemQty = bagRes.added;
      }

      if (parsed.singleUse && parsed.normalized) {
        markCodeUsed(parsed.normalized);
      }

      let codeTargetXp = prev.xp;
      if (parsed.targetLevel) {
        codeTargetXp = Math.max(codeTargetXp, getLevelMinXp(parsed.targetLevel));
      } else if (parsed.levelDelta) {
        const curLv = getPlayerLevel(prev.xp);
        const targetLv = Math.min(MAX_PLAYER_LEVEL, curLv + parsed.levelDelta);
        codeTargetXp = Math.max(codeTargetXp, getLevelMinXp(targetLv));
      }

      const goldAdd = parsed.goldDelta ?? 0;
      const money = addMoneyAndXp(prev, goldAdd);
      let nextXp = Math.max(codeTargetXp, money.xp);

      if (parsed.itemId === 'buah_kalabas' && addedItemQty > 0) {
        const kalabasXp = addKalabasWithXp(nextXp, prev.xpKalabasRemainder, addedItemQty);
        nextXp = kalabasXp.xp;
        nextXpKalabasRemainder = kalabasXp.xpKalabasRemainder;
      }

      const next: SaveData = {
        ...prev,
        ...money,
        xp: nextXp,
        xpKalabasRemainder: nextXpKalabasRemainder,
        inventory: nextInventory,
      };
      gameRef.current = next;
      setGame(next);
      persistSave(next);
      soundEngine.playHarvest();

      if (parsed.itemId && addedItemQty > 0) {
        const itemName = ITEMS[parsed.itemId]?.name ?? parsed.itemId;
        return { ok: true, message: `Kode berhasil! +${addedItemQty} ${itemName} masuk ke Tas.` };
      }
      return { ok: true, message: 'Kode berhasil ditukarkan!' };
    },
    [addItemToBag, addKalabasWithXp, addMoneyAndXp, persistSave]
  );

  const handlePt3DonateGold = useCallback(
    (amount: number) => {
      if (amount <= 0) return;
      const prev = gameRef.current;
      if (prev.gold < amount) {
        soundEngine.playError();
        showToast('Saldo EG belum mencukupi untuk donasi tersebut.');
        return;
      }
      const prevPt3: Pt3FoundationState = prev.pt3Foundation ?? {
        totalDonatedGold: 0,
        totalDonatedItems: 0,
        contributions: [],
      };
      const dayKey = `Y${prev.year}-${prev.season}-${prev.dayInSeason}`;
      const canGainMood = prevPt3.lastHeartDayKey !== dayKey;
      const maxStat = getMaxPlayerStat(getPlayerLevel(prev.xp));
      const seasonLabel = SEASONS[prev.season]?.name ?? prev.season;
      const entry: Pt3ContributionEntry = {
        id: `pt3_eg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        contributorName: `${prev.playerName} (${prev.farmName})`,
        sector: 'Tani',
        detail: 'Sumbangan kas swadaya sukarela untuk petani, peternak, dan petambak',
        dateLabel: `Tahun ${prev.year} · ${seasonLabel} Hari ${prev.dayInSeason}`,
        goldAmount: amount,
        itemQty: 0,
        isPlayer: true,
      };
      const next: SaveData = {
        ...prev,
        ...spendGold(prev, amount),
        stats: canGainMood
          ? { ...prev.stats, mood: Math.min(maxStat, prev.stats.mood + 5) }
          : prev.stats,
        pt3Foundation: {
          totalDonatedGold: (prevPt3.totalDonatedGold ?? 0) + amount,
          totalDonatedItems: prevPt3.totalDonatedItems ?? 0,
          contributions: [entry, ...(prevPt3.contributions ?? [])].slice(0, 30),
          lastHeartDayKey: dayKey,
        },
      };
      gameRef.current = next;
      setGame(next);
      persistSave(next);
      soundEngine.playCoin();
      showToast(
        canGainMood
          ? `Terima kasih! Donasi ${amount.toLocaleString('id-ID')} EG masuk ke kas PT3 (+5 Mood).`
          : `Terima kasih! Donasi ${amount.toLocaleString('id-ID')} EG masuk ke kas PT3.`
      );
    },
    [persistSave, showToast, spendGold]
  );

  const handlePt3DonateItem = useCallback(
    (itemId: string, qty: number) => {
      const def = ITEMS[itemId];
      if (!def || qty <= 0) return;
      const prev = gameRef.current;
      const owned = prev.inventory.find((s) => s.itemId === itemId)?.quantity ?? 0;
      const donateQty = Math.min(owned, qty);
      if (donateQty <= 0) {
        soundEngine.playError();
        showToast('Item di tas tidak mencukupi.');
        return;
      }
      const prevPt3: Pt3FoundationState = prev.pt3Foundation ?? {
        totalDonatedGold: 0,
        totalDonatedItems: 0,
        contributions: [],
      };
      const dayKey = `Y${prev.year}-${prev.season}-${prev.dayInSeason}`;
      const canGainMood = prevPt3.lastHeartDayKey !== dayKey;
      const maxStat = getMaxPlayerStat(getPlayerLevel(prev.xp));
      const seasonLabel = SEASONS[prev.season]?.name ?? prev.season;
      const sector: Pt3ContributionEntry['sector'] = def.category === 'FISH' ? 'Tambak' : 'Tani';
      const entry: Pt3ContributionEntry = {
        id: `pt3_item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        contributorName: `${prev.playerName} (${prev.farmName})`,
        sector,
        detail: `Menyumbangkan ${donateQty}× ${def.name} ke lumbung swadaya PT3`,
        dateLabel: `Tahun ${prev.year} · ${seasonLabel} Hari ${prev.dayInSeason}`,
        goldAmount: 0,
        itemQty: donateQty,
        isPlayer: true,
      };
      const next: SaveData = {
        ...prev,
        inventory: removeItemFromBag(prev.inventory, itemId, donateQty),
        stats: canGainMood
          ? { ...prev.stats, mood: Math.min(maxStat, prev.stats.mood + 5) }
          : prev.stats,
        pt3Foundation: {
          totalDonatedGold: prevPt3.totalDonatedGold ?? 0,
          totalDonatedItems: (prevPt3.totalDonatedItems ?? 0) + donateQty,
          contributions: [entry, ...(prevPt3.contributions ?? [])].slice(0, 30),
          lastHeartDayKey: dayKey,
        },
      };
      gameRef.current = next;
      setGame(next);
      persistSave(next);
      soundEngine.playHarvest();
      showToast(
        canGainMood
          ? `Terima kasih! ${donateQty}× ${def.name} diterima PT3 (+5 Mood).`
          : `Terima kasih! ${donateQty}× ${def.name} diterima PT3.`
      );
    },
    [persistSave, removeItemFromBag, showToast]
  );

  const sendArcadeWsMessage = useCallback(
    (msg: ArcadeClientMessage) => {
      const existing = arcadeWsRef.current;
      if (existing && existing.readyState === WebSocket.OPEN) {
        existing.send(JSON.stringify(msg));
        return;
      }
      if (existing && existing.readyState === WebSocket.CONNECTING) {
        existing.addEventListener(
          'open',
          () => {
            if (existing.readyState === WebSocket.OPEN) {
              existing.send(JSON.stringify(msg));
            }
          },
          { once: true }
        );
        return;
      }

      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${wsProto}//${window.location.host}/ws/arcade`;
      const ws = new WebSocket(wsUrl);
      arcadeWsRef.current = ws;

      ws.onopen = () => {
        ws.send(JSON.stringify(msg));
      };

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(String(event.data)) as ArcadeServerMessage;
          if (parsed.type === 'lobby:status') {
            setArcadeLobbyStatus(parsed.payload);
            if (parsed.payload.queued) {
              setArcadeError(null);
            }
          } else if (parsed.type === 'match:found') {
            const snap = parsed.payload.snapshot;
            const myUid = auth.currentUser?.uid ?? '';
            const targetScene: SceneId = 'ARCADE_ARENA';
            const myFighter =
              snap.fighters.find((f) => f.uid === myUid) ?? snap.fighters[0];
            const spawnX = myFighter.x;
            const spawnY = myFighter.y;

            if (gameRef.current.scene !== 'ARCADE_ARENA') {
              arcadePreReturnPosRef.current = {
                x: gameRef.current.playerX,
                y: gameRef.current.playerY,
              };
            }
            arcadeLastProjIdsRef.current = new Set();
            arcadeLastSlashIdsRef.current = new Set();
            arcadeMoveTargetRef.current = null;
            keysRef.current.clear();
            arcadeMatchSnapshotRef.current = snap;
            setArcadeMatchSnapshot(snap);
            setArcadeResult(null);
            setArcadeError(null);
            setAutoPlay(false);
            pathRef.current = [];
            moveTargetRef.current = null;
            pendingGoalRef.current = null;
            pendingSceneRef.current = targetScene;
            forceGameRefSyncRef.current = true;
            const entered: SaveData = {
              ...gameRef.current,
              scene: targetScene,
              playerX: spawnX,
              playerY: spawnY,
            };
            gameRef.current = entered;
            setGame(entered);
            cameraRef.current = {
              x: spawnX * TILE_SIZE,
              y: spawnY * TILE_SIZE,
            };
            phaseRef.current = 'PLAYING';
            setPhase('PLAYING');
            soundEngine.playHarvest();
            showToast(
              `Lawan ditemukan! Taruhan ${parsed.payload.stakeTier.toLocaleString('id-ID')} EG.`
            );
          } else if (parsed.type === 'match:snapshot') {
            const snap = parsed.payload;
            arcadeMatchSnapshotRef.current = snap;
            setArcadeMatchSnapshot(snap);

            const nextProjIds = new Set<string>();
            for (const p of snap.projectiles) {
              nextProjIds.add(p.id);
              if (!arcadeLastProjIdsRef.current.has(p.id)) {
                if (p.kind === 'WATER') soundEngine.playWater();
                else soundEngine.playHarvest();
              }
            }
            arcadeLastProjIdsRef.current = nextProjIds;

            const nextSlashIds = new Set<string>();
            for (const sl of snap.slashes) {
              nextSlashIds.add(sl.id);
              if (!arcadeLastSlashIdsRef.current.has(sl.id)) {
                soundEngine.playSword();
              }
            }
            arcadeLastSlashIdsRef.current = nextSlashIds;
          } else if (parsed.type === 'match:finished') {
            const result = parsed.payload;
            arcadeMatchSnapshotRef.current = null;
            arcadeMoveTargetRef.current = null;
            setAutoPlay(false);
            setArcadeMatchSnapshot(null);
            setArcadeLobbyStatus((prev) =>
              prev ? { ...prev, queued: false, queuedTier: null } : prev
            );

            const myUid = auth.currentUser?.uid ?? '';
            const didWin = result.winnerUid === myUid;
            const goldDelta = didWin ? result.stakeTier : -result.stakeTier;
            const returnPos = arcadePreReturnPosRef.current ?? {
              x: ARCADE_BUILDING_LAYOUT.talkPos.x,
              y: ARCADE_BUILDING_LAYOUT.talkPos.y,
            };

            const nextGold = Math.max(0, Math.round(gameRef.current.gold + goldDelta));
            pendingSceneRef.current = 'AREA_1A';
            forceGameRefSyncRef.current = true;
            const settled: SaveData = {
              ...gameRef.current,
              gold: nextGold,
              scene: 'AREA_1A',
              playerX: returnPos.x,
              playerY: returnPos.y,
            };
            gameRef.current = settled;
            setGame(settled);
            cameraRef.current = {
              x: returnPos.x * TILE_SIZE,
              y: returnPos.y * TILE_SIZE,
            };
            persistSave(settled);

            if (didWin) soundEngine.playCoin();
            else soundEngine.playRobotDefeat();

            setArcadeResult(result);
            phaseRef.current = 'ARCADE_OPEN';
            setPhase('ARCADE_OPEN');

            if (myUid) {
              const lvl = getPlayerLevel(settled.xp);
              void syncArcadeProfileAfterMatch({
                userId: myUid,
                displayName: auth.currentUser?.displayName || settled.playerName,
                playerName: settled.playerName,
                farmName: settled.farmName,
                level: lvl,
                partnerId: arcadeMatchPartnerChoiceRef.current,
                won: didWin,
                goldDelta,
              })
                .then((updated) => setArcadeProfileStats(updated))
                .catch((err) => console.warn('Arcade profile sync error:', err));
              void recordArcadeMatchResult(myUid, result).catch((err) =>
                console.warn('Arcade match log error:', err)
              );
            }
          } else if (parsed.type === 'error') {
            setArcadeError(parsed.message);
            soundEngine.playError();
          }
        } catch (err) {
          console.warn('Arcade WS message parse error:', err);
        }
      };

      ws.onerror = () => {
        setArcadeError('Koneksi ke server Arena Arcade terganggu. Coba lagi.');
      };

      ws.onclose = () => {
        if (arcadeWsRef.current === ws) {
          arcadeWsRef.current = null;
        }
      };
    },
    [persistSave, showToast]
  );

  useEffect(() => {
    if (phase === 'ARCADE_OPEN') {
      setArcadeError(null);
      sendArcadeWsMessage({ type: 'lobby:watch' });
      if (user?.uid) {
        void fetchArcadeProfile(user.uid)
          .then((prof) => {
            if (prof) setArcadeProfileStats(prof);
          })
          .catch(() => {});
      }
    }
  }, [phase, sendArcadeWsMessage, user?.uid]);

  useEffect(() => {
    return () => {
      if (arcadeWsRef.current) {
        arcadeWsRef.current.close();
        arcadeWsRef.current = null;
      }
    };
  }, []);

  const handleArcadeJoinQueue = useCallback(() => {
    const activeUser = auth.currentUser ?? user;
    if (!activeUser) {
      setArcadeError('Silakan masuk dengan akun Google terlebih dahulu.');
      return;
    }
    const cur = gameRef.current;
    if (cur.gold < arcadeSelectedStake) {
      setArcadeError(
        `Saldo Kas Kebun (${cur.gold.toLocaleString('id-ID')} EG) belum cukup untuk taruhan ${arcadeSelectedStake.toLocaleString('id-ID')} EG.`
      );
      return;
    }
    arcadeMatchPartnerChoiceRef.current = arcadeSelectedPartner;
    setArcadeError(null);
    setArcadeResult(null);
    sendArcadeWsMessage({
      type: 'lobby:join',
      uid: activeUser.uid,
      displayName: activeUser.displayName || cur.playerName,
      playerName: cur.playerName,
      farmName: cur.farmName,
      photoURL: activeUser.photoURL || '',
      level: getPlayerLevel(cur.xp),
      speedStat: cur.stats.speed,
      gold: cur.gold,
      stakeTier: arcadeSelectedStake,
      partnerId: arcadeSelectedPartner,
      inventory: cur.inventory || [],
      gameMode: 'BATTLE_2V2',
    });
  }, [
    arcadeSelectedPartner,
    arcadeSelectedStake,
    sendArcadeWsMessage,
    user,
  ]);

  const handleArcadeCancelQueue = useCallback(() => {
    sendArcadeWsMessage({ type: 'lobby:leave' });
  }, [sendArcadeWsMessage]);

  const handleArcadeForfeit = useCallback(() => {
    const snap = arcadeMatchSnapshotRef.current;
    if (!snap) return;
    sendArcadeWsMessage({ type: 'arena:forfeit', matchId: snap.matchId });
  }, [sendArcadeWsMessage]);

  const handleArcadeUseItem = useCallback((itemId: string) => {
    const snap = arcadeMatchSnapshotRef.current;
    if (!snap || snap.status !== 'FIGHTING') return;
    sendArcadeWsMessage({ type: 'arena:item', matchId: snap.matchId, itemId });
  }, [sendArcadeWsMessage]);

  const handleArcadeSellHouse = useCallback(() => {
    const cur = gameRef.current;
    const expanded = Boolean(cur.robot.expandedFarmBuilt);
    const norm = getNormalizedSoldAssets(cur.soldAssets, expanded);
    if (norm.house) return;
    const nextSold = { ...norm, house: true };
    syncFarmAssets(expanded, nextSold);
    const updated: SaveData = {
      ...cur,
      gold: cur.gold + ARCADE_HOUSE_PRICE,
      soldAssets: nextSold,
      ...(cur.scene === 'HOUSE' ? { scene: 'FARM', playerX: 5.5, playerY: 6.45 } : {}),
    };
    gameRef.current = updated;
    setGame(updated);
    persistSave(updated);
    soundEngine.playCoin();
    showToast(`Rumah dijual seharga ${ARCADE_HOUSE_PRICE.toLocaleString('id-ID')} EG!`);
  }, [persistSave, showToast]);

  const handleArcadeBuyHouse = useCallback(() => {
    const cur = gameRef.current;
    const expanded = Boolean(cur.robot.expandedFarmBuilt);
    const norm = getNormalizedSoldAssets(cur.soldAssets, expanded);
    if (!norm.house) return;
    if (cur.gold < ARCADE_HOUSE_PRICE) {
      soundEngine.playError();
      showToast(`Kas Kebun belum cukup (${ARCADE_HOUSE_PRICE.toLocaleString('id-ID')} EG).`);
      return;
    }
    const nextSold = { ...norm, house: false };
    syncFarmAssets(expanded, nextSold);
    const updated: SaveData = {
      ...cur,
      gold: cur.gold - ARCADE_HOUSE_PRICE,
      soldAssets: nextSold,
    };
    gameRef.current = updated;
    setGame(updated);
    persistSave(updated);
    soundEngine.playCoin();
    showToast(`Rumah berhasil dibeli kembali seharga ${ARCADE_HOUSE_PRICE.toLocaleString('id-ID')} EG!`);
  }, [persistSave, showToast]);

  const handleArcadeSellFarmPlots = useCallback(
    (zoneKey: FarmZoneAssetKey, requestedCount: number) => {
      const cur = gameRef.current;
      const expanded = Boolean(cur.robot.expandedFarmBuilt);
      const zone = FARM_LAND_ZONES[zoneKey];
      if (zone.requiresRobotBuild && !expanded) {
        soundEngine.playError();
        showToast('Lahan Pertanian Selatan belum dibangun oleh Robot Mecha.');
        return;
      }
      const norm = getNormalizedSoldAssets(cur.soldAssets, expanded);
      const soldCountKey =
        zoneKey === 'north'
          ? 'northSoldCount'
          : zoneKey === 'central'
          ? 'centralSoldCount'
          : 'southSoldCount';
      const curSoldCount = norm[soldCountKey];
      const availablePlots = zone.totalPlots - curSoldCount;
      const sellCount = Math.max(0, Math.min(availablePlots, Math.floor(requestedCount)));
      if (sellCount <= 0) return;

      const nextSold = { ...norm, [soldCountKey]: curSoldCount + sellCount };
      syncFarmAssets(expanded, nextSold);

      // Remove plot/crop records on newly deactivated tiles
      const farmTiles = SCENE_MAPS.FARM.tiles;
      const nextPlots: SaveData['plots'] = {};
      for (const [k, plot] of Object.entries(cur.plots)) {
        if (plot.scene === 'FARM' && farmTiles[plot.ty]?.[plot.tx] !== 'FARM_ZONE') {
          continue;
        }
        nextPlots[k] = plot;
      }

      const revenue = sellCount * ARCADE_PLOT_PRICE;
      const updated: SaveData = {
        ...cur,
        gold: cur.gold + revenue,
        plots: nextPlots,
        soldAssets: nextSold,
      };
      gameRef.current = updated;
      setGame(updated);
      persistSave(updated);
      soundEngine.playCoin();
      showToast(`Menjual ${sellCount} petak ${zone.name} (+${revenue.toLocaleString('id-ID')} EG)!`);
    },
    [persistSave, showToast]
  );

  const handleArcadeBuyFarmPlots = useCallback(
    (zoneKey: FarmZoneAssetKey, requestedCount: number) => {
      const cur = gameRef.current;
      const expanded = Boolean(cur.robot.expandedFarmBuilt);
      const zone = FARM_LAND_ZONES[zoneKey];
      if (zone.requiresRobotBuild && !expanded) {
        soundEngine.playError();
        showToast('Lahan Pertanian Selatan belum dibangun oleh Robot Mecha.');
        return;
      }
      const norm = getNormalizedSoldAssets(cur.soldAssets, expanded);
      const soldCountKey =
        zoneKey === 'north'
          ? 'northSoldCount'
          : zoneKey === 'central'
          ? 'centralSoldCount'
          : 'southSoldCount';
      const curSoldCount = norm[soldCountKey];
      const buyCount = Math.max(0, Math.min(curSoldCount, Math.floor(requestedCount)));
      if (buyCount <= 0) return;

      const cost = buyCount * ARCADE_PLOT_PRICE;
      if (cur.gold < cost) {
        soundEngine.playError();
        showToast(`Kas Kebun belum cukup (${cost.toLocaleString('id-ID')} EG).`);
        return;
      }

      const nextSold = { ...norm, [soldCountKey]: curSoldCount - buyCount };
      syncFarmAssets(expanded, nextSold);

      const updated: SaveData = {
        ...cur,
        gold: cur.gold - cost,
        soldAssets: nextSold,
      };
      gameRef.current = updated;
      setGame(updated);
      persistSave(updated);
      soundEngine.playCoin();
      showToast(`Membeli kembali ${buyCount} petak ${zone.name} (-${cost.toLocaleString('id-ID')} EG)!`);
    },
    [persistSave, showToast]
  );

  const playerLevel = getPlayerLevel(game.xp);
  const maxWaterCharges = 20;
  const kalabasCount =
    game.inventory.find((s) => s.itemId === 'buah_kalabas')?.quantity ?? 0;

  return (
    <div className="relative w-full h-full overflow-hidden bg-stone-950 select-none">
      {/* Main 2.5D Game World Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        onPointerLeave={handleCanvasPointerUp}
        className="w-full h-full block cursor-crosshair touch-none"
      />

      {/* Arcade PvP Arena HUD */}
      {phase === 'PLAYING' && game.scene === 'ARCADE_ARENA' && arcadeMatchSnapshot && (
        <ArcadeArenaHud
          snapshot={arcadeMatchSnapshot}
          localUid={auth.currentUser?.uid ?? user?.uid ?? ''}
          selectedWeapon={arcadeSelectedWeapon}
          zoom={zoom}
          onSelectWeapon={(wId) => {
            arcadeSelectedWeaponRef.current = wId;
            setArcadeSelectedWeapon(wId);
          }}
          onTriggerAttack={() => {
            const snap = arcadeMatchSnapshotRef.current;
            const myUid = auth.currentUser?.uid ?? user?.uid ?? '';
            if (snap) {
              const myFighter =
                snap.fighters.find((f) => f.uid === myUid) ?? snap.fighters[0];
              const enemyFighter = snap.fighters.find((f) => f.uid !== myUid);
              const enemyPartner = snap.partners.find((p) => p.ownerUid !== myUid);
              if (myFighter && enemyFighter) {
                const distFighter = Math.hypot(
                  enemyFighter.x - myFighter.x,
                  enemyFighter.y - myFighter.y
                );
                const partnerAlive = enemyPartner && enemyPartner.hp > 0;
                const distPartner = partnerAlive
                  ? Math.hypot(enemyPartner.x - myFighter.x, enemyPartner.y - myFighter.y)
                  : Number.POSITIVE_INFINITY;
                const target =
                  partnerAlive && distPartner <= 3.6 && distPartner + 0.8 < distFighter
                    ? enemyPartner
                    : enemyFighter;
                arcadeAimRef.current = { x: target.x, y: target.y };
              }
            }
            if (arcadeSelectedWeaponRef.current === 'tool_scythe') {
              arcadeMoveTargetRef.current = null;
            }
            arcadeAttackQueuedRef.current = true;
          }}
          onForfeit={handleArcadeForfeit}
          onUseItem={handleArcadeUseItem}
          onChangeZoom={(nextZoom) => {
            const matched = ZOOM_PRESETS.find((z) => Math.abs(z - nextZoom) < 0.01) ?? 1;
            setZoom(matched);
          }}
        />
      )}

      {/* Active Gameplay HUD */}
      {phase === 'PLAYING' &&
        game.scene !== 'ARCADE_ARENA' && (
        <HUD
          playerName={game.playerName}
          farmName={game.farmName}
          gold={game.gold}
          xp={game.xp}
          bagLevel={game.bagLevel}
          year={game.year}
          season={game.season}
          dayInSeason={game.dayInSeason}
          timeMinutes={game.timeMinutes}
          weather={game.weather}
          rainfallMm={game.rainfallMm}
          stats={game.stats}
          wateringCanCharges={game.wateringCanCharges}
          maxWaterCharges={maxWaterCharges}
          inventory={game.inventory}
          selectedSlot={game.hotbarSelected}
          toastMessage={toastMessage}
          muted={muted}
          zoom={zoom}
          areaName={game.scene === 'FARM' ? `Area 0 · ${game.farmName}` : SCENE_MAPS[game.scene].name}
          timeSpeed={timeSpeed}
          autoPlay={autoPlay}
          hudHidden={hudHidden}
          onSelectSlot={(idx) => {
            gameRef.current = { ...gameRef.current, hotbarSelected: idx };
            setGame((prev) => ({ ...prev, hotbarSelected: idx }));
          }}
          onConsumeItem={handleConsumeBackpackItem}
          onOpenBackpack={() => setPhase('BACKPACK_OPEN')}
          onToggleMute={() => {
            const next = !muted;
            soundEngine.setMuted(next);
            setMuted(next);
          }}
          onPause={() => {
            refreshSaveSlots();
            setPhase('PAUSED');
          }}
          onChangeZoom={(nextZoom) => {
            const matched = ZOOM_PRESETS.find((z) => Math.abs(z - nextZoom) < 0.01) ?? 1;
            setZoom(matched);
          }}
          onChangeTimeSpeed={(spd) => {
            setTimeSpeed(spd);
            showToast(spd === 1 ? 'Kecepatan waktu normal (1×)' : `Waktu dipercepat ${spd}×`);
          }}
          onToggleAutoPlay={() => {
            setAutoPlay((prev) => {
              const next = !prev;
              const skipFarming = shouldBotSkipFarming(gameRef.current);
              botTargetSceneRef.current = null;
              botForestFishTripRef.current = 0;
              botForageFruitTripRef.current = 0;
              botForageItemTripRef.current = 0;
              botForageKalabasTripRef.current = 0;
              botForagePassDoneRef.current = false;
              botDailyStageRef.current = skipFarming ? 'FORAGE_FRUITS' : 'PREP_TRADE';
              botFishAreaDoneRef.current = { AREA_1A: false, AREA_1D: false, FOREST: false };
              botReturnStageAfterSellRef.current = null;
              botSkipTargetsRef.current.clear();
              botStuckStreakRef.current = 0;
              botLastCheckPosRef.current = {
                x: gameRef.current.playerX,
                y: gameRef.current.playerY,
                scene: gameRef.current.scene,
                elapsed: 0,
              };
              if (!next) {
                pathRef.current = [];
                moveTargetRef.current = null;
                pendingGoalRef.current = null;
              } else {
                botDecisionCooldownRef.current = 0;
              }
              showToast(
                next
                  ? skipFarming
                    ? 'Play Otomatis aktif: Melewati kebun, fokus foraging & jual ke Vidia!'
                    : 'Play Otomatis (Bot AI) diaktifkan!'
                  : 'Play Otomatis dimatikan.'
              );
              return next;
            });
          }}
          onOpenMap={() => setPhase('MAP_OPEN')}
          onToggleHudHidden={() => setHudHidden((prev) => !prev)}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
        />
      )}

      {/* Intro & Title Sequence */}
      {phase === 'DEV_SPLASH' && (
        <DevIntroSplash onFinish={() => setPhase('INTRO_VIDEO')} />
      )}
      {phase === 'INTRO_VIDEO' && (
        <IntroCutscene
          volume={volume}
          muted={muted}
          onFinish={() => setPhase('TITLE_MENU')}
        />
      )}
      {phase === 'TITLE_MENU' && (
        <TitleScreen
          slots={saveSlots}
          activeSlot={activeSlot}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onSelectContinue={handleSelectContinueSlot}
          onSelectNewGame={handleSelectNewGameSlot}
          onDeleteSlot={handleDeleteSaveSlot}
          onExportSlot={handleExportSaveSlot}
          onImportSlot={handleImportSaveSlot}
        />
      )}

      {/* Modals */}
      {phase === 'PAUSED' && (
        <PauseModal
          playerName={game.playerName}
          farmName={game.farmName}
          muted={muted}
          volume={volume}
          musicVolume={musicVolume}
          musicTrack={musicTrack}
          activeSlot={activeSlot}
          saveSlots={saveSlots}
          onChangeVolume={(v) => {
            soundEngine.setVolume(v);
            setVolume(v);
            setMuted(soundEngine.isMuted());
          }}
          onChangeMusicVolume={(v) => {
            soundEngine.setMusicVolume(v);
            setMusicVolume(v);
          }}
          onChangeMusicTrack={(trackId) => {
            soundEngine.setMusicTrack(trackId);
            setMusicTrack(trackId);
          }}
          onToggleMute={() => {
            const next = !muted;
            soundEngine.setMuted(next);
            setMuted(next);
          }}
          onRedeemCode={handleRedeemCode}
          onResume={() => setPhase('PLAYING')}
          onSaveToSlot={handleSaveToSlot}
          onLoadSlot={handleSelectContinueSlot}
          onLoadCloudSlot={handleLoadCloudSlot}
          onDeleteSlot={handleDeleteSaveSlot}
          onExportSlot={handleExportSaveSlot}
          onImportSlot={handleImportSaveSlot}
          onOpenEncyclopedia={() => {
            setEncyclopediaInitialId('player');
            setPhase('ENCYCLOPEDIA_OPEN');
          }}
          onExitToTitle={() => {
            persistSave(gameRef.current);
            refreshSaveSlots();
            setAutoPlay(false);
            setPhase('TITLE_MENU');
          }}
        />
      )}

      {phase === 'ENCYCLOPEDIA_OPEN' && (
        <EncyclopediaScene
          playerName={game.playerName}
          farmName={game.farmName}
          xp={game.xp}
          gold={game.gold}
          robotOwned={game.robot.owned}
          robotRentedCareDaysLeft={game.robot.rentedCareDaysLeft}
          robotRentedCareMode={game.robot.rentedCareMode}
          robotBuildFarmDaysLeft={game.robot.buildFarmDaysLeft}
          expandedFarmBuilt={game.robot.expandedFarmBuilt}
          soldAssets={game.soldAssets}
          initialSelectedId={encyclopediaInitialId}
          npcRelationships={game.npcRelationships}
          onBackToPause={() => setPhase('PAUSED')}
          onResumeGame={() => setPhase('PLAYING')}
        />
      )}

      {phase === 'PC_OPEN' && (
        <PCModal
          gold={game.gold}
          season={game.season}
          dayInSeason={game.dayInSeason}
          weather={game.weather}
          tomorrowWeather={game.tomorrowWeather}
          rainfallMm={game.rainfallMm}
          inventory={game.inventory}
          dailyOrder={game.dailyOrder}
          onBuyItem={handleBuyItem}
          onSellItem={handleSellItem}
          onDeliverOrder={handleDeliverOrder}
          onClose={() => setPhase('PLAYING')}
        />
      )}

      {phase === 'BACKPACK_OPEN' && (
        <BackpackModal
          inventory={game.inventory}
          xp={game.xp}
          speedStat={game.stats.speed}
          xpMoneyRemainder={game.xpMoneyRemainder}
          xpKalabasRemainder={game.xpKalabasRemainder}
          bagLevel={game.bagLevel}
          selectedHotbarSlot={game.hotbarSelected}
          onSelectHotbarSlot={(idx) => {
            gameRef.current = { ...gameRef.current, hotbarSelected: idx };
            setGame((prev) => ({ ...prev, hotbarSelected: idx }));
          }}
          onSwapSlots={handleSwapSlots}
          onConsumeItem={handleConsumeBackpackItem}
          onUpgradeBag={handleUpgradeBag}
          onClose={() => setPhase('PLAYING')}
        />
      )}

      {phase === 'CABINET_OPEN' && (
        <CabinetModal
          cabinetSlots={game.cabinetSlots ?? []}
          inventory={game.inventory}
          onStoreItem={handleStoreCabinet}
          onWithdrawItem={handleWithdrawCabinet}
          onSwapCabinetSlots={handleSwapCabinetSlots}
          onClose={() => setPhase('PLAYING')}
        />
      )}

      {phase === 'FRIDGE_OPEN' && (
        <FridgeModal
          fridgeSlots={game.fridgeSlots ?? []}
          inventory={game.inventory}
          stats={game.stats}
          maxStat={getMaxPlayerStat(playerLevel)}
          onStoreItem={handleStoreFridge}
          onWithdrawItem={handleWithdrawFridge}
          onEatFromFridge={handleEatFromFridge}
          onSwapFridgeSlots={handleSwapFridgeSlots}
          onClose={() => setPhase('PLAYING')}
        />
      )}

      {phase === 'SLEEP_CONFIRM' && (
        <SleepConfirmModal
          timeMinutes={game.timeMinutes}
          onConfirmSleep={() => advanceToNextDay(false)}
          onCancel={() => setPhase('PLAYING')}
        />
      )}

      {phase === 'ROBOT_RECRUIT' && (
        <RobotRecruitModal
          playerName={game.playerName}
          farmName={game.farmName}
          playerLevel={playerLevel}
          kalabasCount={kalabasCount}
          gold={game.gold}
          robotOwned={game.robot.owned}
          rentedCareDaysLeft={game.robot.rentedCareDaysLeft ?? 0}
          rentedCareMode={game.robot.rentedCareMode ?? null}
          rentedCareStartsTomorrow={Boolean(game.robot.rentedCareStartsTomorrow)}
          buildFarmDaysLeft={game.robot.buildFarmDaysLeft ?? 0}
          buildFarmStartsTomorrow={Boolean(game.robot.buildFarmStartsTomorrow)}
          expandedFarmBuilt={Boolean(game.robot.expandedFarmBuilt)}
          onHireCare={handleHireRobotCare}
          onHireBuildFarm={handleHireRobotBuildFarm}
          onRecruit={handleRecruitRobot}
          onClose={() => setPhase('PLAYING')}
        />
      )}

      {phase === 'MAP_OPEN' && (
        <WorldMapModal
          currentScene={game.scene}
          playerName={game.playerName}
          farmName={game.farmName}
          onClose={() => setPhase('PLAYING')}
        />
      )}

      {phase === 'KBT_OPEN' && (
        <KbtTravelModal
          currentScene={game.scene}
          gold={game.gold}
          onSelectDestination={handleKbtTravel}
          onClose={() => setPhase('PLAYING')}
        />
      )}

      {phase === 'VENDING_OPEN' && (
        <VendingModal
          gold={game.gold}
          stats={game.stats}
          maxStat={getMaxPlayerStat(playerLevel)}
          onBuyItem={handleBuyVendingItem}
          onClose={() => setPhase('PLAYING')}
        />
      )}

      {phase === 'NPC_TALK' && activeNpcTalk && (() => {
        const liveCtx = getLiveNpcTalkContext(activeNpcTalk);
        const primaryKey = getPrimaryRelationKeyForTalkId(activeNpcTalk);
        const dayKey = formatRelationDayKey(game.year, game.season, game.dayInSeason);
        const relationXp = game.npcRelationXp?.[primaryKey] ?? 0;
        const dailyChatClaimed = game.npcLastChatDay?.[primaryKey] === dayKey;
        const dailyTopicClaimed = game.npcLastTopicDay?.[primaryKey] === dayKey;
        const targetServicePhase = NPC_DIALOGUE_PROFILES[activeNpcTalk].servicePhase;
        return (
          <NpcConversationScene
            talkId={activeNpcTalk}
            playerName={game.playerName}
            farmName={game.farmName}
            locationLabel={liveCtx.locationLabel}
            liveGreeting={liveCtx.liveGreeting}
            relationXp={relationXp}
            dailyChatClaimed={dailyChatClaimed}
            dailyTopicClaimed={dailyTopicClaimed}
            onSelectTopic={(topic: ConversationTopicKey) => {
              if (topic === 'DAILY_STORY' || topic === 'PRIVATE_TALK') {
                awardNpcRelationXp(activeNpcTalk, RELATION_DAILY_TOPIC_XP, 'TOPIC');
              }
            }}
            onOpenService={() => {
              setActiveNpcTalk(null);
              setPhase(targetServicePhase);
            }}
            onClose={() => {
              setActiveNpcTalk(null);
              setPhase('PLAYING');
            }}
          />
        );
      })()}

      {phase === 'VIDIA_OPEN' && (
        (() => {
          const vidiaInfo = getVidiaPhaseInfo(
            game.year,
            game.season,
            game.timeMinutes,
            game.playerName,
            game.farmName
          );
          return (
            <VidiaModal
              playerName={game.playerName}
              farmName={game.farmName}
              gold={game.gold}
              inventory={game.inventory}
              locationLabel={vidiaInfo.locationLabel}
              greeting={vidiaInfo.greeting}
              relationshipLevel={game.npcRelationships?.['vidia'] ?? 1}
              onSellItem={handleSellToVidia}
              onSellAllSafe={handleSellAllToVidia}
              onClose={() => setPhase('PLAYING')}
            />
          );
        })()
      )}

      {phase === 'NIDYA_OPEN' && (
        (() => {
          const nidyaInfo = getNidyaPhaseInfo(
            game.year,
            game.season,
            game.timeMinutes,
            game.playerName,
            game.farmName
          );
          return (
            <NidyaModal
              playerName={game.playerName}
              locationLabel={nidyaInfo.locationLabel}
              greeting={nidyaInfo.greeting}
              relationshipLevel={game.npcRelationships?.['nidya'] ?? 1}
              onClose={() => setPhase('PLAYING')}
            />
          );
        })()
      )}

      {phase === 'BU_NURWATI_OPEN' && (
        (() => {
          const bn = buNurwatiRuntimeRef.current;
          const info = getBuNurwatiDialogueInfo(
            game.playerName,
            game.timeMinutes,
            bn.phase,
            bn.scene
          );
          return (
            <BuNurwatiModal
              playerName={game.playerName}
              locationLabel={info.locationLabel}
              statusHeadline={info.statusHeadline}
              greeting={info.greeting}
              relationshipLevel={game.npcRelationships?.['bu_nurwati'] ?? 1}
              onOpenEncyclopedia={() => {
                setEncyclopediaInitialId('bu_nurwati');
                setPhase('ENCYCLOPEDIA_OPEN');
              }}
              onClose={() => setPhase('PLAYING')}
            />
          );
        })()
      )}

      {phase === 'JONI_OPEN' && (
        <JoniModal
          playerName={game.playerName}
          farmName={game.farmName}
          locationLabel="Area 1B · Sisi Timur Jalan Pra-Tikungan"
          relationshipLevel={game.npcRelationships?.['joni'] ?? 1}
          buNurwatiRelationshipLevel={game.npcRelationships?.['bu_nurwati'] ?? 1}
          onOpenEncyclopedia={() => {
            setEncyclopediaInitialId('joni');
            setPhase('ENCYCLOPEDIA_OPEN');
          }}
          onClose={() => setPhase('PLAYING')}
        />
      )}

      {phase === 'PAK_WANDI_OPEN' && (
        (() => {
          const pwInfo = getPakWandiDialogueInfo(
            game.playerName,
            game.farmName,
            game.timeMinutes,
            game.season,
            game.dayInSeason
          );
          return (
            <PakWandiModal
              playerName={game.playerName}
              farmName={game.farmName}
              locationLabel={pwInfo.locationLabel}
              relationshipLevel={game.npcRelationships?.['pak_wandi'] ?? 1}
              year={game.year}
              season={game.season}
              dayInSeason={game.dayInSeason}
              gold={game.gold}
              dailyPurchases={game.pakWandiShopPurchases ?? {}}
              onBuyHarvest={handleBuyPakWandiHarvest}
              onOpenEncyclopedia={(targetId = 'pak_wandi') => {
                setEncyclopediaInitialId(targetId);
                setPhase('ENCYCLOPEDIA_OPEN');
              }}
              onClose={() => setPhase('PLAYING')}
            />
          );
        })()
      )}

      {phase === 'MAHARANI_OPEN' && (
        (() => {
          const mr = maharaniRuntimeRef.current;
          const mrInfo = getMaharaniScheduleInfo(
            game.playerName,
            game.farmName,
            game.dayInSeason,
            game.timeMinutes,
            mr.phase,
            mr.scene
          );
          return (
            <MaharaniModal
              playerName={game.playerName}
              farmName={game.farmName}
              locationLabel={mrInfo.locationLabel}
              statusHeadline={mrInfo.statusHeadline}
              researchNote={mrInfo.researchNote}
              scheduleSummary={mrInfo.scheduleSummary}
              greeting={mrInfo.greeting}
              excursionToday={isMaharaniForestExcursionDay(game.dayInSeason)}
              relationshipLevel={game.npcRelationships?.['maharani_cs'] ?? 1}
              onOpenEncyclopedia={() => {
                setEncyclopediaInitialId('maharani_cs');
                setPhase('ENCYCLOPEDIA_OPEN');
              }}
              onClose={() => setPhase('PLAYING')}
            />
          );
        })()
      )}

      {phase === 'RIANA_OPEN' && (
        (() => {
          const rr = rianaRuntimeRef.current;
          const rrInfo = getRianaScheduleInfo(
            game.playerName,
            game.farmName,
            game.dayInSeason,
            game.timeMinutes,
            rr.phase,
            rr.scene
          );
          return (
            <RianaModal
              playerName={game.playerName}
              farmName={game.farmName}
              locationLabel={rrInfo.locationLabel}
              statusHeadline={rrInfo.statusHeadline}
              securityNote={rrInfo.securityNote}
              scheduleSummary={rrInfo.scheduleSummary}
              greeting={rrInfo.greeting}
              excursionToday={isMaharaniForestExcursionDay(game.dayInSeason)}
              relationshipLevel={game.npcRelationships?.['riana_gm'] ?? 1}
              onOpenEncyclopedia={() => {
                setEncyclopediaInitialId('riana_gm');
                setPhase('ENCYCLOPEDIA_OPEN');
              }}
              onClose={() => setPhase('PLAYING')}
            />
          );
        })()
      )}

      {phase === 'SENO_OPEN' && (
        (() => {
          const senoInfo = getSenoDialogueInfo(
            game.playerName,
            game.farmName,
            game.timeMinutes
          );
          return (
            <SenoModal
              playerName={game.playerName}
              farmName={game.farmName}
              locationLabel={senoInfo.locationLabel}
              greeting={senoInfo.greeting}
              relationshipLevel={game.npcRelationships?.['pak_seno'] ?? 1}
              onClose={() => setPhase('PLAYING')}
            />
          );
        })()
      )}

      {phase === 'WAHYU_OPEN' && (
        (() => {
          const wahyuInfo = getWahyuScheduleInfo(
            game.year,
            game.season,
            game.dayInSeason,
            game.timeMinutes,
            wahyuRuntimeRef.current.visible ? wahyuRuntimeRef.current.scene : undefined,
            game.playerName,
            game.farmName
          );
          return (
            <WahyuModal
              playerName={game.playerName}
              farmName={game.farmName}
              locationLabel={wahyuInfo.locationLabel}
              scheduleSummary={wahyuInfo.scheduleSummary}
              greeting={wahyuInfo.greeting}
              relationshipLevel={game.npcRelationships?.['pak_wahyu'] ?? 1}
              onClose={() => setPhase('PLAYING')}
            />
          );
        })()
      )}

      {phase === 'BANG_DWI_OPEN' && (
        (() => {
          const bangDwiInfo = getBangDwiScheduleInfo(
            game.timeMinutes,
            bangDwiRuntimeRef.current.visible ? bangDwiRuntimeRef.current.scene : undefined,
            game.playerName,
            game.farmName
          );
          return (
            <BangDwiModal
              playerName={game.playerName}
              farmName={game.farmName}
              locationLabel={bangDwiInfo.locationLabel}
              scheduleSummary={bangDwiInfo.scheduleSummary}
              securityReport={bangDwiInfo.securityReport}
              greeting={bangDwiInfo.greeting}
              activeOnPatrol={bangDwiInfo.activeOnPatrol}
              relationshipLevel={game.npcRelationships?.['bang_dwi'] ?? 1}
              onClose={() => setPhase('PLAYING')}
            />
          );
        })()
      )}

      {phase === 'TETEH_TINA_OPEN' && (
        (() => {
          const tetehInfo = getTetehTinaScheduleInfo(
            game.timeMinutes,
            tetehTinaRuntimeRef.current,
            game.playerName,
            game.farmName
          );
          return (
            <TetehTinaModal
              playerName={game.playerName}
              farmName={game.farmName}
              locationLabel={tetehInfo.locationLabel}
              surveyNote={tetehInfo.surveyNote}
              familyStory={tetehInfo.familyStory}
              scheduleSummary={tetehInfo.scheduleSummary}
              greeting={tetehInfo.greeting}
              activeOnSurvey={tetehInfo.activeOnSurvey}
              relationshipLevel={game.npcRelationships?.['teteh_tina'] ?? 1}
              onClose={() => setPhase('PLAYING')}
            />
          );
        })()
      )}

      {phase === 'HARTO_RINI_OPEN' && (
        (() => {
          const hartoRiniInfo = getHartoRiniScheduleInfo(
            game.timeMinutes,
            hartoRiniRuntimeRef.current,
            game.playerName,
            game.farmName
          );
          return (
            <HartoRiniModal
              playerName={game.playerName}
              farmName={game.farmName}
              locationLabel={hartoRiniInfo.locationLabel}
              villageReport={hartoRiniInfo.villageReport}
              vidiaStory={hartoRiniInfo.vidiaStory}
              scheduleSummary={hartoRiniInfo.scheduleSummary}
              greeting={hartoRiniInfo.greeting}
              activeOnPatrol={hartoRiniInfo.activeOnPatrol}
              relationshipLevel={game.npcRelationships?.['pak_harto'] ?? 1}
              onClose={() => setPhase('PLAYING')}
            />
          );
        })()
      )}

      {phase === 'PT3_OPEN' && (
        <Pt3Modal
          playerName={game.playerName}
          farmName={game.farmName}
          gold={game.gold}
          inventory={game.inventory}
          pt3Foundation={
            game.pt3Foundation ?? {
              totalDonatedGold: 0,
              totalDonatedItems: 0,
              contributions: [],
            }
          }
          onDonateGold={handlePt3DonateGold}
          onDonateItem={handlePt3DonateItem}
          onClose={() => setPhase('PLAYING')}
        />
      )}

      {phase === 'ARCADE_OPEN' && (
        <ArcadeModal
          isOpen
          user={user}
          playerName={game.playerName}
          farmName={game.farmName}
          level={playerLevel}
          gold={game.gold}
          expandedFarmBuilt={Boolean(game.robot.expandedFarmBuilt)}
          selectedStake={arcadeSelectedStake}
          onSelectStake={setArcadeSelectedStake}
          selectedPartner={arcadeSelectedPartner}
          onSelectPartner={setArcadeSelectedPartner}
          lobbyStatus={arcadeLobbyStatus}
          profileStats={arcadeProfileStats}
          errorMessage={arcadeError}
          matchResult={arcadeResult}
          soldAssets={game.soldAssets}
          onSellHouse={handleArcadeSellHouse}
          onBuyHouse={handleArcadeBuyHouse}
          onSellFarmPlots={handleArcadeSellFarmPlots}
          onBuyFarmPlots={handleArcadeBuyFarmPlots}
          onLoginGoogle={login}
          onJoinQueue={handleArcadeJoinQueue}
          onCancelQueue={handleArcadeCancelQueue}
          onRematch={() => {
            setArcadeResult(null);
            sendArcadeWsMessage({ type: 'lobby:watch' });
          }}
          onCloseResultAndExit={() => {
            setArcadeResult(null);
            setPhase('PLAYING');
          }}
          onClose={() => {
            if (arcadeLobbyStatus?.queued) {
              handleArcadeCancelQueue();
            }
            setArcadeResult(null);
            setPhase('PLAYING');
          }}
        />
      )}

      {phase === 'DAY_SUMMARY' && daySummary && (
        <DaySummaryModal
          summary={daySummary}
          onNextDay={() => {
            setPhase('MORNING_TRANSITION');
          }}
        />
      )}

      {phase === 'MORNING_TRANSITION' && daySummary && (
        <MorningTransition
          day={daySummary.nextDay}
          season={daySummary.nextSeason}
          weather={daySummary.weatherNext}
          rainfallMm={daySummary.rainfallMm}
          onFinish={() => {
            sleepTriggeredRef.current = false;
            setDaySummary(null);
            phaseRef.current = 'PLAYING';
            setPhase('PLAYING');
          }}
        />
      )}

      {/* Global Toast for Title/Pause screens */}
      {phase !== 'PLAYING' && toastMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 py-2 rounded-xl bg-stone-950/95 border border-amber-500/40 text-amber-100 text-xs sm:text-sm font-medium shadow-xl">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
