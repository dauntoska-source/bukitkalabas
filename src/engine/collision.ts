import { SceneId, WorldObject } from '../types/game';
import { isTileWalkableForPlayer, findNearestWalkableTile, findPathToTile, Waypoint } from './pathfinding';
import { SCENE_MAPS } from './maps';

type CollisionFacingDir = 'DOWN' | 'UP' | 'LEFT' | 'RIGHT';

export const PLAYER_COLLISION_RADIUS = 0.20;
export const NPC_COLLISION_RADIUS = 0.21;
export const ROBOT_TANAH_COLLISION_RADIUS = 0.26;
export const ROBOT_API_COLLISION_RADIUS = 0.28;

export interface DynamicCollider {
  id: string;
  x: number;
  y: number;
  radius: number;
  isPlayer?: boolean;
}

interface CollisionCheckResult {
  ok: boolean;
  blockedByStatic: boolean;
  blockedByPlayer: boolean;
  blockedByEntity: boolean;
  blocker: DynamicCollider | null;
}

interface MoveSlideResult {
  x: number;
  y: number;
  movedDist: number;
  blockedByStatic: boolean;
  blockedByPlayer: boolean;
  blockedByEntity: boolean;
  blocker: DynamicCollider | null;
}

export function canStandAtStatic(
  scene: SceneId,
  x: number,
  y: number,
  worldObjects: WorldObject[],
  radius = PLAYER_COLLISION_RADIUS
): boolean {
  const map = SCENE_MAPS[scene];
  if (x < radius || y < radius || x > map.width - radius || y > map.height - radius) {
    return false;
  }
  const checkX = [x - radius, x + radius, x - radius, x + radius, x];
  const checkY = [y - radius, y - radius, y + radius, y + radius, y];
  for (let i = 0; i < checkX.length; i++) {
    const tx = Math.floor(checkX[i]);
    const ty = Math.floor(checkY[i]);
    if (!isTileWalkableForPlayer(scene, tx, ty, worldObjects)) {
      return false;
    }
  }
  return true;
}

function inspectMovePosition(
  scene: SceneId,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  radius: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[],
  ignoreId?: string
): CollisionCheckResult {
  if (!canStandAtStatic(scene, toX, toY, worldObjects, radius)) {
    return {
      ok: false,
      blockedByStatic: true,
      blockedByPlayer: false,
      blockedByEntity: false,
      blocker: null,
    };
  }

  for (const c of colliders) {
    if (ignoreId && c.id === ignoreId) continue;
    const minDist = radius + c.radius;
    const distNew = Math.hypot(toX - c.x, toY - c.y);
    if (distNew < minDist) {
      const distOld = Math.hypot(fromX - c.x, fromY - c.y);
      // Allow moving strictly away from an existing overlap (e.g. spawn/portal edge)
      if (distOld < minDist && distNew > distOld + 0.0002) {
        continue;
      }
      return {
        ok: false,
        blockedByStatic: false,
        blockedByPlayer: Boolean(c.isPlayer),
        blockedByEntity: true,
        blocker: c,
      };
    }
  }

  return {
    ok: true,
    blockedByStatic: false,
    blockedByPlayer: false,
    blockedByEntity: false,
    blocker: null,
  };
}

export function canStandAtFull(
  scene: SceneId,
  x: number,
  y: number,
  radius: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[],
  ignoreId?: string
): boolean {
  if (!canStandAtStatic(scene, x, y, worldObjects, radius)) return false;
  for (const c of colliders) {
    if (ignoreId && c.id === ignoreId) continue;
    if (Math.hypot(x - c.x, y - c.y) < radius + c.radius) {
      return false;
    }
  }
  return true;
}

export function resolveEntityOverlap(
  scene: SceneId,
  x: number,
  y: number,
  radius: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[],
  ignoreId?: string
): { x: number; y: number } {
  let rx = x;
  let ry = y;

  if (!canStandAtStatic(scene, rx, ry, worldObjects, radius)) {
    const safeTile = findNearestWalkableTile(scene, rx, ry, worldObjects, 4, true);
    if (safeTile) {
      rx = safeTile.tx + 0.5;
      ry = safeTile.ty + 0.5;
    }
  }

  for (const c of colliders) {
    if (ignoreId && c.id === ignoreId) continue;
    const minDist = radius + c.radius;
    const dx = rx - c.x;
    const dy = ry - c.y;
    const dist = Math.hypot(dx, dy);
    if (dist < minDist - 0.025) {
      const ux = dist > 0.001 ? dx / dist : 0;
      const uy = dist > 0.001 ? dy / dist : 1;
      const push = minDist - dist + 0.01;
      const nx = rx + ux * push;
      const ny = ry + uy * push;
      if (canStandAtStatic(scene, nx, ny, worldObjects, radius)) {
        rx = nx;
        ry = ny;
      }
    }
  }

  return { x: rx, y: ry };
}

export function moveWithSlide(
  scene: SceneId,
  startX: number,
  startY: number,
  dx: number,
  dy: number,
  radius: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[],
  ignoreId?: string
): MoveSlideResult {
  const totalLen = Math.hypot(dx, dy);
  if (totalLen <= 0.00001) {
    return {
      x: startX,
      y: startY,
      movedDist: 0,
      blockedByStatic: false,
      blockedByPlayer: false,
      blockedByEntity: false,
      blocker: null,
    };
  }

  let curX = startX;
  let curY = startY;
  const subSteps = Math.max(1, Math.ceil(totalLen / 0.14));
  const sx = dx / subSteps;
  const sy = dy / subSteps;
  const cornerSlideOffsets = [0.12, -0.12, 0.24, -0.24, 0.38, -0.38, 0.52, -0.52];

  let blockedByStatic = false;
  let blockedByPlayer = false;
  let blockedByEntity = false;
  let lastBlocker: DynamicCollider | null = null;

  for (let i = 0; i < subSteps; i++) {
    const direct = inspectMovePosition(
      scene,
      curX,
      curY,
      curX + sx,
      curY + sy,
      radius,
      worldObjects,
      colliders,
      ignoreId
    );
    if (direct.ok) {
      curX += sx;
      curY += sy;
      continue;
    }

    if (direct.blockedByStatic) blockedByStatic = true;
    if (direct.blockedByPlayer) blockedByPlayer = true;
    if (direct.blockedByEntity) blockedByEntity = true;
    if (direct.blocker) lastBlocker = direct.blocker;

    // 1. If blocked by a circular dynamic entity, try smooth tangential slide or perpendicular sidestep around it
    if (direct.blocker && !direct.blockedByStatic) {
      const b = direct.blocker;
      const nx = curX - b.x;
      const ny = curY - b.y;
      const nLen = Math.hypot(nx, ny);
      if (nLen > 0.001) {
        const ux = nx / nLen;
        const uy = ny / nLen;
        const vn = sx * ux + sy * uy;
        const stepMag = Math.hypot(sx, sy);
        let slidDynamic = false;
        if (vn < 0) {
          const tx = sx - vn * ux;
          const ty = sy - vn * uy;
          const tLen = Math.hypot(tx, ty);
          if (tLen > 0.015) {
            const slideScale = Math.min(1.0, stepMag / tLen);
            const candX = curX + tx * slideScale + ux * 0.01;
            const candY = curY + ty * slideScale + uy * 0.01;
            if (
              inspectMovePosition(scene, curX, curY, candX, candY, radius, worldObjects, colliders, ignoreId).ok
            ) {
              curX = candX;
              curY = candY;
              slidDynamic = true;
            }
          }
        }
        // Head-on fallback: gently sidestep perpendicularly around NPCs so narrow paths never stall
        if (!slidDynamic && stepMag > 0.0001) {
          for (const sign of [1, -1]) {
            const px = -uy * sign * stepMag * 0.85 + ux * 0.012;
            const py = ux * sign * stepMag * 0.85 + uy * 0.012;
            if (
              inspectMovePosition(scene, curX, curY, curX + px, curY + py, radius, worldObjects, colliders, ignoreId).ok
            ) {
              curX += px;
              curY += py;
              slidDynamic = true;
              break;
            }
          }
        }
        if (slidDynamic) continue;
      }
    }

    // 2. Axis separation + corner-slide for static walls, trees, rocks, and props
    let movedAxis = false;
    const xFirst = Math.abs(sx) >= Math.abs(sy);
    if (xFirst) {
      if (
        Math.abs(sx) > 0.0001 &&
        inspectMovePosition(scene, curX, curY, curX + sx, curY, radius, worldObjects, colliders, ignoreId).ok
      ) {
        curX += sx;
        movedAxis = true;
      }
      if (
        Math.abs(sy) > 0.0001 &&
        inspectMovePosition(scene, curX, curY, curX, curY + sy, radius, worldObjects, colliders, ignoreId).ok
      ) {
        curY += sy;
        movedAxis = true;
      }
    } else {
      if (
        Math.abs(sy) > 0.0001 &&
        inspectMovePosition(scene, curX, curY, curX, curY + sy, radius, worldObjects, colliders, ignoreId).ok
      ) {
        curY += sy;
        movedAxis = true;
      }
      if (
        Math.abs(sx) > 0.0001 &&
        inspectMovePosition(scene, curX, curY, curX + sx, curY, radius, worldObjects, colliders, ignoreId).ok
      ) {
        curX += sx;
        movedAxis = true;
      }
    }

    if (movedAxis) continue;

    // 3. Perpendicular corner-slide when clipping a corner edge head-on
    let cornerSlid = false;
    if (Math.abs(sx) >= Math.abs(sy) && Math.abs(sx) > 0.0001) {
      for (const off of cornerSlideOffsets) {
        if (
          inspectMovePosition(scene, curX, curY, curX + sx, curY + off, radius, worldObjects, colliders, ignoreId).ok &&
          inspectMovePosition(scene, curX, curY, curX, curY + off, radius, worldObjects, colliders, ignoreId).ok
        ) {
          const nudge = Math.sign(off) * Math.min(Math.abs(sx) * 0.95, 0.20);
          if (
            inspectMovePosition(scene, curX, curY, curX, curY + nudge, radius, worldObjects, colliders, ignoreId).ok
          ) {
            curY += nudge;
            cornerSlid = true;
            break;
          }
        }
      }
    } else if (Math.abs(sy) > 0.0001) {
      for (const off of cornerSlideOffsets) {
        if (
          inspectMovePosition(scene, curX, curY, curX + off, curY + sy, radius, worldObjects, colliders, ignoreId).ok &&
          inspectMovePosition(scene, curX, curY, curX + off, curY, radius, worldObjects, colliders, ignoreId).ok
        ) {
          const nudge = Math.sign(off) * Math.min(Math.abs(sy) * 0.95, 0.20);
          if (
            inspectMovePosition(scene, curX, curY, curX + nudge, curY, radius, worldObjects, colliders, ignoreId).ok
          ) {
            curX += nudge;
            cornerSlid = true;
            break;
          }
        }
      }
    }

    if (!cornerSlid) {
      break;
    }
  }

  return {
    x: curX,
    y: curY,
    movedDist: Math.hypot(curX - startX, curY - startY),
    blockedByStatic,
    blockedByPlayer,
    blockedByEntity,
    blocker: lastBlocker,
  };
}

export function getFacingFromDelta(
  dx: number,
  dy: number,
  current: CollisionFacingDir
): CollisionFacingDir {
  if (Math.hypot(dx, dy) <= 0.005) return current;
  if (Math.abs(dx) > Math.abs(dy) * 1.08) {
    return dx > 0 ? 'RIGHT' : 'LEFT';
  }
  if (Math.abs(dy) > Math.abs(dx) * 1.08) {
    return dy > 0 ? 'DOWN' : 'UP';
  }
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx > 0 ? 'RIGHT' : 'LEFT';
  }
  return dy > 0 ? 'DOWN' : 'UP';
}

export interface NpcNavigationState {
  x: number;
  y: number;
  facingDir: CollisionFacingDir;
  isMoving: boolean;
  walkCycle: number;
  path: Waypoint[];
  blockedTimer?: number;
  repathCooldown?: number;
}

interface StepNpcOptions {
  arriveDist?: number;
  radius?: number;
  walkCycleFactor?: number;
  allowDirectSlideWhenNoPath?: boolean;
}

/**
 * Moves an NPC smoothly toward a target using validated tile pathfinding,
 * sub-stepped object/character collision with edge sliding, and a brief wait
 * before recalculating a detour route when blocked by the player.
 */
export function stepNpcTowardTarget(
  scene: SceneId,
  entityId: string,
  npc: NpcNavigationState,
  target: { x: number; y: number },
  speedTiles: number,
  worldDt: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[],
  options?: StepNpcOptions
): boolean {
  const arriveDist = options?.arriveDist ?? 0.2;
  const radius = options?.radius ?? NPC_COLLISION_RADIUS;
  const walkCycleFactor = options?.walkCycleFactor ?? 6.28;
  const avoidColliders = colliders.filter((c) => c.id !== entityId);

  if (!canStandAtStatic(scene, npc.x, npc.y, worldObjects, radius)) {
    const recovered = resolveEntityOverlap(
      scene,
      npc.x,
      npc.y,
      radius,
      worldObjects,
      avoidColliders,
      entityId
    );
    npc.x = recovered.x;
    npc.y = recovered.y;
  }

  npc.repathCooldown = Math.max(0, (npc.repathCooldown ?? 0) - worldDt);

  const distToTarget = Math.hypot(target.x - npc.x, target.y - npc.y);
  if (distToTarget <= arriveDist) {
    if (canStandAtFull(scene, target.x, target.y, radius, worldObjects, avoidColliders, entityId)) {
      npc.x = target.x;
      npc.y = target.y;
    }
    npc.path = [];
    npc.blockedTimer = 0;
    npc.isMoving = false;
    return true;
  }

  const computeDetourPath = (withEntityAvoidance: boolean) => {
    const blockedEntities = withEntityAvoidance
      ? avoidColliders.map((c) => ({ x: c.x, y: c.y, isPlayer: c.isPlayer }))
      : undefined;
    const goalTx = Math.floor(target.x);
    const goalTy = Math.floor(target.y);
    const exact = findPathToTile(scene, npc.x, npc.y, goalTx, goalTy, worldObjects, false, {
      blockedEntities,
      riverCost: 28,
    });
    if (exact.length > 0) {
      if (canStandAtStatic(scene, target.x, target.y, worldObjects, radius)) {
        exact[exact.length - 1] = { x: target.x, y: target.y };
      }
      return exact;
    }
    return findPathToTile(scene, npc.x, npc.y, goalTx, goalTy, worldObjects, true, {
      blockedEntities,
      riverCost: 28,
    });
  };

  if (npc.path.length === 0 && (npc.repathCooldown ?? 0) <= 0) {
    const p = computeDetourPath(true);
    if (p.length > 0) {
      npc.path = p;
    } else {
      npc.repathCooldown = 0.4;
    }
  }

  let rem = speedTiles * worldDt;
  let movedTotal = 0;
  let hitPlayer = false;
  let hitObstacle = false;

  if (npc.path.length > 0) {
    while (rem > 0.0001 && npc.path.length > 0) {
      const wp = npc.path[0];
      const dx = wp.x - npc.x;
      const dy = wp.y - npc.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= 0.06) {
        if (canStandAtFull(scene, wp.x, wp.y, radius, worldObjects, avoidColliders, entityId)) {
          npc.x = wp.x;
          npc.y = wp.y;
        }
        npc.path.shift();
        continue;
      }

      npc.facingDir = getFacingFromDelta(dx, dy, npc.facingDir);
      const step = Math.min(rem, dist);
      const mv = moveWithSlide(
        scene,
        npc.x,
        npc.y,
        (dx / dist) * step,
        (dy / dist) * step,
        radius,
        worldObjects,
        avoidColliders,
        entityId
      );
      npc.x = mv.x;
      npc.y = mv.y;
      movedTotal += mv.movedDist;
      rem = Math.max(0, rem - step);

      if (Math.hypot(wp.x - npc.x, wp.y - npc.y) <= 0.09) {
        npc.path.shift();
      } else if (mv.movedDist < step * 0.2) {
        if (mv.blockedByPlayer) hitPlayer = true;
        if (mv.blockedByStatic || mv.blockedByEntity) hitObstacle = true;
        break;
      }
    }
  } else if (options?.allowDirectSlideWhenNoPath !== false && distToTarget <= 2.4) {
    // Only close-range validated slide when already near target tile (never bypasses walls!)
    const step = Math.min(rem, distToTarget);
    npc.facingDir = getFacingFromDelta(target.x - npc.x, target.y - npc.y, npc.facingDir);
    const mv = moveWithSlide(
      scene,
      npc.x,
      npc.y,
      ((target.x - npc.x) / distToTarget) * step,
      ((target.y - npc.y) / distToTarget) * step,
      radius,
      worldObjects,
      avoidColliders,
      entityId
    );
    npc.x = mv.x;
    npc.y = mv.y;
    movedTotal += mv.movedDist;
    if (mv.blockedByPlayer) hitPlayer = true;
    if (mv.blockedByStatic || mv.blockedByEntity) hitObstacle = true;
  }

  if (hitPlayer && movedTotal < speedTiles * worldDt * 0.25) {
    npc.blockedTimer = (npc.blockedTimer ?? 0) + worldDt;
    if (npc.blockedTimer >= 0.72) {
      npc.blockedTimer = 0;
      npc.repathCooldown = 0.65;
      npc.path = computeDetourPath(true);
    }
  } else if (hitObstacle && movedTotal < speedTiles * worldDt * 0.2) {
    npc.blockedTimer = (npc.blockedTimer ?? 0) + worldDt;
    if (npc.blockedTimer >= 0.24) {
      npc.blockedTimer = 0;
      npc.repathCooldown = 0.45;
      npc.path = computeDetourPath(true);
    }
  } else {
    npc.blockedTimer = Math.max(0, (npc.blockedTimer ?? 0) - worldDt * 2);
  }

  npc.isMoving = movedTotal > 0.0005;
  if (npc.isMoving) {
    npc.walkCycle += movedTotal * walkCycleFactor;
  } else {
    // Smoothly ease walkCycle toward nearest neutral stance (multiples of Math.PI where sin(phase) == 0)
    const targetCycle = Math.round(npc.walkCycle / Math.PI) * Math.PI;
    const diff = targetCycle - npc.walkCycle;
    if (Math.abs(diff) > 0.005) {
      npc.walkCycle += diff * Math.min(1, worldDt * 10);
    } else {
      npc.walkCycle = targetCycle;
    }
  }

  return Math.hypot(target.x - npc.x, target.y - npc.y) <= arriveDist;
}
