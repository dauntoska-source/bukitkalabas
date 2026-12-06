import { TAMBAK_MINA_JAYA_LAYOUT, TILE_SIZE } from './maps';
import type { RenderState } from './renderer';

/**
 * Renders the coastal moored sampan & mooring bollards beside the small Tambak Mina Jaya jetty.
 */
export function drawTambakPierBoat(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const s = TILE_SIZE;
  const jetty = TAMBAK_MINA_JAYA_LAYOUT.jetty;
  const t = state.elapsedTime;
  const bobY = Math.sin(t * 2.1) * 1.8;
  const tilt = Math.sin(t * 1.6) * 0.035;

  ctx.save();

  // Mooring wooden bollard posts on the small jetty edge
  for (const [bx, by] of [
    [jetty.tx1 + 0.18, jetty.ty2 + 0.72],
    [jetty.tx2 + 0.82, jetty.ty2 + 0.72],
  ]) {
    const px = bx * s;
    const py = by * s;
    ctx.fillStyle = 'rgba(8, 47, 73, 0.36)';
    ctx.beginPath();
    ctx.ellipse(px, py + 4, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5C3A21';
    ctx.beginPath();
    ctx.roundRect(px - 3.5, py - 12, 7, 15, 2);
    ctx.fill();
    ctx.fillStyle = '#D97706';
    ctx.fillRect(px - 3.5, py - 8, 7, 2.5);
  }

  // Mooring rope from jetty post to coastal sampan
  const postX = (jetty.tx2 + 0.82) * s;
  const postY = (jetty.ty2 + 0.55) * s;
  const boatX = (jetty.tx2 + 1.55) * s;
  const boatY = (jetty.ty2 - 0.15) * s + bobY;

  ctx.strokeStyle = '#D6C6A8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(postX, postY);
  ctx.quadraticCurveTo((postX + boatX) * 0.5, boatY + 12, boatX - 18, boatY + 4);
  ctx.stroke();

  // Coastal Tambak Sampan moored by the jetty
  ctx.translate(boatX, boatY);
  ctx.rotate(0.14 + tilt);

  ctx.fillStyle = 'rgba(8, 47, 73, 0.4)';
  ctx.beginPath();
  ctx.ellipse(3, 8, 30, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  const hullG = ctx.createLinearGradient(-28, -10, 28, 12);
  hullG.addColorStop(0, '#0284C7');
  hullG.addColorStop(0.45, '#B45309');
  hullG.addColorStop(1, '#78350F');
  ctx.fillStyle = hullG;
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.quadraticCurveTo(0, -15, 30, 0);
  ctx.quadraticCurveTo(0, 15, -30, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#451A03';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Inner hull & benches
  ctx.fillStyle = '#451A03';
  ctx.beginPath();
  ctx.ellipse(0, 0, 21, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D97706';
  ctx.fillRect(-9, -6.5, 4.5, 13);
  ctx.fillRect(6, -6.5, 4.5, 13);

  // Small fish basket & paddle resting on boat
  ctx.fillStyle = '#CA8A04';
  ctx.beginPath();
  ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Renders the Tambak Mina Jaya aquaculture house & yard props on the right bank of the river in AREA_3A.
 */
export function drawTambakMinaJayaExterior(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const s = TILE_SIZE;
  const b = TAMBAK_MINA_JAYA_LAYOUT.building;
  const x0 = b.tx1 * s;
  const y0 = b.ty1 * s;
  const w = (b.tx2 - b.tx1 + 1) * s; // 288
  const h = (b.ty2 - b.ty1 + 1) * s; // 192
  const isDark = state.timeMinutes >= 1020;

  ctx.save();

  // 1. Ground contact shadow
  const ambGrad = ctx.createRadialGradient(
    x0 + w * 0.5,
    y0 + h - 4,
    w * 0.14,
    x0 + w * 0.5,
    y0 + h + 2,
    w * 0.62
  );
  ambGrad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
  ambGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.16)');
  ambGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = ambGrad;
  ctx.beginPath();
  ctx.ellipse(x0 + w * 0.5, y0 + h + 4, w * 0.56, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Coral-stone low plinth base
  const wallTopY = y0 + 1.55 * s;
  const wallH = y0 + h - wallTopY;
  ctx.fillStyle = '#64748B';
  ctx.beginPath();
  ctx.roundRect(x0 + 8, y0 + h - 14, w - 16, 16, 4);
  ctx.fill();

  // 3. Coastal sunlit stucco & timber walls
  const wallGrad = ctx.createLinearGradient(0, wallTopY, 0, y0 + h - 10);
  wallGrad.addColorStop(0, '#F0F9FF');
  wallGrad.addColorStop(1, '#DBEAFE');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(x0 + 12, wallTopY, w - 24, wallH - 10);

  // Lower weathered coastal timber plank skirt
  ctx.fillStyle = '#7C4A26';
  ctx.fillRect(x0 + 12, y0 + h - 42, w - 24, 30);
  ctx.fillStyle = '#0F766E';
  ctx.fillRect(x0 + 12, y0 + h - 43, w - 24, 4);

  // Structural teal-trimmed timber posts
  for (const colX of [x0 + 12, x0 + 84, x0 + 166, x0 + w - 22]) {
    ctx.fillStyle = '#4A2B16';
    ctx.fillRect(colX, wallTopY, 10, wallH - 10);
    ctx.fillStyle = '#925B33';
    ctx.fillRect(colX + 2, wallTopY, 3, wallH - 10);
  }

  // Front wooden veranda step
  ctx.fillStyle = '#8C5430';
  ctx.beginPath();
  ctx.roundRect(x0 + 92, y0 + h - 10, 74, 15, 3);
  ctx.fill();
  ctx.fillStyle = '#6B3E22';
  ctx.fillRect(x0 + 92, y0 + h + 1, 74, 4);

  // Double coastal timber door
  const doorX = x0 + 102;
  const doorY = wallTopY + 34;
  const doorW = 54;
  const doorH = y0 + h - 12 - doorY;
  ctx.fillStyle = '#0F766E';
  ctx.beginPath();
  ctx.roundRect(doorX - 4, doorY - 4, doorW + 8, doorH + 4, [5, 5, 0, 0]);
  ctx.fill();
  ctx.fillStyle = '#9A5B2C';
  ctx.fillRect(doorX, doorY, doorW / 2 - 1, doorH);
  ctx.fillRect(doorX + doorW / 2 + 1, doorY, doorW / 2 - 1, doorH);
  ctx.fillStyle = '#FCD34D';
  ctx.beginPath();
  ctx.arc(doorX + doorW / 2 - 5, doorY + doorH * 0.52, 2.3, 0, Math.PI * 2);
  ctx.arc(doorX + doorW / 2 + 5, doorY + doorH * 0.52, 2.3, 0, Math.PI * 2);
  ctx.fill();

  // Coastal windows with shutters
  const drawWindow = (wx: number, wy: number, ww: number, wh: number) => {
    ctx.fillStyle = '#0F766E';
    ctx.beginPath();
    ctx.roundRect(wx - 5, wy - 4, ww + 10, wh + 8, 4);
    ctx.fill();

    if (isDark) {
      const wg = ctx.createRadialGradient(wx + ww / 2, wy + wh / 2, 4, wx + ww / 2, wy + wh / 2, ww * 1.15);
      wg.addColorStop(0, 'rgba(253, 224, 71, 0.46)');
      wg.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(wx + ww / 2, wy + wh / 2, ww * 1.1, wh * 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = isDark ? '#FDE047' : '#7DD3FC';
    ctx.fillRect(wx, wy, ww, wh);
    ctx.fillStyle = isDark ? 'rgba(254, 249, 195, 0.65)' : 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(wx + 3, wy + 3, ww * 0.36, wh - 6);

    ctx.strokeStyle = '#134E4A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy);
    ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.moveTo(wx, wy + wh / 2);
    ctx.lineTo(wx + ww, wy + wh / 2);
    ctx.stroke();

    ctx.fillStyle = '#0D9488';
    ctx.fillRect(wx - 6, wy + wh + 2, ww + 12, 5);
  };

  drawWindow(x0 + 34, wallTopY + 38, 36, 34);
  drawWindow(x0 + 190, wallTopY + 38, 66, 34);

  // 4. Coastal Pitched Terracotta-Driftwood Roof
  const roofTopY = y0 - 20;
  const roofBotY = wallTopY + 12;
  const roofGrad = ctx.createLinearGradient(0, roofTopY, 0, roofBotY);
  roofGrad.addColorStop(0, '#0369A1');
  roofGrad.addColorStop(0.55, '#0E7490');
  roofGrad.addColorStop(1, '#155E75');
  ctx.fillStyle = roofGrad;
  ctx.beginPath();
  ctx.moveTo(x0 + 30, roofTopY);
  ctx.lineTo(x0 + w - 30, roofTopY);
  ctx.lineTo(x0 + w + 10, roofBotY);
  ctx.lineTo(x0 - 10, roofBotY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#083344';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Horizontal coastal roof tile ribs
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.2)';
  ctx.lineWidth = 1.4;
  for (let frac = 0.2; frac <= 0.85; frac += 0.2) {
    const ry = roofTopY + (roofBotY - roofTopY) * frac;
    const inset = (1 - frac) * 38;
    ctx.beginPath();
    ctx.moveTo(x0 - 8 + inset, ry);
    ctx.lineTo(x0 + w + 8 - inset, ry);
    ctx.stroke();
  }

  // Timber ridge beam crest
  ctx.fillStyle = '#78350F';
  ctx.beginPath();
  ctx.roundRect(x0 + 28, roofTopY - 6, w - 56, 10, 4);
  ctx.fill();
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(x0 + 34, roofTopY - 4, w - 68, 2.5);

  // 5. "TAMBAK MINA JAYA" wooden signboard mounted above porch
  const signW = 162;
  const signH = 26;
  const signX = x0 + w * 0.5 - signW * 0.5;
  const signY = wallTopY + 3;
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(signX, signY, signW, signH, 5);
  ctx.fill();
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#E0F2FE';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TAMBAK MINA JAYA', signX + signW / 2, signY + signH / 2 + 0.5);

  // 6. Left side drying fishing-net rack + woven fish baskets
  const rackX = x0 + 18;
  const rackY = y0 + h - 22;
  ctx.fillStyle = '#5C3A21';
  ctx.fillRect(rackX, rackY - 22, 4, 24);
  ctx.fillRect(rackX + 46, rackY - 22, 4, 24);
  ctx.fillRect(rackX - 2, rackY - 22, 54, 4);
  // Hanging teal fishnet
  ctx.fillStyle = 'rgba(20, 184, 166, 0.72)';
  ctx.beginPath();
  ctx.moveTo(rackX + 4, rackY - 18);
  ctx.lineTo(rackX + 46, rackY - 18);
  ctx.quadraticCurveTo(rackX + 25, rackY + 2, rackX + 4, rackY - 18);
  ctx.fill();

  // Woven fish baskets filled with silvery catch
  const drawFishBasket = (bx: number, by: number) => {
    ctx.fillStyle = '#92400E';
    ctx.beginPath();
    ctx.roundRect(bx, by + 4, 19, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.ellipse(bx + 9.5, by + 5, 9.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.ellipse(bx + 7, by + 4.5, 4, 2, -0.3, 0, Math.PI * 2);
    ctx.ellipse(bx + 12, by + 5, 3.8, 1.8, 0.2, 0, Math.PI * 2);
    ctx.fill();
  };
  drawFishBasket(x0 + 50, y0 + h - 18);
  drawFishBasket(x0 + 72, y0 + h - 16);

  // 7. Right side aquaculture buoy drums
  const drawFloatDrum = (dx: number, dy: number) => {
    ctx.fillStyle = '#0284C7';
    ctx.beginPath();
    ctx.roundRect(dx, dy, 16, 22, 4);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(dx + 2, dy + 3, 4, 16);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(dx, dy + 8, 16, 2);
    ctx.fillRect(dx, dy + 14, 16, 2);
  };
  drawFloatDrum(x0 + w - 42, y0 + h - 24);
  drawFloatDrum(x0 + w - 24, y0 + h - 22);

  // Hanging lantern by porch door
  const lx = doorX - 16;
  const ly = doorY + 8;
  if (isDark) {
    const lg = ctx.createRadialGradient(lx, ly + 4, 2, lx, ly + 4, 34);
    lg.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
    lg.addColorStop(0.5, 'rgba(251, 146, 60, 0.25)');
    lg.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly + 4, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(lx - 4, ly - 2, 8, 3);
  ctx.fillStyle = isDark ? '#FDE047' : '#FCD34D';
  ctx.beginPath();
  ctx.roundRect(lx - 3.5, ly + 1, 7, 9, 2);
  ctx.fill();

  ctx.restore();
}
