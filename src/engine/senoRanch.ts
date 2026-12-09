import type { WorldObject } from '../types/game';
import { DynamicCollider, stepNpcTowardTarget } from './collision';
import { TERNAK_SENO_LAYOUT, TILE_SIZE } from './maps';
import type { Waypoint } from './pathfinding';
import type { FacingDir, RenderState } from './renderer';

export const PAK_SENO_SPRITE_URL = '/assets/aistudio/pak_seno_1_9a79bb13.png';
const PAK_SENO_SHEET_URL = '/assets/aistudio/pak_seno_3_04a9278e.png';
const PAK_SENO_TARGET_HEIGHT = TILE_SIZE * 2; // 96px matching all village NPCs & Player

type LivestockSpecies = 'KAMBING_JAWA' | 'DOMBA' | 'SAPI_LOKAL';

export interface LivestockAnimal {
  id: string;
  species: LivestockSpecies;
  label: string;
  soundText: string;
  variant: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facing: 'LEFT' | 'RIGHT';
  state: 'WALK' | 'GRAZE' | 'IDLE';
  stateTimer: number;
  walkCycle: number;
  reactTimer: number;
  tailPhase: number;
}

interface PaddockBounds {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

const PADDOCK_BOUNDS: Record<LivestockSpecies, PaddockBounds> = {
  KAMBING_JAWA: {
    x1: TERNAK_SENO_LAYOUT.paddocks.KAMBING_JAWA.tx1 + 0.55,
    y1: TERNAK_SENO_LAYOUT.paddocks.KAMBING_JAWA.ty1 + 0.65,
    x2: TERNAK_SENO_LAYOUT.paddocks.KAMBING_JAWA.tx2 + 0.45,
    y2: TERNAK_SENO_LAYOUT.paddocks.KAMBING_JAWA.ty2 + 0.55,
  },
  DOMBA: {
    x1: TERNAK_SENO_LAYOUT.paddocks.DOMBA.tx1 + 0.55,
    y1: TERNAK_SENO_LAYOUT.paddocks.DOMBA.ty1 + 0.65,
    x2: TERNAK_SENO_LAYOUT.paddocks.DOMBA.tx2 + 0.45,
    y2: TERNAK_SENO_LAYOUT.paddocks.DOMBA.ty2 + 0.55,
  },
  SAPI_LOKAL: {
    x1: TERNAK_SENO_LAYOUT.paddocks.SAPI_LOKAL.tx1 + 0.65,
    y1: TERNAK_SENO_LAYOUT.paddocks.SAPI_LOKAL.ty1 + 0.65,
    x2: TERNAK_SENO_LAYOUT.paddocks.SAPI_LOKAL.tx2 + 0.35,
    y2: TERNAK_SENO_LAYOUT.paddocks.SAPI_LOKAL.ty2 + 0.48,
  },
};

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function createInitialSenoAnimals(): LivestockAnimal[] {
  const specs: Array<{
    species: LivestockSpecies;
    label: string;
    soundText: string;
    spots: Array<[number, number, 'LEFT' | 'RIGHT']>;
  }> = [
    {
      species: 'KAMBING_JAWA',
      label: 'Kambing Jawa',
      soundText: 'Mbeee~!',
      spots: [
        [24.9, 32.1, 'RIGHT'],
        [26.2, 31.8, 'LEFT'],
        [27.4, 32.9, 'RIGHT'],
        [28.1, 32.0, 'LEFT'],
      ],
    },
    {
      species: 'DOMBA',
      label: 'Kambing Gembel (Domba)',
      soundText: 'Mbaaa~!',
      spots: [
        [25.0, 36.2, 'RIGHT'],
        [26.3, 35.9, 'LEFT'],
        [27.3, 37.0, 'RIGHT'],
        [28.2, 36.3, 'LEFT'],
      ],
    },
    {
      species: 'SAPI_LOKAL',
      label: 'Sapi Lokal (Sapiloka)',
      soundText: 'Mooo~!',
      spots: [
        [25.2, 40.8, 'RIGHT'],
        [26.8, 40.3, 'LEFT'],
        [27.7, 41.8, 'LEFT'],
      ],
    },
  ];

  const animals: LivestockAnimal[] = [];
  for (const spec of specs) {
    spec.spots.forEach(([x, y, facing], idx) => {
      animals.push({
        id: `${spec.species}_${idx}`,
        species: spec.species,
        label: spec.label,
        soundText: spec.soundText,
        variant: idx,
        x,
        y,
        targetX: x,
        targetY: y,
        facing,
        state: idx % 2 === 0 ? 'GRAZE' : 'IDLE',
        stateTimer: randomRange(0.7, 2.4),
        walkCycle: randomRange(0, Math.PI * 2),
        reactTimer: 0,
        tailPhase: randomRange(0, Math.PI * 2),
      });
    });
  }
  return animals;
}

export function stepSenoAnimals(animals: LivestockAnimal[], dt: number): void {
  const safeDt = Math.min(0.08, Math.max(0, dt));
  for (const a of animals) {
    a.tailPhase += safeDt * 3.4;
    if (a.reactTimer > 0) {
      a.reactTimer = Math.max(0, a.reactTimer - safeDt);
    }

    const bounds = PADDOCK_BOUNDS[a.species];
    a.stateTimer -= safeDt;

    if (a.state === 'WALK') {
      const dx = a.targetX - a.x;
      const dy = a.targetY - a.y;
      const dist = Math.hypot(dx, dy);
      const speed = a.species === 'SAPI_LOKAL' ? 0.52 : a.species === 'DOMBA' ? 0.62 : 0.78;
      if (dist <= 0.08 || a.stateTimer <= 0) {
        a.state = Math.random() < 0.65 ? 'GRAZE' : 'IDLE';
        a.stateTimer = randomRange(1.5, 3.2);
      } else {
        const step = Math.min(dist, speed * safeDt);
        let nextX = a.x + (dx / dist) * step;
        let nextY = a.y + (dy / dist) * step;
        // Soft collision separation between herd mates in the same paddock
        for (const other of animals) {
          if (other.id === a.id || other.species !== a.species) continue;
          const odx = nextX - other.x;
          const ody = nextY - other.y;
          const oDist = Math.hypot(odx, ody);
          const minBodyDist = a.species === 'SAPI_LOKAL' ? 0.85 : 0.65;
          if (oDist < minBodyDist) {
            const ux = oDist > 0.001 ? odx / oDist : 1;
            const uy = oDist > 0.001 ? ody / oDist : 0;
            const push = (minBodyDist - oDist) * 0.45;
            nextX += ux * push;
            nextY += uy * push;
          }
        }
        a.x = Math.max(bounds.x1, Math.min(bounds.x2, nextX));
        a.y = Math.max(bounds.y1, Math.min(bounds.y2, nextY));
        if (Math.abs(dx) > 0.02) {
          a.facing = dx >= 0 ? 'RIGHT' : 'LEFT';
        }
        a.walkCycle += safeDt * (a.species === 'SAPI_LOKAL' ? 5.8 : 8.2);
      }
    } else if (a.stateTimer <= 0) {
      if (Math.random() < 0.62) {
        let bestX = randomRange(bounds.x1, bounds.x2);
        let bestY = randomRange(bounds.y1, bounds.y2);
        // Avoid overlapping tightly with herd mates in the same paddock
        for (let attempt = 0; attempt < 4; attempt++) {
          const cx = randomRange(bounds.x1, bounds.x2);
          const cy = randomRange(bounds.y1, bounds.y2);
          const crowded = animals.some(
            (other) => other.id !== a.id && other.species === a.species && Math.hypot(other.x - cx, other.y - cy) < 0.85
          );
          if (!crowded) {
            bestX = cx;
            bestY = cy;
            break;
          }
        }
        a.targetX = bestX;
        a.targetY = bestY;
        a.state = 'WALK';
        a.stateTimer = randomRange(1.8, 3.8);
        if (Math.abs(bestX - a.x) > 0.03) {
          a.facing = bestX >= a.x ? 'RIGHT' : 'LEFT';
        }
      } else {
        a.state = a.state === 'GRAZE' ? 'IDLE' : 'GRAZE';
        a.stateTimer = randomRange(1.4, 2.9);
      }
    }
  }
}

export function getSenoDialogueInfo(playerName: string, farmName: string, timeMinutes: number) {
  const name = playerName.trim() || 'Petani';
  const farm = farmName.trim() || 'Kebun Nusantara';
  let timeGreeting = 'Selamat beraktivitas di lembah!';
  let activityNote = 'Ternak-ternak sedang lahap menikmati rumput segar dari padang Lembah Barat.';

  if (timeMinutes < 540) {
    timeGreeting = `Selamat pagi, ${name}! Embun di lembah baru saja turun.`;
    activityNote = 'Pagi hari begini Kambing Jawa paling lincah, sementara Sapiloka senang berjemur sambil mengunyah jerami.';
  } else if (timeMinutes < 900) {
    timeGreeting = `Siang, ${name}! Mampir sebentar dari ${farm}?`;
    activityNote = 'Rumput liar di sekitar sini subur sekali, jadi persediaan pakan hijau untuk ketiga petak kandang selalu melimpah.';
  } else if (timeMinutes < 1110) {
    timeGreeting = `Selamat sore, ${name}! Angin lembah mulai sejuk.`;
    activityNote = 'Sore hari waktunya mengisi ulang palung pakan dan memastikan domba serta sapi bersiap istirahat.';
  } else {
    timeGreeting = `Selamat malam, ${name}! Lentera kandang baru saja dinyalakan.`;
    activityNote = 'Suasana kandang tenang sekali malam ini; seluruh ternak sudah kenyang merumput seharian.';
  }

  return {
    locationLabel: 'Ternak Seno · Area 4B (Lembah Barat)',
    greeting: `${timeGreeting} ${activityNote} Silakan berkeliling melihat-lihat kandang Kambing Jawa, Kambing Gembel, maupun Sapiloka di sebelah rumah, atau babat rumput liar di padang sekitar sepuasnya.`,
  };
}

/**
 * Renders the ground details inside the 3-paddock Ternak Seno Kandang:
 * trampled pasture patches, hay bedding, feed/water troughs, and paddock signs.
 */
export function drawTernakSenoKandangBase(ctx: CanvasRenderingContext2D, _state: RenderState): void {
  const s = TILE_SIZE;
  const k = TERNAK_SENO_LAYOUT.kandang;
  const x0 = k.tx1 * s;
  const y0 = k.ty1 * s;
  const w = (k.tx2 - k.tx1 + 1) * s;
  const h = (k.ty2 - k.ty1 + 1) * s;

  ctx.save();

  // Warm soft exterior trim & ambient occlusion shadow around kandang perimeter
  const kandangShadow = ctx.createRadialGradient(x0 + w * 0.5, y0 + h * 0.5, w * 0.2, x0 + w * 0.5, y0 + h * 0.5, w * 0.7);
  kandangShadow.addColorStop(0, 'rgba(15, 23, 42, 0.22)');
  kandangShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = kandangShadow;
  ctx.fillRect(x0 - 10, y0 - 10, w + 20, h + 20);

  ctx.fillStyle = 'rgba(120, 83, 46, 0.20)';
  ctx.beginPath();
  ctx.roundRect(x0 + 6, y0 + 8, w - 12, h - 16, 14);
  ctx.fill();

  const paddocks: Array<{
    ty1: number;
    ty2: number;
    troughY: number;
    hayX: number;
    hayY: number;
    badge: string;
  }> = [
    {
      ty1: TERNAK_SENO_LAYOUT.paddocks.KAMBING_JAWA.ty1,
      ty2: TERNAK_SENO_LAYOUT.paddocks.KAMBING_JAWA.ty2,
      troughY: 31.18 * s,
      hayX: 24.75 * s,
      hayY: 31.62 * s,
      badge: 'Kambing Jawa (Paddock A)',
    },
    {
      ty1: TERNAK_SENO_LAYOUT.paddocks.DOMBA.ty1,
      ty2: TERNAK_SENO_LAYOUT.paddocks.DOMBA.ty2,
      troughY: 35.18 * s,
      hayX: 24.75 * s,
      hayY: 35.62 * s,
      badge: 'Kambing Gembel (Domba)',
    },
    {
      ty1: TERNAK_SENO_LAYOUT.paddocks.SAPI_LOKAL.ty1,
      ty2: TERNAK_SENO_LAYOUT.paddocks.SAPI_LOKAL.ty2,
      troughY: 39.2 * s,
      hayX: 24.85 * s,
      hayY: 39.7 * s,
      badge: 'Sapi Lokal (Sapiloka)',
    },
  ];

  for (const p of paddocks) {
    const py1 = p.ty1 * s;
    const py2 = (p.ty2 + 1) * s;

    // Rich multi-layered worn earth & straw bedding patch near shelter & trough
    const dirtGrad = ctx.createRadialGradient(26.2 * s, py1 + 38, 8, 26.2 * s, py1 + 38, 84);
    dirtGrad.addColorStop(0, 'rgba(154, 108, 62, 0.58)');
    dirtGrad.addColorStop(0.5, 'rgba(138, 98, 54, 0.32)');
    dirtGrad.addColorStop(0.85, 'rgba(120, 84, 44, 0.12)');
    dirtGrad.addColorStop(1, 'rgba(120, 84, 44, 0)');
    ctx.fillStyle = dirtGrad;
    ctx.beginPath();
    ctx.ellipse(26.2 * s, (py1 + py2) * 0.48, 2.35 * s, (py2 - py1) * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    // High-fidelity scattered golden hay wisps and bedding stalks
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const sx = p.hayX - 22 + (i % 4) * 15;
      const sy = p.hayY + Math.floor(i / 4) * 10;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 9, sy + (i % 2 === 0 ? -4 : 4));
      ctx.stroke();
      ctx.strokeStyle = '#CA8A04';
      ctx.beginPath();
      ctx.moveTo(sx + 2, sy + 2);
      ctx.lineTo(sx + 6, sy - 2);
      ctx.stroke();
      ctx.strokeStyle = '#FACC15';
    }

    // Deluxe wooden feed trough filled with fresh green Napier grass & sweet hay
    const tx = 26.1 * s;
    const ty = p.troughY;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
    ctx.beginPath();
    ctx.ellipse(tx + 26, ty + 16, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    const troughGrad = ctx.createLinearGradient(tx, ty, tx, ty + 14);
    troughGrad.addColorStop(0, '#8C5430');
    troughGrad.addColorStop(0.5, '#6B3E22');
    troughGrad.addColorStop(1, '#4A2814');
    ctx.fillStyle = troughGrad;
    ctx.beginPath();
    ctx.roundRect(tx, ty + 2, 52, 14, 4);
    ctx.fill();

    ctx.fillStyle = '#A47148';
    ctx.beginPath();
    ctx.roundRect(tx + 2, ty, 48, 6, 2);
    ctx.fill();

    // Metallic corner brackets
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(tx + 2, ty + 2, 4, 12);
    ctx.fillRect(tx + 46, ty + 2, 4, 12);

    // Fresh cut green fodder + golden hay mound inside trough
    ctx.fillStyle = '#65A30D';
    ctx.beginPath();
    ctx.ellipse(tx + 18, ty + 3, 14, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#84CC16';
    ctx.beginPath();
    ctx.ellipse(tx + 15, ty + 2.5, 9, 3, 0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.ellipse(tx + 36, ty + 3, 13, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.ellipse(tx + 37, ty + 2.5, 7, 2.5, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Galvanized steel water trough beside feed trough with ripples
    const wx = 27.75 * s;
    const wy = p.troughY + 2;
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(wx, wy, 32, 13, 4);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(wx + 2, wy, 28, 4, 2);
    ctx.fill();

    const waterGrad = ctx.createLinearGradient(wx, wy + 2, wx, wy + 11);
    waterGrad.addColorStop(0, '#0EA5E9');
    waterGrad.addColorStop(1, '#0284C7');
    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.roundRect(wx + 3, wy + 2, 26, 7, 2.5);
    ctx.fill();

    // Water surface reflection & ripple dots
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fillRect(wx + 6, wy + 3, 11, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.arc(wx + 20, wy + 6, 2, 0, Math.PI * 2);
    ctx.arc(wx + 12, wy + 7, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Elegant wooden paddock label plaque mounted inside upper-right corner
    ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
    const labelW = ctx.measureText(p.badge).width + 16;
    const lx = 28.85 * s - labelW;
    const ly = py2 - 24;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.roundRect(lx + 1, ly + 2, labelW, 16, 5);
    ctx.fill();

    ctx.fillStyle = '#29180E';
    ctx.beginPath();
    ctx.roundRect(lx, ly, labelW, 16, 5);
    ctx.fill();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Small brass rivets on plaque corners
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.arc(lx + 4, ly + 4, 1.1, 0, Math.PI * 2);
    ctx.arc(lx + labelW - 4, ly + 4, 1.1, 0, Math.PI * 2);
    ctx.arc(lx + 4, ly + 12, 1.1, 0, Math.PI * 2);
    ctx.arc(lx + labelW - 4, ly + 12, 1.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FEF3C7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.badge, lx + labelW / 2, ly + 8);
  }

  ctx.restore();
}

function drawWoodenPost(ctx: CanvasRenderingContext2D, px: number, py: number, tall = false) {
  const h = tall ? 42 : 32;
  const topY = py - h + 8;
  
  // Ground contact shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(px, py + 9, 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Vertical timber grain post with rich 3D shading
  const grad = ctx.createLinearGradient(px - 6, 0, px + 6, 0);
  grad.addColorStop(0, '#B47A4A');
  grad.addColorStop(0.35, '#8C5430');
  grad.addColorStop(0.75, '#6B3E22');
  grad.addColorStop(1, '#3B2011');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(px - 5.5, topY, 11, h, 3.5);
  ctx.fill();

  // Top beveled cap highlight
  ctx.fillStyle = '#D99B66';
  ctx.beginPath();
  ctx.roundRect(px - 5, topY, 10, 4.5, 2);
  ctx.fill();

  // Vertical wood grain texture lines
  ctx.strokeStyle = 'rgba(43, 24, 12, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px - 2, topY + 6);
  ctx.lineTo(px - 2, topY + h - 4);
  ctx.moveTo(px + 2, topY + 6);
  ctx.lineTo(px + 2, topY + h - 4);
  ctx.stroke();

  // Galvanized nail head or wire staple
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.arc(px, topY + 12, 1.6, 0, Math.PI * 2);
  ctx.arc(px, topY + h * 0.65, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Y-sorted fence row for Ternak Seno kandang (`ty` in 30..43).
 */
export function drawTernakSenoFenceRow(ctx: CanvasRenderingContext2D, ty: number): void {
  const s = TILE_SIZE;
  const k = TERNAK_SENO_LAYOUT.kandang;
  const isHorizontalRow = (TERNAK_SENO_LAYOUT.fenceRows as readonly number[]).includes(ty);
  const leftPostX = (k.tx1 + 0.5) * s;
  const rightPostX = (k.tx2 + 0.5) * s;
  const cy = (ty + 0.58) * s;

  ctx.save();

  if (isHorizontalRow) {
    // Ground shadow beneath horizontal fence span
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.fillRect(leftPostX, cy + 5, rightPostX - leftPostX, 7);

    // Twin horizontal bevel rails spanning tx: 23..29 with high fidelity wood highlights
    for (const railOffset of [-18, -6]) {
      const ry = cy + railOffset;
      const rg = ctx.createLinearGradient(0, ry, 0, ry + 7);
      rg.addColorStop(0, '#B47A4A');
      rg.addColorStop(0.5, '#8C5430');
      rg.addColorStop(1, '#4A2814');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.roundRect(leftPostX - 4, ry, rightPostX - leftPostX + 8, 7, 2.5);
      ctx.fill();

      // Top rail specular highlight
      ctx.fillStyle = '#D99B66';
      ctx.fillRect(leftPostX - 2, ry, rightPostX - leftPostX + 4, 1.8);
    }

    // Vertical posts along row
    for (let tx = k.tx1; tx <= k.tx2; tx++) {
      const px = (tx + 0.5) * s;
      const isCorner = tx === k.tx1 || tx === k.tx2;
      drawWoodenPost(ctx, px, cy, isCorner);
    }

    // Small wooden paddock gate latch on the right-hand bay of outer rows or dividers
    if (ty === 34 || ty === 38 || ty === 43) {
      const gx = (k.tx2 - 0.5) * s;
      ctx.fillStyle = '#D97706';
      ctx.fillRect(gx - 7, cy - 16, 6, 15);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(gx - 6, cy - 15, 4, 4);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(gx - 9, cy - 11, 9, 3.5);
    }
  } else {
    // Side vertical rails connecting row (ty - 1) down to (ty)
    for (const sideX of [leftPostX, rightPostX]) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.20)';
      ctx.fillRect(sideX - 3.5, cy - s + 8, 7, s);

      const sideRailGrad = ctx.createLinearGradient(sideX - 3.5, 0, sideX + 3.5, 0);
      sideRailGrad.addColorStop(0, '#8C5430');
      sideRailGrad.addColorStop(1, '#4A2814');
      ctx.fillStyle = sideRailGrad;
      ctx.fillRect(sideX - 3.5, cy - s - 11, 7, s + 3);

      ctx.fillStyle = '#B47A4A';
      ctx.fillRect(sideX - 2, cy - s - 11, 3, s + 3);

      drawWoodenPost(ctx, sideX, cy, false);
    }

    // Draw detailed bamboo-thatch shelter canopy on top-left corner of each paddock
    if (ty === 31 || ty === 35 || ty === 39) {
      const sx = (k.tx1 + 0.92) * s;
      const sy = (ty - 0.12) * s;
      const sw = 1.75 * s;
      const sh = 1.05 * s;

      // Shadow under shelter canopy
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.ellipse(sx + sw * 0.5, sy + sh + 7, sw * 0.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Support posts with metal shoes
      ctx.fillStyle = '#4A2814';
      ctx.fillRect(sx + 6, sy + 18, 6.5, sh - 6);
      ctx.fillRect(sx + sw - 12.5, sy + 18, 6.5, sh - 6);
      ctx.fillStyle = '#64748B';
      ctx.fillRect(sx + 5, sy + sh + 2, 8.5, 4);
      ctx.fillRect(sx + sw - 13.5, sy + sh + 2, 8.5, 4);

      // Thatch/wood slanted roof with rich organic layers
      const roofGrad = ctx.createLinearGradient(0, sy, 0, sy + sh * 0.72);
      roofGrad.addColorStop(0, '#D97706');
      roofGrad.addColorStop(0.45, '#B45309');
      roofGrad.addColorStop(1, '#78350F');
      ctx.fillStyle = roofGrad;
      ctx.beginPath();
      ctx.moveTo(sx + 2, sy);
      ctx.lineTo(sx + sw - 2, sy);
      ctx.lineTo(sx + sw + 6, sy + sh * 0.68);
      ctx.lineTo(sx - 6, sy + sh * 0.68);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Detailed stacked thatch layering lines
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
      ctx.lineWidth = 1.4;
      for (let ry = sy + 6; ry < sy + sh * 0.64; ry += 8) {
        ctx.beginPath();
        ctx.moveTo(sx - 2 + (ry - sy) * 0.1, ry);
        ctx.lineTo(sx + sw + 2 - (ry - sy) * 0.1, ry);
        ctx.stroke();
      }

      // Vertical bamboo rib lines
      ctx.strokeStyle = 'rgba(43, 24, 12, 0.5)';
      ctx.lineWidth = 1.2;
      for (let rx = sx + 14; rx < sx + sw - 10; rx += 14) {
        ctx.beginPath();
        ctx.moveTo(rx, sy + 2);
        ctx.lineTo(rx, sy + sh * 0.66);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

/**
 * Renders the Ternak Seno Ranch House (`tx: 32..37, ty: 31..34` -> 6x4 tiles) with 4x visual fidelity.
 */
export function drawTernakSenoBuildingExterior(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const s = TILE_SIZE;
  const b = TERNAK_SENO_LAYOUT.building;
  const x0 = b.tx1 * s;
  const y0 = b.ty1 * s;
  const w = (b.tx2 - b.tx1 + 1) * s; // 288
  const h = (b.ty2 - b.ty1 + 1) * s; // 192
  const isDark = state.timeMinutes >= 1020;

  ctx.save();

  // 1. High-fidelity directional ground shadow
  const ambGrad = ctx.createRadialGradient(
    x0 + w * 0.52,
    y0 + h - 2,
    w * 0.12,
    x0 + w * 0.52,
    y0 + h + 4,
    w * 0.62
  );
  ambGrad.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
  ambGrad.addColorStop(0.7, 'rgba(15, 23, 42, 0.22)');
  ambGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = ambGrad;
  ctx.beginPath();
  ctx.ellipse(x0 + w * 0.52, y0 + h + 6, w * 0.58, 19, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Stone foundation plinth with block joint details
  const wallTopY = y0 + 1.55 * s;
  const wallH = y0 + h - wallTopY;
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.roundRect(x0 + 6, y0 + h - 15, w - 12, 17, 4.5);
  ctx.fill();
  ctx.fillStyle = '#64748B';
  ctx.beginPath();
  ctx.roundRect(x0 + 8, y0 + h - 14, w - 16, 5, 2);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.2;
  for (let sx = x0 + 24; sx < x0 + w - 16; sx += 24) {
    ctx.beginPath();
    ctx.moveTo(sx, y0 + h - 14);
    ctx.lineTo(sx, y0 + h + 2);
    ctx.stroke();
  }

  // 3. Plaster & teak timber main walls with rich gradient
  const wallGrad = ctx.createLinearGradient(0, wallTopY, 0, y0 + h - 14);
  wallGrad.addColorStop(0, '#FAF0E6');
  wallGrad.addColorStop(0.6, '#F5E6C8');
  wallGrad.addColorStop(1, '#E6D0A8');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(x0 + 10, wallTopY, w - 20, wallH - 14);

  // Lower warm teak wood wainscot paneling
  ctx.fillStyle = '#8C5430';
  ctx.fillRect(x0 + 10, y0 + h - 44, w - 20, 31);
  ctx.fillStyle = '#5C3A21';
  ctx.fillRect(x0 + 10, y0 + h - 44, w - 20, 4.5);
  ctx.fillStyle = '#4A2814';
  ctx.fillRect(x0 + 10, y0 + h - 18, w - 20, 4);

  // Structural vertical teak columns with dual-tone lighting
  for (const colX of [x0 + 10, x0 + 82, x0 + 164, x0 + w - 20]) {
    ctx.fillStyle = '#3B2011';
    ctx.fillRect(colX, wallTopY, 11, wallH - 14);
    ctx.fillStyle = '#8C5430';
    ctx.fillRect(colX + 2.5, wallTopY, 4, wallH - 14);
    ctx.fillStyle = '#B47A4A';
    ctx.fillRect(colX + 3.5, wallTopY, 1.5, wallH - 14);
  }

  // Front wooden veranda step & porch deck
  ctx.fillStyle = '#A47148';
  ctx.beginPath();
  ctx.roundRect(x0 + 90, y0 + h - 14, 78, 17, 4);
  ctx.fill();
  ctx.fillStyle = '#6B3E22';
  ctx.fillRect(x0 + 90, y0 + h, 78, 4.5);
  ctx.strokeStyle = '#3B2011';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Double timber barn-style house door (left-center) with iron strap hinges & brass handles
  const doorX = x0 + 102;
  const doorY = wallTopY + 34;
  const doorW = 56;
  const doorH = y0 + h - 14 - doorY;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.beginPath();
  ctx.roundRect(doorX - 6, doorY - 4, doorW + 12, doorH + 6, [6, 6, 0, 0]);
  ctx.fill();

  ctx.fillStyle = '#3B2011';
  ctx.beginPath();
  ctx.roundRect(doorX - 4, doorY - 4, doorW + 8, doorH + 4, [6, 6, 0, 0]);
  ctx.fill();

  const leftDoorGrad = ctx.createLinearGradient(doorX, doorY, doorX + doorW / 2, doorY);
  leftDoorGrad.addColorStop(0, '#6B3E22');
  leftDoorGrad.addColorStop(1, '#8C5430');
  ctx.fillStyle = leftDoorGrad;
  ctx.fillRect(doorX, doorY, doorW / 2 - 1, doorH);

  const rightDoorGrad = ctx.createLinearGradient(doorX + doorW / 2, doorY, doorX + doorW, doorY);
  rightDoorGrad.addColorStop(0, '#8C5430');
  rightDoorGrad.addColorStop(1, '#6B3E22');
  ctx.fillStyle = rightDoorGrad;
  ctx.fillRect(doorX + doorW / 2 + 1, doorY, doorW / 2 - 1, doorH);

  // Cross brace & strap hinge details on doors
  ctx.strokeStyle = '#4A2814';
  ctx.lineWidth = 2.8;
  ctx.strokeRect(doorX + 3, doorY + 4, doorW / 2 - 6, doorH - 8);
  ctx.strokeRect(doorX + doorW / 2 + 3, doorY + 4, doorW / 2 - 6, doorH - 8);

  ctx.fillStyle = '#1E293B';
  ctx.fillRect(doorX + 2, doorY + doorH * 0.25, doorW * 0.45, 3.5);
  ctx.fillRect(doorX + 2, doorY + doorH * 0.75, doorW * 0.45, 3.5);

  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.arc(doorX + doorW / 2 - 5, doorY + doorH * 0.52, 2.6, 0, Math.PI * 2);
  ctx.arc(doorX + doorW / 2 + 5, doorY + doorH * 0.52, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Windows with multi-pane frames, sills, and warm night glow
  const drawWindow = (wx: number, wy: number, ww: number, wh: number) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.fillRect(wx - 5, wy - 5, ww + 10, wh + 10);

    ctx.fillStyle = '#3B2011';
    ctx.beginPath();
    ctx.roundRect(wx - 4, wy - 4, ww + 8, wh + 8, 4.5);
    ctx.fill();

    if (isDark) {
      const wg = ctx.createRadialGradient(wx + ww / 2, wy + wh / 2, 4, wx + ww / 2, wy + wh / 2, ww * 1.25);
      wg.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
      wg.addColorStop(0.5, 'rgba(251, 146, 60, 0.25)');
      wg.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(wx + ww / 2, wy + wh / 2, ww * 1.2, wh * 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = isDark ? '#FEF08A' : '#7DD3FC';
    ctx.fillRect(wx, wy, ww, wh);

    ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.75)' : 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(wx + 3, wy + 3, ww * 0.38, wh - 6);

    ctx.strokeStyle = '#5C3A21';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy);
    ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.moveTo(wx, wy + wh / 2);
    ctx.lineTo(wx + ww, wy + wh / 2);
    ctx.stroke();

    // Window sill
    ctx.fillStyle = '#8C5430';
    ctx.beginPath();
    ctx.roundRect(wx - 6, wy + wh + 2, ww + 12, 5.5, 2);
    ctx.fill();
  };

  drawWindow(x0 + 32, wallTopY + 38, 38, 36);
  drawWindow(x0 + 188, wallTopY + 38, 70, 36);

  // 4. Terracotta Javanese pitched clay-tile roof (`genteng`) with interlocking semi-cylindrical courses
  const roofTopY = y0 - 24;
  const roofBotY = wallTopY + 14;
  const roofGrad = ctx.createLinearGradient(0, roofTopY, 0, roofBotY);
  roofGrad.addColorStop(0, '#D97706');
  roofGrad.addColorStop(0.35, '#C2410C');
  roofGrad.addColorStop(0.75, '#9A3412');
  roofGrad.addColorStop(1, '#7C2D12');
  ctx.fillStyle = roofGrad;
  ctx.beginPath();
  ctx.moveTo(x0 + 28, roofTopY);
  ctx.lineTo(x0 + w - 28, roofTopY);
  ctx.lineTo(x0 + w + 14, roofBotY);
  ctx.lineTo(x0 - 14, roofBotY);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#451A03';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Horizontal Javanese terracotta tile rows (`genteng`) with highlight & shadow
  for (let frac = 0.18; frac <= 0.88; frac += 0.18) {
    const ry = roofTopY + (roofBotY - roofTopY) * frac;
    const inset = (1 - frac) * 44;
    ctx.strokeStyle = 'rgba(69, 26, 3, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x0 - 10 + inset, ry);
    ctx.lineTo(x0 + w + 10 - inset, ry);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(253, 230, 138, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x0 - 10 + inset, ry - 1.5);
    ctx.lineTo(x0 + w + 10 - inset, ry - 1.5);
    ctx.stroke();
  }

  // Timber ridge beam crest with golden trim
  ctx.fillStyle = '#5C3A21';
  ctx.beginPath();
  ctx.roundRect(x0 + 24, roofTopY - 7, w - 48, 11, 4.5);
  ctx.fill();
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.roundRect(x0 + 30, roofTopY - 5, w - 60, 3, 1.5);
  ctx.fill();

  // 5. "TERNAK SENO" Wooden Ranch Signboard mounted above the porch
  const signW = 146;
  const signH = 28;
  const signX = x0 + w * 0.5 - signW * 0.5;
  const signY = wallTopY + 2;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
  ctx.beginPath();
  ctx.roundRect(signX + 1, signY + 3, signW, signH, 5.5);
  ctx.fill();

  ctx.fillStyle = '#29180E';
  ctx.beginPath();
  ctx.roundRect(signX, signY, signW, signH, 5.5);
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Brass corner rivets on sign
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.arc(signX + 5, signY + 5, 1.3, 0, Math.PI * 2);
  ctx.arc(signX + signW - 5, signY + 5, 1.3, 0, Math.PI * 2);
  ctx.arc(signX + 5, signY + signH - 5, 1.3, 0, Math.PI * 2);
  ctx.arc(signX + signW - 5, signY + signH - 5, 1.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '800 12.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#FEF3C7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TERNAK SENO', signX + signW / 2, signY + signH / 2 + 0.5);

  // 6. Ranch veranda props: stacked golden hay bales (left) + galvanized milk cans (right)
  const drawHayBale = (hx: number, hy: number) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.fillRect(hx - 1, hy + 15, 30, 4);

    ctx.fillStyle = '#CA8A04';
    ctx.beginPath();
    ctx.roundRect(hx, hy, 30, 18, 3.5);
    ctx.fill();
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.roundRect(hx + 2, hy + 2, 26, 10, 2);
    ctx.fill();

    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(hx + 9, hy);
    ctx.lineTo(hx + 9, hy + 18);
    ctx.moveTo(hx + 21, hy);
    ctx.lineTo(hx + 21, hy + 18);
    ctx.stroke();
  };
  drawHayBale(x0 + 20, y0 + h - 18);
  drawHayBale(x0 + 47, y0 + h - 16);
  drawHayBale(x0 + 33, y0 + h - 33); // stacked top

  const drawMilkCan = (mx: number, my: number) => {
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.roundRect(mx, my + 4, 14, 20, 3.5);
    ctx.fill();
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(mx + 2, my + 6, 4, 16);
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(mx + 2.5, my, 9, 5, 2);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(mx + 1, my + 10, 12, 3);
  };
  drawMilkCan(x0 + w - 44, y0 + h - 23);
  drawMilkCan(x0 + w - 27, y0 + h - 21);

  // Hanging porch lantern with glowing amber illumination during evening/night
  const lx = doorX - 16;
  const ly = doorY + 8;
  if (isDark) {
    const lg = ctx.createRadialGradient(lx, ly + 5, 3, lx, ly + 5, 42);
    lg.addColorStop(0, 'rgba(254, 240, 138, 0.82)');
    lg.addColorStop(0.45, 'rgba(251, 146, 60, 0.35)');
    lg.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly + 5, 42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(lx - 4.5, ly - 2, 9, 3.5);
  ctx.fillStyle = isDark ? '#FEF08A' : '#FCD34D';
  ctx.beginPath();
  ctx.roundRect(lx - 4, ly + 1.5, 8, 10, 2.5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.fillRect(lx - 2, ly + 3, 2.5, 6);

  ctx.restore();
}


export interface PakSenoDrawParams {
  x: number;
  y: number;
  facingDir?: FacingDir;
  isMoving?: boolean;
  walkCycle?: number;
  elapsedTime: number;
  showLabel?: boolean;
}

export interface SenoRuntimeState {
  x: number;
  y: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  patrolIdx: number;
  pauseTimer: number;
  path: Waypoint[];
  blockedTimer: number;
  repathCooldown: number;
}

interface SenoPatrolWaypoint {
  x: number;
  y: number;
  face: FacingDir;
  pauseSec: number;
}

// 4-directional ranch patrol around Ternak Seno house veranda and all 3 kandang pens (AREA_3A_WEST)
const SENO_RANCH_WAYPOINTS: SenoPatrolWaypoint[] = [
  { x: 34.5, y: 35.85, face: 'DOWN', pauseSec: 2.6 },
  { x: 30.8, y: 35.85, face: 'LEFT', pauseSec: 1.4 },
  { x: 30.8, y: 32.0, face: 'LEFT', pauseSec: 2.8 },
  { x: 30.8, y: 36.0, face: 'LEFT', pauseSec: 2.4 },
  { x: 30.8, y: 40.5, face: 'LEFT', pauseSec: 2.8 },
  { x: 35.5, y: 40.5, face: 'RIGHT', pauseSec: 2.2 },
  { x: 35.5, y: 35.85, face: 'UP', pauseSec: 1.5 },
];

export function createInitialSenoRuntime(): SenoRuntimeState {
  return {
    x: TERNAK_SENO_LAYOUT.senoPos.x,
    y: TERNAK_SENO_LAYOUT.senoPos.y,
    facingDir: 'DOWN',
    isMoving: false,
    walkCycle: 0,
    patrolIdx: 0,
    pauseTimer: 2.2,
    path: [],
    blockedTimer: 0,
    repathCooldown: 0,
  };
}

export function stepSenoRuntime(
  runtime: SenoRuntimeState,
  dt: number,
  worldObjects: WorldObject[],
  colliders: DynamicCollider[],
  freezeForTalk = false
): void {
  const safeDt = Math.min(0.08, Math.max(0, dt));
  if (freezeForTalk) {
    runtime.isMoving = false;
    return;
  }

  if (runtime.pauseTimer > 0) {
    runtime.pauseTimer = Math.max(0, runtime.pauseTimer - safeDt);
    runtime.isMoving = false;
    if (runtime.pauseTimer <= 0) {
      runtime.patrolIdx = (runtime.patrolIdx + 1) % SENO_RANCH_WAYPOINTS.length;
      runtime.path = [];
    }
    return;
  }

  const targetWp = SENO_RANCH_WAYPOINTS[runtime.patrolIdx];
  const arrived = stepNpcTowardTarget(
    'AREA_3A_WEST',
    'npc_pak_seno',
    runtime,
    { x: targetWp.x, y: targetWp.y },
    1.65,
    safeDt,
    worldObjects,
    colliders,
    {
      arriveDist: 0.14,
      radius: 0.26,
      walkCycleFactor: 4.2,
    }
  );

  if (arrived) {
    runtime.facingDir = targetWp.face;
    runtime.isMoving = false;
    runtime.path = [];
    runtime.blockedTimer = 0;
    runtime.pauseTimer = targetWp.pauseSec;
  }
}

interface SenoFrontBackRig {
  torsoHead: HTMLCanvasElement;
  leftArm: HTMLCanvasElement;
  rightArm: HTMLCanvasElement;
  leftUpperLeg: HTMLCanvasElement;
  leftFoot: HTMLCanvasElement;
  rightUpperLeg: HTMLCanvasElement;
  rightFoot: HTMLCanvasElement;
  width: number;
  height: number;
  leftShoulderX: number;
  rightShoulderX: number;
  shoulderY: number;
  leftHipX: number;
  rightHipX: number;
  hipY: number;
  ankleY: number;
  eyeCenterY: number;
  leftEyeX: number;
  rightEyeX: number;
}

interface SenoSideRig {
  torsoHead: HTMLCanvasElement;
  frontArm: HTMLCanvasElement;
  frontLeg: HTMLCanvasElement;
  backLeg: HTMLCanvasElement;
  width: number;
  height: number;
  isRight: boolean;
  frontShoulderX: number;
  frontShoulderY: number;
  hipX: number;
  hipY: number;
  eyeX: number;
  eyeY: number;
}

interface SenoRigBundle {
  down: SenoFrontBackRig;
  up: SenoFrontBackRig | null;
  left: SenoSideRig | null;
  right: SenoSideRig | null;
}

let cachedSenoRigs: SenoRigBundle | null = null;
let senoLoadingPromise: Promise<SenoRigBundle | null> | null = null;

function makePartCanvas(w: number, h: number, data: Uint8ClampedArray): HTMLCanvasElement {
  const safeW = Math.max(1, Math.floor(w));
  const safeH = Math.max(1, Math.floor(h));
  const c = document.createElement('canvas');
  c.width = safeW;
  c.height = safeH;
  const ctx = c.getContext('2d');
  if (ctx && data.length === safeW * safeH * 4) {
    ctx.putImageData(new ImageData(new Uint8ClampedArray(data), safeW, safeH), 0, 0);
  }
  return c;
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function flipCanvasHorizontally(srcCanvas: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = srcCanvas.width;
  out.height = srcCanvas.height;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.translate(out.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(srcCanvas, 0, 0);
  }
  return out;
}

function cropCanvasByAlpha(srcCanvas: HTMLCanvasElement): HTMLCanvasElement {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  const ctx = srcCanvas.getContext('2d');
  if (!ctx || w < 2 || h < 2) return srcCanvas;
  const d = ctx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 12) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return srcCanvas;
  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  const oCtx = out.getContext('2d');
  if (oCtx) {
    oCtx.imageSmoothingEnabled = false;
    oCtx.drawImage(srcCanvas, minX, minY, cw, ch, 0, 0, cw, ch);
  }
  return out;
}

function extractTightCroppedCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const temp = document.createElement('canvas');
  temp.width = srcW;
  temp.height = srcH;
  const tCtx = temp.getContext('2d');
  if (!tCtx) return temp;
  tCtx.drawImage(img, 0, 0);
  const cropped = cropCanvasByAlpha(temp);
  temp.width = 0;
  temp.height = 0;
  return cropped;
}

function extractTurnaroundPoses(img: HTMLImageElement): HTMLCanvasElement[] {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const temp = document.createElement('canvas');
  temp.width = w;
  temp.height = h;
  const tCtx = temp.getContext('2d');
  if (!tCtx) return [];

  tCtx.drawImage(img, 0, 0);
  const d = tCtx.getImageData(0, 0, w, h).data;
  const bodyRuns: Array<[number, number]> = [];
  let runStart: number | null = null;
  for (let x = 0; x < w; x++) {
    let any = false;
    for (let y = 0; y < h; y++) {
      if (d[(y * w + x) * 4 + 3] > 16) {
        any = true;
        break;
      }
    }
    if (any && runStart === null) {
      runStart = x;
    } else if (!any && runStart !== null) {
      if (x - 1 - runStart >= 12) bodyRuns.push([runStart, x - 1]);
      runStart = null;
    }
  }
  if (runStart !== null && w - 1 - runStart >= 12) {
    bodyRuns.push([runStart, w - 1]);
  }

  const slices =
    bodyRuns.length >= 3
      ? [...bodyRuns]
          .sort((a, b) => b[1] - b[0] - (a[1] - a[0]))
          .slice(0, 3)
          .sort((a, b) => a[0] - b[0])
      : [
          [0, Math.round(w * 0.30)],
          [Math.round(w * 0.31), Math.round(w * 0.59)],
          [Math.round(w * 0.60), w - 1],
        ];

  const poses: HTMLCanvasElement[] = [];
  for (const [x1, x2] of slices) {
    const sw = Math.max(1, x2 - x1 + 1);
    const sub = document.createElement('canvas');
    sub.width = sw;
    sub.height = h;
    const sCtx = sub.getContext('2d');
    if (sCtx) {
      sCtx.imageSmoothingEnabled = false;
      sCtx.drawImage(temp, x1, 0, sw, h, 0, 0, sw, h);
    }
    poses.push(cropCanvasByAlpha(sub));
    sub.width = 0;
    sub.height = 0;
  }

  temp.width = 0;
  temp.height = 0;
  return poses;
}

function buildSenoFrontBackRig(full: HTMLCanvasElement, isBack: boolean): SenoFrontBackRig {
  const w = full.width;
  const h = full.height;
  const ctx = full.getContext('2d');
  if (!ctx || w < 16 || h < 32) {
    const empty = makePartCanvas(w, h, new Uint8ClampedArray(Math.max(1, w) * Math.max(1, h) * 4));
    return {
      torsoHead: full,
      leftArm: empty,
      rightArm: empty,
      leftUpperLeg: empty,
      leftFoot: empty,
      rightUpperLeg: empty,
      rightFoot: empty,
      width: w,
      height: h,
      leftShoulderX: 0.16,
      rightShoulderX: 0.84,
      shoulderY: 0.25,
      leftHipX: 0.33,
      rightHipX: 0.67,
      hipY: 0.50,
      ankleY: 0.85,
      eyeCenterY: 0.135,
      leftEyeX: 0.41,
      rightEyeX: 0.59,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const isOpaque = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 28;

  // 1. Crotch gap between 3/4 dark trousers (~0.60..0.67 * h)
  let crotchY = Math.round(h * 0.635);
  let crotchX = Math.round(w * 0.5);
  const cxStart = Math.round(w * 0.43);
  const cxEnd = Math.round(w * 0.57);
  for (let y = Math.round(h * 0.54); y <= Math.round(h * 0.72); y++) {
    let gapRun = 0;
    let gapMid = crotchX;
    for (let x = cxStart; x <= cxEnd; x++) {
      if (!isOpaque(x, y)) {
        gapRun++;
        gapMid = x - Math.floor(gapRun / 2);
      } else {
        if (gapRun >= 3) break;
        gapRun = 0;
      }
    }
    if (gapRun >= 3) {
      crotchY = y;
      crotchX = gapMid;
      break;
    }
  }

  // 2. Waist/belt transition (khaki shirt -> brown leather belt -> black trousers)
  let waistY = Math.round(h * (isBack ? 0.475 : 0.495));
  for (let y = Math.round(h * 0.40); y < crotchY; y++) {
    let darkPx = 0;
    let totPx = 0;
    for (let x = Math.round(w * 0.34); x <= Math.round(w * 0.66); x++) {
      const p = (y * w + x) * 4;
      if (src[p + 3] > 100) {
        totPx++;
        const r = src[p];
        const g = src[p + 1];
        const b = src[p + 2];
        if (r < 58 && g < 58 && b < 58) darkPx++;
      }
    }
    if (totPx > 10 && darkPx > totPx * 0.58) {
      waistY = y;
      break;
    }
  }

  // 3. Arm separation columns via transparent gaps between arms and torso
  const findArmGapOuterX = (y: number, side: 'LEFT' | 'RIGHT'): number | null => {
    const step = side === 'LEFT' ? -1 : 1;
    let inTorso = false;
    let gapStart: number | null = null;
    for (let x = crotchX; x >= 0 && x < w; x += step) {
      const op = isOpaque(x, y);
      if (op) {
        if (gapStart !== null) {
          return Math.round((gapStart + x) / 2);
        }
        inTorso = true;
      } else if (inTorso && gapStart === null) {
        gapStart = x;
      }
    }
    return null;
  };

  const shoulderY = Math.round(h * 0.25);
  const leftSplitX = new Int32Array(h).fill(-1);
  const rightSplitX = new Int32Array(h).fill(w);
  let prevLeftGap = Math.round(w * 0.19);
  let prevRightGap = Math.round(w * 0.81);
  const initL = findArmGapOuterX(Math.round(h * 0.48), 'LEFT');
  if (initL !== null) prevLeftGap = initL;
  const initR = findArmGapOuterX(Math.round(h * 0.48), 'RIGHT');
  if (initR !== null) prevRightGap = initR;

  for (let y = shoulderY; y <= Math.round(h * 0.68); y++) {
    const lGap = findArmGapOuterX(y, 'LEFT');
    if (lGap !== null && lGap < Math.round(w * 0.28) && lGap > Math.round(w * 0.04)) {
      prevLeftGap = lGap;
    }
    leftSplitX[y] = prevLeftGap;

    const rGap = findArmGapOuterX(y, 'RIGHT');
    if (rGap !== null && rGap > Math.round(w * 0.72) && rGap < Math.round(w * 0.96)) {
      prevRightGap = rGap;
    }
    rightSplitX[y] = prevRightGap;
  }

  // 4. Barefoot lower-calf ankle transition (~0.84..0.86 * h where black 3/4 trousers end)
  let ankleY = Math.round(h * 0.85);
  for (let y = Math.round(h * 0.78); y <= Math.round(h * 0.92); y++) {
    let skinPx = 0;
    for (let x = Math.round(w * 0.14); x <= Math.round(w * 0.86); x++) {
      if (isOpaque(x, y)) {
        const p = (y * w + x) * 4;
        if (src[p] > src[p + 2] + 35 && src[p] > 155) {
          skinPx++;
        }
      }
    }
    if (skinPx >= Math.max(5, Math.round(w * 0.07))) {
      ankleY = y;
      break;
    }
  }

  const torsoData = new Uint8ClampedArray(w * h * 4);
  const leftArmData = new Uint8ClampedArray(w * h * 4);
  const rightArmData = new Uint8ClampedArray(w * h * 4);
  const leftUpperLegData = new Uint8ClampedArray(w * h * 4);
  const leftFootData = new Uint8ClampedArray(w * h * 4);
  const rightUpperLegData = new Uint8ClampedArray(w * h * 4);
  const rightFootData = new Uint8ClampedArray(w * h * 4);

  const legTopY = waistY + 1;
  const torsoBottomY = waistY + Math.round(h * 0.015);
  const armMaxY = Math.round(h * 0.68);

  for (let y = 0; y < h; y++) {
    const lSplit = leftSplitX[y];
    const rSplit = rightSplitX[y];
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const a = src[p + 3];
      if (a === 0) continue;

      const copyTo = (dst: Uint8ClampedArray) => {
        dst[p] = src[p];
        dst[p + 1] = src[p + 1];
        dst[p + 2] = src[p + 2];
        dst[p + 3] = a;
      };

      const isLeftArm = y >= shoulderY && y <= armMaxY && lSplit >= 0 && x <= lSplit;
      const isRightArm = y >= shoulderY && y <= armMaxY && rSplit < w && x >= rSplit;

      if (isLeftArm) {
        copyTo(leftArmData);
      } else if (isRightArm) {
        copyTo(rightArmData);
      } else if (y < legTopY) {
        copyTo(torsoData);
      } else {
        if (y <= torsoBottomY) {
          copyTo(torsoData);
        }
        if (x < crotchX) {
          if (y <= ankleY + 2) copyTo(leftUpperLegData);
          if (y >= ankleY - 1) copyTo(leftFootData);
        } else {
          if (y <= ankleY + 2) copyTo(rightUpperLegData);
          if (y >= ankleY - 1) copyTo(rightFootData);
        }
      }
    }
  }

  const measureRowCenter = (limbData: Uint8ClampedArray, rowY: number, fallbackX: number) => {
    let minX = w;
    let maxX = -1;
    for (let y = Math.max(0, rowY - 3); y <= Math.min(h - 1, rowY + 3); y++) {
      for (let x = 0; x < w; x++) {
        if (limbData[(y * w + x) * 4 + 3] > 50) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
        }
      }
    }
    if (maxX < minX) return { x: fallbackX, r: Math.max(3, Math.round(w * 0.06)) };
    return { x: (minX + maxX) * 0.5, r: Math.max(3, (maxX - minX) * 0.5 + 0.8) };
  };

  const leftShoulderCenter = measureRowCenter(leftArmData, shoulderY + 6, Math.round(w * 0.16));
  const rightShoulderCenter = measureRowCenter(rightArmData, shoulderY + 6, Math.round(w * 0.84));
  const hipPivotY = waistY + Math.round(h * 0.025);
  const leftHipCenter = measureRowCenter(leftUpperLegData, hipPivotY + 4, Math.round(crotchX - w * 0.18));
  const rightHipCenter = measureRowCenter(rightUpperLegData, hipPivotY + 4, Math.round(crotchX + w * 0.18));

  const leftArmCanvas = makePartCanvas(w, h, leftArmData);
  const rightArmCanvas = makePartCanvas(w, h, rightArmData);
  for (const [armCanvas, cx, r] of [
    [leftArmCanvas, leftShoulderCenter.x, leftShoulderCenter.r],
    [rightArmCanvas, rightShoulderCenter.x, rightShoulderCenter.r],
  ] as const) {
    const aCtx = armCanvas.getContext('2d');
    if (aCtx) {
      aCtx.save();
      aCtx.globalCompositeOperation = 'destination-over';
      aCtx.fillStyle = '#B6A17C';
      aCtx.beginPath();
      aCtx.ellipse(cx, shoulderY + h * 0.015, r * 0.9, h * 0.022, 0, 0, Math.PI * 2);
      aCtx.fill();
      aCtx.restore();
    }
  }

  const torsoCanvas = makePartCanvas(w, h, torsoData);
  const tCtx = torsoCanvas.getContext('2d');
  if (tCtx) {
    tCtx.save();
    tCtx.globalCompositeOperation = 'destination-over';
    tCtx.fillStyle = '#232320';
    tCtx.beginPath();
    tCtx.ellipse(
      crotchX,
      hipPivotY + h * 0.014,
      w * 0.28,
      Math.max(3, crotchY - waistY + h * 0.012),
      0,
      0,
      Math.PI * 2
    );
    tCtx.fill();
    tCtx.fillStyle = '#B6A17C';
    tCtx.beginPath();
    tCtx.ellipse(leftShoulderCenter.x + w * 0.04, shoulderY + h * 0.018, w * 0.09, h * 0.022, 0, 0, Math.PI * 2);
    tCtx.ellipse(rightShoulderCenter.x - w * 0.04, shoulderY + h * 0.018, w * 0.09, h * 0.022, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.restore();
  }

  return {
    torsoHead: torsoCanvas,
    leftArm: leftArmCanvas,
    rightArm: rightArmCanvas,
    leftUpperLeg: makePartCanvas(w, h, leftUpperLegData),
    leftFoot: makePartCanvas(w, h, leftFootData),
    rightUpperLeg: makePartCanvas(w, h, rightUpperLegData),
    rightFoot: makePartCanvas(w, h, rightFootData),
    width: w,
    height: h,
    leftShoulderX: leftShoulderCenter.x / w,
    rightShoulderX: rightShoulderCenter.x / w,
    shoulderY: shoulderY / h,
    leftHipX: leftHipCenter.x / w,
    rightHipX: rightHipCenter.x / w,
    hipY: hipPivotY / h,
    ankleY: ankleY / h,
    eyeCenterY: isBack ? 0.135 : 0.135,
    leftEyeX: 0.41,
    rightEyeX: 0.59,
  };
}

function buildSenoSideRig(pose: HTMLCanvasElement, isRight: boolean): SenoSideRig {
  const w = pose.width;
  const h = pose.height;
  const ctx = pose.getContext('2d');
  if (!ctx || w < 16 || h < 32) {
    const empty = makePartCanvas(w, h, new Uint8ClampedArray(Math.max(1, w) * Math.max(1, h) * 4));
    return {
      torsoHead: pose,
      frontArm: empty,
      frontLeg: empty,
      backLeg: empty,
      width: w,
      height: h,
      isRight,
      frontShoulderX: 0.54,
      frontShoulderY: 0.27,
      hipX: 0.50,
      hipY: 0.50,
      eyeX: isRight ? 0.67 : 0.33,
      eyeY: 0.13,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const torsoData = new Uint8ClampedArray(w * h * 4);
  const frontArmData = new Uint8ClampedArray(w * h * 4);
  const legData = new Uint8ClampedArray(w * h * 4);
  const backLegData = new Uint8ClampedArray(w * h * 4);

  // Side profile proportions measured from pak_seno_3_04a9278e.png:
  // Sleeve ~ 0.23..0.44, exposed forearm/hand ~ 0.44..0.64 centered around u ~ 0.46..0.72 (from front side)
  const shoulderV = 0.23;
  const sleeveEndV = 0.445;
  const waistV = 0.505;
  const armEndV = 0.64;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const a = src[p + 3];
      if (a === 0) continue;

      // Normalized coordinate measured from front-facing side (0 = nose side, 1 = back side)
      const u = isRight ? 1 - x / w : x / w;
      const r = src[p];
      const b = src[p + 2];

      const copyTo = (dst: Uint8ClampedArray, dim = 1) => {
        dst[p] = Math.round(src[p] * dim);
        dst[p + 1] = Math.round(src[p + 1] * dim);
        dst[p + 2] = Math.round(src[p + 2] * dim);
        dst[p + 3] = a;
      };

      let isFrontArm = false;
      if (v >= shoulderV && v < sleeveEndV) {
        isFrontArm = u >= 0.42 && u <= 0.72;
      } else if (v >= sleeveEndV && v <= armEndV) {
        const isSkin = r > b + 28 && r > 140;
        if (isSkin && u >= 0.36 && u <= 0.72) {
          isFrontArm = true;
        }
      }

      if (isFrontArm) {
        copyTo(frontArmData);
      } else if (v < waistV) {
        copyTo(torsoData);
      } else {
        if (v <= waistV + 0.015) {
          copyTo(torsoData);
        }
        copyTo(legData);
        copyTo(backLegData, 0.78);
      }
    }
  }

  const uToX = (u: number) => (isRight ? (1 - u) * w : u * w);

  const torsoCanvas = makePartCanvas(w, h, torsoData);
  const tCtx = torsoCanvas.getContext('2d');
  if (tCtx) {
    tCtx.save();
    tCtx.globalCompositeOperation = 'destination-over';
    tCtx.fillStyle = '#B8A27D';
    tCtx.beginPath();
    tCtx.ellipse(uToX(0.55), h * 0.35, w * 0.16, h * 0.088, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.fillStyle = '#232320';
    tCtx.beginPath();
    tCtx.ellipse(uToX(0.52), h * 0.515, w * 0.18, h * 0.032, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.restore();
  }

  const frontArmCanvas = makePartCanvas(w, h, frontArmData);
  const faCtx = frontArmCanvas.getContext('2d');
  if (faCtx) {
    faCtx.save();
    faCtx.globalCompositeOperation = 'destination-over';
    faCtx.fillStyle = '#B8A27D';
    faCtx.beginPath();
    faCtx.ellipse(uToX(0.56), h * 0.27, w * 0.10, h * 0.028, 0, 0, Math.PI * 2);
    faCtx.fill();
    faCtx.restore();
  }

  const frontLegCanvas = makePartCanvas(w, h, legData);
  const backLegCanvas = makePartCanvas(w, h, backLegData);
  for (const legC of [frontLegCanvas, backLegCanvas]) {
    const lCtx = legC.getContext('2d');
    if (lCtx) {
      lCtx.save();
      lCtx.globalCompositeOperation = 'destination-over';
      lCtx.fillStyle = '#232320';
      lCtx.beginPath();
      lCtx.ellipse(uToX(0.52), h * 0.51, w * 0.14, h * 0.025, 0, 0, Math.PI * 2);
      lCtx.fill();
      lCtx.restore();
    }
  }

  return {
    torsoHead: torsoCanvas,
    frontArm: frontArmCanvas,
    frontLeg: frontLegCanvas,
    backLeg: backLegCanvas,
    width: w,
    height: h,
    isRight,
    frontShoulderX: isRight ? 1 - 0.56 : 0.56,
    frontShoulderY: 0.27,
    hipX: isRight ? 1 - 0.52 : 0.52,
    hipY: 0.51,
    eyeX: isRight ? 1 - 0.31 : 0.31,
    eyeY: 0.13,
  };
}

export function preloadPakSenoAssets(): Promise<SenoRigBundle | null> {
  if (cachedSenoRigs) return Promise.resolve(cachedSenoRigs);
  if (senoLoadingPromise) return senoLoadingPromise;

  senoLoadingPromise = Promise.all([loadImage(PAK_SENO_SPRITE_URL), loadImage(PAK_SENO_SHEET_URL)])
    .then(([frontImg, sheetImg]) => {
      if (!frontImg) return null;
      const frontClean = extractTightCroppedCanvas(frontImg);
      const downRig = buildSenoFrontBackRig(frontClean, false);

      let leftRig: SenoSideRig | null = null;
      let upRig: SenoFrontBackRig | null = null;
      let rightRig: SenoSideRig | null = null;

      if (sheetImg) {
        // pak_seno_3_04a9278e.png poses left->right:
        // [0] Left-facing profile, [1] Left-facing profile (horizontally mirrored to Right), [2] Back view
        const poses = extractTurnaroundPoses(sheetImg);
        if (poses[0]) leftRig = buildSenoSideRig(poses[0], false);
        const rightSource = poses[1] ?? poses[0];
        if (rightSource) rightRig = buildSenoSideRig(flipCanvasHorizontally(rightSource), true);
        if (poses[2]) upRig = buildSenoFrontBackRig(poses[2], true);
      }

      const bundle: SenoRigBundle = {
        down: downRig,
        up: upRig,
        left: leftRig,
        right: rightRig,
      };
      cachedSenoRigs = bundle;
      return bundle;
    })
    .catch(() => null);

  return senoLoadingPromise;
}

function drawRigPart(
  ctx: CanvasRenderingContext2D,
  part: HTMLCanvasElement,
  drawW: number,
  drawH: number,
  pivotNormX: number,
  pivotNormY: number,
  rot: number,
  offsetX = 0,
  offsetY = 0,
  scaleX = 1,
  scaleY = 1
) {
  const px = -drawW * 0.5 + pivotNormX * drawW;
  const py = -drawH + pivotNormY * drawH;
  ctx.save();
  ctx.translate(px + offsetX, py + offsetY);
  if (rot !== 0) ctx.rotate(rot);
  if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
  ctx.drawImage(part, -pivotNormX * drawW, -pivotNormY * drawH, drawW, drawH);
  ctx.restore();
}

function drawFrontBackSeno(
  ctx: CanvasRenderingContext2D,
  rig: SenoFrontBackRig,
  isUp: boolean,
  params: PakSenoDrawParams,
  phase: number,
  idleBreath: number,
  isBlinking: boolean
) {
  const drawH = PAK_SENO_TARGET_HEIGHT;
  const drawW = drawH * (rig.width / Math.max(1, rig.height));

  let leftLift = 0;
  let rightLift = 0;
  let leftFwd = 0;
  let rightFwd = 0;
  let leftArmFwd = 0;
  let rightArmFwd = 0;
  let weightShiftX = 0;
  let bodyDropY = 0;
  let torsoSway = idleBreath * 0.005;

  if (params.isMoving) {
    const c = Math.cos(phase);
    const s = Math.sin(phase);
    leftLift = Math.pow(Math.max(0, c), 0.75);
    rightLift = Math.pow(Math.max(0, -c), 0.75);
    leftFwd = s;
    rightFwd = -s;
    leftArmFwd = -s;
    rightArmFwd = s;
    weightShiftX = c * 1.05;
    bodyDropY = (1 - Math.abs(c)) * 1.2;
    torsoSway = s * 0.02;
  }

  const leftArmInFront = isUp ? leftArmFwd < 0 : leftArmFwd >= 0;
  const rightArmInFront = isUp ? rightArmFwd < 0 : rightArmFwd >= 0;

  const getArmTransform = (fwd: number, sideSign: number) => {
    if (!params.isMoving) {
      return {
        rot: sideSign * idleBreath * 0.012,
        offsetX: 0,
        offsetY: -idleBreath * 0.35,
        scaleX: 1,
        scaleY: 1,
      };
    }
    const f = Math.max(0, fwd);
    const b = Math.max(0, -fwd);
    return {
      rot: -sideSign * (f * 0.085 - b * 0.115),
      offsetX: -sideSign * (f * 0.4 + b * 0.7),
      offsetY: -f * 0.45,
      scaleX: 1 + f * 0.02 - b * 0.025,
      scaleY: 1 - f * 0.08 - b * 0.1,
    };
  };

  const lArmTx = getArmTransform(leftArmFwd, -1);
  const rArmTx = getArmTransform(rightArmFwd, 1);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(weightShiftX, bodyDropY);

  const hipAnchorY = -drawH * (1 - rig.hipY);
  const legLenPx = (rig.ankleY - rig.hipY) * drawH;

  ctx.save();
  ctx.translate(0, hipAnchorY);
  ctx.rotate(torsoSway);
  ctx.translate(0, -hipAnchorY);
  if (!leftArmInFront) {
    drawRigPart(
      ctx,
      rig.leftArm,
      drawW,
      drawH,
      rig.leftShoulderX,
      rig.shoulderY,
      lArmTx.rot,
      lArmTx.offsetX,
      lArmTx.offsetY,
      lArmTx.scaleX,
      lArmTx.scaleY
    );
  }
  if (!rightArmInFront) {
    drawRigPart(
      ctx,
      rig.rightArm,
      drawW,
      drawH,
      rig.rightShoulderX,
      rig.shoulderY,
      rArmTx.rot,
      rArmTx.offsetX,
      rArmTx.offsetY,
      rArmTx.scaleX,
      rArmTx.scaleY
    );
  }
  ctx.restore();

  const drawLeg = (
    upperPart: HTMLCanvasElement,
    footPart: HTMLCanvasElement,
    hipX: number,
    lift: number,
    fwd: number,
    sideSign: number
  ) => {
    const legCompress = 1 - lift * 0.13;
    const hipStepRot = sideSign * lift * 0.025;
    const pushDownY = Math.max(0, -fwd) * (1 - lift) * 0.5;
    const exactAnkleDeltaY = legLenPx * (legCompress - 1) + pushDownY;
    const exactAnkleShiftX = -Math.sin(hipStepRot) * legLenPx * legCompress;
    const footScale = 1 + fwd * 0.025;

    drawRigPart(ctx, upperPart, drawW, drawH, hipX, rig.hipY, hipStepRot, 0, pushDownY * 0.35, 1, legCompress);
    drawRigPart(
      ctx,
      footPart,
      drawW,
      drawH,
      hipX,
      rig.ankleY,
      hipStepRot * 0.4,
      exactAnkleShiftX,
      exactAnkleDeltaY,
      footScale,
      1
    );
  };

  const drawLeftFirst = isUp ? leftLift >= rightLift : leftLift <= rightLift;
  if (drawLeftFirst) {
    drawLeg(rig.leftUpperLeg, rig.leftFoot, rig.leftHipX, leftLift, leftFwd, -1);
    drawLeg(rig.rightUpperLeg, rig.rightFoot, rig.rightHipX, rightLift, rightFwd, 1);
  } else {
    drawLeg(rig.rightUpperLeg, rig.rightFoot, rig.rightHipX, rightLift, rightFwd, 1);
    drawLeg(rig.leftUpperLeg, rig.leftFoot, rig.leftHipX, leftLift, leftFwd, -1);
  }

  ctx.save();
  ctx.translate(0, hipAnchorY);
  ctx.rotate(torsoSway);
  ctx.translate(0, -hipAnchorY);

  const idleTorsoY = !params.isMoving ? -idleBreath * 0.35 : 0;
  drawRigPart(ctx, rig.torsoHead, drawW, drawH, 0.5, rig.hipY, 0, 0, idleTorsoY, 1, 1);

  if (!isUp && isBlinking) {
    const eyeY = -drawH + rig.eyeCenterY * drawH + idleTorsoY;
    const lx = -drawW * 0.5 + rig.leftEyeX * drawW;
    const rx = -drawW * 0.5 + rig.rightEyeX * drawW;
    ctx.save();
    ctx.fillStyle = '#D49E7C';
    ctx.beginPath();
    ctx.ellipse(lx, eyeY, 2.2, 1.4, 0, 0, Math.PI * 2);
    ctx.ellipse(rx, eyeY, 2.2, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3B2314';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(lx - 1.8, eyeY + 0.1);
    ctx.quadraticCurveTo(lx, eyeY + 0.95, lx + 1.8, eyeY + 0.1);
    ctx.moveTo(rx - 1.8, eyeY + 0.1);
    ctx.quadraticCurveTo(rx, eyeY + 0.95, rx + 1.8, eyeY + 0.1);
    ctx.stroke();
    ctx.restore();
  }

  if (leftArmInFront) {
    drawRigPart(
      ctx,
      rig.leftArm,
      drawW,
      drawH,
      rig.leftShoulderX,
      rig.shoulderY,
      lArmTx.rot,
      lArmTx.offsetX,
      lArmTx.offsetY,
      lArmTx.scaleX,
      lArmTx.scaleY
    );
  }
  if (rightArmInFront) {
    drawRigPart(
      ctx,
      rig.rightArm,
      drawW,
      drawH,
      rig.rightShoulderX,
      rig.shoulderY,
      rArmTx.rot,
      rArmTx.offsetX,
      rArmTx.offsetY,
      rArmTx.scaleX,
      rArmTx.scaleY
    );
  }

  ctx.restore();
  ctx.restore();
}

function drawSideSpriteSeno(
  ctx: CanvasRenderingContext2D,
  rig: SenoSideRig,
  params: PakSenoDrawParams,
  phase: number,
  idleBreath: number,
  isBlinking: boolean
) {
  const drawH = PAK_SENO_TARGET_HEIGHT;
  const drawW = drawH * (rig.width / Math.max(1, rig.height));
  const dirSign = rig.isRight ? -1 : 1;

  let frontLegRel = 0;
  let backLegRel = 0;
  let frontArmRel = 0;
  let torsoLean = idleBreath * 0.008;
  let bodyBobY = -idleBreath * 0.35;

  if (params.isMoving) {
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    frontLegRel = s * 0.25;
    backLegRel = -s * 0.25;
    frontArmRel = -s * 0.24;
    torsoLean = 0.03 + Math.abs(s) * 0.018;
    bodyBobY = -Math.abs(c) * 1.1;
  }

  const legLenPx = (1 - rig.hipY) * drawH;
  const lowestDrop = Math.max(Math.cos(frontLegRel), Math.cos(backLegRel)) * legLenPx;
  const groundFixY = legLenPx - lowestDrop;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(0, groundFixY + bodyBobY);

  if (params.isMoving) {
    const frontInFront = Math.sin(phase) >= -0.2;
    if (frontInFront) {
      drawRigPart(ctx, rig.backLeg, drawW, drawH, rig.hipX, rig.hipY, dirSign * backLegRel);
      drawRigPart(ctx, rig.frontLeg, drawW, drawH, rig.hipX, rig.hipY, dirSign * frontLegRel);
    } else {
      drawRigPart(ctx, rig.frontLeg, drawW, drawH, rig.hipX, rig.hipY, dirSign * frontLegRel);
      drawRigPart(ctx, rig.backLeg, drawW, drawH, rig.hipX, rig.hipY, dirSign * backLegRel);
    }
  } else {
    drawRigPart(ctx, rig.frontLeg, drawW, drawH, rig.hipX, rig.hipY, 0);
  }

  ctx.save();
  const hipAnchorY = -drawH * (1 - rig.hipY);
  ctx.translate(0, hipAnchorY);
  ctx.rotate(dirSign * torsoLean);
  ctx.translate(0, -hipAnchorY);

  drawRigPart(ctx, rig.torsoHead, drawW, drawH, rig.hipX, rig.hipY, 0);

  if (isBlinking) {
    const ex = -drawW * 0.5 + rig.eyeX * drawW;
    const ey = -drawH + rig.eyeY * drawH;
    ctx.save();
    ctx.fillStyle = '#D49E7C';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 1.9, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3B2314';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(ex - 1.6, ey + 0.1);
    ctx.quadraticCurveTo(ex, ey + 0.85, ex + 1.6, ey + 0.1);
    ctx.stroke();
    ctx.restore();
  }

  drawRigPart(
    ctx,
    rig.frontArm,
    drawW,
    drawH,
    rig.frontShoulderX,
    rig.frontShoulderY,
    dirSign * frontArmRel,
    0,
    0,
    1,
    1
  );

  ctx.restore();
  ctx.restore();
}

export function drawPakSenoAtPos(ctx: CanvasRenderingContext2D, params: PakSenoDrawParams): void {
  if (!cachedSenoRigs && !senoLoadingPromise) {
    void preloadPakSenoAssets();
  }

  const px = params.x * TILE_SIZE;
  const py = params.y * TILE_SIZE;
  const drawH = PAK_SENO_TARGET_HEIGHT;
  const facing = params.facingDir ?? 'DOWN';

  const phase = params.isMoving ? (params.walkCycle ?? params.elapsedTime * 5) * 1.8375 : 0;
  const stride = params.isMoving ? Math.sin(phase) : 0;
  const idleBreath = !params.isMoving ? Math.sin(params.elapsedTime * 2.1) : 0;
  const blinkMod = (params.elapsedTime + 1.3) % 4.3;
  const isBlinking = blinkMod > 4.16;
  const isSide = facing === 'LEFT' || facing === 'RIGHT';

  ctx.save();
  ctx.translate(px, py);

  // Ground shadow matched to Player / Wahyu / Bang Dwi
  const shadowY = 1.2;
  const shadowShiftX = params.isMoving && !isSide ? Math.cos(phase) * 1.1 : 0;
  const strideStretch = params.isMoving ? Math.abs(stride) * (isSide ? 4.0 : 1.0) : 0;
  const shadowRx = (isSide ? 14.5 : 16.0) + strideStretch;
  const shadowRy = 5.4;
  const shadowGrad = ctx.createRadialGradient(shadowShiftX, shadowY, 2.2, shadowShiftX, shadowY, shadowRx + 2);
  shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.36)');
  shadowGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.16)');
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(shadowShiftX, shadowY, Math.max(8, shadowRx), shadowRy, 0, 0, Math.PI * 2);
  ctx.fill();

  if (cachedSenoRigs) {
    if (facing === 'LEFT' && cachedSenoRigs.left) {
      drawSideSpriteSeno(ctx, cachedSenoRigs.left, params, phase, idleBreath, isBlinking);
    } else if (facing === 'RIGHT' && cachedSenoRigs.right) {
      drawSideSpriteSeno(ctx, cachedSenoRigs.right, params, phase, idleBreath, isBlinking);
    } else if (facing === 'UP' && cachedSenoRigs.up) {
      drawFrontBackSeno(ctx, cachedSenoRigs.up, true, params, phase, idleBreath, false);
    } else {
      drawFrontBackSeno(ctx, cachedSenoRigs.down, false, params, phase, idleBreath, isBlinking);
    }
  } else {
    // 96px fallback silhouette matching Pak Seno's khaki shirt & dark 3/4 trousers
    ctx.fillStyle = '#4B4A43';
    ctx.beginPath();
    ctx.arc(0, -76, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#B6A17C';
    ctx.beginPath();
    ctx.roundRect(-12, -64, 24, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#232320';
    ctx.beginPath();
    ctx.roundRect(-9, -40, 8, 30, 3);
    ctx.roundRect(1, -40, 8, 30, 3);
    ctx.fill();
  }

  if (params.showLabel !== false) {
    const labelOffset = params.isMoving ? -Math.abs(Math.cos(phase)) * 1.0 : -idleBreath * 0.35;
    ctx.save();
    ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const labelY = -drawH - 6 + labelOffset;
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(12, 10, 9, 0.86)';
    ctx.strokeText('Pak Seno', 0, labelY);
    ctx.fillStyle = '#FDE68A';
    ctx.fillText('Pak Seno', 0, labelY);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Renders Pak Seno in Ternak Seno ranch yard (fallback when dynamic runtime params are omitted).
 */
export function drawPakSenoNpc(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const seno = state.pakSeno;
  drawPakSenoAtPos(ctx, {
    x: seno?.x ?? TERNAK_SENO_LAYOUT.senoPos.x,
    y: seno?.y ?? TERNAK_SENO_LAYOUT.senoPos.y,
    facingDir: seno?.facingDir ?? 'DOWN',
    isMoving: seno?.isMoving ?? false,
    walkCycle: seno?.walkCycle ?? 0,
    elapsedTime: state.elapsedTime,
    showLabel: true,
  });
}

/**
 * Draws an animated Kambing Jawa, Kambing Gembel (Domba), or Sapi Lokal (Sapiloka) with 4x visual fidelity.
 */
export function drawLivestockAnimal(
  ctx: CanvasRenderingContext2D,
  animal: LivestockAnimal,
  elapsedTime: number
): void {
  const s = TILE_SIZE;
  const px = animal.x * s;
  const py = animal.y * s;
  const isWalking = animal.state === 'WALK';
  const isGrazing = animal.state === 'GRAZE';
  const hop =
    animal.reactTimer > 0
      ? Math.sin((1 - animal.reactTimer / 0.65) * Math.PI) * 10
      : 0;
  const legSwing = isWalking ? Math.sin(animal.walkCycle) * 4.6 : 0;
  const breathe = Math.sin(elapsedTime * 2.8 + animal.variant * 1.7) * 1.1;
  const tailSwish = Math.sin(animal.tailPhase) * 0.32;
  const headDip = isGrazing ? 8 + Math.sin(elapsedTime * 5.2 + animal.variant) * 2.2 : 0;
  const flip = animal.facing === 'LEFT' ? -1 : 1;

  ctx.save();
  ctx.translate(px, py);

  // High-fidelity ground shadow with soft diffusion
  const shadowRx = animal.species === 'SAPI_LOKAL' ? 21 : 14;
  const shadowRy = animal.species === 'SAPI_LOKAL' ? 7.5 : 5.5;
  const animalShadow = ctx.createRadialGradient(0, 3, 2, 0, 3, shadowRx + 2);
  animalShadow.addColorStop(0, 'rgba(15, 23, 42, 0.38)');
  animalShadow.addColorStop(0.65, 'rgba(15, 23, 42, 0.18)');
  animalShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = animalShadow;
  ctx.beginPath();
  ctx.ellipse(0, 3, shadowRx, shadowRy, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -hop);
  ctx.scale(flip, 1);

  if (animal.species === 'KAMBING_JAWA') {
    const coatPrimary = animal.variant === 1 ? '#8C5430' : animal.variant === 2 ? '#F5EFE6' : '#A47148';
    const coatHighlight = animal.variant === 2 ? '#FFFFFF' : '#C28E5F';
    const coatPatch = animal.variant === 2 ? '#4A2814' : '#FAF6EE';

    // Back legs with knee joints and dark hooves
    ctx.fillStyle = '#3B2011';
    ctx.beginPath();
    ctx.roundRect(-11 - legSwing * 0.55, -12, 4, 14, 1.8);
    ctx.roundRect(5 + legSwing * 0.55, -12, 4, 14, 1.8);
    ctx.fill();
    ctx.fillStyle = '#1E1B18';
    ctx.fillRect(-11 - legSwing * 0.55, -1, 4, 2.5);
    ctx.fillRect(5 + legSwing * 0.55, -1, 4, 2.5);

    // Torso with rich multi-stop gradient shading
    const goatBodyGrad = ctx.createLinearGradient(0, -25, 0, -8);
    goatBodyGrad.addColorStop(0, coatHighlight);
    goatBodyGrad.addColorStop(0.5, coatPrimary);
    goatBodyGrad.addColorStop(1, '#5C3A21');
    ctx.fillStyle = goatBodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, -17 + breathe * 0.6, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Characteristic Javanese goat side patch & muscle highlights
    ctx.fillStyle = coatPatch;
    ctx.beginPath();
    ctx.ellipse(-2, -17 + breathe * 0.6, 6.8, 5.2, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Front legs
    ctx.fillStyle = '#4A2814';
    ctx.beginPath();
    ctx.roundRect(-8 + legSwing * 0.55, -12, 4.2, 14, 1.8);
    ctx.roundRect(7 - legSwing * 0.55, -12, 4.2, 14, 1.8);
    ctx.fill();
    ctx.fillStyle = '#1E1B18';
    ctx.fillRect(-8 + legSwing * 0.55, -1, 4.2, 2.5);
    ctx.fillRect(7 - legSwing * 0.55, -1, 4.2, 2.5);

    // Short upturned tail with active physics
    ctx.save();
    ctx.translate(-13, -20);
    ctx.rotate(-0.45 + tailSwish);
    ctx.fillStyle = coatPrimary;
    ctx.beginPath();
    ctx.roundRect(-3.5, -7, 4, 8, 1.8);
    ctx.fill();
    ctx.restore();

    // Neck & head
    ctx.save();
    ctx.translate(11, -22 + headDip);
    ctx.rotate(isGrazing ? 0.6 : 0);

    ctx.fillStyle = coatPrimary;
    ctx.beginPath();
    ctx.roundRect(-4.5, -6, 8, 12, 3.5);
    ctx.fill();

    // Head
    ctx.beginPath();
    ctx.ellipse(6, -4.5, 7.5, 5.2, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Snout & chin beard
    ctx.fillStyle = '#E6D5C3';
    ctx.beginPath();
    ctx.ellipse(11, -3, 3.2, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(12.5, 5);
    ctx.lineTo(7, 2.5);
    ctx.closePath();
    ctx.fill();

    // Curved horns & floppy ear
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2.5, -9);
    ctx.quadraticCurveTo(-1.5, -14.5, -5, -13.5);
    ctx.stroke();

    ctx.fillStyle = '#3B2011';
    ctx.beginPath();
    ctx.ellipse(1.5, -4.5, 2.5, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Expressive eye with glint
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(7.2, -5.8, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(7.6, -6.3, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (animal.species === 'DOMBA') {
    const woolMain = animal.variant === 2 ? '#FAF0E6' : '#FFFFFF';
    const woolShade = '#E2D9CC';

    // Dark little legs
    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.roundRect(-9 - legSwing * 0.5, -11, 4, 13, 1.8);
    ctx.roundRect(5 + legSwing * 0.5, -11, 4, 13, 1.8);
    ctx.roundRect(-6 + legSwing * 0.5, -10, 4, 13, 1.8);
    ctx.roundRect(8 - legSwing * 0.5, -10, 4, 13, 1.8);
    ctx.fill();

    // Fluffy scalloped wool cloud body with multi-layered puffs
    ctx.fillStyle = woolShade;
    ctx.beginPath();
    ctx.ellipse(0, -15 + breathe * 0.5, 15, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = woolMain;
    for (const [bx, by, br] of [
      [-9, -17, 6.8],
      [0, -19, 8.0],
      [8, -16, 6.5],
      [-6, -13, 6.2],
      [5, -13, 6.2],
      [-2, -15, 7.0],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by + breathe * 0.5, br, 0, Math.PI * 2);
      ctx.fill();
    }

    // Woolly puff tail
    ctx.fillStyle = woolMain;
    ctx.beginPath();
    ctx.arc(-14, -16 + tailSwish * 3.5, 4, 0, Math.PI * 2);
    ctx.fill();

    // Dark face & wool tuft crown
    ctx.save();
    ctx.translate(11, -19 + headDip);
    ctx.rotate(isGrazing ? 0.55 : 0);

    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.ellipse(5.5, -2, 6.8, 5.4, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Drooping dark ears
    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.ellipse(1.8, -1.5, 2.5, 5.2, 0.55, 0, Math.PI * 2);
    ctx.fill();

    // Top wool cap
    ctx.fillStyle = woolMain;
    ctx.beginPath();
    ctx.arc(4, -6.5, 4.8, 0, Math.PI * 2);
    ctx.fill();

    // Expressive eye
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(7.2, -3.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(7.6, -3.5, 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // SAPI_LOKAL (Sapiloka) — sturdy Javanese cattle with muscular build
    const cowPrimary = animal.variant === 1 ? '#7C2D12' : animal.variant === 2 ? '#B45309' : '#9A3412';
    const cowHighlight = animal.variant === 1 ? '#C2410C' : '#D97706';
    const cowShade = '#5B2310';

    // Back legs
    ctx.fillStyle = cowShade;
    ctx.beginPath();
    ctx.roundRect(-15 - legSwing * 0.5, -14, 5.5, 18, 2.2);
    ctx.roundRect(8 + legSwing * 0.5, -14, 5.5, 18, 2.2);
    ctx.fill();
    ctx.fillStyle = '#29180E';
    ctx.fillRect(-15 - legSwing * 0.5, -1, 5.5, 3);
    ctx.fillRect(8 + legSwing * 0.5, -1, 5.5, 3);

    // Large cow torso with rich 3D shading
    const cowBodyGrad = ctx.createLinearGradient(0, -32, 0, -10);
    cowBodyGrad.addColorStop(0, cowHighlight);
    cowBodyGrad.addColorStop(0.5, cowPrimary);
    cowBodyGrad.addColorStop(1, cowShade);
    ctx.fillStyle = cowBodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, -22 + breathe * 0.7, 20, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft shoulder hump (characteristic of local Indonesian zebu/Sapiloka cattle)
    ctx.fillStyle = cowHighlight;
    ctx.beginPath();
    ctx.ellipse(8, -30 + breathe * 0.7, 7.5, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Javanese cream rump & belly accent
    ctx.fillStyle = '#FEF3C7';
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.ellipse(-9, -20 + breathe * 0.7, 8, 7.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Front legs
    ctx.fillStyle = '#6E2B14';
    ctx.beginPath();
    ctx.roundRect(-11 + legSwing * 0.5, -14, 5.8, 18, 2.2);
    ctx.roundRect(11 - legSwing * 0.5, -14, 5.8, 18, 2.2);
    ctx.fill();
    ctx.fillStyle = '#29180E';
    ctx.fillRect(-11 + legSwing * 0.5, -1, 5.8, 3);
    ctx.fillRect(11 - legSwing * 0.5, -1, 5.8, 3);

    // Swishing tufted tail
    ctx.save();
    ctx.translate(-18, -26);
    ctx.rotate(tailSwish);
    ctx.strokeStyle = cowPrimary;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-4.5, 8, -2.5, 16);
    ctx.stroke();
    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.ellipse(-2.5, 17, 2.6, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Neck, dewlap, & head
    ctx.save();
    ctx.translate(15, -25 + headDip);
    ctx.rotate(isGrazing ? 0.55 : 0);

    // Dewlap flap under neck
    ctx.fillStyle = cowHighlight;
    ctx.beginPath();
    ctx.ellipse(1, 4.5, 5, 7.2, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Cow head
    ctx.fillStyle = cowPrimary;
    ctx.beginPath();
    ctx.ellipse(7.5, -3.5, 9.2, 6.8, 0.18, 0, Math.PI * 2);
    ctx.fill();

    // Broad pink-cream muzzle with moist nostrils
    ctx.fillStyle = '#FDBA74';
    ctx.beginPath();
    ctx.ellipse(14.5, -0.5, 4.6, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5B2310';
    ctx.beginPath();
    ctx.arc(15.8, -1.6, 1.1, 0, Math.PI * 2);
    ctx.arc(15.8, 0.6, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Curved ivory horns & ear
    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4.5, -9);
    ctx.quadraticCurveTo(2.5, -16.5, 7, -17.5);
    ctx.stroke();

    ctx.fillStyle = cowShade;
    ctx.beginPath();
    ctx.ellipse(3, -4.5, 2.8, 5, 0.6, 0, Math.PI * 2);
    ctx.fill();

    // Eye with glint
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(9.2, -5, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(9.7, -5.6, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

