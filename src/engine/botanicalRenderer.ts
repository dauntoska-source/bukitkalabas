import { CROPS } from '../data/cropsAndItems';
import { PlotState, WorldObject } from '../types/game';
import {
  getCachedFruitTreeSprite,
  getCachedJatiTreeSprite,
  getCachedKalabasTreeSprite,
  preloadFruitTreeSprite,
  preloadJatiTreeSprite,
  preloadKalabasTreeSprite,
} from '../utils/spriteLoader';
import { TILE_SIZE } from './maps';

// ============================================================================
// COHERENT WIND FIELD & 2.5D NATURALISTIC BOTANICAL HELPERS
// ============================================================================
function getWindForce(wx: number, wy: number, elapsedTime: number): number {
  const gust = Math.sin(elapsedTime * 1.15 + wx * 0.014 + wy * 0.009);
  const eddy = Math.sin(elapsedTime * 2.85 + wx * 0.042 - wy * 0.031) * 0.38;
  const micro = Math.cos(elapsedTime * 4.4 + wx * 0.08 + wy * 0.05) * 0.14;
  return (gust + eddy + micro) * 2.15;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Natural 2.5D gradient-shaded leaf blade with soft tonal rim, midrib vein,
 * and subtle lateral venation (zero rigid cartoon borders).
 */
function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  wid: number,
  angle: number,
  fill: string,
  highlight?: string,
  edgeTone = 'rgba(14, 58, 30, 0.42)'
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const grad = ctx.createLinearGradient(0, -wid, len, wid);
  grad.addColorStop(0, highlight ?? fill);
  grad.addColorStop(0.55, fill);
  grad.addColorStop(1, 'rgba(10, 46, 24, 0.92)');

  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.28, -wid * 1.05, len * 0.72, -wid * 0.68, len, 0);
  ctx.bezierCurveTo(len * 0.72, wid * 0.68, len * 0.28, wid * 1.05, 0, 0);
  ctx.closePath();
  ctx.fill();

  // Soft sunlit lamina gradient overlay
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = edgeTone;
  ctx.lineWidth = 0.7;
  ctx.stroke();

  // Midrib & delicate curved lateral veins
  ctx.strokeStyle = highlight ?? 'rgba(220, 252, 231, 0.52)';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(len * 0.08, 0);
  ctx.quadraticCurveTo(len * 0.5, -wid * 0.08, len * 0.88, 0);
  if (len >= 10) {
    ctx.moveTo(len * 0.35, 0);
    ctx.lineTo(len * 0.52, -wid * 0.42);
    ctx.moveTo(len * 0.35, 0);
    ctx.lineTo(len * 0.52, wid * 0.42);
    ctx.moveTo(len * 0.62, 0);
    ctx.lineTo(len * 0.76, -wid * 0.3);
  }
  ctx.stroke();

  ctx.restore();
}

function drawPlantGroundShadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number) {
  const grad = ctx.createRadialGradient(cx + 1.5, cy, rx * 0.15, cx + 1.5, cy, rx);
  grad.addColorStop(0, 'rgba(18, 12, 8, 0.34)');
  grad.addColorStop(0.65, 'rgba(18, 12, 8, 0.14)');
  grad.addColorStop(1, 'rgba(18, 12, 8, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(cx + 1.5, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSeedStage(
  ctx: CanvasRenderingContext2D,
  cropId: string,
  cx: number,
  cy: number,
  watered: boolean
) {
  // Organic 3D soil mound cradling the planted seeds
  const moundGrad = ctx.createRadialGradient(cx - 2, cy + 5, 2, cx, cy + 7, 13);
  moundGrad.addColorStop(0, watered ? 'rgba(56, 35, 22, 0.75)' : 'rgba(116, 79, 48, 0.72)');
  moundGrad.addColorStop(1, 'rgba(30, 18, 10, 0)');
  ctx.fillStyle = moundGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 7, 13, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (cropId === 'padi_sawah' || cropId === 'kangkung') {
    const puddleGrad = ctx.createRadialGradient(cx - 2, cy + 5, 2, cx, cy + 6, 15);
    puddleGrad.addColorStop(0, 'rgba(125, 211, 252, 0.42)');
    puddleGrad.addColorStop(0.7, 'rgba(14, 165, 233, 0.25)');
    puddleGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
    ctx.fillStyle = puddleGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, 15.5, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cropId === 'padi_sawah' ? '#EAB308' : '#34D399';
    for (const [ox, oy, ang] of [
      [-6, 5, -0.35],
      [0.5, 7, 0.22],
      [6, 4, 0.48],
      [-2, 3, -0.52],
    ]) {
      ctx.save();
      ctx.translate(cx + ox, cy + oy);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.7, 1.35, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return;
  }

  if (cropId === 'singkong') {
    ctx.save();
    ctx.translate(cx, cy + 7);
    ctx.rotate(-0.24);
    const stemGrad = ctx.createLinearGradient(-2.5, 0, 2.5, 0);
    stemGrad.addColorStop(0, '#B45309');
    stemGrad.addColorStop(0.5, '#92400E');
    stemGrad.addColorStop(1, '#451A03');
    ctx.fillStyle = stemGrad;
    roundRect(ctx, -2.5, -11, 5, 13, 1.8);
    ctx.fill();
    ctx.fillStyle = '#84CC16';
    ctx.beginPath();
    ctx.ellipse(2.6, -8.2, 2.4, 1.4, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (cropId === 'bawang_merah' || cropId === 'talas') {
    const bulbColor = cropId === 'bawang_merah' ? '#A21CAF' : '#7C3AED';
    const bulbHi = cropId === 'bawang_merah' ? '#F0ABFC' : '#C4B5FD';
    const tipColor = cropId === 'bawang_merah' ? '#84CC16' : '#4ADE80';
    for (const [bx, by, rx, ry] of [
      [cx - 4, cy + 6, 4.2, 3.6],
      [cx + 4, cy + 6.5, 3.8, 3.3],
    ]) {
      const bGrad = ctx.createRadialGradient(bx - 1, by - 1, 0.5, bx, by, rx);
      bGrad.addColorStop(0, bulbHi);
      bGrad.addColorStop(0.65, bulbColor);
      bGrad.addColorStop(1, '#3B0764');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tipColor;
      ctx.beginPath();
      ctx.moveTo(bx - 1.2, by - ry + 0.5);
      ctx.quadraticCurveTo(bx - 0.5, by - ry - 4.5, bx + 0.5, by - ry - 5);
      ctx.lineTo(bx + 1.4, by - ry + 0.5);
      ctx.fill();
    }
    return;
  }

  const seedColor =
    cropId === 'jagung_manis'
      ? '#FACC15'
      : cropId === 'kacang_tanah'
      ? '#D97706'
      : cropId === 'kedelai'
      ? '#FDE047'
      : '#E7B98A';

  for (const [ox, oy, r] of [
    [-6, 5, 2.2],
    [0, 6.5, 2.4],
    [6, 4.5, 2.1],
    [-1, 2.5, 1.9],
  ]) {
    ctx.fillStyle = seedColor;
    ctx.strokeStyle = 'rgba(69, 26, 3, 0.55)';
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.ellipse(cx + ox, cy + oy, r + 0.4, r - 0.3, ox * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawSproutStage(
  ctx: CanvasRenderingContext2D,
  cropId: string,
  cx: number,
  cy: number,
  sway: number,
  sproutColor: string,
  leafColor: string
) {
  drawPlantGroundShadow(ctx, cx, cy + 8, 8.5, 3.2);

  if (cropId === 'padi_sawah' || cropId === 'kangkung' || cropId === 'bawang_merah') {
    ctx.lineCap = 'round';
    for (const [ox, h] of [
      [-5, 14],
      [-1.5, 16.5],
      [2, 15.5],
      [5.5, 13],
    ]) {
      ctx.strokeStyle = ox < 0 ? leafColor : sproutColor;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy + 7.5);
      ctx.quadraticCurveTo(
        cx + ox + sway * 0.45,
        cy + 1,
        cx + ox * 1.25 + sway * 0.8,
        cy + 7.5 - h
      );
      ctx.stroke();
    }
    return;
  }

  if (cropId === 'talas') {
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 8);
    ctx.quadraticCurveTo(cx + sway * 0.25, cy + 2, cx + sway * 0.45, cy - 4);
    ctx.stroke();
    drawLeaf(ctx, cx + sway * 0.45, cy - 4, 8.5, 4.2, -0.35 + sway * 0.03, sproutColor, '#A7F3D0');
    return;
  }

  ctx.strokeStyle = leafColor;
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 8);
  ctx.quadraticCurveTo(cx + sway * 0.15, cy + 3, cx + sway * 0.35, cy - 1);
  ctx.stroke();

  drawLeaf(ctx, cx + sway * 0.35, cy - 1, 9.5, 3.9, -2.5 + sway * 0.03, sproutColor, '#BEF264');
  drawLeaf(ctx, cx + sway * 0.35, cy - 1, 9.5, 3.9, -0.58 + sway * 0.03, sproutColor, '#BEF264');
}

function drawGrowingCrop(
  ctx: CanvasRenderingContext2D,
  cropId: string,
  cx: number,
  cy: number,
  sway: number,
  sprout: string,
  leaf: string
) {
  drawPlantGroundShadow(ctx, cx, cy + 9, 13, 4.5);

  switch (cropId) {
    case 'jagung_manis': {
      const stalkGrad = ctx.createLinearGradient(cx - 2, cy - 16, cx + 2, cy + 10);
      stalkGrad.addColorStop(0, '#4ADE80');
      stalkGrad.addColorStop(1, '#14532D');
      ctx.strokeStyle = stalkGrad;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 10);
      ctx.quadraticCurveTo(cx + sway * 0.4, cy - 4, cx + sway * 0.85, cy - 17);
      ctx.stroke();
      drawLeaf(ctx, cx, cy + 4, 14.5, 4.3, -2.65 + sway * 0.02, leaf, sprout);
      drawLeaf(ctx, cx, cy + 2, 14.5, 4.3, -0.45 + sway * 0.02, leaf, sprout);
      drawLeaf(ctx, cx + sway * 0.45, cy - 5, 13.5, 3.9, -2.45 + sway * 0.03, sprout, '#D9F99D');
      drawLeaf(ctx, cx + sway * 0.45, cy - 6, 13.5, 3.9, -0.6 + sway * 0.03, sprout, '#D9F99D');
      break;
    }
    case 'padi_sawah': {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 8, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = -3; i <= 3; i++) {
        ctx.strokeStyle = i % 2 === 0 ? leaf : sprout;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(cx + i * 2.9, cy + 9);
        ctx.quadraticCurveTo(
          cx + i * 3.5 + sway * 0.5,
          cy - 2,
          cx + i * 4.8 + sway * 1.0,
          cy - 13 + Math.abs(i)
        );
        ctx.stroke();
      }
      break;
    }
    case 'kangkung': {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 8, 15, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const [ox, ang] of [
        [-7, -2.3],
        [-3, -1.9],
        [2, -1.3],
        [7, -0.8],
      ]) {
        drawLeaf(ctx, cx + ox * 0.5 + sway * 0.3, cy + 6, 14, 3.6, ang + sway * 0.02, leaf, sprout);
      }
      break;
    }
    case 'talas': {
      for (const [ox, oy, sz] of [
        [-7.5, -2, 8.2],
        [7.5, -1, 8.2],
        [0, -8, 10.2],
      ]) {
        ctx.strokeStyle = '#4D7C0F';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 9);
        ctx.quadraticCurveTo(cx + ox * 0.3, cy + 2, cx + ox + sway * 0.45, cy + oy);
        ctx.stroke();

        const lx = cx + ox + sway * 0.45;
        const ly = cy + oy - 2;
        const leafGrad = ctx.createRadialGradient(lx - sz * 0.25, ly - sz * 0.2, 1, lx, ly, sz);
        leafGrad.addColorStop(0, sprout);
        leafGrad.addColorStop(0.65, leaf);
        leafGrad.addColorStop(1, '#064E3B');
        ctx.fillStyle = leafGrad;
        ctx.beginPath();
        ctx.ellipse(lx, ly, sz, sz * 0.78, ox * 0.03, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'tomat_lokal': {
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 10);
      ctx.quadraticCurveTo(cx + 1, cy - 2, cx - 0.5, cy - 16);
      ctx.stroke();
      drawLeaf(ctx, cx, cy + 3, 11.5, 4.6, -2.5 + sway * 0.02, leaf, sprout);
      drawLeaf(ctx, cx, cy + 1, 11.5, 4.6, -0.6 + sway * 0.02, leaf, sprout);
      drawLeaf(ctx, cx + sway * 0.3, cy - 7, 10.5, 4.3, -2.3 + sway * 0.03, sprout);
      drawLeaf(ctx, cx + sway * 0.3, cy - 8, 10.5, 4.3, -0.8 + sway * 0.03, sprout);
      break;
    }
    case 'singkong': {
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 10);
      ctx.quadraticCurveTo(cx + 1, cy + 1, cx + sway * 0.35, cy - 7);
      ctx.stroke();
      for (let a = 0; a < 5; a++) {
        const ang = -Math.PI * 0.9 + (a / 4) * Math.PI * 0.8 + sway * 0.02;
        drawLeaf(ctx, cx + sway * 0.35, cy - 7, 11.5, 2.8, ang, leaf, sprout);
      }
      break;
    }
    case 'bawang_merah': {
      for (let i = -2; i <= 2; i++) {
        ctx.strokeStyle = i % 2 === 0 ? '#16A34A' : '#15803D';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + i * 3.1, cy + 9);
        ctx.quadraticCurveTo(
          cx + i * 3.8 + sway * 0.4,
          cy,
          cx + i * 4.5 + sway * 0.8,
          cy - 11 + Math.abs(i) * 1.5
        );
        ctx.stroke();
      }
      break;
    }
    default: {
      ctx.strokeStyle = '#14532D';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 9);
      ctx.quadraticCurveTo(cx + sway * 0.15, cy + 2, cx + sway * 0.35, cy - 4);
      ctx.stroke();
      drawLeaf(ctx, cx + sway * 0.2, cy + 3, 11.5, 4.6, -2.6 + sway * 0.02, leaf, sprout);
      drawLeaf(ctx, cx + sway * 0.2, cy + 3, 11.5, 4.6, -0.5 + sway * 0.02, leaf, sprout);
      drawLeaf(ctx, cx + sway * 0.35, cy - 3, 11.5, 4.6, -2.2 + sway * 0.03, sprout, '#BEF264');
      drawLeaf(ctx, cx + sway * 0.35, cy - 3, 11.5, 4.6, -0.9 + sway * 0.03, sprout, '#BEF264');
      ctx.fillStyle = cropId === 'terong_ungu' ? '#C084FC' : '#FEF9C3';
      ctx.beginPath();
      ctx.arc(cx - 5 + sway * 0.3, cy - 5, 2.2, 0, Math.PI * 2);
      ctx.arc(cx + 5 + sway * 0.3, cy - 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawMatureCrop(
  ctx: CanvasRenderingContext2D,
  cropId: string,
  cx: number,
  cy: number,
  sway: number,
  sprout: string,
  leaf: string,
  fruit: string
) {
  drawPlantGroundShadow(ctx, cx, cy + 10, 16, 5.5);

  switch (cropId) {
    case 'jagung_manis': {
      // Curved jointed cornstalk bending with wind
      const stalkGrad = ctx.createLinearGradient(cx - 2, cy - 22, cx + 2, cy + 11);
      stalkGrad.addColorStop(0, '#4ADE80');
      stalkGrad.addColorStop(0.6, '#15803D');
      stalkGrad.addColorStop(1, '#14532D');
      ctx.strokeStyle = stalkGrad;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 11);
      ctx.quadraticCurveTo(cx + sway * 0.45, cy - 6, cx + sway * 0.9, cy - 22);
      ctx.stroke();

      // Swaying feathered golden corn tassel
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.5;
      for (const txOff of [-4.5, -1.5, 1.5, 4.5]) {
        ctx.beginPath();
        ctx.moveTo(cx + sway * 0.9, cy - 21);
        ctx.quadraticCurveTo(
          cx + txOff * 0.6 + sway * 1.0,
          cy - 24,
          cx + txOff + sway * 1.15,
          cy - 27 + Math.abs(txOff) * 0.25
        );
        ctx.stroke();
      }

      drawLeaf(ctx, cx, cy + 4, 15.5, 4.6, -2.65 + sway * 0.02, leaf, sprout);
      drawLeaf(ctx, cx, cy + 2, 15.5, 4.6, -0.4 + sway * 0.02, leaf, sprout);
      drawLeaf(ctx, cx + sway * 0.45, cy - 8, 13.5, 4.1, -2.35 + sway * 0.03, sprout, '#D9F99D');
      drawLeaf(ctx, cx + sway * 0.45, cy - 9, 13.5, 4.1, -0.7 + sway * 0.03, sprout, '#D9F99D');

      // 3D-shaded plump golden cobs with multi-row kernels & peeling green husk
      for (const [ox, oy, ang] of [
        [-6, -3, -0.45],
        [6, -6, 0.42],
      ]) {
        ctx.save();
        ctx.translate(cx + ox + sway * 0.5, cy + oy);
        ctx.rotate(ang);
        const cobGrad = ctx.createLinearGradient(-3.5, -8, 3.5, 5);
        cobGrad.addColorStop(0, '#FEF08A');
        cobGrad.addColorStop(0.45, '#FACC15');
        cobGrad.addColorStop(1, '#CA8A04');
        ctx.fillStyle = cobGrad;
        roundRect(ctx, -3.5, -8, 7, 13, 3.2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(133, 77, 14, 0.55)';
        ctx.lineWidth = 0.65;
        ctx.stroke();
        // Kernel rows
        ctx.fillStyle = 'rgba(255, 251, 235, 0.55)';
        for (let ky = -6; ky <= 2; ky += 2.6) {
          ctx.beginPath();
          ctx.arc(-1.2, ky, 0.9, 0, Math.PI * 2);
          ctx.arc(1.1, ky + 0.6, 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.quadraticCurveTo(0, 7.5, 4, 0);
        ctx.quadraticCurveTo(0, 2.5, -4, 0);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'cabai_rawit': {
      ctx.strokeStyle = '#14532D';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 10);
      ctx.quadraticCurveTo(cx + sway * 0.15, cy + 2, cx + sway * 0.35, cy - 5);
      ctx.stroke();
      drawLeaf(ctx, cx, cy + 3, 12.5, 4.8, -2.55 + sway * 0.02, leaf, sprout);
      drawLeaf(ctx, cx, cy + 3, 12.5, 4.8, -0.5 + sway * 0.02, leaf, sprout);
      drawLeaf(ctx, cx + sway * 0.4, cy - 4, 13.5, 5.1, -2.2 + sway * 0.03, leaf, '#4ADE80');
      drawLeaf(ctx, cx + sway * 0.4, cy - 4, 13.5, 5.1, -0.9 + sway * 0.03, leaf, '#4ADE80');
      drawLeaf(ctx, cx + sway * 0.5, cy - 10, 10.5, 4.1, -1.6 + sway * 0.04, sprout);

      // Gravity-hanging glossy chilies swinging gently
      for (const [ox, oy, ang] of [
        [-7, -2, 0.25 + sway * 0.03],
        [7, -1, -0.22 + sway * 0.03],
        [-2, -9, 0.1 + sway * 0.04],
        [3, 3, -0.15 + sway * 0.02],
      ]) {
        ctx.save();
        ctx.translate(cx + ox + sway * 0.4, cy + oy);
        ctx.rotate(ang);
        const chiliGrad = ctx.createLinearGradient(-2, 0, 2, 9);
        chiliGrad.addColorStop(0, ox === -2 ? '#FB923C' : '#F87171');
        chiliGrad.addColorStop(0.55, ox === -2 ? '#EA580C' : '#DC2626');
        chiliGrad.addColorStop(1, '#7F1D1D');
        ctx.fillStyle = chiliGrad;
        ctx.beginPath();
        ctx.moveTo(-2, 0);
        ctx.bezierCurveTo(2.4, 3, 2.2, 6.5, 0, 9.5);
        ctx.bezierCurveTo(-2.2, 6.5, -2.8, 3, -2, 0);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.beginPath();
        ctx.ellipse(-0.6, 3.2, 0.55, 1.8, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(-1.4, -1.8, 2.8, 2);
        ctx.restore();
      }
      break;
    }

    case 'kedelai': {
      drawLeaf(ctx, cx - 2, cy + 3, 13.5, 5.2, -2.6 + sway * 0.02, leaf, sprout);
      drawLeaf(ctx, cx + 2, cy + 3, 13.5, 5.2, -0.5 + sway * 0.02, leaf, sprout);
      drawLeaf(ctx, cx + sway * 0.35, cy - 4, 12.5, 5, -2.1 + sway * 0.03, sprout, '#BEF264');
      drawLeaf(ctx, cx + sway * 0.35, cy - 4, 12.5, 5, -1.0 + sway * 0.03, sprout, '#BEF264');
      for (const [ox, oy, ang] of [
        [-7, 0, 0.4],
        [7, -1, -0.35],
        [0, 3, 0.2],
        [-3, -7, -0.25],
      ]) {
        ctx.save();
        ctx.translate(cx + ox + sway * 0.35, cy + oy);
        ctx.rotate(ang);
        const podGrad = ctx.createLinearGradient(-2.4, -5.5, 2.4, 5.5);
        podGrad.addColorStop(0, '#FEF08A');
        podGrad.addColorStop(0.55, '#EAB308');
        podGrad.addColorStop(1, '#A16207');
        ctx.fillStyle = podGrad;
        roundRect(ctx, -2.4, -5.5, 4.8, 11, 2.4);
        ctx.fill();
        ctx.fillStyle = 'rgba(254, 249, 195, 0.65)';
        ctx.beginPath();
        ctx.arc(-0.3, -2.5, 1.2, 0, Math.PI * 2);
        ctx.arc(-0.3, 2.2, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'bawang_merah': {
      for (const [ox, oy, rx, ry] of [
        [-6, 6, 5.2, 4.5],
        [6, 6.5, 5, 4.3],
        [0, 8, 5.8, 4.8],
      ]) {
        const bGrad = ctx.createRadialGradient(cx + ox - 1.4, cy + oy - 1.4, 0.6, cx + ox, cy + oy, rx);
        bGrad.addColorStop(0, '#F5D0FE');
        bGrad.addColorStop(0.45, '#A21CAF');
        bGrad.addColorStop(1, '#4A044E');
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.ellipse(cx + ox, cy + oy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.beginPath();
        ctx.ellipse(cx + ox - 1.5, cy + oy - 1.4, 1.4, 0.85, -0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = -2; i <= 2; i++) {
        ctx.strokeStyle = i % 2 === 0 ? '#16A34A' : '#15803D';
        ctx.lineWidth = 2.7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + i * 3, cy + 4);
        ctx.quadraticCurveTo(
          cx + i * 4 + sway * 0.5,
          cy - 5,
          cx + i * 5.2 + sway * 0.95,
          cy - 15 + Math.abs(i) * 1.5
        );
        ctx.stroke();
      }
      break;
    }

    case 'singkong': {
      for (const [ox, oy, ang] of [
        [-6, 8, -0.3],
        [5, 8.5, 0.35],
      ]) {
        ctx.save();
        ctx.translate(cx + ox, cy + oy);
        ctx.rotate(ang);
        const tuberGrad = ctx.createLinearGradient(-6, -2.5, 6, 2.5);
        tuberGrad.addColorStop(0, '#B45309');
        tuberGrad.addColorStop(0.6, '#92400E');
        tuberGrad.addColorStop(1, '#451A03');
        ctx.fillStyle = tuberGrad;
        roundRect(ctx, -6, -2.5, 12, 5, 2.5);
        ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 8);
      ctx.quadraticCurveTo(cx + 1, cy, cx + sway * 0.38, cy - 11);
      ctx.stroke();
      for (let a = 0; a < 7; a++) {
        const ang = -Math.PI * 1.05 + (a / 6) * Math.PI * 1.1 + sway * 0.02;
        drawLeaf(ctx, cx + sway * 0.38, cy - 11, 13.5, 3, ang, leaf, sprout);
      }
      break;
    }

    case 'kacang_tanah': {
      for (let a = -2; a <= 2; a++) {
        drawLeaf(ctx, cx + a * 2 + sway * 0.3, cy - 2, 11.5, 4.7, -Math.PI / 2 + a * 0.45 + sway * 0.02, leaf, sprout);
      }
      for (const [ox, oy, ang] of [
        [-6, 7, 0.2],
        [0, 8, -0.15],
        [6, 7, -0.3],
      ]) {
        ctx.save();
        ctx.translate(cx + ox, cy + oy);
        ctx.rotate(ang);
        const shellGrad = ctx.createRadialGradient(-1, -1, 0.5, 0, 0, 5);
        shellGrad.addColorStop(0, '#FDE68A');
        shellGrad.addColorStop(0.55, '#D97706');
        shellGrad.addColorStop(1, '#78350F');
        ctx.fillStyle = shellGrad;
        ctx.beginPath();
        ctx.arc(-2.3, 0, 3, 0, Math.PI * 2);
        ctx.arc(2.3, 0, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'tomat_lokal': {
      // Natural crooked bamboo stake
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2.7;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 11);
      ctx.quadraticCurveTo(cx + 1.2, cy - 4, cx - 0.5, cy - 18);
      ctx.stroke();
      drawLeaf(ctx, cx, cy + 2, 12.5, 4.8, -2.5 + sway * 0.02, leaf, sprout);
      drawLeaf(ctx, cx, cy + 2, 12.5, 4.8, -0.6 + sway * 0.02, leaf, sprout);
      drawLeaf(ctx, cx + sway * 0.35, cy - 9, 12.5, 4.5, -2.2 + sway * 0.03, leaf, '#4ADE80');
      drawLeaf(ctx, cx + sway * 0.35, cy - 9, 12.5, 4.5, -0.9 + sway * 0.03, leaf, '#4ADE80');

      for (const [ox, oy] of [
        [-7, -4],
        [7, -2],
        [-4, 5],
        [5, 6],
      ]) {
        const tx = cx + ox + sway * 0.35;
        const ty = cy + oy;
        const tomGrad = ctx.createRadialGradient(tx - 1.6, ty - 1.6, 0.6, tx, ty, 4.8);
        tomGrad.addColorStop(0, '#FCA5A5');
        tomGrad.addColorStop(0.42, '#DC2626');
        tomGrad.addColorStop(1, '#7F1D1D');
        ctx.fillStyle = tomGrad;
        ctx.beginPath();
        ctx.arc(tx, ty, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.52)';
        ctx.beginPath();
        ctx.arc(tx - 1.5, ty - 1.5, 1.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#15803D';
        ctx.fillRect(tx - 1.4, ty - 5.3, 2.8, 1.8);
      }
      break;
    }

    case 'terong_ungu': {
      drawLeaf(ctx, cx - 2, cy - 2, 13.5, 5.5, -2.4 + sway * 0.02, leaf, sprout);
      drawLeaf(ctx, cx + 2, cy - 2, 13.5, 5.5, -0.7 + sway * 0.02, leaf, sprout);
      drawLeaf(ctx, cx + sway * 0.35, cy - 9, 11.5, 4.5, -1.6 + sway * 0.03, sprout, '#A7F3D0');

      for (const [ox, oy, ang] of [
        [-6, 1, 0.25 + sway * 0.02],
        [6, 2, -0.22 + sway * 0.02],
      ]) {
        ctx.save();
        ctx.translate(cx + ox + sway * 0.35, cy + oy);
        ctx.rotate(ang);
        const eggGrad = ctx.createLinearGradient(-3.5, -2, 3.5, 8);
        eggGrad.addColorStop(0, '#A855F7');
        eggGrad.addColorStop(0.5, '#7E22CE');
        eggGrad.addColorStop(1, '#3B0764');
        ctx.fillStyle = eggGrad;
        ctx.beginPath();
        ctx.moveTo(-2.5, -3);
        ctx.quadraticCurveTo(-5, 6, 0, 8.5);
        ctx.quadraticCurveTo(5, 6, 2.5, -3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(243, 232, 255, 0.55)';
        ctx.beginPath();
        ctx.ellipse(-1.2, 2, 0.9, 2.5, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.moveTo(-3.5, -2);
        ctx.lineTo(0, -6);
        ctx.lineTo(3.5, -2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'padi_sawah': {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 9, 17, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      for (let i = -3; i <= 3; i++) {
        const baseX = cx + i * 3.3;
        const tipX = cx + i * 5.2 + sway * 0.95;
        const tipY = cy - 13 + Math.abs(i) * 1.4;
        ctx.strokeStyle = '#16A34A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(baseX, cy + 9);
        ctx.quadraticCurveTo(baseX + sway * 0.4, cy - 4, tipX, tipY);
        ctx.stroke();

        // Gravity-bowed heavy golden grain panicle
        ctx.strokeStyle = '#EAB308';
        ctx.lineWidth = 2.9;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.quadraticCurveTo(tipX + (i < 0 ? -4.5 : 4.5), tipY + 2.2, tipX + (i < 0 ? -6.5 : 6.5), tipY + 7.5);
        ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(tipX + (i < 0 ? -4.5 : 4.5), tipY + 4, 1.45, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'kangkung': {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 9, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const [ox, ang, c] of [
        [-9, -2.5, leaf],
        [-5, -2.1, sprout],
        [-1, -1.65, leaf],
        [4, -1.25, sprout],
        [8, -0.7, leaf],
      ] as const) {
        drawLeaf(ctx, cx + ox * 0.45 + sway * 0.35, cy + 6, 16, 4.2, ang + sway * 0.02, c, '#A7F3D0');
      }
      ctx.fillStyle = '#F5F3FF';
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.7)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(cx + 3 + sway * 0.4, cy - 7, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'talas': {
      const cormGrad = ctx.createRadialGradient(cx - 2, cy + 7.5, 1, cx, cy + 9, 7);
      cormGrad.addColorStop(0, '#C4B5FD');
      cormGrad.addColorStop(0.55, '#7C3AED');
      cormGrad.addColorStop(1, '#3B0764');
      ctx.fillStyle = cormGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 9, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      for (const [ox, oy, r] of [
        [-8, -1, 9],
        [8, 0, 9],
        [0, -9, 11],
      ]) {
        ctx.strokeStyle = '#65A30D';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 7);
        ctx.quadraticCurveTo(cx + ox * 0.3, cy + 1, cx + ox + sway * 0.4, cy + oy);
        ctx.stroke();

        const lx = cx + ox + sway * 0.45;
        const ly = cy + oy - 2;
        const taroGrad = ctx.createRadialGradient(lx - r * 0.25, ly - r * 0.2, 1, lx, ly, r);
        taroGrad.addColorStop(0, sprout);
        taroGrad.addColorStop(0.65, leaf);
        taroGrad.addColorStop(1, '#064E3B');
        ctx.fillStyle = taroGrad;
        ctx.beginPath();
        ctx.ellipse(lx, ly, r, r * 0.82, ox * 0.02, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(167, 243, 208, 0.65)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(lx, ly - r * 0.52);
        ctx.lineTo(lx, ly + r * 0.52);
        ctx.moveTo(lx - r * 0.52, ly);
        ctx.lineTo(lx + r * 0.52, ly);
        ctx.stroke();
      }
      break;
    }

    default: {
      drawLeaf(ctx, cx, cy, 13, 5, -2.3 + sway * 0.02, leaf, sprout);
      drawLeaf(ctx, cx, cy, 13, 5, -0.8 + sway * 0.02, leaf, sprout);
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.arc(cx, cy - 2, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawSoilBed(
  ctx: CanvasRenderingContext2D,
  plot: PlotState,
  px: number,
  py: number
) {
  const s = TILE_SIZE;
  if (!plot.tilled) return;

  const isVolcanic = plot.scene === 'ORCHARD';
  const hash = Math.abs((plot.tx * 73856093) ^ (plot.ty * 19349663));

  // Soft outer rim blending into ground (less boxy square, organic mounded 2.5D earth)
  const bedGrad = ctx.createLinearGradient(px + 3, py + 3, px + s - 3, py + s - 3);
  if (plot.watered) {
    bedGrad.addColorStop(0, isVolcanic ? '#2F1F18' : '#4E3421');
    bedGrad.addColorStop(1, isVolcanic ? '#1C110D' : '#352214');
  } else {
    bedGrad.addColorStop(0, isVolcanic ? '#5C4233' : '#855E3B');
    bedGrad.addColorStop(1, isVolcanic ? '#422D22' : '#654429');
  }

  ctx.fillStyle = bedGrad;
  roundRect(ctx, px + 3, py + 3, s - 6, s - 6, 10);
  ctx.fill();

  // Beveled sunlit top edge & shadowed bottom rim
  ctx.strokeStyle = plot.watered
    ? 'rgba(12, 8, 5, 0.55)'
    : 'rgba(214, 165, 114, 0.35)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Organic curved furrow ridges with 2.5D top highlight and deep trough shadow
  for (let row = 0; row < 3; row++) {
    const fy = py + 11.5 + row * 11;
    const wave = ((hash >> row) % 3) - 1;
    ctx.fillStyle = plot.watered ? 'rgba(10, 6, 4, 0.45)' : 'rgba(55, 32, 16, 0.34)';
    ctx.beginPath();
    ctx.moveTo(px + 7, fy);
    ctx.quadraticCurveTo(px + s * 0.5, fy + 1.4 + wave * 0.6, px + s - 7, fy);
    ctx.lineTo(px + s - 7, fy + 3.4);
    ctx.quadraticCurveTo(px + s * 0.5, fy + 4.8 + wave * 0.6, px + 7, fy + 3.4);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = plot.watered ? 'rgba(125, 211, 252, 0.22)' : 'rgba(255, 240, 215, 0.14)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(px + 8, fy - 0.6);
    ctx.quadraticCurveTo(px + s * 0.5, fy + 0.8 + wave * 0.6, px + s - 8, fy - 0.6);
    ctx.stroke();
  }

  // Natural scattered dirt clods along mound edges
  ctx.fillStyle = plot.watered ? 'rgba(24, 15, 10, 0.5)' : 'rgba(92, 62, 36, 0.48)';
  for (let c = 0; c < 4; c++) {
    const cxC = px + 9 + ((hash + c * 17) % 30);
    const cyC = py + 8 + ((hash + c * 29) % 32);
    ctx.beginPath();
    ctx.ellipse(cxC, cyC, 1.5, 1.0, c * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (plot.fertilized) {
    for (const [fx, fy, c] of [
      [10, 9, '#FBBF24'],
      [34, 18, '#A3E635'],
      [15, 36, '#FBBF24'],
      [31, 33, '#84CC16'],
    ] as const) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(px + fx, py + fy, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (!plot.watered && plot.dryDays >= 1 && plot.cropId && !plot.wilted) {
    ctx.strokeStyle = 'rgba(254, 215, 170, 0.48)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(px + 9, py + 11);
    ctx.lineTo(px + 16, py + 21);
    ctx.lineTo(px + 13, py + 34);
    ctx.stroke();
  }
}

function drawSpecialtyEstateCrop(
  ctx: CanvasRenderingContext2D,
  plot: PlotState,
  cropId: 'tembakau_lokal' | 'kopi_arabika',
  cx: number,
  cy: number,
  sway: number
) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (cropId === 'tembakau_lokal') {
    if (plot.growthProgress <= 0) {
      drawSeedStage(ctx, 'kacang_tanah', cx, cy, plot.watered);
      ctx.restore();
      return;
    }
    if (plot.growthProgress <= 4) {
      drawSproutStage(ctx, 'tembakau_lokal', cx, cy, sway, '#A3E635', '#4D7C0F');
      ctx.restore();
      return;
    }

    const isMature = Boolean(plot.readyToHarvest);
    const leafScale = isMature ? 1 : 0.78;
    // Broad lush local tobacco leaves radiating in tiers around upright stem
    drawPlantGroundShadow(ctx, cx, cy + 10, 15.5 * leafScale, 5.8 * leafScale);

    // Lower spreading broad leaves
    drawLeaf(ctx, cx - 2, cy + 5, 16.5 * leafScale, 6.2 * leafScale, 2.55 + sway * 0.04, '#65A30D', '#BEF264');
    drawLeaf(ctx, cx + 2, cy + 5, 16.5 * leafScale, 6.2 * leafScale, 0.58 + sway * 0.04, '#4D7C0F', '#A3E635');
    drawLeaf(ctx, cx - 1, cy + 2, 15.0 * leafScale, 5.6 * leafScale, -2.75 + sway * 0.05, '#4D7C0F', '#84CC16');
    drawLeaf(ctx, cx + 1, cy + 2, 15.0 * leafScale, 5.6 * leafScale, -0.36 + sway * 0.05, '#65A30D', '#BEF264');

    // Sturdy central stalk
    ctx.strokeStyle = '#3F6212';
    ctx.lineWidth = isMature ? 3.2 : 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 9);
    ctx.quadraticCurveTo(cx + sway * 0.4, cy - 3 * leafScale, cx + sway * 0.9, cy - 16 * leafScale);
    ctx.stroke();

    if (isMature) {
      // Mid-upper lush leaves
      drawLeaf(ctx, cx + sway * 0.35, cy - 3, 13.5, 5.0, -2.42 + sway * 0.06, '#65A30D', '#D9F99D');
      drawLeaf(ctx, cx + sway * 0.35, cy - 3, 13.5, 5.0, -0.72 + sway * 0.06, '#84CC16', '#ECFCCB');
      drawLeaf(ctx, cx + sway * 0.55, cy - 9, 10.5, 3.9, -2.08 + sway * 0.07, '#84CC16', '#ECFCCB');
      drawLeaf(ctx, cx + sway * 0.55, cy - 9, 10.5, 3.9, -1.04 + sway * 0.07, '#65A30D', '#D9F99D');

      // Delicate pale-rose / ivory tobacco blossom crown signaling Day 12 harvest maturity
      const topX = cx + sway * 0.92;
      const topY = cy - 16.5;
      for (const [bx, by, col] of [
        [-3.2, -1.2, '#FBCFE8'],
        [3.0, -1.0, '#FCE7F3'],
        [0, -3.5, '#FDF2F8'],
      ] as const) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(topX + bx, topY + by, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Arabica coffee shrub: perennial evergreen tree all year; cherries ripen ruby-red every 2 days in LABUH
    const isRipeLabuh = Boolean(plot.readyToHarvest);
    const isBuddingLabuh = !isRipeLabuh && plot.growthProgress >= 8;

    drawPlantGroundShadow(ctx, cx, cy + 10, 15.0, 5.5);

    // Woody dark-brown lower trunk & forked branches
    ctx.strokeStyle = '#573B26';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 9);
    ctx.lineTo(cx + sway * 0.25, cy - 4);
    ctx.moveTo(cx + sway * 0.2, cy + 1);
    ctx.lineTo(cx - 7 + sway * 0.45, cy - 9);
    ctx.moveTo(cx + sway * 0.2, cy + 1);
    ctx.lineTo(cx + 7 + sway * 0.45, cy - 9);
    ctx.stroke();

    // Glossy deep-emerald coffee foliage clusters
    drawLeaf(ctx, cx - 3, cy + 2, 13.5, 4.6, 2.75 + sway * 0.04, '#14532D', '#22C55E');
    drawLeaf(ctx, cx + 3, cy + 2, 13.5, 4.6, 0.4 + sway * 0.04, '#166534', '#4ADE80');
    drawLeaf(ctx, cx - 2 + sway * 0.35, cy - 4, 13.0, 4.4, -2.55 + sway * 0.05, '#15803D', '#4ADE80');
    drawLeaf(ctx, cx + 2 + sway * 0.35, cy - 4, 13.0, 4.4, -0.58 + sway * 0.05, '#166534', '#86EFAC');
    drawLeaf(ctx, cx + sway * 0.55, cy - 9, 11.2, 4.0, -2.1 + sway * 0.06, '#15803D', '#86EFAC');
    drawLeaf(ctx, cx + sway * 0.55, cy - 9, 11.2, 4.0, -1.0 + sway * 0.06, '#14532D', '#4ADE80');

    if (isRipeLabuh || isBuddingLabuh) {
      const cherryFill = isRipeLabuh ? '#B91C1C' : '#65A30D';
      const cherryHi = isRipeLabuh ? '#FCA5A5' : '#D9F99D';
      for (const [fx, fy] of [
        [-6.5, -2.5],
        [-4.2, -7.8],
        [0.5, -11.5],
        [5.8, -6.5],
        [7.2, -1.5],
        [1.2, -4.0],
      ] as const) {
        const pxC = cx + fx + sway * 0.45;
        const pyC = cy + fy;
        ctx.fillStyle = cherryFill;
        ctx.beginPath();
        ctx.arc(pxC, pyC, isRipeLabuh ? 2.7 : 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = cherryHi;
        ctx.beginPath();
        ctx.arc(pxC - 0.8, pyC - 0.8, 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Tiny jasmine-like white Arabica coffee blossoms (perennial blooming)
    for (const [wx, wy] of [
      [-2.5, -12.0],
      [4.2, -10.2],
    ] as const) {
      ctx.fillStyle = '#FEFCE8';
      ctx.beginPath();
      ctx.arc(cx + wx + sway * 0.6, cy + wy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function drawCropFoliage(
  ctx: CanvasRenderingContext2D,
  plot: PlotState,
  px: number,
  py: number,
  elapsedTime: number
) {
  if (!plot.tilled || !plot.cropId) return;
  const s = TILE_SIZE;
  const cx = px + s / 2;
  const cy = py + s / 2 + 2;
  const sway = getWindForce(cx, cy, elapsedTime);

  if (plot.cropId === 'tembakau_lokal' || plot.cropId === 'kopi_arabika') {
    drawSpecialtyEstateCrop(ctx, plot, plot.cropId, cx, cy, sway);
    return;
  }

  const crop = CROPS[plot.cropId];
  if (!crop) return;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (plot.wilted) {
    ctx.strokeStyle = '#78716C';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 10);
    ctx.quadraticCurveTo(cx + 4, cy - 2, cx + 10, cy + 6);
    ctx.stroke();
    drawLeaf(ctx, cx + 3, cy + 1, 8, 3, 0.75, '#A8A29E', undefined, 'rgba(87,83,78,0.55)');
    drawLeaf(ctx, cx - 1, cy + 3, 7, 2.8, 2.3, '#A8A29E', undefined, 'rgba(87,83,78,0.55)');
    ctx.restore();
    return;
  }

  const ratio = Math.min(1, plot.growthProgress / crop.growthDays);

  if (ratio < 0.22) {
    drawSeedStage(ctx, crop.id, cx, cy, plot.watered);
  } else if (ratio < 0.5) {
    drawSproutStage(ctx, crop.id, cx, cy, sway, crop.colors.sprout, crop.colors.leaf);
  } else if (ratio < 0.99) {
    drawGrowingCrop(ctx, crop.id, cx, cy, sway, crop.colors.sprout, crop.colors.leaf);
  } else {
    const haloGrad = ctx.createRadialGradient(cx, cy + 3, 3, cx, cy + 3, 20);
    haloGrad.addColorStop(0, 'rgba(254, 240, 138, 0.24)');
    haloGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 20, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    drawMatureCrop(
      ctx,
      crop.id,
      cx,
      cy,
      sway,
      crop.colors.sprout,
      crop.colors.leaf,
      crop.colors.fruit
    );

    const bob = Math.sin(elapsedTime * 4.2 + plot.tx * 1.1) * 2.1;
    const sy = py + 7 + bob;
    ctx.fillStyle = '#FEF08A';
    ctx.strokeStyle = 'rgba(202, 138, 4, 0.7)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(cx, sy - 4.6);
    ctx.lineTo(cx + 1.4, sy - 1.4);
    ctx.lineTo(cx + 4.6, sy);
    ctx.lineTo(cx + 1.4, sy + 1.4);
    ctx.lineTo(cx, sy + 4.6);
    ctx.lineTo(cx - 1.4, sy + 1.4);
    ctx.lineTo(cx - 4.6, sy);
    ctx.lineTo(cx - 1.4, sy - 1.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawOrchardFruitOnLeaf(
  ctx: CanvasRenderingContext2D,
  itemId: string | undefined,
  fx: number,
  fy: number,
  scale: number,
  harvestReady: boolean
) {
  ctx.save();
  ctx.translate(fx, fy);
  ctx.scale(scale, scale);

  if (!harvestReady) {
    // Small unripe green fruit bud when already harvested
    ctx.strokeStyle = '#365314';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(0, -2.5);
    ctx.stroke();

    ctx.fillStyle = itemId === 'kelapa_gading' ? '#A3E635' : '#65A30D';
    ctx.strokeStyle = 'rgba(20, 83, 45, 0.75)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.2, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Subtle drop shadow onto the leaf behind the fruit
  ctx.fillStyle = 'rgba(5, 24, 12, 0.34)';
  ctx.beginPath();
  ctx.ellipse(1.2, 1.8, 6.2, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (itemId === 'buah_durian') {
    // Stem
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -9.5);
    ctx.lineTo(0, -6.2);
    ctx.stroke();

    // Spiky durian shell matching ItemIcon
    const spikes = 12;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const ang = (i * Math.PI) / spikes - Math.PI / 2;
      const r = i % 2 === 0 ? 7.2 : 5.4;
      const x = Math.cos(ang) * r * 0.94;
      const y = Math.sin(ang) * r * 1.04;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = '#CA8A04';
    ctx.fill();
    ctx.strokeStyle = '#422006';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    const innerGrad = ctx.createRadialGradient(-1.5, -1.5, 0.8, 0, 0, 5.4);
    innerGrad.addColorStop(0, '#FEF08A');
    innerGrad.addColorStop(0.55, '#EAB308');
    innerGrad.addColorStop(1, 'rgba(202, 138, 4, 0)');
    ctx.fillStyle = innerGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.4, 4.9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#422006';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-2.2, -1.8);
    ctx.lineTo(-0.8, -0.4);
    ctx.moveTo(1.5, -1.6);
    ctx.lineTo(2.4, -0.2);
    ctx.moveTo(-0.8, 1.8);
    ctx.lineTo(0.8, 2.8);
    ctx.stroke();
  } else if (itemId === 'kelapa_gading') {
    // Golden-ivory coconut matching ItemIcon
    const cocoGrad = ctx.createRadialGradient(-2, -2, 1, 0, 1, 6.8);
    cocoGrad.addColorStop(0, '#FEF9C3');
    cocoGrad.addColorStop(0.45, '#FACC15');
    cocoGrad.addColorStop(1, '#CA8A04');
    ctx.fillStyle = cocoGrad;
    ctx.strokeStyle = '#854D0E';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.ellipse(0, 1, 5.6, 6.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Green calyx cap on top
    ctx.fillStyle = '#15803D';
    ctx.strokeStyle = '#052E16';
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-3.6, -3.4);
    ctx.lineTo(0, -6.2);
    ctx.lineTo(3.6, -3.4);
    ctx.lineTo(0, -2.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Highlight sheen
    ctx.fillStyle = 'rgba(254, 249, 195, 0.78)';
    ctx.beginPath();
    ctx.ellipse(-2.1, -0.4, 1.1, 2.0, -0.25, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Default: buah_mangga matching ItemIcon
    // Leaf at stem
    ctx.fillStyle = '#16A34A';
    ctx.strokeStyle = '#14532D';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -6.2);
    ctx.quadraticCurveTo(2.4, -8.8, 5.0, -6.4);
    ctx.quadraticCurveTo(2.4, -5.0, 0, -6.2);
    ctx.fill();
    ctx.stroke();

    // Plump amber-gold mango body
    const mGrad = ctx.createRadialGradient(-1.8, -1.8, 0.8, 0, 0.5, 6.6);
    mGrad.addColorStop(0, '#FDE68A');
    mGrad.addColorStop(0.42, '#F59E0B');
    mGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = mGrad;
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -6.0);
    ctx.bezierCurveTo(4.2, -6.0, 6.2, -2.5, 5.2, 2.2);
    ctx.bezierCurveTo(4.4, 5.6, 1.2, 7.2, -1.8, 6.2);
    ctx.bezierCurveTo(-4.8, 5.0, -5.6, 1.2, -4.4, -2.4);
    ctx.bezierCurveTo(-3.4, -4.8, -1.8, -6.0, 0, -6.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rosy mango cheek blush
    ctx.fillStyle = 'rgba(239, 68, 68, 0.65)';
    ctx.beginPath();
    ctx.ellipse(0.9, -2.2, 2.9, 1.8, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Glossy highlight
    ctx.fillStyle = 'rgba(254, 243, 199, 0.78)';
    ctx.beginPath();
    ctx.ellipse(-2.1, 0.2, 0.95, 1.9, -0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawTreeSpriteWithShadow(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  cx: number,
  baseY: number,
  drawH: number,
  sway: number,
  shadowScale = 1,
  onCanopyOverlay?: (drawW: number, drawH: number) => void
) {
  const drawW = drawH * (sprite.width / sprite.height);

  // Directional soft ground shadow
  const shGrad = ctx.createRadialGradient(
    cx + 10,
    baseY,
    6,
    cx + 10,
    baseY,
    44 * shadowScale
  );
  shGrad.addColorStop(0, 'rgba(8, 16, 10, 0.34)');
  shGrad.addColorStop(0.65, 'rgba(8, 16, 10, 0.14)');
  shGrad.addColorStop(1, 'rgba(8, 16, 10, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(cx + 10, baseY, 44 * shadowScale, 12.5 * shadowScale, 0.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, baseY);
  ctx.rotate(sway * 0.0085);

  ctx.drawImage(sprite, -drawW / 2, -drawH, drawW, drawH);

  if (onCanopyOverlay) {
    onCanopyOverlay(drawW, drawH);
  }

  ctx.restore();
}

export function drawLushTreeOrObject(
  ctx: CanvasRenderingContext2D,
  obj: WorldObject,
  elapsedTime: number
) {
  const s = TILE_SIZE;
  const px = obj.tx * s;
  const py = obj.ty * s;
  const cx = px + s / 2;
  const cy = py + s / 2;
  const sway = getWindForce(cx, cy, elapsedTime);

  if (obj.kind === 'FRUIT_TREE' && obj.itemId === 'buah_kalabas') {
    const kalabasSprite =
      obj.harvestReady !== false ? getCachedKalabasTreeSprite() : getCachedFruitTreeSprite();
    if (kalabasSprite) {
      drawTreeSpriteWithShadow(ctx, kalabasSprite, cx, py + s - 2, 176, sway, 1.08);
      return;
    }
    void preloadKalabasTreeSprite();
    void preloadFruitTreeSprite();
  }

  if (obj.kind === 'FRUIT_TREE') {
    const fruitTreeSprite = getCachedFruitTreeSprite();
    if (fruitTreeSprite) {
      const fruitAnchors: [number, number, number][] = [
        [-0.22, -0.73, 0.96],
        [0.01, -0.78, 1.02],
        [0.24, -0.69, 0.95],
        [-0.32, -0.56, 1.0],
        [-0.14, -0.51, 1.06],
        [0.16, -0.51, 1.05],
        [0.31, -0.57, 0.96],
      ];
      drawTreeSpriteWithShadow(
        ctx,
        fruitTreeSprite,
        cx,
        py + s - 2,
        172,
        sway,
        1.04,
        (drawW, drawH) => {
          const isReady = obj.harvestReady !== false;
          const visibleAnchors = isReady
            ? fruitAnchors
            : [fruitAnchors[1], fruitAnchors[4], fruitAnchors[5]];
          for (const [ax, ay, sc] of visibleAnchors) {
            drawOrchardFruitOnLeaf(
              ctx,
              obj.itemId,
              ax * drawW,
              ay * drawH,
              sc,
              isReady
            );
          }
        }
      );
      return;
    }
    void preloadFruitTreeSprite();
  }

  if (obj.kind === 'TREE') {
    const jatiSprite = getCachedJatiTreeSprite();
    if (jatiSprite) {
      const cs = 1.0 + ((obj.tx * 7 + obj.ty * 3) % 3) * 0.06;
      drawTreeSpriteWithShadow(ctx, jatiSprite, cx, py + s - 2, 168 * cs, sway, cs);
      return;
    }
    void preloadJatiTreeSprite();
  }

  if (obj.kind === 'TREE' || obj.kind === 'FRUIT_TREE') {
    // Lightweight loading silhouette while tree sprites decode
    const baseY = py + s - 4;
    ctx.fillStyle = '#5C3A21';
    ctx.fillRect(cx - 7, baseY - 58, 14, 58);
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.ellipse(cx + sway * 0.7, py - 76, 40, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (obj.kind === 'ROCK') {
    // Organic sculpted weathered granite boulder (non-geometric curved facets)
    const shGrad = ctx.createRadialGradient(cx + 2, cy + 12, 3, cx + 2, cy + 12, 17);
    shGrad.addColorStop(0, 'rgba(10, 15, 22, 0.36)');
    shGrad.addColorStop(1, 'rgba(10, 15, 22, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy + 12, 17, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const rockGrad = ctx.createRadialGradient(cx - 5, cy - 4, 2, cx, cy + 3, 18);
    rockGrad.addColorStop(0, '#94A3B8');
    rockGrad.addColorStop(0.55, '#64748B');
    rockGrad.addColorStop(1, '#334155');

    ctx.fillStyle = rockGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 14.5, cy + 8);
    ctx.bezierCurveTo(cx - 15.5, cy + 1, cx - 12, cy - 6.5, cx - 4, cy - 9.5);
    ctx.bezierCurveTo(cx + 2, cy - 11.5, cx + 10.5, cy - 7, cx + 13.5, cy - 1);
    ctx.bezierCurveTo(cx + 16, cy + 5, cx + 13, cy + 11, cx + 3, cy + 12.5);
    ctx.quadraticCurveTo(cx - 8, cy + 13, cx - 14.5, cy + 8);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Mineral striation & moss cushion
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 2);
    ctx.quadraticCurveTo(cx - 1, cy - 2, cx + 6, cy + 1);
    ctx.stroke();

    ctx.fillStyle = '#4D7C0F';
    ctx.beginPath();
    ctx.ellipse(cx + 6.5, cy + 6.2, 4.8, 2.5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (obj.kind === 'TWIG') {
    drawPlantGroundShadow(ctx, cx, cy + 10, 14, 4.5);
    ctx.strokeStyle = '#6B3410';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px + 10, py + 33);
    ctx.quadraticCurveTo(px + 23, py + 23, px + 37, py + 17);
    ctx.moveTo(px + 22, py + 26);
    ctx.quadraticCurveTo(px + 28, py + 29, px + 33, py + 35);
    ctx.stroke();

    ctx.strokeStyle = '#B47438';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(px + 12, py + 31);
    ctx.quadraticCurveTo(px + 23, py + 22, px + 35, py + 17);
    ctx.stroke();
    return;
  }

  if (obj.kind === 'WEED') {
    drawPlantGroundShadow(ctx, cx, py + 37, 11, 3.8);
    for (const [ox, len, ang, col, hi] of [
      [-6, 15, -2.15, '#15803D', '#4ADE80'],
      [-2, 18, -1.75, '#16A34A', '#86EFAC'],
      [3, 17, -1.3, '#22C55E', '#86EFAC'],
      [7, 14, -0.95, '#15803D', '#4ADE80'],
    ] as const) {
      drawLeaf(ctx, cx + ox * 0.5 + sway * 0.2, py + 36, len, 3.6, ang + sway * 0.03, col, hi);
    }
    return;
  }

  if (obj.kind === 'FORAGE') {
    const bob = Math.sin(elapsedTime * 2.8 + obj.tx) * 1.6;
    const haloGrad = ctx.createRadialGradient(cx, cy + 7, 2, cx, cy + 7, 16);
    haloGrad.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
    haloGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 7, 16, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (obj.itemId === 'buah_kalabas') {
      const dropQty = obj.quantity ?? 1;
      const fallen: [number, number, number][] =
        dropQty <= 1
          ? [[0, 3, 6.2]]
          : dropQty === 2
          ? [
              [-6, 4, 5.6],
              [6, 2, 5.8],
            ]
          : [
              [-7, 6, 5.5],
              [7, 5, 5.8],
              [0, -2, 6.2],
            ];
      for (const [ox, oy, r] of fallen) {
        const gx = cx + ox;
        const gy = cy + oy + bob * 0.5;
        const gGrad = ctx.createRadialGradient(gx - r * 0.3, gy - r * 0.3, 0.8, gx, gy, r * 1.05);
        gGrad.addColorStop(0, '#D9F99D');
        gGrad.addColorStop(0.5, '#65A30D');
        gGrad.addColorStop(1, '#1A2E05');
        ctx.fillStyle = gGrad;
        ctx.beginPath();
        ctx.ellipse(gx, gy, r, r * 1.05, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(gx, gy - r);
        ctx.quadraticCurveTo(gx + 0.8, gy - r - 1.5, gx + 1.4, gy - r - 2.6);
        ctx.stroke();
      }
      return;
    } else if (obj.itemId === 'jamur_liar') {
      for (const [ox, oy, scale] of [
        [-5, 3, 0.78],
        [4, 0, 1],
      ]) {
        const mx = cx + ox;
        const my = cy + oy + bob;
        const stemGrad = ctx.createLinearGradient(mx - 3 * scale, my, mx + 3 * scale, my);
        stemGrad.addColorStop(0, '#FFFBEB');
        stemGrad.addColorStop(1, '#D6C7A9');
        ctx.fillStyle = stemGrad;
        ctx.beginPath();
        ctx.moveTo(mx - 2.4 * scale, my);
        ctx.quadraticCurveTo(mx - 3.2 * scale, my + 5 * scale, mx - 2.8 * scale, my + 9 * scale);
        ctx.lineTo(mx + 2.8 * scale, my + 9 * scale);
        ctx.quadraticCurveTo(mx + 3.2 * scale, my + 5 * scale, mx + 2.4 * scale, my);
        ctx.closePath();
        ctx.fill();

        const capGrad = ctx.createRadialGradient(mx - 2 * scale, my - 3 * scale, 1, mx, my, 9 * scale);
        capGrad.addColorStop(0, '#FBBF24');
        capGrad.addColorStop(0.55, '#D97706');
        capGrad.addColorStop(1, '#78350F');
        ctx.fillStyle = capGrad;
        ctx.beginPath();
        ctx.ellipse(mx, my + 0.5, 9 * scale, 5.8 * scale, 0, Math.PI, Math.PI * 2);
        ctx.quadraticCurveTo(mx, my + 2.5, mx - 9 * scale, my + 0.5);
        ctx.fill();

        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.arc(mx - 3 * scale, my - 2.5 * scale, 1.5 * scale, 0, Math.PI * 2);
        ctx.arc(mx + 2.5 * scale, my - 1.8 * scale, 1.2 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (obj.itemId === 'daun_herbal') {
      for (let i = 0; i < 5; i++) {
        const ang = -Math.PI + (i / 4) * Math.PI + sway * 0.02;
        drawLeaf(ctx, cx, cy + 6 + bob, 13.5, 4.9, ang, '#10B981', '#A7F3D0');
      }
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(cx, cy + 4 + bob, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (obj.itemId === 'batu_alam') {
      const stones: [number, number, number, number, string, string][] = [
        [cx - 4, cy + 5 + bob * 0.35, 8.2, 5.4, '#94A3B8', '#475569'],
        [cx + 6, cy + 6.5 + bob * 0.35, 5.5, 3.8, '#CBD5E1', '#64748B'],
        [cx + 1, cy + 1 + bob * 0.35, 4.2, 3.0, '#E2E8F0', '#64748B'],
      ];
      for (const [sx, sy, rx, ry, light, dark] of stones) {
        const sGrad = ctx.createRadialGradient(sx - rx * 0.3, sy - ry * 0.35, 0.8, sx, sy, rx * 1.1);
        sGrad.addColorStop(0, light);
        sGrad.addColorStop(1, dark);
        ctx.fillStyle = sGrad;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.4)';
        ctx.lineWidth = 0.75;
        ctx.stroke();
      }
    } else {
      const rootGrad = ctx.createLinearGradient(cx - 3, cy + 2, cx + 3, cy + 13);
      rootGrad.addColorStop(0, '#FBBF24');
      rootGrad.addColorStop(1, '#B45309');
      ctx.fillStyle = rootGrad;
      ctx.beginPath();
      ctx.moveTo(cx - 2.5, cy + 2 + bob);
      ctx.bezierCurveTo(cx - 4, cy + 7 + bob, cx - 2, cy + 11 + bob, cx - 0.5, cy + 13 + bob);
      ctx.bezierCurveTo(cx + 2, cy + 11 + bob, cx + 4, cy + 7 + bob, cx + 2.5, cy + 2 + bob);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 2 + bob);
      ctx.quadraticCurveTo(cx + sway * 0.2, cy - 3 + bob, cx + sway * 0.3, cy - 8 + bob);
      ctx.stroke();
      drawLeaf(ctx, cx, cy - 4 + bob, 9.5, 3.3, -2.5, '#22C55E', '#86EFAC');
      drawLeaf(ctx, cx, cy - 4 + bob, 9.5, 3.3, -0.6, '#22C55E', '#86EFAC');
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 9 + bob, 2.2, 0, Math.PI * 2);
      ctx.arc(cx + 2, cy - 9 + bob, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

interface OrnamentalLandscapingPoint {
  tx: number;
  ty: number;
  scale: number;
  variant: 0 | 1 | 2;
}

/**
 * Curated perimeter landscaping around AVG by TMD (tx: 37..44, ty: 18..21)
 * keeping the entrance (40.5, 22.15..23.5), KBT2 (37.5, 16.65), Vending (42.0, 16.65),
 * and Nidya's patrol corridor (x = 45.4, y = 16.8..22.8 <-> 40.5, 22.8) completely unobstructed.
 */
export const AVG_SHORT_ORNAMENTAL_TREES: readonly OrnamentalLandscapingPoint[] = [
  // West flank along AVG wall
  { tx: 36.10, ty: 18.25, scale: 0.96, variant: 0 },
  { tx: 35.85, ty: 19.65, scale: 1.08, variant: 1 },
  { tx: 36.20, ty: 21.05, scale: 0.94, variant: 2 },
  { tx: 35.80, ty: 22.35, scale: 1.04, variant: 0 },
  { tx: 36.45, ty: 23.65, scale: 0.90, variant: 1 },
  // Front corners flanking the entrance apron (clear of 39.2..42.0 door & y=22.8 patrol)
  { tx: 37.35, ty: 22.50, scale: 0.86, variant: 2 },
  { tx: 38.45, ty: 22.45, scale: 0.82, variant: 0 },
  { tx: 37.85, ty: 24.25, scale: 0.95, variant: 1 },
  { tx: 42.55, ty: 24.15, scale: 0.88, variant: 0 },
  { tx: 43.85, ty: 24.15, scale: 0.96, variant: 2 },
  // East lawn flank (east of Nidya x=45.4 path & near moved tree [47, 20])
  { tx: 46.15, ty: 18.20, scale: 0.94, variant: 1 },
  { tx: 46.30, ty: 19.85, scale: 1.04, variant: 2 },
  { tx: 46.20, ty: 21.65, scale: 0.92, variant: 0 },
  { tx: 46.40, ty: 23.75, scale: 1.06, variant: 1 },
  // North rear corners flanking back wall
  { tx: 36.35, ty: 17.55, scale: 0.86, variant: 0 },
  { tx: 44.85, ty: 17.55, scale: 0.86, variant: 1 },
];

export const AVG_ORNAMENTAL_BUILDING_GRASSES: readonly OrnamentalLandscapingPoint[] = [
  // Front-left brick skirting & planter edge
  { tx: 36.95, ty: 22.15, scale: 1.05, variant: 1 },
  { tx: 37.85, ty: 22.18, scale: 0.96, variant: 0 },
  { tx: 38.95, ty: 22.22, scale: 1.02, variant: 2 },
  { tx: 37.25, ty: 23.45, scale: 0.92, variant: 0 },
  { tx: 38.45, ty: 24.10, scale: 1.06, variant: 2 },
  { tx: 36.95, ty: 24.45, scale: 0.95, variant: 1 },
  // Front-right brick skirting & plaza planter edge (clear of y=22.8 patrol lane)
  { tx: 42.15, ty: 22.15, scale: 1.00, variant: 2 },
  { tx: 43.10, ty: 22.18, scale: 0.96, variant: 1 },
  { tx: 44.10, ty: 22.15, scale: 1.04, variant: 0 },
  { tx: 42.05, ty: 24.20, scale: 0.94, variant: 1 },
  { tx: 43.20, ty: 24.30, scale: 1.06, variant: 2 },
  { tx: 44.35, ty: 24.25, scale: 0.98, variant: 0 },
  // West wall skirting & garden strip
  { tx: 36.45, ty: 18.85, scale: 0.98, variant: 1 },
  { tx: 36.48, ty: 19.95, scale: 1.05, variant: 2 },
  { tx: 36.45, ty: 21.15, scale: 1.00, variant: 0 },
  { tx: 35.55, ty: 18.80, scale: 0.92, variant: 0 },
  { tx: 35.55, ty: 20.45, scale: 0.96, variant: 1 },
  { tx: 35.55, ty: 21.75, scale: 1.02, variant: 2 },
  { tx: 35.95, ty: 23.15, scale: 0.94, variant: 0 },
  // East lawn skirting & ornamental clusters (east of Nidya x=45.4 path)
  { tx: 46.02, ty: 18.85, scale: 0.96, variant: 2 },
  { tx: 46.05, ty: 20.15, scale: 1.00, variant: 0 },
  { tx: 46.02, ty: 21.35, scale: 0.98, variant: 1 },
  { tx: 46.10, ty: 17.55, scale: 0.95, variant: 0 },
  { tx: 46.75, ty: 18.95, scale: 1.05, variant: 2 },
  { tx: 47.35, ty: 20.65, scale: 1.08, variant: 1 },
  { tx: 46.80, ty: 22.45, scale: 1.00, variant: 2 },
  { tx: 47.40, ty: 23.45, scale: 0.96, variant: 0 },
  { tx: 45.85, ty: 24.25, scale: 0.94, variant: 1 },
  // Rear corner clusters
  { tx: 36.90, ty: 17.48, scale: 0.92, variant: 2 },
  { tx: 44.25, ty: 17.48, scale: 0.92, variant: 0 },
];

/**
 * Compact, manicured short ornamental tree (approx 44-60px tall) designed for
 * architectural building perimeters without obscuring facades or signage.
 */
export function drawShortOrnamentalTree(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  scale: number,
  variant: 0 | 1 | 2,
  elapsedTime: number
) {
  const sway = getWindForce(wx, wy, elapsedTime) * 0.65;
  ctx.save();
  ctx.translate(wx, wy);

  // Ground ambient shadow
  drawPlantGroundShadow(ctx, 0, 2.5 * scale, 15.5 * scale, 6.0 * scale);

  // Low soil & decorative pebble border collar
  const soilGrad = ctx.createRadialGradient(-1, 0, 1, 0, 1.5 * scale, 11.5 * scale);
  soilGrad.addColorStop(0, '#5C3A21');
  soilGrad.addColorStop(0.72, '#3F2716');
  soilGrad.addColorStop(1, 'rgba(30, 18, 10, 0)');
  ctx.fillStyle = soilGrad;
  ctx.beginPath();
  ctx.ellipse(0, 1.2 * scale, 11 * scale, 4.4 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Base accent pebbles / border turf
  ctx.fillStyle = '#94A3B8';
  for (const [px, py, rx, ry] of [
    [-7.2, 1.6, 2.4, 1.4],
    [-2.5, 3.0, 2.1, 1.2],
    [3.4, 2.8, 2.3, 1.3],
    [7.4, 1.3, 2.2, 1.3],
  ]) {
    ctx.beginPath();
    ctx.ellipse(px * scale, py * scale, rx * scale, ry * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted short trunk + twin fork branches
  const trunkH = 18.5 * scale;
  const trunkGrad = ctx.createLinearGradient(-3.5 * scale, -trunkH, 3.5 * scale, 0);
  trunkGrad.addColorStop(0, '#92400E');
  trunkGrad.addColorStop(0.55, '#6B3410');
  trunkGrad.addColorStop(1, '#451A03');
  ctx.fillStyle = trunkGrad;
  ctx.beginPath();
  ctx.moveTo(-3.6 * scale, 1.5 * scale);
  ctx.quadraticCurveTo(-2.3 * scale, -trunkH * 0.45, -1.8 * scale + sway * 0.2, -trunkH);
  ctx.lineTo(1.9 * scale + sway * 0.2, -trunkH);
  ctx.quadraticCurveTo(2.4 * scale, -trunkH * 0.45, 3.8 * scale, 1.5 * scale);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#5C2D0C';
  ctx.lineWidth = 2.4 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-0.5 * scale, -trunkH * 0.58);
  ctx.quadraticCurveTo(-6 * scale, -trunkH * 0.85, -8.5 * scale + sway * 0.35, -trunkH * 1.05);
  ctx.moveTo(0.6 * scale, -trunkH * 0.65);
  ctx.quadraticCurveTo(6 * scale, -trunkH * 0.88, 8.5 * scale + sway * 0.35, -trunkH * 1.06);
  ctx.stroke();

  // Layered 2.5D canopy lobes tailored per botanical cultivar
  const canopyBaseY = -trunkH - 7 * scale;
  const palettes: Record<0 | 1 | 2, { deep: string; mid: string; bright: string; tip: string }> = {
    0: { deep: '#14532D', mid: '#16A34A', bright: '#4ADE80', tip: '#BBF7D0' }, // Ketapang kencana mini
    1: { deep: '#166534', mid: '#22C55E', bright: '#86EFAC', tip: '#FB7185' }, // Pucuk merah mini
    2: { deep: '#14532D', mid: '#15803D', bright: '#4ADE80', tip: '#FDE68A' }, // Ornamental flowering dwarf tree
  };
  const pal = palettes[variant];

  const lobes: [number, number, number, number, number][] =
    variant === 1
      ? [
          // Tiered cloud bonsai silhouette
          [-9.5, canopyBaseY + 3.5 * scale, 9.8, 7.2, 0.5],
          [9.5, canopyBaseY + 3.0 * scale, 9.8, 7.2, 0.5],
          [0, canopyBaseY + 1.5 * scale, 12.2, 8.4, 0.6],
          [0, canopyBaseY - 8.5 * scale, 10.6, 7.8, 0.85],
          [-5.5, canopyBaseY - 12.5 * scale, 6.8, 5.2, 0.95],
          [5.2, canopyBaseY - 12.0 * scale, 6.4, 5.0, 0.95],
        ]
      : [
          // Rounded lush ornamental crown
          [-9.0, canopyBaseY + 2.5 * scale, 10.5, 8.4, 0.55],
          [9.0, canopyBaseY + 2.2 * scale, 10.5, 8.4, 0.55],
          [0, canopyBaseY - 1.0 * scale, 13.5, 10.2, 0.7],
          [-4.8, canopyBaseY - 8.5 * scale, 9.2, 7.4, 0.88],
          [4.8, canopyBaseY - 8.0 * scale, 9.0, 7.2, 0.88],
          [0, canopyBaseY - 11.2 * scale, 8.4, 6.6, 0.95],
        ];

  for (let i = 0; i < lobes.length; i++) {
    const [lx, ly, rx, ry, swayMul] = lobes[i];
    const cxLobe = lx * scale + sway * swayMul;
    const g = ctx.createRadialGradient(
      cxLobe - rx * 0.28 * scale,
      ly - ry * 0.35 * scale,
      rx * 0.14 * scale,
      cxLobe,
      ly,
      rx * 1.15 * scale
    );
    const isTopCrown = i >= lobes.length - 2;
    g.addColorStop(0, isTopCrown && variant === 1 ? pal.tip : pal.bright);
    g.addColorStop(0.55, pal.mid);
    g.addColorStop(1, pal.deep);

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cxLobe, ly, rx * scale, ry * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(10, 42, 20, 0.36)';
    ctx.lineWidth = 0.85;
    ctx.stroke();
  }

  // Sunlit crown accent leaves & blossom buds
  if (variant === 2) {
    for (const [fx, fy, col] of [
      [-8.5, canopyBaseY + 1 * scale, '#FEF08A'],
      [7.8, canopyBaseY - 0.5 * scale, '#FDE047'],
      [-2.5, canopyBaseY - 7.5 * scale, '#FFFBEB'],
      [4.2, canopyBaseY - 10.5 * scale, '#FEF08A'],
      [-6.8, canopyBaseY - 4.2 * scale, '#FDBA74'],
      [1.2, canopyBaseY + 2.5 * scale, '#FDBA74'],
    ] as [number, number, string][]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(fx * scale + sway * 0.8, fy, 2.0 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    drawLeaf(
      ctx,
      -5 * scale + sway * 0.8,
      canopyBaseY - 9 * scale,
      6.8 * scale,
      2.6 * scale,
      -2.3,
      pal.bright,
      pal.tip
    );
    drawLeaf(
      ctx,
      4 * scale + sway * 0.8,
      canopyBaseY - 9.5 * scale,
      6.8 * scale,
      2.6 * scale,
      -0.75,
      pal.bright,
      pal.tip
    );
  }

  ctx.restore();
}

/**
 * Lush variegated ornamental building grass & low border flora for framing foundations
 * and walkways around AVG by TMD.
 */
export function drawOrnamentalBuildingGrass(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  scale: number,
  variant: 0 | 1 | 2,
  elapsedTime: number
) {
  const sway = getWindForce(wx, wy, elapsedTime) * 0.85;
  ctx.save();
  ctx.translate(wx, wy);

  drawPlantGroundShadow(ctx, 0, 1.5 * scale, 12.5 * scale, 4.2 * scale);

  // Dark mossy base cushion
  ctx.fillStyle = 'rgba(20, 83, 45, 0.72)';
  ctx.beginPath();
  ctx.ellipse(0, 0.5 * scale, 9.2 * scale, 3.2 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  const blades: [number, number, number, string, number][] = [
    [-9.2, -10.5, -3.5, '#14532D', 1.9],
    [-6.6, -14.2, -2.4, '#16A34A', 2.1],
    [-4.0, -17.5, -1.2, '#22C55E', 2.2],
    [-1.4, -19.2, -0.3, variant === 1 ? '#BEF264' : '#4ADE80', 2.3],
    [1.6, -18.8, 0.5, '#22C55E', 2.3],
    [4.4, -16.8, 1.4, variant === 2 ? '#86EFAC' : '#16A34A', 2.1],
    [7.0, -13.4, 2.5, '#15803D', 2.0],
    [9.4, -9.8, 3.6, '#14532D', 1.8],
  ];

  ctx.lineCap = 'round';
  for (let i = 0; i < blades.length; i++) {
    const [tipX, tipY, rootX, col, width] = blades[i];
    const gust = sway * (0.7 + (i % 3) * 0.16);
    ctx.strokeStyle = col;
    ctx.lineWidth = width * scale;
    ctx.beginPath();
    ctx.moveTo(rootX * scale, 0.6 * scale);
    ctx.quadraticCurveTo(
      (rootX + tipX) * 0.45 * scale + gust * 0.45,
      tipY * 0.55 * scale,
      tipX * scale + gust,
      tipY * scale
    );
    ctx.stroke();
  }

  // Variegated foreground accent leaves + tiny ornamental garden flowers on variants 1 & 2
  drawLeaf(
    ctx,
    -2.2 * scale,
    -1.0 * scale,
    8.2 * scale,
    2.6 * scale,
    -2.35 + sway * 0.025,
    '#22C55E',
    '#BBF7D0'
  );
  drawLeaf(
    ctx,
    2.2 * scale,
    -1.0 * scale,
    8.2 * scale,
    2.6 * scale,
    -0.78 + sway * 0.025,
    '#22C55E',
    '#BBF7D0'
  );

  if (variant === 1 || variant === 2) {
    const bloomColor = variant === 1 ? '#FEF08A' : '#FBCFE8';
    const centerColor = variant === 1 ? '#F59E0B' : '#EC4899';
    for (const [fx, fy] of [
      [-4.2 * scale + sway * 0.55, -11.5 * scale],
      [3.6 * scale + sway * 0.6, -12.8 * scale],
      [0.2 * scale + sway * 0.7, -15.4 * scale],
    ]) {
      ctx.fillStyle = bloomColor;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = centerColor;
      ctx.beginPath();
      ctx.arc(fx, fy, 0.95 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Full-canopy permanent shade tree (Pohon Teduh) for curated courtyard groves.
 */
export function drawGardenShadeTree(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  scale: number,
  elapsedTime: number
) {
  const sway = getWindForce(wx, wy, elapsedTime);
  const jatiSprite = getCachedJatiTreeSprite();
  if (jatiSprite) {
    drawTreeSpriteWithShadow(ctx, jatiSprite, wx, wy, 168 * scale, sway, scale);
    return;
  }
  void preloadJatiTreeSprite();

  // Lightweight fallback shade canopy while tree sprite decodes
  ctx.save();
  ctx.translate(wx, wy);
  drawPlantGroundShadow(ctx, 0, 2, 34 * scale, 12 * scale);
  ctx.fillStyle = '#5C3A21';
  ctx.fillRect(-5 * scale, -44 * scale, 10 * scale, 46 * scale);
  ctx.fillStyle = '#14532D';
  ctx.beginPath();
  ctx.ellipse(sway * 0.4, -68 * scale, 34 * scale, 26 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#16A34A';
  ctx.beginPath();
  ctx.ellipse(-4 * scale + sway * 0.5, -75 * scale, 25 * scale, 19 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Multi-bloom ornamental garden flower bed cluster (marigold, rose hibiscus, hydrangea, jasmine)
 * with glossy dark leaf base and gentle wind sway.
 */
export function drawOrnamentalFlowerCluster(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  scale: number,
  variant: 0 | 1 | 2 | 3,
  elapsedTime: number
) {
  const sway = getWindForce(wx, wy, elapsedTime) * 0.85;
  ctx.save();
  ctx.translate(wx, wy);

  drawPlantGroundShadow(ctx, 0, 1.8 * scale, 14.5 * scale, 5.0 * scale);

  // Dark soil mulched planter base & glossy leaf rosette
  ctx.fillStyle = 'rgba(20, 83, 45, 0.85)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 11.2 * scale, 4.2 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  const leafAngles = [-2.55, -2.0, -1.55, -1.1, -0.55];
  for (let i = 0; i < leafAngles.length; i++) {
    const a = leafAngles[i];
    drawLeaf(
      ctx,
      Math.cos(a) * 3.5 * scale,
      -2.2 * scale,
      10.5 * scale,
      3.5 * scale,
      a + sway * 0.02,
      i % 2 === 0 ? '#15803D' : '#16A34A',
      '#4ADE80'
    );
  }

  const palettes: Record<0 | 1 | 2 | 3, { petal: string; petalHi: string; center: string }> = {
    0: { petal: '#F59E0B', petalHi: '#FDE047', center: '#92400E' }, // Marigold emas
    1: { petal: '#E11D48', petalHi: '#FDA4AF', center: '#FEF08A' }, // Kembang sepatu / mawar merah jambu
    2: { petal: '#7C3AED', petalHi: '#DDD6FE', center: '#FEF3C7' }, // Hortensia ungu lembut
    3: { petal: '#E2E8F0', petalHi: '#FFFFFF', center: '#FBBF24' }, // Melati putih cerah
  };
  const pal = palettes[variant];

  const blooms: [number, number, number][] = [
    [-6.2, -9.2, 0.85],
    [6.4, -8.8, 0.85],
    [-2.4, -14.5, 0.96],
    [3.2, -13.4, 0.92],
    [0.2, -7.8, 0.88],
  ];

  for (let bIdx = 0; bIdx < blooms.length; bIdx++) {
    const [bx, by, bScale] = blooms[bIdx];
    const gust = sway * (0.55 + (bIdx % 3) * 0.14);
    const fx = bx * scale + gust;
    const fy = by * scale;

    // Green stem
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 1.4 * scale;
    ctx.beginPath();
    ctx.moveTo(bx * 0.45 * scale, -1 * scale);
    ctx.quadraticCurveTo(fx * 0.7, fy * 0.55, fx, fy);
    ctx.stroke();

    // 5-petal blossom
    const petalR = 2.55 * scale * bScale;
    const petalDist = 2.4 * scale * bScale;
    for (let p = 0; p < 5; p++) {
      const ang = (p * Math.PI * 2) / 5 - Math.PI / 2 + bIdx * 0.35;
      ctx.fillStyle = p % 2 === 0 ? pal.petal : pal.petalHi;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(ang) * petalDist, fy + Math.sin(ang) * petalDist * 0.82, petalR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = pal.center;
    ctx.beginPath();
    ctx.arc(fx, fy, 1.5 * scale * bScale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
