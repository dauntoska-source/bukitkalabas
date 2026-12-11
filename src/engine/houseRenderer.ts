import { KbtStationDef } from '../data/kbtStations';
import {
  RUMAH_BLOK_BARAT_LAYOUT,
  RUMAH_BLOK_TIMUR_LAYOUT,
  RUMAH_JONI_LAYOUT,
  RUMAH_KOSONG_01_LAYOUT,
  RUMAH_PAK_WANDI_LAYOUT,
  TILE_SIZE,
} from './maps';
import { RenderState } from './renderer';
import {
  getCachedArcadeBuildingSprite,
  getCachedBalaiDesaSprite,
  getCachedCabinetSprite,
  getCachedFridgeSprite,
  getCachedKbt1Sprite,
  getCachedKbt2Sprite,
  getCachedLabBuildingSprite,
  getCachedPlayerHouseSprite,
  getCachedPt3BuildingSprite,
  getCachedRumahBlokBaratSprite,
  getCachedRumahBlokTimurSprite,
  getCachedRumahJoniSprite,
  getCachedRumahKosong01Sprite,
  getCachedRumahPakWandiSprite,
  getCachedSwalayanDesaSprite,
  getCachedVendingMachineSprite,
  preloadArcadeBuildingSprite,
  preloadBalaiDesaSprite,
  preloadCabinetSprite,
  preloadFridgeSprite,
  preloadKbt1Sprite,
  preloadKbt2Sprite,
  preloadLabBuildingSprite,
  preloadPlayerHouseSprite,
  preloadPt3BuildingSprite,
  preloadRumahBlokBaratSprite,
  preloadRumahBlokTimurSprite,
  preloadRumahJoniSprite,
  preloadRumahKosong01Sprite,
  preloadRumahPakWandiSprite,
  preloadSwalayanDesaSprite,
  preloadVendingMachineSprite,
} from '../utils/spriteLoader';

function getWindowSkyPalette(timeMinutes: number) {
  if (timeMinutes < 450) {
    return { sky: '#FDBA74', skyDeep: '#FB923C', glow: 'rgba(253, 186, 116, 0.16)', isNight: false };
  }
  if (timeMinutes < 1000) {
    return { sky: '#BAE6FD', skyDeep: '#38BDF8', glow: 'rgba(254, 249, 195, 0.15)', isNight: false };
  }
  if (timeMinutes < 1120) {
    return { sky: '#FDBA74', skyDeep: '#EA580C', glow: 'rgba(251, 146, 60, 0.16)', isNight: false };
  }
  return { sky: '#0F172A', skyDeep: '#020617', glow: 'rgba(253, 224, 71, 0)', isNight: true };
}

function drawVolumetricSmoke(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  elapsedTime: number,
  puffCount: number,
  riseHeight: number,
  baseRadius: number,
  tint = '241, 245, 249'
) {
  const windDir = 10 + Math.sin(elapsedTime * 0.7) * 5;
  for (let i = 0; i < puffCount; i++) {
    const prog = (elapsedTime * 0.34 + i / puffCount) % 1;
    const curl = Math.sin(prog * 6.5 + i * 1.9 + elapsedTime * 1.4) * (4 + prog * 9);
    const px = originX + prog * windDir + curl;
    const py = originY - prog * riseHeight;
    const r = baseRadius + prog * baseRadius * 1.75;
    const alpha = Math.sin(prog * Math.PI) * 0.38;
    const g = ctx.createRadialGradient(px - r * 0.25, py - r * 0.25, r * 0.1, px, py, r);
    g.addColorStop(0, `rgba(${tint}, ${alpha})`);
    g.addColorStop(0.65, `rgba(${tint}, ${alpha * 0.52})`);
    g.addColorStop(1, `rgba(${tint}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Renders the cohesive Indonesian Farmhouse Exterior on the FARM map
 * occupying collision footprint tx: 3..8, ty: 2..5 (door at tx=5, ty=5).
 */
export function drawFarmhouseExterior(ctx: CanvasRenderingContext2D, state: RenderState) {
  const s = TILE_SIZE;
  const x0 = 3 * s; // 144
  const y0 = 2 * s; // 96
  const w = 6 * s; // 288
  const h = 4 * s; // 192
  const isDark = state.timeMinutes >= 1020;

  if (state.soldAssets?.house) {
    ctx.save();
    ctx.fillStyle = 'rgba(120, 113, 108, 0.16)';
    ctx.beginPath();
    ctx.roundRect(x0 + 8, y0 + 10, w - 16, h - 18, 10);
    ctx.fill();

    ctx.strokeStyle = 'rgba(180, 83, 9, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(x0 + 10, y0 + 12, w - 20, h - 22);
    ctx.setLineDash([]);

    const stakes: [number, number][] = [
      [x0 + 10, y0 + 12],
      [x0 + w - 10, y0 + 12],
      [x0 + 10, y0 + h - 10],
      [x0 + w - 10, y0 + h - 10],
    ];
    for (const [sx, sy] of stakes) {
      ctx.fillStyle = '#5C3A21';
      ctx.fillRect(sx - 3, sy - 10, 6, 14);
    }

    // Small real-estate signboard in center of lot
    const signX = x0 + w * 0.5;
    const signY = y0 + h * 0.52;
    ctx.fillStyle = '#5C3A21';
    ctx.fillRect(signX - 3, signY - 6, 6, 22);
    ctx.fillStyle = '#B45309';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(signX - 44, signY - 24, 88, 22, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FEF3C7';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KAVLING TERJUAL', signX, signY - 13);
    ctx.restore();
    return;
  }

  const houseSprite = getCachedPlayerHouseSprite();
  if (!houseSprite) {
    void preloadPlayerHouseSprite();
  }

  ctx.save();

  // 1. Directional ground shadow (cast bottom-right from top-left sunlight)
  const ambGrad = ctx.createRadialGradient(x0 + w * 0.52, y0 + h - 4, w * 0.12, x0 + w * 0.52, y0 + h, w * 0.62);
  ambGrad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
  ambGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.18)');
  ambGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = ambGrad;
  ctx.beginPath();
  ctx.ellipse(x0 + w * 0.52, y0 + h + 2, w * 0.58, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  if (houseSprite) {
    const drawW = 6.35 * s;
    const drawH = drawW * (houseSprite.height / houseSprite.width);
    const drawX = 5.5 * s - drawW * 0.375;
    const drawY = 6 * s + 6 - drawH;

    ctx.drawImage(houseSprite, drawX, drawY, drawW, drawH);

    if (isDark) {
      // Warm glow on right-side 3-pane window at dusk/night
      const winX = drawX + drawW * 0.61;
      const winY = drawY + drawH * 0.455;
      const winW = drawW * 0.255;
      const winH = drawH * 0.175;
      const winGlow = ctx.createRadialGradient(
        winX + winW * 0.5,
        winY + winH * 0.5,
        6,
        winX + winW * 0.5,
        winY + winH * 0.5,
        winW * 0.85
      );
      winGlow.addColorStop(0, 'rgba(253, 224, 71, 0.38)');
      winGlow.addColorStop(0.55, 'rgba(251, 191, 36, 0.16)');
      winGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = winGlow;
      ctx.beginPath();
      ctx.ellipse(winX + winW * 0.5, winY + winH * 0.5, winW * 0.85, winH * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Warm wall sconce glows flanking the porch
      for (const [lxRatio, lyRatio] of [
        [0.236, 0.478],
        [0.561, 0.47],
      ]) {
        const lx = drawX + drawW * lxRatio;
        const ly = drawY + drawH * lyRatio;
        const lampGlow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 30);
        lampGlow.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
        lampGlow.addColorStop(0.45, 'rgba(251, 146, 60, 0.22)');
        lampGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = lampGlow;
        ctx.beginPath();
        ctx.arc(lx, ly, 30, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
    return;
  }

  // Lightweight loading silhouette before player house sprite resolves
  ctx.fillStyle = '#EFE3CB';
  ctx.fillRect(x0 + 4, 4 * s, w - 8, 2 * s);
  ctx.fillStyle = '#C2410C';
  ctx.beginPath();
  ctx.moveTo(x0 + 14, y0 - 12);
  ctx.lineTo(x0 + w - 14, y0 - 12);
  ctx.lineTo(x0 + w + 8, 4 * s + 6);
  ctx.lineTo(x0 - 8, 4 * s + 6);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Renders the new PT TMD Research Laboratory Building Exterior on the LAB map
 * scaled strictly to 2x our player house height with proportional width,
 * centered in the spacious iron-fenced compound (tx: 9..18, ty: 2..7).
 */
export function drawLabBuildingExterior(ctx: CanvasRenderingContext2D, state: RenderState) {
  const s = TILE_SIZE;
  const isDark = state.timeMinutes >= 1020;

  const houseSprite = getCachedPlayerHouseSprite();
  if (!houseSprite) {
    void preloadPlayerHouseSprite();
  }
  const labSprite = getCachedLabBuildingSprite();
  if (!labSprite) {
    void preloadLabBuildingSprite();
  }

  const houseDrawW = 6.35 * s;
  const houseDrawH = houseSprite
    ? houseDrawW * (houseSprite.height / houseSprite.width)
    : houseDrawW * 0.67;
  const targetH = houseDrawH * 2;
  const centerX = 25 * s;
  const baseY = 16.85 * s;

  ctx.save();

  if (labSprite) {
    const drawH = targetH;
    const drawW = drawH * (labSprite.width / labSprite.height);
    const drawX = centerX - drawW * 0.5;
    const drawY = baseY - drawH;

    // Soft architectural ground contact shadow
    const ambGrad = ctx.createRadialGradient(
      centerX,
      baseY - 12,
      drawW * 0.14,
      centerX,
      baseY - 6,
      drawW * 0.58
    );
    ambGrad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
    ambGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.16)');
    ambGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = ambGrad;
    ctx.beginPath();
    ctx.ellipse(centerX, baseY - 6, drawW * 0.52, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(labSprite, drawX, drawY, drawW, drawH);

    if (isDark) {
      // Subtle cyan/warm research glow across second-floor and ground-floor lab windows at night
      for (const [wxRatio, wyRatio] of [
        [0.19, 0.46],
        [0.48, 0.46],
        [0.79, 0.46],
        [0.19, 0.72],
        [0.79, 0.72],
      ]) {
        const wx = drawX + drawW * wxRatio;
        const wy = drawY + drawH * wyRatio;
        const wg = ctx.createRadialGradient(wx, wy, 4, wx, wy, drawW * 0.16);
        wg.addColorStop(0, 'rgba(125, 211, 252, 0.28)');
        wg.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.ellipse(wx, wy, drawW * 0.15, drawH * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Warm entrance sconce lights flanking the double doors
      for (const lxRatio of [0.382, 0.596]) {
        const lx = drawX + drawW * lxRatio;
        const ly = drawY + drawH * 0.695;
        const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 34);
        lg.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
        lg.addColorStop(0.5, 'rgba(251, 146, 60, 0.22)');
        lg.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly, 34, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
    return;
  }

  // Minimal clean loading silhouette while lab image decodes
  const fallbackW = targetH * 1.25;
  const fallbackX = centerX - fallbackW * 0.5;
  const fallbackY = baseY - targetH;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(centerX, baseY - 6, fallbackW * 0.5, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(fallbackX + 24, fallbackY + targetH * 0.35, fallbackW - 48, targetH * 0.6);
  ctx.fillStyle = '#3F2318';
  ctx.beginPath();
  ctx.moveTo(fallbackX, fallbackY + targetH * 0.36);
  ctx.lineTo(centerX, fallbackY);
  ctx.lineTo(fallbackX + fallbackW, fallbackY + targetH * 0.36);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Renders the Balai Desa building north of the Alun-Alun in AREA_1A,
 * scaled to 1.25x the player house height with proportional width,
 * keeping a 2-tile walkable grass buffer north of the Alun-Alun road.
 */
export function drawBalaiDesaExterior(ctx: CanvasRenderingContext2D, state: RenderState) {
  const s = TILE_SIZE;
  const isDark = state.timeMinutes >= 1020;

  const houseSprite = getCachedPlayerHouseSprite();
  if (!houseSprite) {
    void preloadPlayerHouseSprite();
  }
  const balaiSprite = getCachedBalaiDesaSprite();
  if (!balaiSprite) {
    void preloadBalaiDesaSprite();
  }

  const houseDrawW = 6.35 * s;
  const houseDrawH = houseSprite
    ? houseDrawW * (houseSprite.height / houseSprite.width)
    : houseDrawW * 0.655;
  const targetH = houseDrawH * 1.25;
  const centerX = 28.0 * s;
  const baseY = 9.0 * s;

  ctx.save();

  if (balaiSprite) {
    const drawH = targetH;
    const drawW = drawH * (balaiSprite.width / balaiSprite.height);
    const drawX = centerX - drawW * 0.5;
    const drawY = baseY - drawH;

    // Soft ground contact shadow under terrace & steps
    const ambGrad = ctx.createRadialGradient(
      centerX,
      baseY - 8,
      drawW * 0.16,
      centerX,
      baseY - 3,
      drawW * 0.56
    );
    ambGrad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
    ambGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.14)');
    ambGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = ambGrad;
    ctx.beginPath();
    ctx.ellipse(centerX, baseY - 3, drawW * 0.5, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(balaiSprite, drawX, drawY, drawW, drawH);

    if (isDark) {
      // Warm evening glow from Balai Desa windows & porch pendant lanterns
      for (const [wxRatio, wyRatio] of [
        [0.125, 0.65],
        [0.275, 0.65],
        [0.875, 0.65],
      ]) {
        const wx = drawX + drawW * wxRatio;
        const wy = drawY + drawH * wyRatio;
        const wg = ctx.createRadialGradient(wx, wy, 2, wx, wy, drawW * 0.14);
        wg.addColorStop(0, 'rgba(253, 224, 71, 0.34)');
        wg.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.ellipse(wx, wy, drawW * 0.1, drawH * 0.09, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const [lxRatio, lyRatio] of [
        [0.205, 0.625],
        [0.505, 0.595],
        [0.805, 0.625],
      ]) {
        const lx = drawX + drawW * lxRatio;
        const ly = drawY + drawH * lyRatio;
        const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 24);
        lg.addColorStop(0, 'rgba(254, 240, 138, 0.62)');
        lg.addColorStop(0.5, 'rgba(251, 146, 60, 0.2)');
        lg.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly, 24, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
    return;
  }

  // Clean architectural fallback silhouette while sprite decodes
  const fallbackH = targetH;
  const fallbackW = fallbackH * 1.24;
  const fallbackX = centerX - fallbackW * 0.5;
  const fallbackY = baseY - fallbackH;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(centerX, baseY - 4, fallbackW * 0.48, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F5F5F4';
  ctx.fillRect(fallbackX + 24, fallbackY + fallbackH * 0.45, fallbackW - 48, fallbackH * 0.5);
  ctx.fillStyle = '#451A03';
  ctx.beginPath();
  ctx.moveTo(fallbackX, fallbackY + fallbackH * 0.46);
  ctx.lineTo(centerX, fallbackY);
  ctx.lineTo(fallbackX + fallbackW, fallbackY + fallbackH * 0.46);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Renders the Swalayan Desa building north of the east avenue in AREA_1A (former KBT2 spot),
 * scaled strictly to 1.3x player house height with proportional width and evening window lighting.
 */
export function drawSwalayanDesaExterior(ctx: CanvasRenderingContext2D, state: RenderState) {
  const s = TILE_SIZE;
  const isDark = state.timeMinutes >= 1020;

  const houseSprite = getCachedPlayerHouseSprite();
  if (!houseSprite) {
    void preloadPlayerHouseSprite();
  }
  const tokoSprite = getCachedSwalayanDesaSprite();
  if (!tokoSprite) {
    void preloadSwalayanDesaSprite();
  }

  const houseDrawW = 6.35 * s;
  const houseDrawH = houseSprite
    ? houseDrawW * (houseSprite.height / houseSprite.width)
    : houseDrawW * 0.655;
  const targetH = houseDrawH * 1.3;
  const centerX = 40.3 * s;
  const baseY = 11.15 * s;

  ctx.save();

  if (tokoSprite) {
    const drawH = targetH;
    const drawW = drawH * (tokoSprite.width / tokoSprite.height);
    const drawX = centerX - drawW * 0.5;
    const drawY = baseY - drawH;

    // Soft elliptical architectural contact shadow under front concrete terrace
    const ambGrad = ctx.createRadialGradient(
      centerX,
      baseY - 7,
      drawW * 0.16,
      centerX,
      baseY - 2,
      drawW * 0.52
    );
    ambGrad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
    ambGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.14)');
    ambGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = ambGrad;
    ctx.beginPath();
    ctx.ellipse(centerX, baseY - 2, drawW * 0.49, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(tokoSprite, drawX, drawY, drawW, drawH);

    if (isDark) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      // Warm fluorescent glow from minimarket glass storefront windows & double doors
      for (const [wxRatio, wyRatio, rx, ry, innerCol] of [
        [0.17, 0.72, 0.1, 0.13, 'rgba(254, 240, 138, 0.40)'],
        [0.30, 0.72, 0.09, 0.13, 'rgba(254, 249, 195, 0.42)'],
        [0.45, 0.72, 0.1, 0.13, 'rgba(254, 240, 138, 0.38)'],
        // Soft overhead light across "SWALAYAN DESA" roof fascia signboard
        [0.30, 0.34, 0.19, 0.09, 'rgba(255, 251, 235, 0.28)'],
        // Warm porch sconce beneath the right wooden gable canopy
        [0.76, 0.62, 0.11, 0.12, 'rgba(253, 186, 116, 0.28)'],
      ] as Array<[number, number, number, number, string]>) {
        const wx = drawX + drawW * wxRatio;
        const wy = drawY + drawH * wyRatio;
        const wg = ctx.createRadialGradient(wx, wy, 3, wx, wy, drawW * rx);
        wg.addColorStop(0, innerCol);
        wg.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.ellipse(wx, wy, drawW * rx, drawH * ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    ctx.restore();
    return;
  }

  // Minimal clean loading silhouette while Swalayan Desa image decodes
  const fallbackH = targetH;
  const fallbackW = fallbackH * 2.1;
  const fallbackX = centerX - fallbackW * 0.5;
  const fallbackY = baseY - fallbackH;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(centerX, baseY - 2, fallbackW * 0.48, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E7E5E4';
  ctx.fillRect(fallbackX + 16, fallbackY + fallbackH * 0.4, fallbackW - 32, fallbackH * 0.56);
  ctx.fillStyle = '#7C2D12';
  ctx.fillRect(fallbackX + 8, fallbackY + fallbackH * 0.15, fallbackW - 16, fallbackH * 0.28);

  ctx.restore();
}

/**
 * Renders the Arcade (AVG by TMD) exterior at the SE corner of the Alun-Alun in AREA_1A,
 * scaled to 2x total player house height with proportional width so the ceramic diamond courtyard
 * stays walkable and illuminated with neon/window glow from dusk through night.
 */
export function drawArcadeBuildingExterior(ctx: CanvasRenderingContext2D, state: RenderState) {
  const s = TILE_SIZE;
  const isDark = state.timeMinutes >= 1020;

  const houseSprite = getCachedPlayerHouseSprite();
  if (!houseSprite) {
    void preloadPlayerHouseSprite();
  }
  const arcadeSprite = getCachedArcadeBuildingSprite();
  if (!arcadeSprite) {
    void preloadArcadeBuildingSprite();
  }

  const houseDrawW = 6.35 * s;
  const houseDrawH = houseSprite
    ? houseDrawW * (houseSprite.height / houseSprite.width)
    : houseDrawW * 0.655;
  const targetH = houseDrawH * 2;
  const centerX = 41.35 * s;
  const baseY = 24.92 * s;

  ctx.save();

  if (arcadeSprite) {
    const drawH = targetH;
    const drawW = drawH * (arcadeSprite.width / arcadeSprite.height);
    const drawX = centerX - drawW * 0.5;
    const drawY = baseY - drawH;

    // Soft isometric contact shadow beneath brick walls & front plaza rim
    const shadowCy = drawY + drawH * 0.66;
    const ambGrad = ctx.createRadialGradient(
      centerX,
      shadowCy,
      drawW * 0.12,
      centerX,
      shadowCy + 6,
      drawW * 0.48
    );
    ambGrad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
    ambGrad.addColorStop(0.72, 'rgba(15, 23, 42, 0.14)');
    ambGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = ambGrad;
    ctx.beginPath();
    ctx.ellipse(centerX, shadowCy + 4, drawW * 0.45, drawH * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(arcadeSprite, drawX, drawY, drawW, drawH);

    if (isDark) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      // "ARCADE" crimson-amber neon sign glow + cyan border halo
      const arcadeSignX = drawX + drawW * 0.485;
      const arcadeSignY = drawY + drawH * 0.315;
      const signGlow = ctx.createRadialGradient(
        arcadeSignX,
        arcadeSignY,
        4,
        arcadeSignX,
        arcadeSignY,
        drawW * 0.22
      );
      signGlow.addColorStop(0, 'rgba(251, 113, 133, 0.55)');
      signGlow.addColorStop(0.45, 'rgba(56, 189, 248, 0.25)');
      signGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = signGlow;
      ctx.beginPath();
      ctx.ellipse(arcadeSignX, arcadeSignY, drawW * 0.2, drawH * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rooftop "GAME ON" neon sign glow
      const gameOnX = drawX + drawW * 0.68;
      const gameOnY = drawY + drawH * 0.085;
      const roofGlow = ctx.createRadialGradient(gameOnX, gameOnY, 2, gameOnX, gameOnY, drawW * 0.12);
      roofGlow.addColorStop(0, 'rgba(103, 232, 249, 0.52)');
      roofGlow.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = roofGlow;
      ctx.beginPath();
      ctx.ellipse(gameOnX, gameOnY, drawW * 0.11, drawH * 0.075, 0, 0, Math.PI * 2);
      ctx.fill();

      // Glass shopfront arcade cabinet windows & side wall neon plaques
      for (const [wxRatio, wyRatio, innerColor, outerColor, rx, ry] of [
        [0.31, 0.56, 'rgba(253, 186, 116, 0.36)', 'rgba(56, 189, 248, 0)', 0.12, 0.12],
        [0.485, 0.58, 'rgba(254, 240, 138, 0.34)', 'rgba(251, 146, 60, 0)', 0.1, 0.11],
        [0.635, 0.56, 'rgba(103, 232, 249, 0.38)', 'rgba(14, 165, 233, 0)', 0.12, 0.12],
        [0.755, 0.34, 'rgba(251, 146, 60, 0.38)', 'rgba(249, 115, 22, 0)', 0.09, 0.1],
      ] as Array<[number, number, string, string, number, number]>) {
        const wx = drawX + drawW * wxRatio;
        const wy = drawY + drawH * wyRatio;
        const wg = ctx.createRadialGradient(wx, wy, 4, wx, wy, drawW * rx);
        wg.addColorStop(0, innerColor);
        wg.addColorStop(1, outerColor);
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.ellipse(wx, wy, drawW * rx, drawH * ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    ctx.restore();
    return;
  }

  // Minimal clean architectural silhouette while Arcade PNG decodes
  const fallbackH = targetH;
  const fallbackW = fallbackH * (663 / 366);
  const fallbackX = centerX - fallbackW * 0.5;
  const fallbackY = baseY - fallbackH;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(centerX, fallbackY + fallbackH * 0.66, fallbackW * 0.42, fallbackH * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7C2D12';
  ctx.fillRect(
    fallbackX + fallbackW * 0.24,
    fallbackY + fallbackH * 0.25,
    fallbackW * 0.5,
    fallbackH * 0.44
  );

  ctx.restore();
}

/**
 * Renders the PT3 (Paguyuban Tani Ternak dan Tambak) non-profit foundation hall
 * southeast of Alun-Alun on the right side of the southbound road in AREA_1A,
 * complete with official front PT3 signboard and warm evening sconce lights.
 */
export function drawPt3BuildingExterior(ctx: CanvasRenderingContext2D, state: RenderState) {
  const s = TILE_SIZE;
  const isDark = state.timeMinutes >= 1020;

  const pt3Sprite = getCachedPt3BuildingSprite();
  if (!pt3Sprite) {
    void preloadPt3BuildingSprite();
  }

  const centerX = 17.0 * s;
  const baseY = 30.0 * s;
  const targetH = 5.15 * s;

  ctx.save();

  if (pt3Sprite) {
    const drawH = targetH;
    const drawW = drawH * (pt3Sprite.width / pt3Sprite.height);
    const drawX = centerX - drawW * 0.5;
    const drawY = baseY - drawH;

    // Ground contact shadow beneath building & stone veranda steps
    const ambGrad = ctx.createRadialGradient(
      centerX,
      baseY - 6,
      drawW * 0.16,
      centerX,
      baseY - 2,
      drawW * 0.54
    );
    ambGrad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
    ambGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.14)');
    ambGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = ambGrad;
    ctx.beginPath();
    ctx.ellipse(centerX, baseY - 2, drawW * 0.49, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(pt3Sprite, drawX, drawY, drawW, drawH);

    // Official PT3 Nameplate Signboard beside the front garden path
    const boardW = 104;
    const boardH = 32;
    const boardX = drawX + drawW * 0.085;
    const boardY = baseY - 36;
    ctx.fillStyle = '#451A03';
    ctx.fillRect(boardX + 14, boardY + boardH - 2, 5, 13);
    ctx.fillRect(boardX + boardW - 19, boardY + boardH - 2, 5, 13);
    ctx.fillStyle = '#064E3B';
    ctx.beginPath();
    ctx.roundRect(boardX, boardY, boardW, boardH, 4);
    ctx.fill();
    ctx.strokeStyle = '#D1FAE5';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(boardX + 1.5, boardY + 1.5, boardW - 3, boardH - 3);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ECFDF5';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText('PT3', boardX + boardW * 0.5, boardY + 10.5);
    ctx.fillStyle = '#A7F3D0';
    ctx.font = '600 7.5px system-ui, sans-serif';
    ctx.fillText('Tani · Ternak · Tambak', boardX + boardW * 0.5, boardY + 22);

    if (isDark) {
      // Subtle evening warmth on upstairs/downstairs windows & front sconces
      for (const [wxRatio, wyRatio] of [
        [0.24, 0.36],
        [0.50, 0.36],
        [0.76, 0.36],
        [0.24, 0.65],
        [0.53, 0.69],
        [0.76, 0.65],
      ]) {
        const wx = drawX + drawW * wxRatio;
        const wy = drawY + drawH * wyRatio;
        const wg = ctx.createRadialGradient(wx, wy, 3, wx, wy, drawW * 0.09);
        wg.addColorStop(0, 'rgba(253, 224, 71, 0.28)');
        wg.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.ellipse(wx, wy, drawW * 0.085, drawH * 0.08, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const [lxRatio, lyRatio] of [
        [0.13, 0.61],
        [0.335, 0.61],
        [0.455, 0.62],
        [0.685, 0.61],
      ]) {
        const lx = drawX + drawW * lxRatio;
        const ly = drawY + drawH * lyRatio;
        const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 22);
        lg.addColorStop(0, 'rgba(254, 240, 138, 0.62)');
        lg.addColorStop(0.55, 'rgba(251, 146, 60, 0.2)');
        lg.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly, 22, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
    return;
  }

  // Clean architectural fallback silhouette while sprite decodes
  const fallbackH = targetH;
  const fallbackW = fallbackH * 1.6;
  const fallbackX = centerX - fallbackW * 0.5;
  const fallbackY = baseY - fallbackH;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(centerX, baseY - 3, fallbackW * 0.48, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F5F5F4';
  ctx.fillRect(fallbackX + 18, fallbackY + fallbackH * 0.26, fallbackW - 36, fallbackH * 0.72);
  ctx.fillStyle = '#451A03';
  ctx.beginPath();
  ctx.moveTo(fallbackX, fallbackY + fallbackH * 0.28);
  ctx.lineTo(fallbackX + 26, fallbackY + 4);
  ctx.lineTo(fallbackX + fallbackW - 26, fallbackY + 4);
  ctx.lineTo(fallbackX + fallbackW, fallbackY + fallbackH * 0.28);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Renders Bu Nurwati & Joni's house on the east side of the road before the bend in Area 1B (AREA_1D),
 * scaled strictly to 1.25x player house height with contact shadow and warm evening window glow.
 */
export function drawRumahJoniExterior(ctx: CanvasRenderingContext2D, state: RenderState) {
  const s = TILE_SIZE;
  const isDark = state.timeMinutes >= 1020;

  const houseSprite = getCachedPlayerHouseSprite();
  if (!houseSprite) {
    void preloadPlayerHouseSprite();
  }
  const rumahSprite = getCachedRumahJoniSprite();
  if (!rumahSprite) {
    void preloadRumahJoniSprite();
  }

  const houseDrawW = 6.35 * s;
  const houseDrawH = houseSprite
    ? houseDrawW * (houseSprite.height / houseSprite.width)
    : houseDrawW * 0.67;
  const targetH = houseDrawH * 1.25;

  const b = RUMAH_JONI_LAYOUT.building;
  const centerX = ((b.tx1 + b.tx2 + 1) * 0.5) * s;
  const baseY = (b.ty2 + 1) * s + 5;

  ctx.save();

  if (rumahSprite) {
    const drawH = targetH;
    const drawW = drawH * (rumahSprite.width / rumahSprite.height);
    const drawX = centerX - drawW * 0.5;
    const drawY = baseY - drawH;

    // Soft elliptical architectural contact shadow under the foundation
    const ambGrad = ctx.createRadialGradient(
      centerX,
      baseY - 6,
      drawW * 0.16,
      centerX,
      baseY - 1,
      drawW * 0.52
    );
    ambGrad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
    ambGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.14)');
    ambGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = ambGrad;
    ctx.beginPath();
    ctx.ellipse(centerX, baseY - 2, drawW * 0.48, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(rumahSprite, drawX, drawY, drawW, drawH);

    if (isDark) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      for (const [wxRatio, wyRatio, rx, ry, innerCol] of [
        [0.23, 0.70, 0.065, 0.11, 'rgba(253, 224, 71, 0.36)'],
        [0.37, 0.70, 0.065, 0.11, 'rgba(253, 224, 71, 0.36)'],
        [0.55, 0.71, 0.055, 0.10, 'rgba(254, 240, 138, 0.34)'],
        [0.67, 0.61, 0.08, 0.08, 'rgba(253, 186, 116, 0.32)'],
        [0.79, 0.71, 0.055, 0.10, 'rgba(254, 240, 138, 0.34)'],
      ] as Array<[number, number, number, number, string]>) {
        const wx = drawX + drawW * wxRatio;
        const wy = drawY + drawH * wyRatio;
        const wg = ctx.createRadialGradient(wx, wy, 2, wx, wy, drawW * rx);
        wg.addColorStop(0, innerCol);
        wg.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.ellipse(wx, wy, drawW * rx, drawH * ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    ctx.restore();
    return;
  }

  // Lightweight loading silhouette while Rumah Bu Nurwati & Joni sprite decodes
  const fallbackH = targetH;
  const fallbackW = fallbackH * 1.22;
  const fallbackX = centerX - fallbackW * 0.5;
  const fallbackY = baseY - fallbackH;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(centerX, baseY - 2, fallbackW * 0.46, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#A8A29E';
  ctx.fillRect(fallbackX + 14, fallbackY + fallbackH * 0.36, fallbackW - 28, fallbackH * 0.61);
  ctx.fillStyle = '#9A3412';
  ctx.beginPath();
  ctx.moveTo(fallbackX + 4, fallbackY + fallbackH * 0.4);
  ctx.lineTo(fallbackX + fallbackW * 0.56, fallbackY + 4);
  ctx.lineTo(fallbackX + fallbackW - 4, fallbackY + fallbackH * 0.36);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Renders Rumah Pak Wandi (kakak ayah pemain) in Area 2A woodland clearing,
 * featuring mint-green plastered facade, terracotta tiled gable roof, contact shadow, and warm dusk window glow.
 */
export function drawRumahPakWandiExterior(ctx: CanvasRenderingContext2D, state: RenderState) {
  const s = TILE_SIZE;
  const isDark = state.timeMinutes >= 1020;

  const houseSprite = getCachedPlayerHouseSprite();
  if (!houseSprite) {
    void preloadPlayerHouseSprite();
  }
  const rumahSprite = getCachedRumahPakWandiSprite();
  if (!rumahSprite) {
    void preloadRumahPakWandiSprite();
  }

  const houseDrawW = 6.35 * s;
  const houseDrawH = houseSprite
    ? houseDrawW * (houseSprite.height / houseSprite.width)
    : houseDrawW * 0.67;
  const targetH = houseDrawH * 1.12;

  const b = RUMAH_PAK_WANDI_LAYOUT.building;
  const centerX = ((b.tx1 + b.tx2 + 1) * 0.5) * s;
  const baseY = (b.ty2 + 1) * s + 5;

  ctx.save();

  if (rumahSprite) {
    const drawH = targetH;
    const drawW = drawH * (rumahSprite.width / rumahSprite.height);
    const drawX = centerX - drawW * 0.5;
    const drawY = baseY - drawH;

    // Soft elliptical ground contact shadow
    const ambGrad = ctx.createRadialGradient(
      centerX,
      baseY - 6,
      drawW * 0.16,
      centerX,
      baseY - 1,
      drawW * 0.52
    );
    ambGrad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
    ambGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.14)');
    ambGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = ambGrad;
    ctx.beginPath();
    ctx.ellipse(centerX, baseY - 2, drawW * 0.48, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(rumahSprite, drawX, drawY, drawW, drawH);

    if (isDark) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      for (const [wxRatio, wyRatio, rx, ry, innerCol] of [
        [0.18, 0.67, 0.055, 0.11, 'rgba(253, 224, 71, 0.36)'],
        [0.28, 0.67, 0.055, 0.11, 'rgba(253, 224, 71, 0.36)'],
        [0.40, 0.69, 0.045, 0.10, 'rgba(254, 240, 138, 0.34)'],
        [0.56, 0.69, 0.045, 0.10, 'rgba(254, 240, 138, 0.34)'],
        [0.68, 0.66, 0.055, 0.10, 'rgba(253, 224, 71, 0.35)'],
        [0.84, 0.66, 0.055, 0.10, 'rgba(253, 224, 71, 0.35)'],
        [0.48, 0.63, 0.06, 0.07, 'rgba(253, 186, 116, 0.30)'],
      ] as Array<[number, number, number, number, string]>) {
        const wx = drawX + drawW * wxRatio;
        const wy = drawY + drawH * wyRatio;
        const wg = ctx.createRadialGradient(wx, wy, 2, wx, wy, drawW * rx);
        wg.addColorStop(0, innerCol);
        wg.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.ellipse(wx, wy, drawW * rx, drawH * ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    ctx.restore();
    return;
  }

  // Lightweight loading silhouette while Rumah Pak Wandi sprite decodes
  const fallbackH = targetH;
  const fallbackW = fallbackH * 1.71;
  const fallbackX = centerX - fallbackW * 0.5;
  const fallbackY = baseY - fallbackH;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(centerX, baseY - 2, fallbackW * 0.46, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#A7C8A6';
  ctx.fillRect(fallbackX + 14, fallbackY + fallbackH * 0.38, fallbackW - 28, fallbackH * 0.59);
  ctx.fillStyle = '#9A3412';
  ctx.beginPath();
  ctx.moveTo(fallbackX + 4, fallbackY + fallbackH * 0.42);
  ctx.lineTo(fallbackX + fallbackW * 0.5, fallbackY + 4);
  ctx.lineTo(fallbackX + fallbackW - 4, fallbackY + fallbackH * 0.42);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Renders Rumah Blok Barat (kediaman Maharani CS & Riana GM di Area 2B sebelum KBT1)
 * bermodel plester biru-langit dengan daun jendela biru, atap genteng terakota, serta pemanas surya atap.
 */
export function drawRumahBlokBaratExterior(ctx: CanvasRenderingContext2D, state: RenderState) {
  const s = TILE_SIZE;
  const isDark = state.timeMinutes >= 1020;

  const houseSprite = getCachedPlayerHouseSprite();
  if (!houseSprite) {
    void preloadPlayerHouseSprite();
  }
  const blokBaratSprite = getCachedRumahBlokBaratSprite();
  if (!blokBaratSprite) {
    void preloadRumahBlokBaratSprite();
  }

  const houseDrawW = 6.35 * s;
  const houseDrawH = houseSprite
    ? houseDrawW * (houseSprite.height / houseSprite.width)
    : houseDrawW * 0.67;
  const targetH = houseDrawH * 1.18;

  const b = RUMAH_BLOK_BARAT_LAYOUT.building;
  const centerX = ((b.tx1 + b.tx2 + 1) * 0.5) * s;
  const baseY = (b.ty2 + 1) * s + 5;

  ctx.save();

  if (blokBaratSprite) {
    const drawH = targetH;
    const drawW = drawH * (blokBaratSprite.width / blokBaratSprite.height);
    const drawX = centerX - drawW * 0.5;
    const drawY = baseY - drawH;

    // Soft elliptical ground contact shadow
    const ambGrad = ctx.createRadialGradient(
      centerX,
      baseY - 6,
      drawW * 0.16,
      centerX,
      baseY - 1,
      drawW * 0.52
    );
    ambGrad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
    ambGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.14)');
    ambGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = ambGrad;
    ctx.beginPath();
    ctx.ellipse(centerX, baseY - 2, drawW * 0.48, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(blokBaratSprite, drawX, drawY, drawW, drawH);

    if (isDark) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      for (const [wxRatio, wyRatio, rx, ry, innerCol] of [
        [0.172, 0.625, 0.072, 0.115, 'rgba(253, 224, 71, 0.36)'],
        [0.468, 0.635, 0.062, 0.105, 'rgba(253, 186, 116, 0.32)'],
        [0.715, 0.618, 0.058, 0.105, 'rgba(253, 224, 71, 0.35)'],
        [0.892, 0.618, 0.058, 0.105, 'rgba(253, 224, 71, 0.35)'],
      ] as Array<[number, number, number, number, string]>) {
        const wx = drawX + drawW * wxRatio;
        const wy = drawY + drawH * wyRatio;
        const wg = ctx.createRadialGradient(wx, wy, 2, wx, wy, drawW * rx);
        wg.addColorStop(0, innerCol);
        wg.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.ellipse(wx, wy, drawW * rx, drawH * ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    ctx.restore();
    return;
  }

  // Lightweight sky-blue & terracotta loading silhouette while Rumah Blok Barat sprite decodes
  const fallbackH = targetH;
  const fallbackW = fallbackH * 1.98;
  const fallbackX = centerX - fallbackW * 0.5;
  const fallbackY = baseY - fallbackH;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(centerX, baseY - 2, fallbackW * 0.46, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9BC8DE';
  ctx.fillRect(fallbackX + 10, fallbackY + fallbackH * 0.32, fallbackW - 20, fallbackH * 0.65);
  ctx.fillStyle = '#B85232';
  ctx.beginPath();
  ctx.moveTo(fallbackX + fallbackW * 0.34, fallbackY + fallbackH * 0.34);
  ctx.lineTo(fallbackX + fallbackW * 0.46, fallbackY + fallbackH * 0.18);
  ctx.lineTo(fallbackX + fallbackW - 6, fallbackY + fallbackH * 0.34);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Renders Rumah Kosong 01 di sisi barat Alun-Alun (Area 1A, utara jalan aspal ke Area 4B)
 * menggunakan aset rumah dinding krem dan atap genteng terakota (tanpa lampu dalam menyala).
 */
export function drawRumahKosong01Exterior(ctx: CanvasRenderingContext2D, _state: RenderState) {
  const s = TILE_SIZE;

  const houseSprite = getCachedPlayerHouseSprite();
  if (!houseSprite) {
    void preloadPlayerHouseSprite();
  }
  const kosongSprite = getCachedRumahKosong01Sprite();
  if (!kosongSprite) {
    void preloadRumahKosong01Sprite();
  }

  const houseDrawW = 6.35 * s;
  const houseDrawH = houseSprite
    ? houseDrawW * (houseSprite.height / houseSprite.width)
    : houseDrawW * 0.67;
  const targetH = houseDrawH * 1.15;

  const b = RUMAH_KOSONG_01_LAYOUT.building;
  const centerX = ((b.tx1 + b.tx2 + 1) * 0.5) * s;
  const baseY = (b.ty2 + 1) * s + 5;

  ctx.save();

  if (kosongSprite) {
    const drawH = targetH;
    const drawW = drawH * (kosongSprite.width / kosongSprite.height);
    const drawX = centerX - drawW * 0.5;
    const drawY = baseY - drawH;

    // Soft elliptical ground contact shadow
    const ambGrad = ctx.createRadialGradient(
      centerX,
      baseY - 6,
      drawW * 0.16,
      centerX,
      baseY - 1,
      drawW * 0.52
    );
    ambGrad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
    ambGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.14)');
    ambGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = ambGrad;
    ctx.beginPath();
    ctx.ellipse(centerX, baseY - 2, drawW * 0.48, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(kosongSprite, drawX, drawY, drawW, drawH);

    ctx.restore();
    return;
  }

  // Lightweight cream-terracotta loading silhouette while Rumah Kosong 01 sprite decodes
  const fallbackH = targetH;
  const fallbackW = fallbackH * 1.95;
  const fallbackX = centerX - fallbackW * 0.5;
  const fallbackY = baseY - fallbackH;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(centerX, baseY - 2, fallbackW * 0.46, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#EFE69C';
  ctx.fillRect(fallbackX + 14, fallbackY + fallbackH * 0.38, fallbackW - 28, fallbackH * 0.59);
  ctx.fillStyle = '#A84A2E';
  ctx.beginPath();
  ctx.moveTo(fallbackX + 4, fallbackY + fallbackH * 0.42);
  ctx.lineTo(fallbackX + fallbackW * 0.48, fallbackY + 4);
  ctx.lineTo(fallbackX + fallbackW - 4, fallbackY + fallbackH * 0.42);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Renders a KBT1 by TMD (single-bay) or KBT2 by TMD (twin-bay) fast-travel kiosk
 * anchored cleanly on its tile footprint with contact shadow and dusk TMD LED glow.
 */
export function drawKbtStationExterior(
  ctx: CanvasRenderingContext2D,
  station: KbtStationDef,
  state: RenderState
) {
  const s = TILE_SIZE;
  const isKbt2 = station.variant === 'KBT2';
  const isDark = state.timeMinutes >= 1020;

  const kbt1Sprite = getCachedKbt1Sprite();
  if (!kbt1Sprite) {
    void preloadKbt1Sprite();
  }
  const sprite = isKbt2 ? getCachedKbt2Sprite() : kbt1Sprite;
  if (isKbt2 && !sprite) {
    void preloadKbt2Sprite();
  }

  const footLeft = station.tx1 * s;
  const footRight = (station.tx2 + 1) * s;
  const centerX = (footLeft + footRight) * 0.5;
  const baseY = (station.ty2 + 1) * s + 3;

  // Exact world height of KBT1 by TMD (cropped PNG ratio 229x328 when sprite not yet decoded)
  const kbt1DrawW = 2.15 * s;
  const targetH = kbt1DrawW * (kbt1Sprite ? kbt1Sprite.height / kbt1Sprite.width : 328 / 229);
  // KBT2 shares identical height with KBT1; width scales proportionally to KBT2 native aspect ratio (585x308)
  const drawW = isKbt2
    ? targetH * (sprite ? sprite.width / sprite.height : 585 / 308)
    : kbt1DrawW;

  ctx.save();

  // Soft elliptical contact shadow
  const ambGrad = ctx.createRadialGradient(
    centerX,
    baseY - 4,
    drawW * 0.14,
    centerX,
    baseY - 1,
    drawW * 0.56
  );
  ambGrad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
  ambGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.16)');
  ambGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = ambGrad;
  ctx.beginPath();
  ctx.ellipse(centerX, baseY - 1, drawW * 0.5, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  if (sprite) {
    const drawH = targetH;
    const drawX = centerX - drawW * 0.5;
    const drawY = baseY - drawH;
    ctx.drawImage(sprite, drawX, drawY, drawW, drawH);

    // Subtle purple "TMD" LED illumination halo at dusk/night
    if (isDark) {
      const signX = centerX;
      const signY = drawY + drawH * (isKbt2 ? 0.24 : 0.25);
      const ledGlow = ctx.createRadialGradient(signX, signY, 4, signX, signY, drawW * 0.44);
      ledGlow.addColorStop(0, 'rgba(192, 132, 252, 0.36)');
      ledGlow.addColorStop(0.6, 'rgba(168, 85, 247, 0.14)');
      ledGlow.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = ledGlow;
      ctx.beginPath();
      ctx.ellipse(signX, signY, drawW * 0.42, drawH * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  // Crisp loading fallback booth while sprite finishes decoding
  const fallbackH = targetH;
  const fallbackX = centerX - drawW * 0.5;
  const fallbackY = baseY - fallbackH;
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.roundRect(fallbackX, fallbackY, drawW, fallbackH, 8);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(fallbackX + 8, fallbackY + fallbackH * 0.18, drawW - 16, fallbackH * 0.16, 4);
  ctx.fill();
  ctx.fillStyle = '#C084FC';
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TMD', centerX, fallbackY + fallbackH * 0.3);

  ctx.restore();
}

/**
 * Renders the Vending Machine TMD exterior in AREA_1A (tx: 41..42, ty: 14..15),
 * immediately to the right of KBT2 by TMD and directly north of Arcade AVG by TMD,
 * matched strictly to KBT1/KBT2 height with proportional width and subtle evening glow.
 */
export function drawVendingMachineExterior(ctx: CanvasRenderingContext2D, state: RenderState) {
  const s = TILE_SIZE;
  const isDark = state.timeMinutes >= 1020;

  const kbt1Sprite = getCachedKbt1Sprite();
  if (!kbt1Sprite) {
    void preloadKbt1Sprite();
  }
  const vmSprite = getCachedVendingMachineSprite();
  if (!vmSprite) {
    void preloadVendingMachineSprite();
  }

  const kbt1DrawW = 2.15 * s;
  const targetH = kbt1DrawW * (kbt1Sprite ? kbt1Sprite.height / kbt1Sprite.width : 328 / 229);
  const drawW = targetH * (vmSprite ? vmSprite.width / vmSprite.height : 374 / 428);

  const centerX = 42.0 * s;
  const baseY = 16 * s + 3;

  ctx.save();

  // Soft elliptical ground contact shadow
  const ambGrad = ctx.createRadialGradient(
    centerX,
    baseY - 4,
    drawW * 0.14,
    centerX,
    baseY - 1,
    drawW * 0.56
  );
  ambGrad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
  ambGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.16)');
  ambGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = ambGrad;
  ctx.beginPath();
  ctx.ellipse(centerX, baseY - 1, drawW * 0.5, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (vmSprite) {
    const drawH = targetH;
    const drawX = centerX - drawW * 0.5;
    const drawY = baseY - drawH;
    ctx.drawImage(vmSprite, drawX, drawY, drawW, drawH);

    // Subtle cool cyan & warm amber-red showcase glow during dusk/night
    if (isDark) {
      const topLight = ctx.createRadialGradient(
        centerX,
        drawY + drawH * 0.22,
        4,
        centerX,
        drawY + drawH * 0.22,
        drawW * 0.5
      );
      topLight.addColorStop(0, 'rgba(125, 211, 252, 0.28)');
      topLight.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = topLight;
      ctx.beginPath();
      ctx.ellipse(centerX, drawY + drawH * 0.22, drawW * 0.48, drawH * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();

      const drinkGlow = ctx.createRadialGradient(
        drawX + drawW * 0.76,
        drawY + drawH * 0.62,
        4,
        drawX + drawW * 0.76,
        drawY + drawH * 0.62,
        drawW * 0.34
      );
      drinkGlow.addColorStop(0, 'rgba(251, 146, 60, 0.26)');
      drinkGlow.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = drinkGlow;
      ctx.beginPath();
      ctx.ellipse(drawX + drawW * 0.76, drawY + drawH * 0.62, drawW * 0.3, drawH * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  // Crisp silhouette fallback while sprite decodes
  const fallbackH = targetH;
  const fallbackX = centerX - drawW * 0.5;
  const fallbackY = baseY - fallbackH;
  ctx.fillStyle = '#1E3A5F';
  ctx.beginPath();
  ctx.roundRect(fallbackX, fallbackY, drawW, fallbackH, 6);
  ctx.fill();
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(fallbackX + 6, fallbackY + fallbackH * 0.14, drawW - 12, fallbackH * 0.22);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(fallbackX + drawW * 0.42, fallbackY + fallbackH * 0.42, drawW * 0.16, fallbackH * 0.46);

  ctx.restore();
}

/**
 * Renders individual hardwood parquet floors & structural walls for the HOUSE map
 * before unified multi-tile furniture and room decor are layered on top.
 */
export function drawHouseTileBase(
  ctx: CanvasRenderingContext2D,
  tile: string,
  tx: number,
  ty: number,
  px: number,
  py: number
) {
  const s = TILE_SIZE;
  if (tile === 'WALL') {
    ctx.fillStyle = '#1E140D';
    ctx.fillRect(px, py, s, s);
    const wg = ctx.createLinearGradient(px, py, px + s, py + s);
    wg.addColorStop(0, '#4A3324');
    wg.addColorStop(1, '#2B1D14');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.roundRect(px + 2, py + 2, s - 4, s - 5, 3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 2.5, py + 2.5, s - 5, s - 6);
    return;
  }

  if (tile === 'BATH_FLOOR') {
    const sub = s / 3;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const alt = (tx * 3 + c + ty * 3 + r) % 2 === 0;
        const cx = px + c * sub;
        const cy = py + r * sub;
        const tg = ctx.createLinearGradient(cx, cy, cx + sub, cy + sub);
        tg.addColorStop(0, alt ? '#E2F5F3' : '#CFECE9');
        tg.addColorStop(1, alt ? '#C0E2DF' : '#AED6D2');
        ctx.fillStyle = tg;
        ctx.fillRect(cx, cy, sub, sub);
        ctx.strokeStyle = 'rgba(15, 118, 110, 0.2)';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(cx + 0.5, cy + 0.5, sub - 1, sub - 1);
      }
    }
    if (ty === 3) {
      const sh = ctx.createLinearGradient(0, py, 0, py + 18);
      sh.addColorStop(0, 'rgba(15, 45, 42, 0.3)');
      sh.addColorStop(1, 'rgba(15, 45, 42, 0)');
      ctx.fillStyle = sh;
      ctx.fillRect(px, py, s, 18);
    }
    return;
  }

  let base = '#CEA372';
  let plankAlt = '#BF9260';
  let highlight = 'rgba(255, 245, 224, 0.14)';
  const seam = 'rgba(66, 38, 16, 0.24)';
  if (tx >= 20) {
    base = '#C19262';
    plankAlt = '#B38353';
    highlight = 'rgba(255, 240, 215, 0.12)';
  }

  ctx.fillStyle = base;
  ctx.fillRect(px, py, s, s);

  const plankH = s / 3;
  for (let i = 0; i < 3; i++) {
    const pyStrip = py + i * plankH;
    if ((tx + ty + i) % 2 === 0) {
      ctx.fillStyle = plankAlt;
      ctx.fillRect(px, pyStrip, s, plankH);
    }
    // Subtle top bevel & wood grain curve
    ctx.fillStyle = highlight;
    ctx.fillRect(px, pyStrip + 1, s, 1.2);
    ctx.fillStyle = seam;
    ctx.fillRect(px, pyStrip, s, 1);

    ctx.strokeStyle = 'rgba(82, 47, 20, 0.12)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(px + 2, pyStrip + plankH * 0.55);
    ctx.quadraticCurveTo(px + s * 0.5, pyStrip + plankH * (0.35 + ((tx + i) % 2) * 0.3), px + s - 2, pyStrip + plankH * 0.55);
    ctx.stroke();

    const jointX = px + (((tx * 17 + ty * 31 + i * 23) % 32) + 8);
    ctx.fillStyle = seam;
    ctx.fillRect(jointX, pyStrip, 1.2, plankH);
  }

  if (ty === 3) {
    const sh = ctx.createLinearGradient(0, py, 0, py + 18);
    sh.addColorStop(0, 'rgba(28, 18, 10, 0.34)');
    sh.addColorStop(1, 'rgba(28, 18, 10, 0)');
    ctx.fillStyle = sh;
    ctx.fillRect(px, py, s, 18);
  }
}

function drawWovenRug(
  ctx: CanvasRenderingContext2D,
  xTile: number,
  yTile: number,
  wTiles: number,
  hTiles: number,
  mainHex: string,
  darkHex: string,
  borderHex: string,
  accentHex: string
) {
  const s = TILE_SIZE;
  const rx = xTile * s + 6;
  const ry = yTile * s + 6;
  const rw = wTiles * s - 12;
  const rh = hTiles * s - 12;

  ctx.save();
  // Soft shadow under rug
  ctx.fillStyle = 'rgba(20, 12, 6, 0.24)';
  ctx.beginPath();
  ctx.roundRect(rx + 2, ry + 4, rw, rh, 6);
  ctx.fill();

  // Slightly organic tasseled fringes
  ctx.strokeStyle = '#F5E6C8';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let fy = ry + 8; fy < ry + rh - 6; fy += 7) {
    const jitter = Math.sin(fy * 0.7) * 1.2;
    ctx.moveTo(rx - 5.5, fy + jitter);
    ctx.lineTo(rx + 1, fy);
    ctx.moveTo(rx + rw - 1, fy);
    ctx.lineTo(rx + rw + 5.5, fy - jitter);
  }
  ctx.stroke();

  // Main woven fabric body with warm light falloff
  const rugGrad = ctx.createLinearGradient(rx, ry, rx + rw, ry + rh);
  rugGrad.addColorStop(0, mainHex);
  rugGrad.addColorStop(1, darkHex);
  ctx.fillStyle = rugGrad;
  ctx.beginPath();
  ctx.roundRect(rx, ry, rw, rh, 5);
  ctx.fill();

  // Subtle woven weft texture
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let ly = ry + 10; ly < ry + rh - 8; ly += 6) {
    ctx.moveTo(rx + 6, ly);
    ctx.lineTo(rx + rw - 6, ly);
  }
  ctx.stroke();

  // Double Nusantara woven border
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 4.5;
  ctx.strokeRect(rx + 7, ry + 7, rw - 14, rh - 14);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(rx + 12, ry + 12, rw - 24, rh - 24);

  // Center Batik diamond medallion
  const cx = rx + rw / 2;
  const cy = ry + rh / 2;
  ctx.fillStyle = borderHex;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 22);
  ctx.lineTo(cx + 30, cy);
  ctx.lineTo(cx, cy + 22);
  ctx.lineTo(cx - 30, cy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 9);
  ctx.lineTo(cx + 12, cy);
  ctx.lineTo(cx, cy + 9);
  ctx.lineTo(cx - 12, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawInteriorWallDecor(ctx: CanvasRenderingContext2D, state: RenderState) {
  const s = TILE_SIZE;
  const sky = getWindowSkyPalette(state.timeMinutes);
  const wallY = 1 * s; // 48
  const wallH = 2 * s; // 96 (2x taller upper wall spanning ty: 1..2)
  const wainsH = 30;

  // Room 1: Kamar Mandi (tx: 1..10)
  const bathX = 1 * s;
  const bathW = 10 * s;
  const bathWallGrad = ctx.createLinearGradient(0, wallY, 0, wallY + wallH);
  bathWallGrad.addColorStop(0, '#F0FDFC');
  bathWallGrad.addColorStop(1, '#CFECE9');
  ctx.fillStyle = bathWallGrad;
  ctx.fillRect(bathX, wallY, bathW, wallH - wainsH);

  // Subtle vertical ceramic wall tiles in Kamar Mandi
  ctx.strokeStyle = 'rgba(15, 118, 110, 0.08)';
  ctx.lineWidth = 1;
  for (let tx = bathX + 24; tx < bathX + bathW; tx += 24) {
    ctx.beginPath();
    ctx.moveTo(tx, wallY);
    ctx.lineTo(tx, wallY + wallH - wainsH);
    ctx.stroke();
  }

  ctx.fillStyle = '#0F766E';
  ctx.fillRect(bathX, wallY + wallH - wainsH, bathW, wainsH);
  ctx.fillStyle = '#2DD4BF';
  ctx.fillRect(bathX, wallY + wallH - wainsH - 2, bathW, 4);
  ctx.fillStyle = '#134E4A';
  ctx.fillRect(bathX, wallY + wallH - 5, bathW, 5);

  // Room 2 (tx: 12..18) & Room 3 (tx: 20..28): Warm plaster + 2x carved teak wainscoting
  const woodRoomSpans: [number, number][] = [
    [12, 18],
    [20, 28],
  ];

  for (const [x1, x2] of woodRoomSpans) {
    const wx = x1 * s;
    const ww = (x2 - x1 + 1) * s;

    const plasterGrad = ctx.createLinearGradient(0, wallY, 0, wallY + wallH - wainsH);
    plasterGrad.addColorStop(0, '#FAF3E3');
    plasterGrad.addColorStop(1, '#E5D5B8');
    ctx.fillStyle = plasterGrad;
    ctx.fillRect(wx, wallY, ww, wallH - wainsH);

    // Subtle timber crown molding along top of 2x wall
    ctx.fillStyle = '#5C3A21';
    ctx.fillRect(wx, wallY, ww, 5);
    ctx.fillStyle = '#A47148';
    ctx.fillRect(wx, wallY + 4, ww, 2);

    ctx.fillStyle = 'rgba(180, 140, 95, 0.08)';
    for (let sx = wx + 14; sx < wx + ww; sx += 28) {
      ctx.fillRect(sx, wallY + 6, 7, wallH - wainsH - 6);
    }

    const wainsGrad = ctx.createLinearGradient(0, wallY + wallH - wainsH, 0, wallY + wallH);
    wainsGrad.addColorStop(0, '#8B5E3C');
    wainsGrad.addColorStop(0.35, '#6E472B');
    wainsGrad.addColorStop(1, '#3E2514');
    ctx.fillStyle = wainsGrad;
    ctx.fillRect(wx, wallY + wallH - wainsH, ww, wainsH);
    ctx.fillStyle = '#A47148';
    ctx.fillRect(wx, wallY + wallH - wainsH - 2, ww, 4);

    // Carved wainscoting panel grooves
    ctx.strokeStyle = 'rgba(46, 26, 12, 0.35)';
    ctx.lineWidth = 1.4;
    for (let px = wx + 8; px < wx + ww - 22; px += 36) {
      ctx.strokeRect(px, wallY + wallH - wainsH + 6, 26, wainsH - 12);
    }
  }

  // Sunlit Glass Windows 2x larger with draped pleated curtains
  const drawInteriorWindow = (tileX: number, curtainColor: string, curtainDark: string, frosted = false) => {
    const wx = tileX * s + 6;
    const wy = wallY + 10;
    const ww = 72; // 2x (was 36)
    const wh = 56; // ~2x (was 30)

    // Curtain rod above window
    ctx.fillStyle = '#4A2C18';
    ctx.beginPath();
    ctx.roundRect(wx - 12, wy - 6, ww + 24, 5, 2.5);
    ctx.fill();

    const wGrad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
    wGrad.addColorStop(0, frosted ? '#E0F2FE' : sky.sky);
    wGrad.addColorStop(1, frosted ? '#BAE6FD' : sky.skyDeep);
    ctx.fillStyle = wGrad;
    ctx.fillRect(wx, wy, ww, wh);
    if (!frosted && sky.isNight) {
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(wx + 14, wy + 15, 2.0, 0, Math.PI * 2);
      ctx.arc(wx + 48, wy + 24, 2.2, 0, Math.PI * 2);
      ctx.arc(wx + 32, wy + 12, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Diagonal glass sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.moveTo(wx + 8, wy + wh - 3);
    ctx.lineTo(wx + 36, wy + 3);
    ctx.lineTo(wx + 46, wy + 3);
    ctx.lineTo(wx + 18, wy + wh - 3);
    ctx.fill();

    ctx.strokeStyle = '#5C3A21';
    ctx.lineWidth = 4;
    ctx.strokeRect(wx, wy, ww, wh);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy);
    ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.moveTo(wx, wy + wh / 2);
    ctx.lineTo(wx + ww, wy + wh / 2);
    ctx.stroke();

    // Window sill
    ctx.fillStyle = '#7C4A26';
    ctx.beginPath();
    ctx.roundRect(wx - 6, wy + wh - 1, ww + 12, 7, 2);
    ctx.fill();

    // Draped organic side curtains (2x scaled)
    for (const [cx, flip] of [
      [wx - 8, 1],
      [wx + ww - 10, -1],
    ] as const) {
      const cg = ctx.createLinearGradient(cx, wy, cx + 18, wy);
      cg.addColorStop(0, curtainColor);
      cg.addColorStop(1, curtainDark);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(cx, wy - 3);
      ctx.lineTo(cx + 18, wy - 3);
      ctx.quadraticCurveTo(cx + 18 - flip * 5, wy + wh * 0.5, cx + 20, wy + wh + 3);
      ctx.lineTo(cx - 2, wy + wh + 3);
      ctx.quadraticCurveTo(cx + flip * 4, wy + wh * 0.5, cx, wy - 3);
      ctx.fill();
    }

    if (!sky.isNight) {
      ctx.save();
      const beamGrad = ctx.createLinearGradient(wx, wallY + wallH, wx + ww * 0.6, wallY + wallH + 2.5 * s);
      beamGrad.addColorStop(0, sky.glow);
      beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(wx, wallY + wallH);
      ctx.lineTo(wx + ww, wallY + wallH);
      ctx.lineTo(wx + ww + 28, wallY + wallH + 2.5 * s);
      ctx.lineTo(wx - 18, wallY + wallH + 2.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  };

  drawInteriorWindow(1.55, '#14B8A6', '#0F766E', true);
  drawInteriorWindow(13.65, '#EF4444', '#991B1B');
  drawInteriorWindow(26.1, '#3B82F6', '#1E40AF');

  // Kamar Mandi Towel Rack (2x larger at tx=3.65)
  const trX = 3.65 * s;
  const trY = wallY + 20;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.beginPath();
  ctx.roundRect(trX + 2, trY + 4, 68, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#5C3A21';
  ctx.beginPath();
  ctx.roundRect(trX, trY, 68, 8, 4);
  ctx.fill();
  for (const [tx, c1, c2] of [
    [trX + 6, '#FFFFFF', '#CBD5E1'],
    [trX + 36, '#5EEAD4', '#0D9488'],
  ] as const) {
    const tg = ctx.createLinearGradient(tx, 0, tx + 24, 0);
    tg.addColorStop(0, c1);
    tg.addColorStop(1, c2);
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.roundRect(tx, trY + 4, 24, 34, [0, 0, 5, 5]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Bathroom Vanity Mirror & Warm Brass Wall Sconces (2x above Vanity at tx: 5.5..8.5)
  const mirX = 5.95 * s;
  const mirY = wallY + 10;
  const mirW = 92;
  const mirH = 52;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.beginPath();
  ctx.roundRect(mirX + 2, mirY + 3, mirW, mirH, 14);
  ctx.fill();
  ctx.fillStyle = '#5C3A21';
  ctx.beginPath();
  ctx.roundRect(mirX, mirY, mirW, mirH, 14);
  ctx.fill();
  const mirGlass = ctx.createLinearGradient(mirX, mirY, mirX + mirW, mirY + mirH);
  mirGlass.addColorStop(0, '#E0F2FE');
  mirGlass.addColorStop(0.55, '#BAE6FD');
  mirGlass.addColorStop(1, '#7DD3FC');
  ctx.fillStyle = mirGlass;
  ctx.beginPath();
  ctx.roundRect(mirX + 5, mirY + 5, mirW - 10, mirH - 10, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.beginPath();
  ctx.moveTo(mirX + 14, mirY + mirH - 6);
  ctx.lineTo(mirX + 36, mirY + 6);
  ctx.lineTo(mirX + 46, mirY + 6);
  ctx.lineTo(mirX + 24, mirY + mirH - 6);
  ctx.fill();

  for (const sx of [mirX - 16, mirX + mirW + 16]) {
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.arc(sx, mirY + 26, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(sx, mirY + 20, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Kitchen Spice Shelf & Glass Spice Jars (2x larger above Dapur at tx=12)
  const spX = 12 * s + 6;
  const spY = wallY + 46;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.roundRect(spX + 2, spY + 3, 66, 9, 3);
  ctx.fill();
  ctx.fillStyle = '#5C3A21';
  ctx.beginPath();
  ctx.roundRect(spX, spY, 66, 9, 3);
  ctx.fill();
  const jarColors = ['#DC2626', '#FACC15', '#16A34A', '#EA580C'];
  jarColors.forEach((c, idx) => {
    const jx = spX + 5 + idx * 15;
    const jy = spY - 22;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.roundRect(jx, jy, 12, 22, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.fillRect(jx + 2.5, jy + 4, 2.5, 13);
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.roundRect(jx + 1, jy - 4, 10, 5, 1.5);
    ctx.fill();
  });

  // Animated Brass Wall Clock (2x larger at tx=16.2, high above Fridge)
  const clockX = 16.2 * s;
  const clockY = wallY + 28;
  const clockR = 20;
  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.beginPath();
  ctx.arc(clockX + 2, clockY + 3, clockR + 1, 0, Math.PI * 2);
  ctx.fill();
  const clkGrad = ctx.createRadialGradient(clockX - 5, clockY - 5, 3, clockX, clockY, clockR);
  clkGrad.addColorStop(0, '#D97706');
  clkGrad.addColorStop(0.55, '#B45309');
  clkGrad.addColorStop(1, '#451A03');
  ctx.fillStyle = clkGrad;
  ctx.beginPath();
  ctx.arc(clockX, clockY, clockR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFBEB';
  ctx.beginPath();
  ctx.arc(clockX, clockY, clockR - 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Clock hour ticks
  ctx.fillStyle = '#78350F';
  for (let h = 0; h < 12; h++) {
    const a = (h * Math.PI) / 6;
    ctx.beginPath();
    ctx.arc(clockX + Math.cos(a) * (clockR - 7), clockY + Math.sin(a) * (clockR - 7), 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  const minAng = (state.timeMinutes / 60) * Math.PI * 2 - Math.PI / 2;
  const hrAng = (state.timeMinutes / 720) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(clockX, clockY);
  ctx.lineTo(clockX + Math.cos(hrAng) * 8.5, clockY + Math.sin(hrAng) * 8.5);
  ctx.moveTo(clockX, clockY);
  ctx.lineTo(clockX + Math.cos(minAng) * 12.5, clockY + Math.sin(minAng) * 12.5);
  ctx.stroke();

  // Certificate & Calendar (2x larger at tx=20.2)
  const certX = 20 * s + 10;
  const certY = wallY + 14;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(certX + 2, certY + 3, 38, 42);
  ctx.fillStyle = '#FEF3C7';
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(certX, certY, 38, 42, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(certX + 6, certY + 7, 26, 6);
  ctx.fillStyle = '#92400E';
  ctx.fillRect(certX + 7, certY + 18, 24, 3);
  ctx.fillRect(certX + 7, certY + 25, 18, 3);
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(certX + 29, certY + 33, 4.5, 0, Math.PI * 2);
  ctx.fill();

  const calX = certX + 48;
  const calY = wallY + 16;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(calX + 2, calY + 3, 32, 38);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(calX, calY, 32, 38, 4);
  ctx.fill();
  ctx.fillStyle = '#0284C7';
  ctx.beginPath();
  ctx.roundRect(calX, calY, 32, 11, [4, 4, 0, 0]);
  ctx.fill();
  ctx.fillStyle = '#334155';
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      ctx.fillRect(calX + 4 + c * 6.5, calY + 15 + r * 6.5, 4, 4);
    }
  }

  // Framed Nusantara Mountain Painting (2x larger at tx=22.6 above wide bed)
  const artX = 22.6 * s;
  const artY = wallY + 10;
  const artW = 74;
  const artH = 48;
  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.fillRect(artX + 3, artY + 4, artW, artH);
  ctx.fillStyle = '#5C3A21';
  ctx.beginPath();
  ctx.roundRect(artX, artY, artW, artH, 4);
  ctx.fill();
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(artX + 3, artY + 3, artW - 6, artH - 6);
  const canvasGrad = ctx.createLinearGradient(artX, artY + 6, artX, artY + artH - 6);
  canvasGrad.addColorStop(0, '#7DD3FC');
  canvasGrad.addColorStop(1, '#FDE68A');
  ctx.fillStyle = canvasGrad;
  ctx.fillRect(artX + 6, artY + 6, artW - 12, artH - 12);
  ctx.fillStyle = '#15803D';
  ctx.beginPath();
  ctx.moveTo(artX + 6, artY + artH - 6);
  ctx.quadraticCurveTo(artX + 22, artY + 18, artX + 34, artY + 26);
  ctx.quadraticCurveTo(artX + 50, artY + 34, artX + 62, artY + 18);
  ctx.lineTo(artX + artW - 6, artY + artH - 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(artX + artW - 18, artY + 15, 5.2, 0, Math.PI * 2);
  ctx.fill();

  // Room Divider Archway Trim (doorways at tx=11 & tx=19, ty: 8..10)
  for (const dx of [11 * s, 19 * s]) {
    const postGrad = ctx.createLinearGradient(dx, 0, dx + 8, 0);
    postGrad.addColorStop(0, '#925B33');
    postGrad.addColorStop(1, '#4A2C18');
    ctx.fillStyle = postGrad;
    ctx.fillRect(dx + 2, 8 * s, 7, 3 * s);
    ctx.fillRect(dx + s - 9, 8 * s, 7, 3 * s);
    ctx.fillStyle = 'rgba(60, 35, 16, 0.28)';
    ctx.fillRect(dx + 9, 8 * s, s - 18, 3 * s);
  }
}

/**
 * Draws floor-level interior elements, upper 2x wall, rugs, 2x bathroom fixtures,
 * kitchen, fridge, cabinet, 2x wider & 3x longer bed, 2x bookcase, and 2x tall detailed exit door.
 */
export function drawHouseInteriorBase(ctx: CanvasRenderingContext2D, state: RenderState) {
  const s = TILE_SIZE;
  const isDark = state.timeMinutes >= 1050;
  const t = state.elapsedTime;
  const sky = getWindowSkyPalette(state.timeMinutes);

  drawInteriorWallDecor(ctx, state);

  // Bamboo slatted bath mat 2x larger (tx: 2..7, ty: 10..11)
  const bmX = 2 * s + 10;
  const bmY = 10 * s + 10;
  const bmW = 6 * s - 20;
  const bmH = 2 * s - 20;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.roundRect(bmX + 2, bmY + 5, bmW, bmH, 7);
  ctx.fill();
  ctx.fillStyle = '#78350F';
  ctx.beginPath();
  ctx.roundRect(bmX, bmY, bmW, bmH, 7);
  ctx.fill();
  for (let slat = bmX + 10; slat < bmX + bmW - 10; slat += 16) {
    const sg = ctx.createLinearGradient(slat, bmY + 7, slat, bmY + bmH - 7);
    sg.addColorStop(0, '#F59E0B');
    sg.addColorStop(1, '#B45309');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.roundRect(slat, bmY + 7, 10, bmH - 14, 3);
    ctx.fill();
  }

  drawWovenRug(ctx, 13, 9, 5, 3, '#B91C1C', '#7F1D1D', '#DC2626', '#FDE047');
  drawWovenRug(ctx, 25, 6, 3, 4, '#1D4ED8', '#1E3A8A', '#2563EB', '#FDE047');

  // KAMAR MANDI: Kolam Rendam Air Hangat 2x larger (tx: 2..7, ty: 6..9 -> 282 x 186px)
  const pxPool = 2 * s + 3;
  const pyPool = 6 * s + 3;
  const pwPool = 6 * s - 6;
  const phPool = 4 * s - 6;

  // Soft floor shadow around stone pool
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.roundRect(pxPool + 4, pyPool + 7, pwPool, phPool, 18);
  ctx.fill();

  // Carved stone pool coping blocks (2x thicker rim)
  const rimGrad = ctx.createLinearGradient(pxPool, pyPool, pxPool + pwPool, pyPool + phPool);
  rimGrad.addColorStop(0, '#64748B');
  rimGrad.addColorStop(0.5, '#475569');
  rimGrad.addColorStop(1, '#334155');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.roundRect(pxPool, pyPool, pwPool, phPool, 18);
  ctx.fill();
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Stone coping seam joints around perimeter
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 1.6;
  for (let sx = pxPool + 44; sx < pxPool + pwPool - 24; sx += 48) {
    ctx.beginPath();
    ctx.moveTo(sx, pyPool + 2);
    ctx.lineTo(sx, pyPool + 16);
    ctx.moveTo(sx + 10, pyPool + phPool - 16);
    ctx.lineTo(sx + 10, pyPool + phPool - 2);
    ctx.stroke();
  }

  // Deep translucent turquoise water depth
  const waterGrad = ctx.createRadialGradient(
    pxPool + pwPool * 0.42,
    pyPool + phPool * 0.42,
    16,
    pxPool + pwPool * 0.5,
    pyPool + phPool * 0.5,
    pwPool * 0.65
  );
  waterGrad.addColorStop(0, '#67E8F9');
  waterGrad.addColorStop(0.55, '#06B6D4');
  waterGrad.addColorStop(1, '#0E7490');
  ctx.fillStyle = waterGrad;
  ctx.beginPath();
  ctx.roundRect(pxPool + 16, pyPool + 16, pwPool - 32, phPool - 32, 12);
  ctx.fill();

  // Sinusoidal caustic ribbons & concentric splash ripples under pancuran (2x scale)
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pxPool + 16, pyPool + 16, pwPool - 32, phPool - 32, 12);
  ctx.clip();

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.52)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let row = 0; row < 4; row++) {
    const baseY = pyPool + 42 + row * 34;
    const shift = Math.sin(t * 2.1 + row * 1.4) * 9;
    ctx.beginPath();
    ctx.moveTo(pxPool + 38 + shift, baseY);
    ctx.bezierCurveTo(
      pxPool + 92 + shift,
      baseY - 7,
      pxPool + 150 + shift,
      baseY + 7,
      pxPool + 218 + shift,
      baseY
    );
    ctx.stroke();
  }

  // Concentric ripple under falling bamboo spout (2x scale)
  const ripPhase = (t * 1.4) % 1;
  ctx.strokeStyle = `rgba(224, 242, 254, ${(1 - ripPhase) * 0.7})`;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(pxPool + 54, pyPool + 38, 8 + ripPhase * 26, 4 + ripPhase * 14, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Bamboo Pancuran curved water spout (2x) + thick parabolic water stream
  const bamGrad = ctx.createLinearGradient(pxPool + 18, pyPool - 6, pxPool + 18, pyPool + 12);
  bamGrad.addColorStop(0, '#84CC16');
  bamGrad.addColorStop(1, '#3F6212');
  ctx.fillStyle = bamGrad;
  ctx.beginPath();
  ctx.roundRect(pxPool + 18, pyPool - 6, 38, 17, 6);
  ctx.fill();
  ctx.strokeStyle = '#365314';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pxPool + 52, pyPool + 6);
  ctx.quadraticCurveTo(pxPool + 58, pyPool + 20, pxPool + 54, pyPool + 38);
  ctx.stroke();

  // Wooden bath bucket (Ember & Gayung) 2x larger
  const bktX = pxPool + pwPool - 32;
  const bktY = pyPool + phPool - 26;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.arc(bktX + 2, bktY + 3, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#92400E';
  ctx.beginPath();
  ctx.arc(bktX, bktY, 13.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(bktX, bktY, 8.6, 0, Math.PI * 2);
  ctx.fill();
  // Wooden gayung handle
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(bktX + 4, bktY - 4);
  ctx.lineTo(bktX + 16, bktY - 14);
  ctx.stroke();

  drawVolumetricSmoke(ctx, pxPool + pwPool * 0.45, pyPool + 84, t * 0.85, 6, 48, 9, '255, 255, 255');

  // Ceramic Sink Vanity 2x larger (Meja Kamar Mandi at tx: 5..8, ty: 3..4 -> 176 x 80px)
  const vx = 5 * s + 8;
  const vy = 3 * s + 4;
  const vw = 4 * s - 16;
  const vh = 2 * s - 16;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.roundRect(vx + 3, vy + 7, vw, vh, 8);
  ctx.fill();
  const vanGrad = ctx.createLinearGradient(vx, vy, vx, vy + vh);
  vanGrad.addColorStop(0, '#F8FAFC');
  vanGrad.addColorStop(0.75, '#E2E8F0');
  vanGrad.addColorStop(1, '#94A3B8');
  ctx.fillStyle = vanGrad;
  ctx.beginPath();
  ctx.roundRect(vx, vy, vw, vh, 8);
  ctx.fill();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Vanity front drawer seams & chrome pulls
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(vx + 10, vy + vh - 16, 72, 11);
  ctx.strokeRect(vx + 92, vy + vh - 16, 72, 11);

  // Large oval porcelain basin & chrome gooseneck tap (2x)
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(vx + 56, vy + 34, 30, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  const sinkWater = ctx.createRadialGradient(vx + 52, vy + 32, 2, vx + 56, vy + 34, 20);
  sinkWater.addColorStop(0, '#BAE6FD');
  sinkWater.addColorStop(1, '#0284C7');
  ctx.fillStyle = sinkWater;
  ctx.beginPath();
  ctx.ellipse(vx + 56, vy + 34, 20, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(vx + 56, vy + 18, 7.5, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Soap pump, ceramic tumbler & folded hand towel stack (2x)
  ctx.fillStyle = '#0D9488';
  ctx.beginPath();
  ctx.roundRect(vx + 106, vy + 18, 16, 24, 4);
  ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(vx + 112, vy + 12, 4, 6);
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.roundRect(vx + 132, vy + 22, 16, 20, 4);
  ctx.fill();
  ctx.fillStyle = '#5EEAD4';
  ctx.beginPath();
  ctx.roundRect(vx + 14, vy + 18, 16, 36, 4);
  ctx.fill();

  // Porcelain WC / Toilet 2x larger (tx: 9..10, ty: 5..6 -> 76 x 88px near bath pool)
  const wcX = 9 * s + 10;
  const wcY = 5 * s + 4;
  const wcW = 76;
  const wcCx = wcX + wcW * 0.5;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  ctx.beginPath();
  ctx.ellipse(wcCx + 2, wcY + 66, 30, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Toilet cistern tank (2x)
  const tankGrad = ctx.createLinearGradient(wcX + 6, wcY, wcX + wcW - 6, wcY + 28);
  tankGrad.addColorStop(0, '#FFFFFF');
  tankGrad.addColorStop(1, '#CBD5E1');
  ctx.fillStyle = tankGrad;
  ctx.beginPath();
  ctx.roundRect(wcX + 6, wcY, wcW - 12, 28, 6);
  ctx.fill();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Chrome dual-flush top button (2x)
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(wcCx, wcY + 10, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Porcelain bowl & seat (2x)
  const bowlGrad = ctx.createLinearGradient(wcCx - 27, wcY + 26, wcCx + 27, wcY + 82);
  bowlGrad.addColorStop(0, '#FFFFFF');
  bowlGrad.addColorStop(1, '#CBD5E1');
  ctx.fillStyle = bowlGrad;
  ctx.beginPath();
  ctx.ellipse(wcCx, wcY + 54, 27, 29, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Inner toilet seat ring & clear water (2x)
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.ellipse(wcCx, wcY + 52, 21.5, 23, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.stroke();
  const wcWater = ctx.createRadialGradient(wcCx - 2, wcY + 50, 2, wcCx, wcY + 52, 14);
  wcWater.addColorStop(0, '#BAE6FD');
  wcWater.addColorStop(1, '#0EA5E9');
  ctx.fillStyle = wcWater;
  ctx.beginPath();
  ctx.ellipse(wcCx, wcY + 52, 13.5, 14.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Toilet tissue roll holder on right side (2x)
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(wcX + wcW - 5, wcY + 16, 10, 5);
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.roundRect(wcX + wcW - 3, wcY + 20, 12, 16, 3);
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Redesigned & 2x Heightened Interior Exit Double Door + Braided Doormat (tx=14..15, ty=14)
  const doorX = 14 * s;
  const doorBaseY = 15 * s - 2; // 718
  const doorH = 54; // >2x taller than previous 22px door
  const doorTopY = doorBaseY - doorH; // 664
  const doorW = s * 2; // 96

  // Interior sunlight / lantern spill onto floor
  const spillGrad = ctx.createLinearGradient(0, doorTopY - 40, 0, doorTopY);
  spillGrad.addColorStop(0, 'rgba(254, 243, 199, 0)');
  spillGrad.addColorStop(1, isDark ? 'rgba(251, 191, 36, 0.16)' : sky.glow);
  ctx.fillStyle = spillGrad;
  ctx.beginPath();
  ctx.moveTo(doorX - 18, doorTopY - 40);
  ctx.lineTo(doorX + doorW + 18, doorTopY - 40);
  ctx.lineTo(doorX + doorW - 2, doorTopY + 2);
  ctx.lineTo(doorX + 2, doorTopY + 2);
  ctx.closePath();
  ctx.fill();

  // Braided Nusantara Coir Doormat inside doorway (ty=13)
  const matX = doorX + 6;
  const matY = doorTopY - 26;
  const matW = doorW - 12;
  const matH = 22;
  ctx.fillStyle = 'rgba(20, 12, 6, 0.26)';
  ctx.beginPath();
  ctx.roundRect(matX + 2, matY + 3, matW, matH, 4);
  ctx.fill();
  const matGrad = ctx.createLinearGradient(matX, matY, matX + matW, matY + matH);
  matGrad.addColorStop(0, '#D97706');
  matGrad.addColorStop(0.5, '#B45309');
  matGrad.addColorStop(1, '#78350F');
  ctx.fillStyle = matGrad;
  ctx.beginPath();
  ctx.roundRect(matX, matY, matW, matH, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(matX + 5, matY + 4, matW - 10, matH - 8);

  // Carved stone/granite interior threshold sill
  ctx.fillStyle = '#57534E';
  ctx.beginPath();
  ctx.roundRect(doorX - 4, doorTopY - 4, doorW + 8, 8, 2);
  ctx.fill();
  ctx.fillStyle = '#A8A29E';
  ctx.fillRect(doorX - 2, doorTopY - 3, doorW + 4, 2);

  // Deep Teak Architrave Door Surround Frame (54px tall)
  ctx.fillStyle = 'rgba(15, 10, 6, 0.35)';
  ctx.beginPath();
  ctx.roundRect(doorX - 4, doorTopY + 2, doorW + 8, doorH, 3);
  ctx.fill();
  const frameGrad = ctx.createLinearGradient(doorX, doorTopY, doorX, doorBaseY);
  frameGrad.addColorStop(0, '#5C3A21');
  frameGrad.addColorStop(1, '#2B170A');
  ctx.fillStyle = frameGrad;
  ctx.beginPath();
  ctx.roundRect(doorX, doorTopY, doorW, doorH, [4, 4, 0, 0]);
  ctx.fill();

  // Carved wooden top architrave lintel & recessed dark reveal
  ctx.fillStyle = '#7C4A26';
  ctx.beginPath();
  ctx.roundRect(doorX - 3, doorTopY - 2, doorW + 6, 7, 2);
  ctx.fill();
  ctx.fillStyle = '#1E1108';
  ctx.fillRect(doorX + 5, doorTopY + 5, doorW - 10, doorH - 6);

  // Two Tall Solid Jati Door Leaves (46px tall each)
  const leafW = (doorW - 14) / 2;
  const leafH = doorH - 8;
  const leafY = doorTopY + 6;
  for (const [idx, lx] of [
    [0, doorX + 6],
    [1, doorX + 8 + leafW],
  ] as const) {
    const leafGrad = ctx.createLinearGradient(lx, leafY, lx + leafW, leafY + leafH);
    leafGrad.addColorStop(0, '#B4621C');
    leafGrad.addColorStop(0.5, '#8F4812');
    leafGrad.addColorStop(1, '#5E2C0A');
    ctx.fillStyle = leafGrad;
    ctx.beginPath();
    ctx.roundRect(lx, leafY, leafW, leafH, 2);
    ctx.fill();

    // Fine vertical teak wood planks
    ctx.strokeStyle = 'rgba(43, 23, 10, 0.32)';
    ctx.lineWidth = 1;
    for (let gx = lx + 10; gx < lx + leafW - 4; gx += 10) {
      ctx.beginPath();
      ctx.moveTo(gx, leafY + 2);
      ctx.lineTo(gx, leafY + leafH - 2);
      ctx.stroke();
    }

    // Upper glowing leaded glass transom window (reflecting exterior sky or lantern glow)
    const paneX = lx + 6;
    const paneY = leafY + 5;
    const paneW = leafW - 12;
    const paneH = 16;
    const gGrad = ctx.createLinearGradient(paneX, paneY, paneX, paneY + paneH);
    gGrad.addColorStop(0, isDark ? '#FEF08A' : sky.sky);
    gGrad.addColorStop(1, isDark ? '#F59E0B' : sky.skyDeep);
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.roundRect(paneX, paneY, paneW, paneH, 2);
    ctx.fill();
    ctx.strokeStyle = '#3B1E0D';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Glass muntin cross-bars
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(paneX + paneW / 2, paneY);
    ctx.lineTo(paneX + paneW / 2, paneY + paneH);
    ctx.moveTo(paneX, paneY + paneH / 2);
    ctx.lineTo(paneX + paneW, paneY + paneH / 2);
    ctx.stroke();

    // Beveled raised lower Jati wood panel
    const panX = lx + 6;
    const panY = leafY + 25;
    const panW = leafW - 12;
    const panH = leafH - 30;
    ctx.fillStyle = '#6E350C';
    ctx.beginPath();
    ctx.roundRect(panX, panY, panW, panH, 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(panX + 2, panY + 2, panW - 4, panH - 4);

    // Forged brass hinges
    const hingeX = idx === 0 ? lx - 1 : lx + leafW - 2.5;
    ctx.fillStyle = '#D97706';
    ctx.fillRect(hingeX, leafY + 7, 3.5, 6);
    ctx.fillRect(hingeX, leafY + leafH - 12, 3.5, 6);
  }

  // Central astragal trim & antique brass lever handles + key plates
  ctx.fillStyle = '#4A240A';
  ctx.fillRect(doorX + doorW / 2 - 1.5, leafY, 3, leafH);
  for (const hx of [doorX + doorW / 2 - 6, doorX + doorW / 2 + 6]) {
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.roundRect(hx - 2, leafY + 21, 4, 10, 1.5);
    ctx.fill();
    const knobG = ctx.createRadialGradient(hx - 0.5, leafY + 24, 0.5, hx, leafY + 24.5, 3.2);
    knobG.addColorStop(0, '#FEF08A');
    knobG.addColorStop(1, '#B45309');
    ctx.fillStyle = knobG;
    ctx.beginPath();
    ctx.arc(hx, leafY + 24.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flanking warm brass interior sconces beside exit door
  for (const scX of [doorX - 14, doorX + doorW + 14]) {
    const scY = doorTopY + 14;
    ctx.fillStyle = '#78350F';
    ctx.fillRect(scX - 2, scY - 2, 4, 8);
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(scX, scY - 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    const scGlow = ctx.createRadialGradient(scX, scY - 4, 2, scX, scY - 4, 24);
    scGlow.addColorStop(0, 'rgba(253, 224, 71, 0.32)');
    scGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = scGlow;
    ctx.beginPath();
    ctx.arc(scX, scY - 4, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  // Double Teak Bed 2x wider (132px) & 3x longer (258px) across tx: 21..23, ty: 3..8
  const bx = 21 * s + 6;
  const by = 3 * s + 4;
  const bw = 132; // 2x wider (was 66)
  const bh = (s * 2 - 10) * 3; // 258 (3x length)

  ctx.fillStyle = 'rgba(15, 10, 6, 0.28)';
  ctx.beginPath();
  ctx.roundRect(bx + 3, by + 6, bw, bh, 8);
  ctx.fill();

  const bedFrameGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  bedFrameGrad.addColorStop(0, '#7C4A26');
  bedFrameGrad.addColorStop(1, '#4A2812');
  ctx.fillStyle = bedFrameGrad;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 7);
  ctx.fill();

  // Carved wide headboard highlight & decorative inlay
  ctx.fillStyle = '#925B33';
  ctx.beginPath();
  ctx.roundRect(bx + 4, by + 3, bw - 8, 16, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.25)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(bx + 10, by + 6, bw - 20, 10);

  // Crisp fitted sheet
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.roundRect(bx + 7, by + 19, bw - 14, bh - 27, 4);
  ctx.fill();

  // Two large wide plush pillows (scaled cleanly to bw=132)
  for (const pxOff of [12, 70]) {
    const pGrad = ctx.createLinearGradient(bx + pxOff, by + 23, bx + pxOff, by + 48);
    pGrad.addColorStop(0, '#FFFFFF');
    pGrad.addColorStop(1, '#CBD5E1');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.roundRect(bx + pxOff, by + 23, 50, 24, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Wide folded dark-blue duvet along the 2x-wide 3x-long bed
  const duvetTop = by + 54;
  const duvetH = bh - 64;
  const duvetGrad = ctx.createLinearGradient(bx + 7, duvetTop, bx + bw - 7, duvetTop + duvetH);
  duvetGrad.addColorStop(0, '#1E40AF');
  duvetGrad.addColorStop(0.55, '#1E3A8A');
  duvetGrad.addColorStop(1, '#172554');
  ctx.fillStyle = duvetGrad;
  ctx.beginPath();
  ctx.roundRect(bx + 7, duvetTop, bw - 14, duvetH, 5);
  ctx.fill();
  ctx.fillStyle = '#BFDBFE';
  ctx.fillRect(bx + 7, duvetTop, bw - 14, 8);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.6;
  for (let fy = duvetTop + 32; fy < duvetTop + duvetH - 18; fy += 38) {
    ctx.beginPath();
    ctx.moveTo(bx + 16, fy);
    ctx.quadraticCurveTo(bx + bw * 0.5, fy + 8, bx + bw - 16, fy - 2);
    ctx.stroke();
  }

  // Nightstand & warm lampshade beside bed (tx=24, ty=3)
  const nx = 24 * s + 6;
  const ny = by + 8;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.roundRect(nx + 2, ny + 4, 34, 38, 5);
  ctx.fill();
  ctx.fillStyle = '#6E4224';
  ctx.beginPath();
  ctx.roundRect(nx, ny, 34, 38, 5);
  ctx.fill();
  ctx.fillStyle = '#D97706';
  ctx.fillRect(nx + 14, ny + 18, 6, 9);
  ctx.fillStyle = isDark ? '#FDE047' : '#FEF3C7';
  ctx.beginPath();
  ctx.moveTo(nx + 6, ny + 18);
  ctx.lineTo(nx + 28, ny + 18);
  ctx.lineTo(nx + 22, ny + 5);
  ctx.lineTo(nx + 12, ny + 5);
  ctx.closePath();
  ctx.fill();
  if (isDark) {
    const lampGlow = ctx.createRadialGradient(nx + 17, ny + 12, 4, nx + 17, ny + 12, 68);
    lampGlow.addColorStop(0, 'rgba(253, 224, 71, 0.38)');
    lampGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = lampGlow;
    ctx.beginPath();
    ctx.arc(nx + 17, ny + 12, 68, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dapur Nusantara 2x (tx: 12..14, ty: 3..4)
  const kx = 12 * s + 2;
  const ky = 3 * s - 4;
  const kw = 152;
  const kh = 84;

  ctx.fillStyle = 'rgba(0,0,0,0.24)';
  ctx.beginPath();
  ctx.roundRect(kx + 2, ky + 6, kw, kh, 6);
  ctx.fill();
  const cabGrad = ctx.createLinearGradient(0, ky, 0, ky + kh);
  cabGrad.addColorStop(0, '#78716C');
  cabGrad.addColorStop(0.7, '#57534E');
  cabGrad.addColorStop(1, '#292524');
  ctx.fillStyle = cabGrad;
  ctx.beginPath();
  ctx.roundRect(kx, ky, kw, kh, 5);
  ctx.fill();

  const stoneTop = ctx.createLinearGradient(kx + 5, ky + 5, kx + kw - 5, ky + kh - 18);
  stoneTop.addColorStop(0, '#F5F5F4');
  stoneTop.addColorStop(1, '#D6D3D1');
  ctx.fillStyle = stoneTop;
  ctx.beginPath();
  ctx.roundRect(kx + 5, ky + 5, kw - 10, kh - 20, 4);
  ctx.fill();

  // Cabinet front drawer seams
  ctx.strokeStyle = 'rgba(28, 25, 23, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(kx + 8, ky + kh - 13, 42, 9);
  ctx.strokeRect(kx + 56, ky + kh - 13, 42, 9);
  ctx.strokeRect(kx + 104, ky + kh - 13, 40, 9);

  // Enlarged Stainless Sink & Chrome Faucet
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.roundRect(kx + 12, ky + 12, 46, 40, 4);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(kx + 17, ky + 17, 36, 30, 3);
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(kx + 35, ky + 15, 6, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Enlarged Cutting board & shallots
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.roundRect(kx + 65, ky + 16, 22, 32, 3);
  ctx.fill();
  ctx.fillStyle = '#A21CAF';
  ctx.beginPath();
  ctx.arc(kx + 76, ky + 30, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // 2-Burner Stove (decorative kitchen counter only)
  ctx.fillStyle = '#1C1917';
  ctx.beginPath();
  ctx.roundRect(kx + 94, ky + 10, 50, 46, 4);
  ctx.fill();
  ctx.strokeStyle = '#78716C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(kx + 108, ky + 34, 9.5, 0, Math.PI * 2);
  ctx.arc(kx + 131, ky + 34, 9.5, 0, Math.PI * 2);
  ctx.stroke();

  // Refrigerator 2x larger & next to Dapur (tx: 15..16, ty: 3..4)
  const fridgeSprite = getCachedFridgeSprite();
  if (!fridgeSprite) {
    void preloadFridgeSprite();
  }
  const fridgeBottomY = ky + kh; // aligned flush with front edge of Dapur
  const fridgeCenterX = 16 * s + 8;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(fridgeCenterX + 2, fridgeBottomY + 2, 34, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (fridgeSprite) {
    const targetH = 122;
    const aspect = fridgeSprite.width / Math.max(1, fridgeSprite.height);
    const drawW = Math.min(82, Math.round(targetH * aspect));
    const drawH = Math.round(drawW / Math.max(0.1, aspect));
    ctx.drawImage(
      fridgeSprite,
      Math.round(fridgeCenterX - drawW * 0.5),
      Math.round(fridgeBottomY - drawH),
      drawW,
      drawH
    );
  } else {
    const fw = 72;
    const fh = 114;
    const fx = fridgeCenterX - fw * 0.5;
    const fy = fridgeBottomY - fh;
    const fGrad = ctx.createLinearGradient(fx, fy, fx + fw, fy);
    fGrad.addColorStop(0, '#E2E8F0');
    fGrad.addColorStop(0.5, '#CBD5E1');
    fGrad.addColorStop(1, '#94A3B8');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.roundRect(fx, fy, fw, fh, 6);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Cabinet (Lemari) 2x larger & flush against Room 2/3 divider wall (tx: 17..18, ty: 3..4)
  const cabinetSprite = getCachedCabinetSprite();
  if (!cabinetSprite) {
    void preloadCabinetSprite();
  }
  const cabRightX = 19 * s - 2; // flush against divider wall at tx=19
  const cabBottomY = fridgeBottomY;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(cabRightX - 42, cabBottomY + 2, 38, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (cabinetSprite) {
    const targetH = 122;
    const aspect = cabinetSprite.width / Math.max(1, cabinetSprite.height);
    const drawW = Math.min(86, Math.round(targetH * aspect));
    const drawH = Math.round(drawW / Math.max(0.1, aspect));
    ctx.drawImage(
      cabinetSprite,
      Math.round(cabRightX - drawW),
      Math.round(cabBottomY - drawH),
      drawW,
      drawH
    );
  } else {
    const cw = 78;
    const ch = 114;
    const cx = cabRightX - cw;
    const cy = cabBottomY - ch;
    ctx.fillStyle = '#92400E';
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 5);
    ctx.fill();
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Bookcase & Farm Archive 2x larger (tx: 25..28, ty: 3..4 -> 176 x 88px)
  const shX = 25 * s + 6;
  const shY = 3 * s + 2;
  const shW = 176; // 2x (was 88)
  const shH = 88; // 2x (was 44)
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.roundRect(shX + 2, shY + 6, shW, shH, 5);
  ctx.fill();
  const shGrad = ctx.createLinearGradient(shX, shY, shX + shW, shY + shH);
  shGrad.addColorStop(0, '#7C4A26');
  shGrad.addColorStop(1, '#4A2812');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.roundRect(shX, shY, shW, shH, 5);
  ctx.fill();

  // Carved top crown cornice
  ctx.fillStyle = '#925B33';
  ctx.beginPath();
  ctx.roundRect(shX - 3, shY - 2, shW + 6, 7, 2);
  ctx.fill();

  const bookColors = ['#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#A855F7', '#06B6D4', '#EC4899', '#84CC16'];
  for (let row = 0; row < 3; row++) {
    const sy = shY + 8 + row * 25;
    ctx.fillStyle = '#2B170A';
    ctx.fillRect(shX + 7, sy, shW - 14, 20);
    for (let b = 0; b < 14; b++) {
      // Leave small gap on shelf 2 for golden globe/decor
      if (row === 0 && b >= 11) continue;
      ctx.fillStyle = bookColors[(b + row * 3) % bookColors.length];
      const bhBook = 13 + ((b * 2 + row) % 4) * 1.6;
      ctx.beginPath();
      ctx.roundRect(shX + 10 + b * 11, sy + (20 - bhBook), 8.5, bhBook, 1.5);
      ctx.fill();
    }
  }
  // Golden desk globe & rolled parchment on top shelf right
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(shX + shW - 22, shY + 19, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

/**
 * Draws Sofa (tx: 14..16, ty: 6..7) and PC Workstation (tx: 23..26, ty: 11..12) depth-sorted against playerY
 * so walking behind them vs in front of them feels genuinely 2.5D!
 */
export function drawHouseDepthFurniture(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  layer: 'BEHIND_PLAYER' | 'IN_FRONT_OF_PLAYER'
) {
  const s = TILE_SIZE;
  const playerTy = state.playerY;
  const t = state.elapsedTime;

  const drawSofa = () => {
    const sx = 14 * s + 3;
    const sy = 6 * s + 4;
    const sw = s * 3 - 6; // horizontal length unchanged
    const sh = s * 2 - 10; // widened downward 2x (ty: 6..7)

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.roundRect(sx + 2, sy + sh - 4, sw, 11, 6);
    ctx.fill();

    // Extruded walnut base
    const baseGrad = ctx.createLinearGradient(0, sy, 0, sy + sh);
    baseGrad.addColorStop(0, '#925B33');
    baseGrad.addColorStop(1, '#4A2812');
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.roundRect(sx, sy, sw, sh, 8);
    ctx.fill();

    // Plush backrest cushion
    const backGrad = ctx.createLinearGradient(0, sy + 2, 0, sy + 22);
    backGrad.addColorStop(0, '#D97706');
    backGrad.addColorStop(1, '#92400E');
    ctx.fillStyle = backGrad;
    ctx.beginPath();
    ctx.roundRect(sx + 8, sy + 2, sw - 16, 19, 6);
    ctx.fill();

    // 3 sculpted mustard seat cushions deepened 2x downward
    const seatW = (sw - 22) / 3;
    for (let i = 0; i < 3; i++) {
      const cx = sx + 10 + i * (seatW + 1);
      const seatGrad = ctx.createLinearGradient(cx, sy + 19, cx, sy + sh - 5);
      seatGrad.addColorStop(0, '#F59E0B');
      seatGrad.addColorStop(1, '#B45309');
      ctx.fillStyle = seatGrad;
      ctx.beginPath();
      ctx.roundRect(cx, sy + 19, seatW - 1, sh - 24, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(120, 53, 15, 0.35)';
      ctx.beginPath();
      ctx.arc(cx + seatW * 0.5, sy + 42, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rounded cushioned armrests
    for (const ax of [sx + 1, sx + sw - 11]) {
      const armGrad = ctx.createLinearGradient(ax, sy + 4, ax + 10, sy + sh - 2);
      armGrad.addColorStop(0, '#B45309');
      armGrad.addColorStop(1, '#78350F');
      ctx.fillStyle = armGrad;
      ctx.beginPath();
      ctx.roundRect(ax, sy + 4, 10, sh - 6, 5);
      ctx.fill();
    }

    // Angled accent throw pillows
    ctx.save();
    ctx.translate(sx + 20, sy + 20);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#0D9488';
    ctx.beginPath();
    ctx.roundRect(-8, -6.5, 16, 13, 4);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(sx + sw - 20, sy + 20);
    ctx.rotate(0.18);
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.roundRect(-8, -6.5, 16, 13, 4);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  };

  const drawPCWorkstation = () => {
    const dx = 23 * s + 4;
    const dy = 11 * s + 18;
    const dw = s * 4 - 8;
    const dh = s * 1.5 - 6;

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.roundRect(dx + 3, dy + 8, dw, dh + 5, 8);
    ctx.fill();

    // Ergonomic swivel chair
    const chairX = dx + dw * 0.44;
    const chairY = dy + dh - 2;
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(chairX - 24, chairY - 6, 48, 22, 9);
    ctx.fill();
    const seatCush = ctx.createLinearGradient(0, chairY + 1, 0, chairY + 15);
    seatCush.addColorStop(0, '#475569');
    seatCush.addColorStop(1, '#1E293B');
    ctx.fillStyle = seatCush;
    ctx.beginPath();
    ctx.roundRect(chairX - 20, chairY + 2, 40, 13, 6);
    ctx.fill();
    ctx.fillStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.roundRect(chairX - 10, chairY + 5, 20, 4, 2);
    ctx.fill();

    // Wide Executive Walnut Desk with 2.5D bevel & front apron
    const deskGrad = ctx.createLinearGradient(dx, dy, dx + dw, dy + dh);
    deskGrad.addColorStop(0, '#8B5E3C');
    deskGrad.addColorStop(0.55, '#6E472B');
    deskGrad.addColorStop(1, '#4A2812');
    ctx.fillStyle = deskGrad;
    ctx.beginPath();
    ctx.roundRect(dx, dy, dw, dh, 7);
    ctx.fill();
    ctx.fillStyle = '#3B1E0D';
    ctx.fillRect(dx + 3, dy + dh - 9, dw - 6, 7);

    // Desk Mat + Backlit Mechanical Keyboard + Mouse
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(dx + 36, dy + 32, 84, 24, 4);
    ctx.fill();

    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.roundRect(dx + 42, dy + 36, 52, 15, 2.5);
    ctx.fill();
    ctx.fillStyle = '#334155';
    for (let r = 0; r < 3; r++) {
      ctx.fillRect(dx + 45, dy + 38 + r * 4, 46, 2.5);
    }
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(dx + 44, dy + 49, 48, 2);

    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.ellipse(dx + 107, dy + 44, 5.5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(dx + 106, dy + 39, 2, 4);

    // Studio Speakers
    for (const spX of [dx + 24, dx + 124]) {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(spX, dy + 8, 13, 20, 3);
      ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(spX + 6.5, dy + 19, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ultra-Wide TaniNet Monitor
    const monW = 88;
    const monH = 44;
    const monX = dx + 36;
    const monY = dy - 16;

    ctx.fillStyle = '#334155';
    ctx.fillRect(monX + monW / 2 - 8, monY + monH - 2, 16, 12);
    ctx.beginPath();
    ctx.roundRect(monX + monW / 2 - 20, monY + monH + 7, 40, 6, 2);
    ctx.fill();

    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(monX, monY, monW, monH, 5);
    ctx.fill();
    ctx.stroke();

    const screenGrad = ctx.createLinearGradient(monX + 4, monY + 4, monX + monW - 4, monY + monH - 5);
    screenGrad.addColorStop(0, '#0284C7');
    screenGrad.addColorStop(1, '#0C4A6E');
    ctx.fillStyle = screenGrad;
    ctx.fillRect(monX + 4, monY + 4, monW - 8, monH - 9);
    ctx.fillStyle = '#082F49';
    ctx.fillRect(monX + 4, monY + 4, monW - 8, 7);
    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.roundRect(monX + 8, monY + 14, 30, 10, 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.roundRect(monX + 42, monY + 14, 34, 10, 2);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.roundRect(monX + 8, monY + 27, 48, 8, 2);
    ctx.fill();
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.roundRect(monX + 60, monY + 27, 16, 8, 2);
    ctx.fill();

    const scrGlow = 0.16 + Math.sin(t * 2.5) * 0.04;
    const deskAura = ctx.createRadialGradient(monX + monW / 2, dy + 34, 6, monX + monW / 2, dy + 34, 52);
    deskAura.addColorStop(0, `rgba(56, 189, 248, ${scrGlow})`);
    deskAura.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = deskAura;
    ctx.beginPath();
    ctx.ellipse(monX + monW / 2, dy + 34, 52, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // RGB Workstation PC Tower with spinning fans
    const twX = dx + dw - 38;
    const twY = dy - 4;
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(twX, twY, 30, 52, 4);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(twX + 4, twY + 5, 22, 38);
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(twX + 5, twY + 6, 3, 36);
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 1.6;
    for (const fy of [twY + 15, twY + 31]) {
      ctx.beginPath();
      ctx.arc(twX + 17, fy, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      const spin = t * 6;
      ctx.beginPath();
      ctx.moveTo(twX + 17 + Math.cos(spin) * 4, fy + Math.sin(spin) * 4);
      ctx.lineTo(twX + 17 - Math.cos(spin) * 4, fy - Math.sin(spin) * 4);
      ctx.stroke();
    }

    // Steaming Kopi Mug & Warm Desk Lamp
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.arc(dx + 15, dy + 44, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#451A03';
    ctx.beginPath();
    ctx.arc(dx + 15, dy + 44, 3.8, 0, Math.PI * 2);
    ctx.fill();
    drawVolumetricSmoke(ctx, dx + 15, dy + 38, t * 1.1, 2, 14, 2, '248, 250, 252');

    const dLamp = ctx.createRadialGradient(dx + 12, dy + 14, 1, dx + 13, dy + 15, 8);
    dLamp.addColorStop(0, '#FEF08A');
    dLamp.addColorStop(1, '#D97706');
    ctx.fillStyle = dLamp;
    ctx.beginPath();
    ctx.arc(dx + 13, dy + 15, 7.5, 0, Math.PI * 2);
    ctx.fill();
    const lHalo = ctx.createRadialGradient(dx + 13, dy + 15, 3, dx + 13, dy + 15, 22);
    lHalo.addColorStop(0, 'rgba(253, 224, 71, 0.28)');
    lHalo.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = lHalo;
    ctx.beginPath();
    ctx.arc(dx + 13, dy + 15, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  const pcFront = playerTy < 12.75;
  if ((layer === 'IN_FRONT_OF_PLAYER') === pcFront) {
    drawPCWorkstation();
  }

  const sofaFront = playerTy < 7.85;
  if ((layer === 'IN_FRONT_OF_PLAYER') === sofaFront) {
    drawSofa();
  }

  // Front stone pool rim & water shimmer over lower torso when player is bathing in 2x pool
  if (layer === 'IN_FRONT_OF_PLAYER' && state.isBathing) {
    const pxPool = 2 * s + 3;
    const pyPool = 6 * s + 3;
    const pwPool = 6 * s - 6;
    const phPool = 4 * s - 6;
    ctx.save();
    const frontWater = ctx.createLinearGradient(0, pyPool + phPool - 84, 0, pyPool + phPool - 18);
    frontWater.addColorStop(0, 'rgba(34, 211, 238, 0.35)');
    frontWater.addColorStop(1, 'rgba(14, 116, 144, 0.8)');
    ctx.fillStyle = frontWater;
    ctx.fillRect(pxPool + 16, pyPool + phPool - 84, pwPool - 32, 66);
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(pxPool, pyPool + phPool - 18, pwPool, 18, [0, 0, 18, 18]);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Renders Rumah Blok Timur (kediaman Maharani CS & Riana GM di Area 4A / PEAK)
 * berdinding merah jambu lembut, beratap genteng hitam melengkung khas Tiongkok dengan lentera gantung hangat.
 */
export function drawRumahBlokTimurExterior(ctx: CanvasRenderingContext2D, state: RenderState) {
  const s = TILE_SIZE;
  const isDark = state.timeMinutes >= 1020;

  const houseSprite = getCachedPlayerHouseSprite();
  if (!houseSprite) {
    void preloadPlayerHouseSprite();
  }
  const blokTimurSprite = getCachedRumahBlokTimurSprite();
  if (!blokTimurSprite) {
    void preloadRumahBlokTimurSprite();
  }

  const houseDrawW = 6.35 * s;
  const houseDrawH = houseSprite
    ? houseDrawW * (houseSprite.height / houseSprite.width)
    : houseDrawW * 0.67;
  const targetH = houseDrawH * 1.25;

  const b = RUMAH_BLOK_TIMUR_LAYOUT.building;
  const centerX = ((b.tx1 + b.tx2 + 1) * 0.5) * s;
  const baseY = (b.ty2 + 1) * s + 5;

  ctx.save();

  if (blokTimurSprite) {
    const drawH = targetH;
    const drawW = drawH * (blokTimurSprite.width / blokTimurSprite.height);
    const drawX = centerX - drawW * 0.5;
    const drawY = baseY - drawH;

    // Soft elliptical ground contact shadow
    const ambGrad = ctx.createRadialGradient(
      centerX,
      baseY - 6,
      drawW * 0.16,
      centerX,
      baseY - 1,
      drawW * 0.52
    );
    ambGrad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
    ambGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.14)');
    ambGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = ambGrad;
    ctx.beginPath();
    ctx.ellipse(centerX, baseY - 2, drawW * 0.48, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(blokTimurSprite, drawX, drawY, drawW, drawH);

    if (isDark) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      for (const [wxRatio, wyRatio, rx, ry, innerCol] of [
        [0.388, 0.585, 0.052, 0.095, 'rgba(253, 224, 71, 0.42)'],
        [0.568, 0.585, 0.052, 0.095, 'rgba(253, 224, 71, 0.42)'],
        [0.215, 0.655, 0.065, 0.105, 'rgba(253, 224, 71, 0.38)'],
        [0.685, 0.655, 0.055, 0.105, 'rgba(253, 224, 71, 0.36)'],
        [0.845, 0.655, 0.055, 0.105, 'rgba(253, 224, 71, 0.36)'],
      ] as Array<[number, number, number, number, string]>) {
        const wx = drawX + drawW * wxRatio;
        const wy = drawY + drawH * wyRatio;
        const wg = ctx.createRadialGradient(wx, wy, 2, wx, wy, drawW * rx);
        wg.addColorStop(0, innerCol);
        wg.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.ellipse(wx, wy, drawW * rx, drawH * ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    ctx.restore();
    return;
  }

  // Fallback silhouette
  const fallbackH = targetH;
  const fallbackW = fallbackH * 1.8;
  const fallbackX = centerX - fallbackW * 0.5;
  const fallbackY = baseY - fallbackH;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(centerX, baseY - 2, fallbackW * 0.48, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F472B6';
  ctx.fillRect(fallbackX + 16, fallbackY + fallbackH * 0.4, fallbackW - 32, fallbackH * 0.56);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(fallbackX + 8, fallbackY + fallbackH * 0.1, fallbackW - 16, fallbackH * 0.32);

  ctx.restore();
}
