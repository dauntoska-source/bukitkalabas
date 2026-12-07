import {
  ArcadeFloatingText,
  ArcadePartnerSnapshot,
  PLANTING_RACE_PLOT_SIZE,
  RacePlotSnapshot,
  RaceRacerSnapshot,
} from '../types/arcade';
import { drawFarmerCharacter, PlayerActionKind } from './characterRenderer';
import { drawArenaFloatingTextEntity, drawArenaPartnerEntity } from './arcadeRenderer';
import { TILE_SIZE } from './maps';

/**
 * Static Area 1D background features adapted for the 4x10 Planting Race arena (51x50).
 */
export function drawPlantingRaceStatic(ctx: CanvasRenderingContext2D): void {
  const s = TILE_SIZE;

  ctx.save();

  // 1. Northern canal & river details from Area 1D (ty: 3..4 across tx: 0..50)
  const riverY = 3.0 * s;
  const riverH = 2.0 * s;

  // River water gradient & bank shadows
  const riverGrad = ctx.createLinearGradient(0, riverY, 0, riverY + riverH);
  riverGrad.addColorStop(0, '#0284C7');
  riverGrad.addColorStop(0.5, '#0EA5E9');
  riverGrad.addColorStop(1, '#38BDF8');
  ctx.fillStyle = riverGrad;
  ctx.fillRect(s, riverY, 49 * s, riverH);

  // Wooden bridge over center road (tx: 24..26)
  ctx.fillStyle = '#78350F';
  ctx.fillRect(23.8 * s, riverY - 4, 3.4 * s, riverH + 8);
  ctx.strokeStyle = '#451A03';
  ctx.lineWidth = 2;
  ctx.strokeRect(23.8 * s, riverY - 4, 3.4 * s, riverH + 8);
  for (let by = riverY; by <= riverY + riverH; by += 8) {
    ctx.beginPath();
    ctx.moveTo(23.8 * s, by);
    ctx.lineTo(27.2 * s, by);
    ctx.stroke();
  }

  // 2. Center stone avenue (tx: 24..26) from ty: 5 to ty: 48
  const avenueX = 24.0 * s;
  const avenueW = 3.0 * s;
  ctx.fillStyle = '#475569';
  ctx.fillRect(avenueX, 5 * s, avenueW, 44 * s);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(avenueX, 5 * s, avenueW, 44 * s);

  // Center finish line / duel divider ribbon at ty: 26
  const ribbonY = 26 * s;
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(avenueX - 6, ribbonY - 2, avenueW + 12, 6);
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(avenueX - 6, ribbonY - 2, avenueW + 12, 6);

  // Grand Competition Archway on Center Avenue
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(avenueX - 4, 7 * s, avenueW + 8, 18);
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FDE047';
  ctx.fillText('ARENA LOMBA 4x10 · AREA 1D', avenueX + avenueW / 2, 7 * s + 13);

  // 3. Volcanic Garden Bed Borders (Left: Tim 1, Right: Tim 2, 4 cols x 10 rows each)
  const drawBedBorder = (x1: number, y1: number, x2: number, y2: number, color: string, label: string) => {
    const bx = x1 * s;
    const by = y1 * s;
    const bw = (x2 - x1 + 1) * s;
    const bh = (y2 - y1 + 1) * s;

    // Raised stone curb outside edge
    ctx.strokeStyle = 'rgba(28, 18, 12, 0.55)';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(bx - 1, by - 1, bw + 2, bh + 2);

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + 2, by + 2, bw - 4, bh - 4);

    // Bed banner
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(bx + bw / 2 - 74, by - 14, 148, 18, 5);
    ctx.fill();
    ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.fillText(label, bx + bw / 2, by - 2);

    // Stakes at corners
    const drawStake = (sx: number, sy: number) => {
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    };
    drawStake(bx + 3, by + 3);
    drawStake(bx + bw - 3, by + 3);
    drawStake(bx + 3, by + bh - 3);
    drawStake(bx + bw - 3, by + bh - 3);
  };

  // Team 1: tx: 6..20, ty: 10..42
  drawBedBorder(6, 10, 20, 42, '#E11D48', 'Lahan Tim 1 (4x10)');
  // Team 2: tx: 30..44, ty: 10..42
  drawBedBorder(30, 10, 44, 42, '#0284C7', 'Lahan Tim 2 (4x10)');

  ctx.restore();
}

/**
 * Draws a single interactive planting race plot.
 */
export function drawPlantingRacePlot(
  ctx: CanvasRenderingContext2D,
  plot: RacePlotSnapshot,
  elapsedTime: number
): void {
  const s = TILE_SIZE;
  const px = plot.tx * s;
  const py = plot.ty * s;
  const plotW = s * PLANTING_RACE_PLOT_SIZE;
  const plotH = s * PLANTING_RACE_PLOT_SIZE;
  const cx = px + plotW / 2;
  const cy = py + plotH / 2;

  ctx.save();

  // 1. Plot Base Soil Frame
  ctx.fillStyle = plot.watered ? '#261C14' : '#452A1C';
  ctx.beginPath();
  ctx.roundRect(px, py, plotW, plotH, 6);
  ctx.fill();

  ctx.strokeStyle = plot.watered ? '#0284C7' : 'rgba(120, 82, 56, 0.8)';
  ctx.lineWidth = plot.watered ? 2 : 1.5;
  ctx.stroke();

  // Water sheen reflection
  if (plot.watered) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, plotW * 0.42, plotH * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fertilized golden sparkle glow
  if (plot.fertilized) {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(px + 2, py + 2, plotW - 4, plotH - 4);
    ctx.setLineDash([]);
  }

  // 2. Crop Growth Stages
  switch (plot.stage) {
    case 'EMPTY': {
      // Clean tilled soil guide outline
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(px + 4, py + 4, plotW - 8, plotH - 8);
      ctx.setLineDash([]);
      // Mini cangkul hint
      ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.textAlign = 'center';
      ctx.fillText('Cangkul', cx, cy + 3);
      break;
    }

    case 'TILLED': {
      // Rich volcanic ridges
      ctx.strokeStyle = '#29180E';
      ctx.lineWidth = 2.4;
      for (let ly = py + 8; ly < py + plotH - 6; ly += 7) {
        ctx.beginPath();
        ctx.moveTo(px + 6, ly);
        ctx.lineTo(px + plotW - 6, ly);
        ctx.stroke();
      }
      ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#FCD34D';
      ctx.textAlign = 'center';
      ctx.fillText('Tanam', cx, cy + 3);
      break;
    }

    case 'PLANTED': {
      // Seed mound + corn seeds
      ctx.fillStyle = '#1C1917';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 5, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Yellow corn kernel seeds
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(cx - 3, cy + 3, 2.5, 0, Math.PI * 2);
      ctx.arc(cx + 3, cy + 4, 2.2, 0, Math.PI * 2);
      ctx.fill();

      if (!plot.watered) {
        ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#38BDF8';
        ctx.textAlign = 'center';
        ctx.fillText('Siram!', cx, cy - 8);
      }
      break;
    }

    case 'GROWING': {
      // Animated green corn stalk with height proportional to growProgress
      const progress = Math.max(0.15, Math.min(1.0, plot.growProgress));
      const stalkH = 14 + progress * 24;
      const sway = Math.sin(elapsedTime * 4 + plot.id) * 2;

      // Stalk
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy + 10);
      ctx.quadraticCurveTo(cx + sway * 0.5, cy + 10 - stalkH * 0.6, cx + sway, cy + 10 - stalkH);
      ctx.stroke();

      // Leaves
      const leafColor = plot.fertilized ? '#84CC16' : '#22C55E';
      ctx.fillStyle = leafColor;
      ctx.beginPath();
      ctx.ellipse(cx - 8 + sway, cy + 6 - stalkH * 0.4, 9, 3.5, -0.4, 0, Math.PI * 2);
      ctx.ellipse(cx + 8 + sway, cy + 4 - stalkH * 0.6, 10, 4, 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Growth progress bar underneath
      const barW = plotW - 12;
      const barH = 4;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fillRect(px + 6, py + plotH - 8, barW, barH);
      ctx.fillStyle = plot.fertilized ? '#EAB308' : '#22C55E';
      ctx.fillRect(px + 6, py + plotH - 8, barW * progress, barH);
      break;
    }

    case 'READY': {
      // Golden harvest-ready corn stalk
      const sway = Math.sin(elapsedTime * 5 + plot.id) * 2.5;

      // Glowing aura
      const pulse = 0.75 + Math.sin(elapsedTime * 6 + plot.id) * 0.25;
      ctx.fillStyle = `rgba(250, 204, 21, ${0.35 * pulse})`;
      ctx.beginPath();
      ctx.arc(cx, cy - 4, plotW * 0.48, 0, Math.PI * 2);
      ctx.fill();

      // Full Stalk
      ctx.strokeStyle = '#166534';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 10);
      ctx.quadraticCurveTo(cx + sway * 0.5, cy - 8, cx + sway, cy - 24);
      ctx.stroke();

      // Lush Leaves
      ctx.fillStyle = '#65A30D';
      ctx.beginPath();
      ctx.ellipse(cx - 10 + sway, cy - 2, 11, 4, -0.45, 0, Math.PI * 2);
      ctx.ellipse(cx + 10 + sway, cy - 8, 12, 4.2, 0.45, 0, Math.PI * 2);
      ctx.fill();

      // Plump Golden Corn Cobs
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#854D0E';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(cx - 5 + sway, cy - 14, 10, 15, 4);
      ctx.fill();
      ctx.stroke();

      // Floating "PANEN!" badge
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.roundRect(cx - 24, py - 12, 48, 16, 4);
      ctx.fill();
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText('PANEN!', cx, py);
      break;
    }
  }

  ctx.restore();
}

/**
 * Draws a racer character entity with overhead score badge and tool animation.
 */
export function drawPlantingRacerEntity(
  ctx: CanvasRenderingContext2D,
  racer: RaceRacerSnapshot,
  isLocal: boolean,
  elapsedTime: number
): void {
  const s = TILE_SIZE;
  const px = racer.x * s;
  const py = racer.y * s;

  ctx.save();

  // Halo indicator
  ctx.strokeStyle = racer.team === 1 ? 'rgba(244, 63, 94, 0.85)' : 'rgba(56, 189, 248, 0.85)';
  ctx.lineWidth = isLocal ? 2.8 : 2.0;
  ctx.beginPath();
  ctx.ellipse(px, py + 2, 18, 7.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Action kind mapping
  let actionKind: PlayerActionKind = 'NONE';
  if (racer.currentAction === 'TILL') actionKind = 'HOE';
  else if (racer.currentAction === 'WATER') actionKind = 'WATER';
  else if (racer.currentAction === 'HARVEST') actionKind = 'HARVEST';
  else if (racer.currentAction === 'PLANT' || racer.currentAction === 'FERTILIZE') actionKind = 'HARVEST';

  drawFarmerCharacter(ctx, {
    x: px,
    y: py,
    facingDir: racer.facingDir,
    walkCycle: racer.walkCycle,
    isMoving: racer.isMoving,
    actionKind,
    actionProgress: racer.actionTimer > 0 ? 1 - racer.actionTimer / 0.35 : 0,
    selectedItemId:
      racer.currentAction === 'TILL'
        ? 'tool_hoe'
        : racer.currentAction === 'WATER'
        ? 'tool_watering_can'
        : racer.currentAction === 'HARVEST'
        ? 'tool_scythe'
        : '',
    elapsedTime,
  });

  // Overhead score badge
  ctx.translate(px, py - 68);
  const badgeLabel = `${racer.playerName} · ${racer.score} Poin`;
  ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  const tw = Math.max(76, ctx.measureText(badgeLabel).width + 16);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.roundRect(-tw / 2, -14, tw, 20, 5);
  ctx.fill();

  ctx.fillStyle = racer.team === 1 ? '#FDA4AF' : '#7DD3FC';
  ctx.fillText(badgeLabel, 0, 0);

  ctx.restore();
}

/**
 * Draws all dynamic Planting Race arena effects, plots, and racers.
 */
export function drawPlantingRaceEffects(
  ctx: CanvasRenderingContext2D,
  racePlots: RacePlotSnapshot[] | undefined,
  racers: [RaceRacerSnapshot, RaceRacerSnapshot] | undefined,
  partners: [ArcadePartnerSnapshot, ArcadePartnerSnapshot] | undefined,
  floatingTexts: ArcadeFloatingText[] | undefined,
  localUid: string,
  elapsedTime: number
): void {
  // 1. Draw all race plots
  if (racePlots) {
    for (const plot of racePlots) {
      drawPlantingRacePlot(ctx, plot, elapsedTime);
    }
  }

  // 2. Draw autonomous partner NPCs
  if (partners) {
    for (const partner of partners) {
      drawArenaPartnerEntity(ctx, partner, elapsedTime);
    }
  }

  // 3. Draw racer players
  if (racers) {
    for (const racer of racers) {
      drawPlantingRacerEntity(ctx, racer, racer.uid === localUid, elapsedTime);
    }
  }

  // 4. Draw floating text score popups
  if (floatingTexts) {
    for (const ft of floatingTexts) {
      drawArenaFloatingTextEntity(ctx, ft);
    }
  }
}
