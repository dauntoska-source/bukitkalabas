import { SceneId, WorldObject } from '../types/game';
import { isKbtSolidTile } from '../data/kbtStations';
import { isVendingSolidTile } from '../data/vendingItems';
import { InteractZone, isTileSolid, SCENE_MAPS } from './maps';

export const MAX_INTERACTION_STEP_DIST = 2.0;
const MAX_STEP_BOX_DIST = 1.0;
const MAX_FISH_STEP_DIST = 1.35;

export const ROBOT_LAB_POS = { x: 25, y: 26.0 };
export const ROBOT_FARM_POS = { x: 10.8, y: 6.4 };

interface BoxBounds {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function distanceToBox(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = px < x1 ? x1 - px : px > x2 ? px - x2 : 0;
  const dy = py < y1 ? y1 - py : py > y2 ? py - y2 : 0;
  return Math.hypot(dx, dy);
}

export function isWithinOneStepOfTile(
  px: number,
  py: number,
  tx: number,
  ty: number
): boolean {
  return distanceToBox(px, py, tx, ty, tx + 1, ty + 1) <= MAX_STEP_BOX_DIST;
}

export function isPlayerNearFish(
  px: number,
  py: number,
  fishX: number,
  fishY: number
): boolean {
  return Math.hypot(fishX - px, fishY - py) <= MAX_FISH_STEP_DIST;
}

function getRobotBox(
  scene: SceneId,
  robotOverride?: { scene: SceneId; x: number; y: number } | null
): BoxBounds | null {
  if (robotOverride) {
    if (scene !== robotOverride.scene) return null;
    return {
      x1: robotOverride.x - 0.8,
      y1: robotOverride.y - 0.5,
      x2: robotOverride.x + 0.8,
      y2: robotOverride.y + 0.5,
    };
  }
  if (scene === 'LAB') {
    return {
      x1: ROBOT_LAB_POS.x - 0.8,
      y1: ROBOT_LAB_POS.y - 0.5,
      x2: ROBOT_LAB_POS.x + 0.8,
      y2: ROBOT_LAB_POS.y + 0.5,
    };
  }
  if (scene === 'FARM') {
    return {
      x1: ROBOT_FARM_POS.x - 0.8,
      y1: ROBOT_FARM_POS.y - 0.5,
      x2: ROBOT_FARM_POS.x + 0.8,
      y2: ROBOT_FARM_POS.y + 0.5,
    };
  }
  return null;
}

export function getDistanceToRobot(
  scene: SceneId,
  px: number,
  py: number,
  robotOverride?: { scene: SceneId; x: number; y: number } | null
): number {
  const box = getRobotBox(scene, robotOverride);
  if (!box) return Infinity;
  return distanceToBox(px, py, box.x1, box.y1, box.x2, box.y2);
}

export function isPlayerNearRobot(
  scene: SceneId,
  px: number,
  py: number,
  robotOverride?: { scene: SceneId; x: number; y: number } | null
): boolean {
  return getDistanceToRobot(scene, px, py, robotOverride) <= MAX_STEP_BOX_DIST;
}

function getZoneObjectBox(zone: InteractZone): BoxBounds | null {
  switch (zone.id) {
    case 'DOOR_IN':
      return { x1: 5, y1: 5, x2: 6, y2: 6 };
    case 'DOOR_OUT':
      return { x1: 14, y1: 14, x2: 16, y2: 15 };
    case 'WELL':
      return { x1: 10, y1: 3, x2: 12, y2: 5 };
    case 'BATH':
      return { x1: 2, y1: 6, x2: 8, y2: 10 };
    case 'WC':
      return { x1: 9, y1: 5, x2: 11, y2: 7 };
    case 'FRIDGE':
      return { x1: 15, y1: 3, x2: 17, y2: 5 };
    case 'CABINET':
      return { x1: 17, y1: 3, x2: 19, y2: 5 };
    case 'BED':
      return { x1: 21, y1: 3, x2: 24, y2: 9 };
    case 'PC':
      return { x1: 23, y1: 11, x2: 27, y2: 13 };
    case 'LAB_DOOR':
      return { x1: 24, y1: 15, x2: 26, y2: 16 };
    case 'MYSTERIOUS_CAVE':
      return { x1: 26, y1: 10, x2: 28, y2: 11 };
    case 'STREAM':
      return null;
  }
}

export function isPlayerNearZone(
  scene: SceneId,
  px: number,
  py: number,
  zone: InteractZone,
  isBathing = false
): boolean {
  if (zone.id === 'BATH' && isBathing) return true;

  if (zone.id === 'STREAM') {
    const map = SCENE_MAPS[scene];
    const minTx = Math.max(0, Math.floor(zone.x1) - 1);
    const maxTx = Math.min(map.width - 1, Math.ceil(zone.x2) + 1);
    const minTy = Math.max(0, Math.floor(zone.y1) - 1);
    const maxTy = Math.min(map.height - 1, Math.ceil(zone.y2) + 1);
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const tile = map.tiles[ty]?.[tx];
        if (tile === 'WATER' || tile === 'RIVER_WATER') {
          if (isWithinOneStepOfTile(px, py, tx, ty)) return true;
        }
      }
    }
    return false;
  }

  const box = getZoneObjectBox(zone);
  if (!box) return false;
  return distanceToBox(px, py, box.x1, box.y1, box.x2, box.y2) <= MAX_STEP_BOX_DIST;
}

export function findWalkableTileNearZone(
  scene: SceneId,
  zone: InteractZone,
  targetHintX: number,
  targetHintY: number,
  worldObjects: WorldObject[]
): { tx: number; ty: number } | null {
  const map = SCENE_MAPS[scene];
  let best: { tx: number; ty: number; dist: number } | null = null;

  for (let ty = 0; ty < map.height; ty++) {
    for (let tx = 0; tx < map.width; tx++) {
      const tile = map.tiles[ty]?.[tx];
      if (!tile || isTileSolid(tile) || isKbtSolidTile(scene, tx, ty) || isVendingSolidTile(scene, tx, ty)) continue;
      if (
        worldObjects.some(
          (o) =>
            o.scene === scene &&
            o.tx === tx &&
            o.ty === ty &&
            (o.kind === 'TREE' || o.kind === 'FRUIT_TREE' || o.kind === 'ROCK')
        )
      ) {
        continue;
      }
      if (!isPlayerNearZone(scene, tx + 0.5, ty + 0.5, zone, false)) continue;
      const dist = Math.hypot(tx + 0.5 - targetHintX, ty + 0.5 - targetHintY);
      if (!best || dist < best.dist) {
        best = { tx, ty, dist };
      }
    }
  }
  return best ? { tx: best.tx, ty: best.ty } : null;
}

