import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialWorldObjects } from '../engine/maps';
import type { SaveData } from '../types/game';
import {
  getBotReturnHomeCutoffMinutes,
  hasBotFarmWork,
  isBotFruitTreeObject,
  isBotKalabasObject,
  isBotOtherItemForageObject,
  pickResumeBotWorkStage,
} from './botHelpers';

function makeBaseSave(overrides: Partial<SaveData> = {}): SaveData {
  return {
    version: 1,
    playerName: 'Petani',
    farmName: 'Kebun',
    scene: 'FARM',
    playerX: 8,
    playerY: 12,
    year: 1,
    season: 'MARENG',
    dayInSeason: 1,
    timeMinutes: 600,
    weather: 'CERAH',
    tomorrowWeather: 'CERAH',
    rainfallMm: 0,
    gold: 20,
    wateringCanCharges: 20,
    stats: { health: 80, mood: 80, speed: 80 },
    upgrades: { peakGateOpened: false },
    robot: {
      owned: false,
      hp: 100,
      maxHp: 100,
      defeatedToday: false,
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
    ],
    plots: {},
    worldObjects: createInitialWorldObjects().filter(
      (o) => !(o.scene === 'FARM' && (o.kind === 'WEED' || o.kind === 'TWIG' || o.kind === 'FORAGE'))
    ),
    dailyOrder: null,
    xp: 0,
    xpMoneyRemainder: 0,
    xpKalabasRemainder: 0,
    bagLevel: 1,
    kalabasDropDays: 0,
    kalabasFruitDays: 0,
    wcCountToday: 0,
    bathCountToday: 0,
    fridgeSlots: [],
    cabinetSlots: [],
    dailyIncome: 0,
    dailyExpenses: 0,
    ...overrides,
  };
}

const neverSkipped = () => false;

test('hasBotFarmWork ignores empty unplanted tilled beds when no seeds remain', () => {
  const save = makeBaseSave({
    plots: {
      'FARM:4:8': {
        key: 'FARM:4:8',
        scene: 'FARM',
        tx: 4,
        ty: 8,
        tilled: true,
        watered: true,
        fertilized: false,
        dryDays: 0,
        cropId: 'cabai_rawit',
        growthProgress: 0,
        readyToHarvest: false,
        wilted: false,
      },
      'FARM:5:8': {
        key: 'FARM:5:8',
        scene: 'FARM',
        tx: 5,
        ty: 8,
        tilled: true,
        watered: false,
        fertilized: false,
        dryDays: 0,
        cropId: null,
        growthProgress: 0,
        readyToHarvest: false,
        wilted: false,
      },
    },
  });
  assert.equal(hasBotFarmWork(save, neverSkipped), false);
});

test('hasBotFarmWork requires watering dry planted crops and tilling when seeds exist', () => {
  const dryPlanted = makeBaseSave({
    plots: {
      'FARM:4:8': {
        key: 'FARM:4:8',
        scene: 'FARM',
        tx: 4,
        ty: 8,
        tilled: true,
        watered: false,
        fertilized: false,
        dryDays: 0,
        cropId: 'cabai_rawit',
        growthProgress: 0,
        readyToHarvest: false,
        wilted: false,
      },
    },
  });
  assert.equal(hasBotFarmWork(dryPlanted, neverSkipped), true);

  const hasSeeds = makeBaseSave({
    inventory: [
      { itemId: 'tool_hoe', quantity: 1 },
      { itemId: 'tool_watering_can', quantity: 1 },
      { itemId: 'bibit_cabai_rawit', quantity: 4 },
    ],
  });
  assert.equal(hasBotFarmWork(hasSeeds, neverSkipped), true);
});

test('pickResumeBotWorkStage follows exact order: fruits -> other items -> kalabas -> fishing -> done', () => {
  const base = makeBaseSave();
  assert.equal(pickResumeBotWorkStage(base, neverSkipped), 'FORAGE_FRUITS');

  const noFruits = makeBaseSave({
    worldObjects: base.worldObjects.filter((o) => !isBotFruitTreeObject(o)),
  });
  assert.equal(pickResumeBotWorkStage(noFruits, neverSkipped), 'FORAGE_ITEMS');

  const noItems = makeBaseSave({
    worldObjects: noFruits.worldObjects.filter((o) => !isBotOtherItemForageObject(o)),
  });
  assert.equal(pickResumeBotWorkStage(noItems, neverSkipped), 'FORAGE_KALABAS');

  const noKalabas = makeBaseSave({
    worldObjects: noItems.worldObjects.filter((o) => !isBotKalabasObject(o)),
  });
  assert.equal(pickResumeBotWorkStage(noKalabas, neverSkipped), 'FISHING');

  const lowHpAfterForage = makeBaseSave({
    stats: { health: 5, mood: 80, speed: 80 },
    worldObjects: noKalabas.worldObjects,
  });
  assert.equal(pickResumeBotWorkStage(lowHpAfterForage, neverSkipped), 'DONE_TODAY');
});

test('bot return-home cutoff enforces earlier return when low gold outdoors', () => {
  const poorOutside = makeBaseSave({ scene: 'FOREST', gold: 100 });
  const richOutside = makeBaseSave({ scene: 'FOREST', gold: 1000 });
  assert.equal(getBotReturnHomeCutoffMinutes(poorOutside), 1290);
  assert.equal(getBotReturnHomeCutoffMinutes(richOutside), 1320);
  assert.equal(
    pickResumeBotWorkStage(makeBaseSave({ timeMinutes: 1290 }), neverSkipped),
    'DONE_TODAY'
  );
});
