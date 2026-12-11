import { isKbtSolidTile } from '../data/kbtStations';
import { isVendingSolidTile } from '../data/vendingItems';
import { SceneId, WorldObject } from '../types/game';
import { isMaharaniGardenShadeTreeTile, isTileSolid, SCENE_MAPS } from './maps';

export interface Waypoint {
  x: number;
  y: number;
}

export function isTileWalkableForPlayer(
  scene: SceneId,
  tx: number,
  ty: number,
  worldObjects: WorldObject[]
): boolean {
  const map = SCENE_MAPS[scene];
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
  const tile = map.tiles[ty]?.[tx];
  if (!tile || isTileSolid(tile)) return false;
  if (isKbtSolidTile(scene, tx, ty)) return false;
  if (isVendingSolidTile(scene, tx, ty)) return false;
  if (isMaharaniGardenShadeTreeTile(scene, tx, ty)) return false;

  const blocked = worldObjects.some(
    (o) =>
      o.scene === scene &&
      o.tx === tx &&
      o.ty === ty &&
      (o.kind === 'TREE' || o.kind === 'FRUIT_TREE' || o.kind === 'ROCK')
  );
  return !blocked;
}

export function findNearestWalkableTile(
  scene: SceneId,
  fromX: number,
  fromY: number,
  worldObjects: WorldObject[],
  maxRadius = 4,
  preferDryGround = true
): { tx: number; ty: number } | null {
  const map = SCENE_MAPS[scene];
  const baseTx = Math.max(0, Math.min(map.width - 1, Math.floor(fromX)));
  const baseTy = Math.max(0, Math.min(map.height - 1, Math.floor(fromY)));

  if (isTileWalkableForPlayer(scene, baseTx, baseTy, worldObjects)) {
    const t = map.tiles[baseTy]?.[baseTx];
    if (!preferDryGround || t !== 'RIVER_WATER') {
      return { tx: baseTx, ty: baseTy };
    }
  }

  let bestDry: { tx: number; ty: number; d: number } | null = null;
  let bestAny: { tx: number; ty: number; d: number } | null = null;

  for (let r = 0; r <= maxRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const tx = baseTx + dx;
        const ty = baseTy + dy;
        if (!isTileWalkableForPlayer(scene, tx, ty, worldObjects)) continue;
        const d = Math.hypot(tx + 0.5 - fromX, ty + 0.5 - fromY);
        if (!bestAny || d < bestAny.d) bestAny = { tx, ty, d };
        if (map.tiles[ty]?.[tx] !== 'RIVER_WATER') {
          if (!bestDry || d < bestDry.d) bestDry = { tx, ty, d };
        }
      }
    }
    if (preferDryGround && bestDry) return { tx: bestDry.tx, ty: bestDry.ty };
    if (!preferDryGround && bestAny) return { tx: bestAny.tx, ty: bestAny.ty };
  }

  if (bestDry) return { tx: bestDry.tx, ty: bestDry.ty };
  return bestAny ? { tx: bestAny.tx, ty: bestAny.ty } : null;
}

interface BlockedEntityPos {
  x: number;
  y: number;
  isPlayer?: boolean;
}

interface FindPathOptions {
  blockedEntities?: BlockedEntityPos[];
  riverCost?: number;
}

function runWeightedPath(
  scene: SceneId,
  sTx: number,
  sTy: number,
  goalSet: Set<number>,
  worldObjects: WorldObject[],
  riverCost = 4,
  hardBlockedKeys?: Set<number>,
  softPenaltyKeys?: Set<number>
): Waypoint[] {
  const map = SCENE_MAPS[scene];
  const total = map.width * map.height;
  const key = (x: number, y: number) => y * map.width + x;
  const startKey = key(sTx, sTy);

  const dist = new Int32Array(total).fill(0x3fffffff);
  const parent = new Int32Array(total).fill(-1);
  const visited = new Uint8Array(total);
  dist[startKey] = 0;

  // Binary min-heap of [cost, key]
  const heapCost: number[] = [0];
  const heapKey: number[] = [startKey];

  const pushHeap = (c: number, k: number) => {
    let idx = heapCost.length;
    heapCost.push(c);
    heapKey.push(k);
    while (idx > 0) {
      const p = (idx - 1) >> 1;
      if (heapCost[p] <= c) break;
      heapCost[idx] = heapCost[p];
      heapKey[idx] = heapKey[p];
      idx = p;
    }
    heapCost[idx] = c;
    heapKey[idx] = k;
  };

  const popHeap = (): [number, number] => {
    const topC = heapCost[0];
    const topK = heapKey[0];
    const lastC = heapCost.pop()!;
    const lastK = heapKey.pop()!;
    if (heapCost.length > 0) {
      let idx = 0;
      const n = heapCost.length;
      while (true) {
        let smallest = idx;
        const l = idx * 2 + 1;
        const r = l + 1;
        if (l < n && heapCost[l] < lastC) smallest = l;
        if (r < n && heapCost[r] < (smallest === idx ? lastC : heapCost[l])) smallest = r;
        if (smallest === idx) break;
        heapCost[idx] = heapCost[smallest];
        heapKey[idx] = heapKey[smallest];
        idx = smallest;
      }
      heapCost[idx] = lastC;
      heapKey[idx] = lastK;
    }
    return [topC, topK];
  };

  const dirs = [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];

  let foundKey = -1;

  while (heapCost.length > 0) {
    const [curCost, cKey] = popHeap();
    if (visited[cKey]) continue;
    visited[cKey] = 1;

    if (goalSet.has(cKey)) {
      foundKey = cKey;
      break;
    }

    const cx = cKey % map.width;
    const cy = Math.floor(cKey / map.width);

    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!isTileWalkableForPlayer(scene, nx, ny, worldObjects)) continue;
      const nKey = key(nx, ny);
      if (visited[nKey]) continue;
      if (hardBlockedKeys && hardBlockedKeys.has(nKey) && !goalSet.has(nKey)) continue;

      const isDiag = dx !== 0 && dy !== 0;
      if (isDiag) {
        // Prevent corner clipping: both adjacent orthogonal tiles must be clear
        if (
          !isTileWalkableForPlayer(scene, cx + dx, cy, worldObjects) ||
          !isTileWalkableForPlayer(scene, cx, cy + dy, worldObjects)
        ) {
          continue;
        }
        const k1 = key(cx + dx, cy);
        const k2 = key(cx, cy + dy);
        if (hardBlockedKeys && (hardBlockedKeys.has(k1) || hardBlockedKeys.has(k2))) {
          continue;
        }
      }

      // Prefer dry land & wooden bridges (cost 10) over wading through river water
      const stepFactor = isDiag ? 14 : 10;
      const baseCost = (map.tiles[ny][nx] === 'RIVER_WATER' ? riverCost : 1) * stepFactor;
      const entityPenalty = softPenaltyKeys && softPenaltyKeys.has(nKey) ? 600 : 0;
      const nextCost = curCost + baseCost + entityPenalty;
      if (nextCost < dist[nKey]) {
        dist[nKey] = nextCost;
        parent[nKey] = cKey;
        pushHeap(nextCost, nKey);
      }
    }
  }

  if (foundKey === -1) return [];

  const path: Waypoint[] = [];
  let cur = foundKey;
  while (cur !== -1 && cur !== startKey) {
    const px = cur % map.width;
    const py = Math.floor(cur / map.width);
    path.push({ x: px + 0.5, y: py + 0.5 });
    cur = parent[cur];
  }
  path.reverse();
  return path;
}

/**
 * Finds a tile path from player's current position to (goalTx, goalTy).
 * Strongly prefers dry ground and wooden bridges over river water, while still
 * allowing river crossings if needed. Supports cardinal + diagonal adjacent fallback,
 * optional dynamic entity avoidance, and recovers safely if the current tile edge is non-walkable.
 */
export function findPathToTile(
  scene: SceneId,
  startX: number,
  startY: number,
  goalTx: number,
  goalTy: number,
  worldObjects: WorldObject[],
  allowAdjacent = true,
  options?: FindPathOptions
): Waypoint[] {
  const map = SCENE_MAPS[scene];
  let sTx = Math.max(0, Math.min(map.width - 1, Math.floor(startX)));
  let sTy = Math.max(0, Math.min(map.height - 1, Math.floor(startY)));

  if (goalTx < 0 || goalTy < 0 || goalTx >= map.width || goalTy >= map.height) return [];

  if (!isTileWalkableForPlayer(scene, sTx, sTy, worldObjects)) {
    const recovered = findNearestWalkableTile(scene, startX, startY, worldObjects, 3, false);
    if (!recovered) return [];
    sTx = recovered.tx;
    sTy = recovered.ty;
  }

  const key = (x: number, y: number) => y * map.width + x;
  const startKey = key(sTx, sTy);

  const entityKeys = new Set<number>();
  if (options?.blockedEntities && options.blockedEntities.length > 0) {
    for (const ent of options.blockedEntities) {
      const etx = Math.floor(ent.x);
      const ety = Math.floor(ent.y);
      if (etx >= 0 && ety >= 0 && etx < map.width && ety < map.height) {
        const k = key(etx, ety);
        if (k !== startKey) entityKeys.add(k);
      }
    }
  }

  const targetWalkable = isTileWalkableForPlayer(scene, goalTx, goalTy, worldObjects);
  const goalOccupiedByEntity = entityKeys.has(key(goalTx, goalTy));

  let targetGoals: [number, number][] = [];
  if (targetWalkable && (!goalOccupiedByEntity || !allowAdjacent)) {
    targetGoals = [[goalTx, goalTy]];
  } else if (allowAdjacent) {
    const cardinal: [number, number][] = [
      [goalTx, goalTy + 1],
      [goalTx, goalTy - 1],
      [goalTx - 1, goalTy],
      [goalTx + 1, goalTy],
    ];
    targetGoals = cardinal.filter(
      ([cx, cy]) =>
        isTileWalkableForPlayer(scene, cx, cy, worldObjects) && !entityKeys.has(key(cx, cy))
    );
    if (targetGoals.length === 0) {
      targetGoals = cardinal.filter(([cx, cy]) =>
        isTileWalkableForPlayer(scene, cx, cy, worldObjects)
      );
    }
    if (targetGoals.length === 0) {
      const diagonal: [number, number][] = [
        [goalTx - 1, goalTy + 1],
        [goalTx + 1, goalTy + 1],
        [goalTx - 1, goalTy - 1],
        [goalTx + 1, goalTy - 1],
      ];
      targetGoals = diagonal.filter(([cx, cy]) =>
        isTileWalkableForPlayer(scene, cx, cy, worldObjects)
      );
    }
    if (targetGoals.length === 0 && targetWalkable) {
      targetGoals = [[goalTx, goalTy]];
    }
    if (targetGoals.length === 0) return [];
  } else {
    return [];
  }

  if (targetGoals.some(([gx, gy]) => gx === sTx && gy === sTy)) {
    return [{ x: sTx + 0.5, y: sTy + 0.5 }];
  }

  const goalSet = new Set(targetGoals.map(([gx, gy]) => key(gx, gy)));
  const riverCost = options?.riverCost ?? 4;

  if (entityKeys.size > 0) {
    const detour = runWeightedPath(scene, sTx, sTy, goalSet, worldObjects, riverCost, entityKeys);
    if (detour.length > 0) return detour;
    return runWeightedPath(scene, sTx, sTy, goalSet, worldObjects, riverCost, undefined, entityKeys);
  }

  return runWeightedPath(scene, sTx, sTy, goalSet, worldObjects, riverCost);
}
