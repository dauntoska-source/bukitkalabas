import {
  ARCADE_ARENA_BOUNDS,
  ArcadeFighterSnapshot,
  ArcadeFloatingText,
  ArcadeMatchSnapshot,
  ArcadePartnerSnapshot,
  ArcadeProjectileSnapshot,
  ArcadeSlashSnapshot,
  ArcadeWeaponId,
} from '../types/arcade';
import { drawBangDwiCharacter } from './bangDwiRenderer';
import { drawFarmerCharacter, PlayerActionKind } from './characterRenderer';
import { drawPakHartoCharacter } from './hartoRiniRenderer';
import { TILE_SIZE } from './maps';
import { drawNidyaCharacter, drawRobotApiBodyguard } from './nidyaRenderer';
import { drawBrownRobot } from './robotRenderer';
import { drawPakSenoAtPos } from './senoRanch';
import { drawTetehTinaCharacter } from './tetehTinaRenderer';
import { drawVidiaCharacter } from './vidiaRenderer';
import { drawWahyuCharacter } from './wahyuRenderer';

const projectileGlowCache = new Map<string, HTMLCanvasElement>();

function getProjectileGlowStamp(coreColor: string, midColor: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `${coreColor}|${midColor}`;
  const existing = projectileGlowCache.get(key);
  if (existing) return existing;
  if (projectileGlowCache.size > 24) {
    projectileGlowCache.clear();
  }
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gCtx = c.getContext('2d');
  if (!gCtx) return null;
  const half = size / 2;
  const g = gCtx.createRadialGradient(half, half, 1, half, half, half);
  g.addColorStop(0, coreColor);
  g.addColorStop(0.45, midColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  gCtx.fillStyle = g;
  gCtx.beginPath();
  gCtx.arc(half, half, half, 0, Math.PI * 2);
  gCtx.fill();
  projectileGlowCache.set(key, c);
  return c;
}

function mapWeaponToPlayerAction(weaponId: ArcadeWeaponId | null): PlayerActionKind {
  switch (weaponId) {
    case 'tool_hoe':
      return 'HOE';
    case 'tool_watering_can':
      return 'WATER';
    case 'tool_axe':
      return 'AXE';
    case 'tool_scythe':
      return 'SCYTHE';
    case 'buah_kalabas':
      return 'HARVEST';
    default:
      return 'NONE';
  }
}

/**
 * Draws the Area 2B static rocky mountain rim around the perimeter outside the ring.
 */
export function drawArcadeArenaCliffStatic(ctx: CanvasRenderingContext2D): void {
  const s = TILE_SIZE;
  const minX = ARCADE_ARENA_BOUNDS.ringMinX * s;
  const maxX = ARCADE_ARENA_BOUNDS.ringMaxX * s;
  const minY = ARCADE_ARENA_BOUNDS.ringMinY * s;
  const maxY = ARCADE_ARENA_BOUNDS.ringMaxY * s;

  // Outer cliff backdrop shading outside the battle ring
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
  ctx.fillRect(0, 0, ARCADE_ARENA_BOUNDS.width * s, minY - 12);
  ctx.fillRect(0, maxY + 12, ARCADE_ARENA_BOUNDS.width * s, ARCADE_ARENA_BOUNDS.height * s - (maxY + 12));
  ctx.fillRect(0, minY - 12, minX - 12, maxY - minY + 24);
  ctx.fillRect(maxX + 12, minY - 12, ARCADE_ARENA_BOUNDS.width * s - (maxX + 12), maxY - minY + 24);

  // Granite spires strictly along outer top & bottom margins (never inside ring)
  const drawRimPeak = (cx: number, by: number, hw: number, hh: number, flipShade = false) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.5)';
    ctx.beginPath();
    ctx.ellipse(cx, by + 6, hw * 0.9, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createLinearGradient(cx - hw, by - hh, cx + hw, by);
    grad.addColorStop(0, flipShade ? '#64748B' : '#94A3B8');
    grad.addColorStop(0.5, '#475569');
    grad.addColorStop(1, '#1E293B');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - hw, by);
    ctx.lineTo(cx - hw * 0.52, by - hh * 0.72);
    ctx.lineTo(cx, by - hh);
    ctx.lineTo(cx + hw * 0.58, by - hh * 0.65);
    ctx.lineTo(cx + hw, by);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(77, 124, 15, 0.6)';
    ctx.beginPath();
    ctx.ellipse(cx - hw * 0.18, by - hh * 0.24, hw * 0.26, 7, -0.1, 0, Math.PI * 2);
    ctx.fill();
  };

  for (let tx = 2.5; tx <= 39.5; tx += 5.2) {
    drawRimPeak(tx * s, 2.7 * s, 96, 86, Math.round(tx) % 2 === 0);
  }
  for (let tx = 3.0; tx <= 39.5; tx += 5.6) {
    drawRimPeak(tx * s, 40.9 * s, 92, 68, Math.round(tx) % 2 === 1);
  }

  // Subtle championship ring canvas mat & center duel crest inside the ring
  const ringW = maxX - minX;
  const ringH = maxY - minY;
  const centerX = (minX + maxX) * 0.5;
  const centerY = (minY + maxY) * 0.5;

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.16)';
  ctx.lineWidth = 3;
  ctx.strokeRect(minX + 18, minY + 18, ringW - 36, ringH - 36);

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(centerX, centerY, s * 3.4, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(centerX, minY + 18);
  ctx.lineTo(centerX, maxY - 18);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Corner zone accents (Team 1 Crimson West, Team 2 Sky East)
  ctx.fillStyle = 'rgba(244, 63, 94, 0.12)';
  ctx.beginPath();
  ctx.arc(minX + s * 2.2, centerY, s * 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.beginPath();
  ctx.arc(maxX - s * 2.2, centerY, s * 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draws the 3D-styled championship ring ropes & corner/side posts around all 4 edges of the arena.
 * Pass `layer: 'BACK'` for the top wall ropes before characters, and `'FRONT'` for sides/bottom.
 */
export function drawArcadeArenaRingRopes(
  ctx: CanvasRenderingContext2D,
  elapsedTime: number,
  layer: 'BACK' | 'FRONT'
): void {
  const s = TILE_SIZE;
  const minX = ARCADE_ARENA_BOUNDS.ringMinX * s;
  const maxX = ARCADE_ARENA_BOUNDS.ringMaxX * s;
  const minY = ARCADE_ARENA_BOUNDS.ringMinY * s;
  const maxY = ARCADE_ARENA_BOUNDS.ringMaxY * s;

  const drawRopeRun = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    ropeColor: string,
    glowColor: string,
    isVertical = false
  ) => {
    const heights = [12, 24, 36];
    for (let i = 0; i < heights.length; i++) {
      const h = heights[i];
      ctx.save();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = isVertical ? 5.2 : 5.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1 - h + 2);
      ctx.lineTo(x2, y2 - h + 2);
      ctx.stroke();

      ctx.strokeStyle = glowColor;
      ctx.lineWidth = (isVertical ? 3.4 : 3.8) + (i === 1 ? 4.5 : 7);
      ctx.globalAlpha = i === 1 ? 0.45 : 0.65;
      ctx.beginPath();
      ctx.moveTo(x1, y1 - h);
      ctx.lineTo(x2, y2 - h);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.strokeStyle = i === 1 ? '#F8FAFC' : ropeColor;
      ctx.lineWidth = isVertical ? 3.4 : 3.8;
      ctx.beginPath();
      ctx.moveTo(x1, y1 - h);
      ctx.lineTo(x2, y2 - h);
      ctx.stroke();
      ctx.restore();
    }
  };

  const drawPost = (px: number, py: number, padColor: string, isCorner = false) => {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.ellipse(px, py + 4, isCorner ? 13 : 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Steel post shaft
    ctx.fillStyle = '#334155';
    ctx.fillRect(px - (isCorner ? 6 : 4), py - 44, isCorner ? 12 : 8, 46);

    // Padded turnbuckle sleeve on corner posts
    if (isCorner) {
      ctx.fillStyle = padColor;
      ctx.beginPath();
      ctx.roundRect(px - 9, py - 40, 18, 30, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Glowing cap
    const pulse = 0.72 + Math.sin(elapsedTime * 3.5 + px * 0.01) * 0.25;
    ctx.fillStyle = padColor;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(px, py - 45, isCorner ? 6.5 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  if (layer === 'BACK') {
    // Top perimeter ring wall
    drawRopeRun(minX, minY, maxX, minY, '#F59E0B', 'rgba(245, 158, 11, 0.45)');
    for (let x = minX + s * 6; x < maxX - s * 2; x += s * 6) {
      drawPost(x, minY, '#F59E0B', false);
    }
    drawPost(minX, minY, '#E11D48', true);
    drawPost(maxX, minY, '#0284C7', true);
    return;
  }

  // Side walls & bottom perimeter ring wall
  drawRopeRun(minX, minY, minX, maxY, '#F43F5E', 'rgba(244, 63, 94, 0.45)', true);
  drawRopeRun(maxX, minY, maxX, maxY, '#38BDF8', 'rgba(56, 189, 248, 0.45)', true);
  for (let y = minY + s * 6; y < maxY - s * 2; y += s * 6) {
    drawPost(minX, y, '#F43F5E', false);
    drawPost(maxX, y, '#38BDF8', false);
  }

  drawRopeRun(minX, maxY, maxX, maxY, '#F59E0B', 'rgba(245, 158, 11, 0.45)');
  for (let x = minX + s * 6; x < maxX - s * 2; x += s * 6) {
    drawPost(x, maxY, '#F59E0B', false);
  }
  drawPost(minX, maxY, '#E11D48', true);
  drawPost(maxX, maxY, '#0284C7', true);
}

function drawArenaOverheadHud(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  screenY: number,
  name: string,
  hp: number,
  maxHp: number,
  team: 1 | 2,
  isLocal: boolean,
  offsetY = -88,
  subLabel?: string
): void {
  const ratio = maxHp > 0 ? Math.max(0, Math.min(1, hp / maxHp)) : 0;
  const barW = 64;
  const barH = 7;

  ctx.save();
  ctx.translate(screenX, screenY + offsetY);

  // Team badge + Name
  ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const label = isLocal ? `${name} (Kamu)` : name;
  const tw = Math.max(barW + 8, ctx.measureText(label).width + 12);

  ctx.fillStyle = 'rgba(12, 10, 9, 0.82)';
  ctx.beginPath();
  ctx.roundRect(-tw / 2, -26, tw, subLabel ? 26 : 16, 4);
  ctx.fill();

  ctx.fillStyle = team === 1 ? '#FDA4AF' : '#7DD3FC';
  ctx.fillText(label, 0, -12);

  if (subLabel) {
    ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#FCD34D';
    ctx.fillText(subLabel, 0, -2);
  }

  // HP Bar track
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.beginPath();
  ctx.roundRect(-barW / 2 - 1, -7, barW + 2, barH + 2, 3);
  ctx.fill();

  ctx.fillStyle =
    hp <= 0 ? '#475569' : team === 1 ? '#F43F5E' : '#0EA5E9';
  if (ratio > 0) {
    ctx.beginPath();
    ctx.roundRect(-barW / 2, -6, Math.max(3, barW * ratio), barH, 2.5);
    ctx.fill();
  }

  ctx.restore();
}

export function drawArenaFighterEntity(
  ctx: CanvasRenderingContext2D,
  fighter: ArcadeFighterSnapshot,
  isLocal: boolean,
  elapsedTime: number
): void {
  const px = fighter.x * TILE_SIZE;
  const py = fighter.y * TILE_SIZE;

  ctx.save();
  if (fighter.hitFlash > 0) {
    ctx.fillStyle = `rgba(239, 68, 68, ${0.38 * fighter.hitFlash})`;
    ctx.beginPath();
    ctx.ellipse(px, py - 24, 24, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (fighter.slowTimer > 0) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.beginPath();
    ctx.ellipse(px, py + 2, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Team ring halo under fighter feet
  ctx.strokeStyle = fighter.team === 1 ? 'rgba(244, 63, 94, 0.72)' : 'rgba(56, 189, 248, 0.72)';
  ctx.lineWidth = isLocal ? 2.6 : 2;
  ctx.beginPath();
  ctx.ellipse(px, py + 2, 18, 7.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  const actionKind = fighter.attackAnim > 0 ? mapWeaponToPlayerAction(fighter.attackKind) : 'NONE';
  const actionProgress = fighter.attackAnim > 0 ? 1 - fighter.attackAnim : 0;

  drawFarmerCharacter(ctx, {
    x: px,
    y: py,
    facingDir: fighter.facingDir,
    walkCycle: fighter.walkCycle,
    isMoving: fighter.isMoving,
    actionKind,
    actionProgress,
    selectedItemId: fighter.activeWeapon,
    elapsedTime,
  });

  drawArenaOverheadHud(
    ctx,
    px,
    py,
    fighter.playerName,
    fighter.hp,
    fighter.maxHp,
    fighter.team,
    isLocal,
    -76
  );

  ctx.restore();
}

export function drawArenaPartnerEntity(
  ctx: CanvasRenderingContext2D,
  partner: ArcadePartnerSnapshot,
  elapsedTime: number
): void {
  const px = partner.x * TILE_SIZE;
  const py = partner.y * TILE_SIZE;
  const isKo = partner.hp <= 0 || partner.koRespawnTimer > 0;

  ctx.save();
  if (isKo) {
    ctx.globalAlpha = 0.42;
  }
  if (partner.hitFlash > 0) {
    ctx.fillStyle = `rgba(239, 68, 68, ${0.36 * partner.hitFlash})`;
    ctx.beginPath();
    ctx.ellipse(px, py - 22, 23, 32, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Team ring halo under partner feet
  ctx.strokeStyle = partner.team === 1 ? 'rgba(251, 113, 133, 0.6)' : 'rgba(56, 189, 248, 0.6)';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.ellipse(px, py + 2, 17, 7, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  switch (partner.partnerId) {
    case 'robot_tanah':
      drawBrownRobot(ctx, {
        x: partner.x,
        y: partner.y,
        facingDir: partner.facingDir,
        isMoving: partner.isMoving && !isKo,
        walkCycle: partner.walkCycle,
        hp: Math.max(0, partner.hp),
        maxHp: partner.maxHp,
        owned: true,
        defeatedToday: isKo,
        inCombat: !isKo,
        hitFlash: partner.hitFlash,
        attackAnim: partner.attackAnim,
        elapsedTime,
      });
      break;
    case 'robot_api':
      drawRobotApiBodyguard(ctx, {
        x: partner.x,
        y: partner.y,
        facingDir: partner.facingDir,
        isMoving: partner.isMoving && !isKo,
        walkCycle: partner.walkCycle,
        elapsedTime,
      });
      break;
    case 'vidia':
      drawVidiaCharacter(ctx, {
        x: partner.x,
        y: partner.y,
        facingDir: partner.facingDir,
        isMoving: partner.isMoving && !isKo,
        walkCycle: partner.walkCycle,
        elapsedTime,
      });
      break;
    case 'nidya':
      drawNidyaCharacter(ctx, {
        x: partner.x,
        y: partner.y,
        facingDir: partner.facingDir,
        isMoving: partner.isMoving && !isKo,
        walkCycle: partner.walkCycle,
        elapsedTime,
      });
      break;
    case 'seno':
      drawPakSenoAtPos(ctx, {
        x: partner.x,
        y: partner.y,
        facingDir: partner.facingDir,
        isMoving: partner.isMoving && !isKo,
        walkCycle: partner.walkCycle,
        elapsedTime,
        showLabel: false,
      });
      break;
    case 'wahyu':
      drawWahyuCharacter(ctx, {
        x: partner.x,
        y: partner.y,
        facingDir: partner.facingDir,
        isMoving: partner.isMoving && !isKo,
        walkCycle: partner.walkCycle,
        elapsedTime,
      });
      break;
    case 'bang_dwi':
      drawBangDwiCharacter(ctx, {
        x: partner.x,
        y: partner.y,
        facingDir: partner.facingDir,
        isMoving: partner.isMoving && !isKo,
        walkCycle: partner.walkCycle,
        elapsedTime,
        isNight: false,
      });
      break;
    case 'teteh_tina':
      drawTetehTinaCharacter(ctx, {
        x: partner.x,
        y: partner.y,
        facingDir: partner.facingDir,
        isMoving: partner.isMoving && !isKo,
        walkCycle: partner.walkCycle,
        elapsedTime,
      });
      break;
    case 'harto_rini':
      drawPakHartoCharacter(ctx, {
        x: partner.x,
        y: partner.y,
        facingDir: partner.facingDir,
        isMoving: partner.isMoving && !isKo,
        walkCycle: partner.walkCycle,
        elapsedTime,
      });
      break;
  }

  ctx.globalAlpha = 1;
  const barOffset =
    partner.partnerId === 'robot_tanah' || partner.partnerId === 'robot_api' ? -122 : -92;
  drawArenaOverheadHud(
    ctx,
    px,
    py,
    partner.name,
    partner.hp,
    partner.maxHp,
    partner.team,
    false,
    barOffset,
    isKo ? `KO · Bangkit ${Math.ceil(partner.koRespawnTimer)}d` : 'Partner AI'
  );

  ctx.restore();
}

function drawArenaProjectile(
  ctx: CanvasRenderingContext2D,
  proj: ArcadeProjectileSnapshot,
  elapsedTime: number
): void {
  const px = proj.x * TILE_SIZE;
  const py = proj.y * TILE_SIZE - 18;
  const r = Math.max(6, proj.radius * TILE_SIZE * 0.52);

  ctx.save();
  ctx.translate(px, py);

  if (proj.kind === 'KALABAS' || proj.kind === 'COIN') {
    ctx.rotate(elapsedTime * 11 + proj.x);
    // Ground shadow beneath thrown kalabas
    ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 18, r * 0.85, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glowing gourd body
    ctx.fillStyle = proj.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.84, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(254, 240, 138, 0.52)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.22, -r * 0.2, r * 0.48, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#14532D';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Stem nub
    ctx.fillStyle = '#78350F';
    ctx.fillRect(-2, -r * 0.95, 4, 4);
  } else if (proj.kind === 'WATER') {
    const ang = Math.atan2(proj.vy, proj.vx);
    ctx.rotate(ang);
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.5, r * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.ellipse(r * 0.45, 0, r * 0.68, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (proj.kind === 'CHILI') {
    const ang = Math.atan2(proj.vy, proj.vx);
    ctx.rotate(ang);
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.moveTo(r * 1.2, 0);
    ctx.quadraticCurveTo(0, -r * 0.7, -r, -r * 0.2);
    ctx.quadraticCurveTo(-r * 0.6, r * 0.6, r * 1.2, 0);
    ctx.fill();
  } else {
    // FIRE / LASER / STONE
    const glowR = r * 1.6;
    const stamp = getProjectileGlowStamp('#FFFFFF', proj.color);
    if (stamp) {
      ctx.drawImage(stamp, -glowR, -glowR, glowR * 2, glowR * 2);
    } else {
      ctx.fillStyle = proj.color;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawArenaSlash(ctx: CanvasRenderingContext2D, slash: ArcadeSlashSnapshot): void {
  const px = slash.x * TILE_SIZE;
  const py = slash.y * TILE_SIZE - 16;
  const r = slash.radius * TILE_SIZE;
  const alpha = slash.maxLife > 0 ? Math.max(0, Math.min(1, slash.life / slash.maxLife)) : 0;

  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(slash.angle);
  ctx.lineCap = 'round';

  // Soft outer aura replacing expensive shadowBlur
  ctx.globalAlpha = alpha * 0.3;
  ctx.strokeStyle = slash.color;
  ctx.lineWidth = 15 * alpha + 5;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.85, -0.95, 0.95);
  ctx.stroke();

  ctx.globalAlpha = alpha * 0.85;
  ctx.strokeStyle = slash.color;
  ctx.lineWidth = 8 * alpha + 2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.85, -0.95, 0.95);
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.85, -0.8, 0.8);
  ctx.stroke();

  ctx.restore();
}

function drawArenaFloatingTextEntity(ctx: CanvasRenderingContext2D, ft: ArcadeFloatingText): void {
  const px = ft.x * TILE_SIZE;
  const py = ft.y * TILE_SIZE;
  const alpha = ft.maxLife > 0 ? Math.max(0, Math.min(1, ft.life / ft.maxLife)) : 0;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(px, py);

  ctx.font = '800 15px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 4.5;
  ctx.strokeText(ft.text, 0, 0);

  ctx.fillStyle = ft.color;
  ctx.fillText(ft.text, 0, 0);

  ctx.restore();
}

export function drawArcadeArenaEffects(
  ctx: CanvasRenderingContext2D,
  snapshot: ArcadeMatchSnapshot,
  elapsedTime: number
): void {
  for (const slash of snapshot.slashes) {
    drawArenaSlash(ctx, slash);
  }
  for (const proj of snapshot.projectiles) {
    drawArenaProjectile(ctx, proj, elapsedTime);
  }
  for (const ft of snapshot.floatingTexts ?? []) {
    drawArenaFloatingTextEntity(ctx, ft);
  }
}
