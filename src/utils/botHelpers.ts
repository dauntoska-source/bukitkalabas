import {
  CROPS,
  getBagCapacity,
  getOnlineBuyPrice,
  ITEMS,
  WEATHER_LABELS,
} from '../data/cropsAndItems';
import { KBT_TRAVEL_COST } from '../data/kbtStations';
import { getNormalizedSoldAssets, SCENE_MAPS } from '../engine/maps';
import type { InventorySlot, SaveData, SceneId, WorldObject } from '../types/game';

export type BotDailyStage =
  | 'PREP_TRADE'
  | 'FARMING'
  | 'SELLING'
  | 'FORAGE_FRUITS'
  | 'FORAGE_ITEMS'
  | 'FORAGE_KALABAS'
  | 'FISHING'
  | 'SELL_FORAGE'
  | 'DONE_TODAY';

export const BOT_FRUIT_SCENES: SceneId[] = ['FOREST', 'ORCHARD'];
export const BOT_ITEM_FORAGE_SCENES: SceneId[] = [
  'FOREST',
  'ORCHARD',
  'AREA_1D',
  'AREA_3A',
  'AREA_3A_WEST',
];
export const BOT_KALABAS_SCENES: SceneId[] = ['AREA_1D', 'ORCHARD', 'LAB'];
export const BOT_FISH_SCENES: Array<'AREA_1A' | 'AREA_1D' | 'FOREST'> = [
  'AREA_1A',
  'AREA_1D',
  'FOREST',
];

export function isBotFruitTreeObject(o: WorldObject): boolean {
  return o.kind === 'FRUIT_TREE' && Boolean(o.harvestReady) && o.itemId !== 'buah_kalabas';
}

export function isBotOtherItemForageObject(o: WorldObject): boolean {
  return (
    (o.kind === 'FORAGE' && Boolean(o.itemId) && o.itemId !== 'buah_kalabas') ||
    o.kind === 'TWIG'
  );
}

export function isBotKalabasObject(o: WorldObject): boolean {
  return (
    (o.kind === 'FRUIT_TREE' && o.itemId === 'buah_kalabas' && Boolean(o.harvestReady)) ||
    (o.kind === 'FORAGE' && o.itemId === 'buah_kalabas')
  );
}

export function getBotForagePriorityTier(o: WorldObject): number {
  if (o.kind === 'FRUIT_TREE') return 0;
  if (o.kind === 'FORAGE' && o.itemId !== 'batu_alam') return 0;
  return 1; // TWIG & batu_alam
}

export function canBotCarryWorldObject(
  inventory: InventorySlot[],
  bagLevel: number,
  o: WorldObject
): boolean {
  if (o.kind === 'WEED') return true;
  const itemId = o.kind === 'TWIG' ? 'kayu_hutan' : o.itemId ?? '';
  if (!itemId) return false;
  if (inventory.some((s) => s.itemId === itemId)) return true;
  const cap = getBagCapacity(bagLevel);
  if (itemId === 'batu_alam' || itemId === 'kayu_hutan') {
    return inventory.length < cap - 1;
  }
  return inventory.length < cap;
}

export function isBotSellableSlot(slot: InventorySlot): boolean {
  const def = ITEMS[slot.itemId];
  return Boolean(
    slot.quantity > 0 &&
      slot.itemId !== 'batu_alam' &&
      def &&
      (def.sellPrice ?? 0) > 0 &&
      (def.category === 'CROP' ||
        def.category === 'FORAGE' ||
        def.category === 'FISH' ||
        def.category === 'RESOURCE')
  );
}

export function shouldBotSkipFarming(cur: SaveData): boolean {
  if (cur.soldAssets?.house) return true;
  const expanded = Boolean(cur.robot?.expandedFarmBuilt);
  const norm = getNormalizedSoldAssets(cur.soldAssets, expanded);
  const activePlots =
    (40 - norm.northSoldCount) +
    (60 - norm.centralSoldCount) +
    (expanded ? 80 - norm.southSoldCount : 0);
  return activePlots <= 0;
}

export function countBotSeasonalSeeds(cur: SaveData): number {
  return cur.inventory.reduce((sum, s) => {
    const d = ITEMS[s.itemId];
    if (d?.category === 'SEED' && d.cropId && CROPS[d.cropId]?.season === cur.season) {
      return sum + s.quantity;
    }
    return sum;
  }, 0);
}

export function hasBotFarmWork(
  cur: SaveData,
  isSkipped: (key: string) => boolean
): boolean {
  if (shouldBotSkipFarming(cur)) {
    return false;
  }

  const bagCap = getBagCapacity(cur.bagLevel);
  const bagFull = cur.inventory.length >= bagCap;
  const canCarry = (itemId?: string) =>
    !bagFull || (itemId ? cur.inventory.some((s) => s.itemId === itemId) : false);
  const hasSellables = cur.inventory.some(isBotSellableSlot);
  const farmPlots = Object.values(cur.plots).filter((p) => p.scene === 'FARM');

  if (
    farmPlots.some(
      (p) =>
        p.readyToHarvest &&
        p.cropId &&
        CROPS[p.cropId] &&
        !isSkipped(`plot:${p.tx}:${p.ty}`) &&
        (canCarry(CROPS[p.cropId]?.harvestId) || (hasSellables && !isSkipped('pc:trade')))
    )
  ) {
    return true;
  }
  if (farmPlots.some((p) => p.wilted && !isSkipped(`plot:${p.tx}:${p.ty}`))) {
    return true;
  }
  if (
    cur.worldObjects.some(
      (o) =>
        o.scene === 'FARM' &&
        (o.kind === 'FORAGE' || o.kind === 'WEED' || o.kind === 'TWIG') &&
        !isSkipped(`obj:${o.id}`) &&
        (o.kind === 'WEED' || canCarry(o.kind === 'TWIG' ? 'kayu_hutan' : o.itemId))
    )
  ) {
    return true;
  }

  const farmTiles = SCENE_MAPS.FARM.tiles;
  const hasHoe = cur.inventory.some((s) => ITEMS[s.itemId]?.toolKind === 'HOE');
  let unplantedFarmSlotCount = 0;
  let hasTillCandidate = false;
  for (let ty = 8; ty <= 32; ty++) {
    for (let tx = 3; tx <= 12; tx++) {
      if (farmTiles[ty]?.[tx] !== 'FARM_ZONE') continue;
      const plot = cur.plots[`FARM:${tx}:${ty}`];
      if (!plot?.tilled && !isSkipped(`till:${tx}:${ty}`)) {
        const anyObj = cur.worldObjects.some((o) => o.scene === 'FARM' && o.tx === tx && o.ty === ty);
        if (!anyObj) hasTillCandidate = true;
      }
      if (plot?.cropId && !plot.wilted) continue;
      const blocked = cur.worldObjects.some(
        (o) =>
          o.scene === 'FARM' &&
          o.tx === tx &&
          o.ty === ty &&
          (o.kind === 'TREE' || o.kind === 'FRUIT_TREE' || o.kind === 'ROCK')
      );
      if (!blocked) unplantedFarmSlotCount += 1;
    }
  }

  const totalSeasonalSeeds = countBotSeasonalSeeds(cur);
  const emptyTilledCount = farmPlots.filter(
    (p) => p.tilled && !p.cropId && !p.wilted && !isSkipped(`plant:${p.tx}:${p.ty}`)
  ).length;

  if (hasHoe && hasTillCandidate && totalSeasonalSeeds > emptyTilledCount) {
    return true;
  }

  const needsSeedPurchase =
    totalSeasonalSeeds < unplantedFarmSlotCount &&
    Object.values(CROPS).some(
      (c) =>
        c.season === cur.season &&
        cur.gold >= getOnlineBuyPrice(c.seedPrice) &&
        canCarry(c.seedId)
    ) &&
    !isSkipped('pc:trade');

  if (emptyTilledCount > 0 && (totalSeasonalSeeds > 0 || needsSeedPurchase)) {
    return true;
  }

  const hasCan = cur.inventory.some((s) => ITEMS[s.itemId]?.toolKind === 'WATERING_CAN');
  if (
    hasCan &&
    !WEATHER_LABELS[cur.weather].watersCrops &&
    farmPlots.some(
      (p) =>
        p.tilled &&
        !p.watered &&
        Boolean(p.cropId) &&
        !p.wilted &&
        !isSkipped(`water:${p.tx}:${p.ty}`)
    )
  ) {
    return true;
  }

  return false;
}

export function getBotReturnHomeCutoffMinutes(cur: SaveData): number {
  return cur.gold < KBT_TRAVEL_COST && cur.scene !== 'HOUSE' && cur.scene !== 'FARM' ? 1290 : 1320;
}

export interface ResumeWorkOptions {
  includeForaging?: boolean;
  fruitCapReached?: boolean;
  itemCapReached?: boolean;
  kalabasCapReached?: boolean;
}

export function pickResumeBotWorkStage(
  cur: SaveData,
  isSkipped: (key: string) => boolean,
  opts: ResumeWorkOptions = {}
): BotDailyStage {
  if (cur.timeMinutes >= Math.min(1260, getBotReturnHomeCutoffMinutes(cur) - 30)) {
    return 'DONE_TODAY';
  }
  if (!shouldBotSkipFarming(cur) && hasBotFarmWork(cur, isSkipped)) return 'FARMING';

  if (opts.includeForaging !== false) {
    if (!opts.fruitCapReached) {
      const hasFruitsLeft = BOT_FRUIT_SCENES.some((sc) =>
        cur.worldObjects.some(
          (o) =>
            o.scene === sc &&
            !isSkipped(`obj:${o.id}`) &&
            isBotFruitTreeObject(o) &&
            canBotCarryWorldObject(cur.inventory, cur.bagLevel, o)
        )
      );
      if (hasFruitsLeft) return 'FORAGE_FRUITS';
    }

    if (!opts.itemCapReached) {
      const hasItemsLeft = BOT_ITEM_FORAGE_SCENES.some((sc) =>
        cur.worldObjects.some(
          (o) =>
            o.scene === sc &&
            !isSkipped(`obj:${o.id}`) &&
            isBotOtherItemForageObject(o) &&
            canBotCarryWorldObject(cur.inventory, cur.bagLevel, o)
        )
      );
      if (hasItemsLeft) return 'FORAGE_ITEMS';
    }

    if (!opts.kalabasCapReached) {
      const hasKalabasLeft = BOT_KALABAS_SCENES.some((sc) =>
        cur.worldObjects.some(
          (o) =>
            o.scene === sc &&
            !isSkipped(`obj:${o.id}`) &&
            isBotKalabasObject(o) &&
            canBotCarryWorldObject(cur.inventory, cur.bagLevel, o)
        )
      );
      if (hasKalabasLeft) return 'FORAGE_KALABAS';
    }
  }

  if (
    cur.stats.health > 32 &&
    cur.timeMinutes < Math.min(1250, getBotReturnHomeCutoffMinutes(cur) - 35)
  ) {
    return 'FISHING';
  }
  return 'DONE_TODAY';
}
