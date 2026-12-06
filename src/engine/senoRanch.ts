import { TERNAK_SENO_LAYOUT, TILE_SIZE } from './maps';
import type { RenderState } from './renderer';

export type LivestockSpecies = 'KAMBING_JAWA' | 'DOMBA' | 'SAPI_LOKAL';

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

  // Warm soft exterior trim around kandang perimeter
  ctx.fillStyle = 'rgba(120, 83, 46, 0.16)';
  ctx.beginPath();
  ctx.roundRect(x0 + 8, y0 + 10, w - 16, h - 18, 12);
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
      badge: 'Kambing Jawa',
    },
    {
      ty1: TERNAK_SENO_LAYOUT.paddocks.DOMBA.ty1,
      ty2: TERNAK_SENO_LAYOUT.paddocks.DOMBA.ty2,
      troughY: 35.18 * s,
      hayX: 24.75 * s,
      hayY: 35.62 * s,
      badge: 'Kambing Gembel',
    },
    {
      ty1: TERNAK_SENO_LAYOUT.paddocks.SAPI_LOKAL.ty1,
      ty2: TERNAK_SENO_LAYOUT.paddocks.SAPI_LOKAL.ty2,
      troughY: 39.2 * s,
      hayX: 24.85 * s,
      hayY: 39.7 * s,
      badge: 'Sapi Lokal',
    },
  ];

  for (const p of paddocks) {
    const py1 = p.ty1 * s;
    const py2 = (p.ty2 + 1) * s;

    // Gentle worn earth & straw bedding patch near shelter & trough
    const dirtGrad = ctx.createRadialGradient(26.1 * s, py1 + 36, 10, 26.1 * s, py1 + 36, 78);
    dirtGrad.addColorStop(0, 'rgba(161, 118, 72, 0.42)');
    dirtGrad.addColorStop(0.65, 'rgba(146, 112, 68, 0.20)');
    dirtGrad.addColorStop(1, 'rgba(146, 112, 68, 0)');
    ctx.fillStyle = dirtGrad;
    ctx.beginPath();
    ctx.ellipse(26.1 * s, (py1 + py2) * 0.48, 2.2 * s, (py2 - py1) * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    // Scattered golden hay wisps
    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const sx = p.hayX - 18 + (i % 4) * 14;
      const sy = p.hayY + Math.floor(i / 4) * 11;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 7, sy + (i % 2 === 0 ? -3 : 3));
      ctx.stroke();
    }

    // Wooden feed trough filled with fresh green grass & hay
    const tx = 26.2 * s;
    const ty = p.troughY;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
    ctx.beginPath();
    ctx.ellipse(tx + 24, ty + 15, 28, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#6B3E22';
    ctx.beginPath();
    ctx.roundRect(tx, ty + 2, 48, 13, 3);
    ctx.fill();
    ctx.fillStyle = '#8C5430';
    ctx.beginPath();
    ctx.roundRect(tx + 2, ty, 44, 6, 2);
    ctx.fill();
    // Fresh cut green fodder + straw mound inside trough
    ctx.fillStyle = '#65A30D';
    ctx.beginPath();
    ctx.ellipse(tx + 16, ty + 3, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.ellipse(tx + 33, ty + 3, 11, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Water trough beside feed trough
    const wx = 27.65 * s;
    const wy = p.troughY + 2;
    ctx.fillStyle = '#57534E';
    ctx.beginPath();
    ctx.roundRect(wx, wy, 28, 12, 3);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.roundRect(wx + 3, wy + 2, 22, 6, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(wx + 6, wy + 3, 9, 1.5);

    // Subtle wooden paddock label plaque mounted inside upper-right corner
    ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
    const labelW = ctx.measureText(p.badge).width + 12;
    const lx = 28.82 * s - labelW;
    const ly = py2 - 22;
    ctx.fillStyle = 'rgba(28, 25, 23, 0.72)';
    ctx.beginPath();
    ctx.roundRect(lx, ly, labelW, 15, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#FDE68A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.badge, lx + labelW / 2, ly + 7.5);
  }

  ctx.restore();
}

function drawWoodenPost(ctx: CanvasRenderingContext2D, px: number, py: number, tall = false) {
  const h = tall ? 38 : 30;
  const topY = py - h + 8;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.beginPath();
  ctx.ellipse(px, py + 8, 7, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createLinearGradient(px - 5, 0, px + 5, 0);
  grad.addColorStop(0, '#A47148');
  grad.addColorStop(0.55, '#784A28');
  grad.addColorStop(1, '#432818');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(px - 5, topY, 10, h, 3);
  ctx.fill();

  ctx.fillStyle = '#C08B5C';
  ctx.beginPath();
  ctx.roundRect(px - 4.5, topY, 9, 4, 2);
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
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.fillRect(leftPostX, cy + 5, rightPostX - leftPostX, 6);

    // Twin horizontal bevel rails spanning tx: 23..29
    for (const railOffset of [-17, -6]) {
      const ry = cy + railOffset;
      const rg = ctx.createLinearGradient(0, ry, 0, ry + 6);
      rg.addColorStop(0, '#A47148');
      rg.addColorStop(0.6, '#7C4D2B');
      rg.addColorStop(1, '#4A2B16');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.roundRect(leftPostX - 3, ry, rightPostX - leftPostX + 6, 6, 2);
      ctx.fill();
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
      ctx.fillRect(gx - 6, cy - 15, 5, 13);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(gx - 8, cy - 10, 7, 3);
    }
  } else {
    // Side vertical rails connecting row (ty - 1) down to (ty)
    for (const sideX of [leftPostX, rightPostX]) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
      ctx.fillRect(sideX - 3, cy - s + 8, 6, s);

      ctx.fillStyle = '#6E4224';
      ctx.fillRect(sideX - 3, cy - s - 10, 6, s + 2);
      ctx.fillStyle = '#925B33';
      ctx.fillRect(sideX - 2, cy - s - 10, 2.5, s + 2);

      drawWoodenPost(ctx, sideX, cy, false);
    }

    // Draw small bamboo-thatch shelter canopy on top-left corner of each paddock
    if (ty === 31 || ty === 35 || ty === 39) {
      const sx = (k.tx1 + 0.92) * s;
      const sy = (ty - 0.12) * s;
      const sw = 1.65 * s;
      const sh = 0.95 * s;

      // Shadow under shelter
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.ellipse(sx + sw * 0.5, sy + sh + 6, sw * 0.48, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Support posts
      ctx.fillStyle = '#5C3A21';
      ctx.fillRect(sx + 6, sy + 18, 6, sh - 6);
      ctx.fillRect(sx + sw - 12, sy + 18, 6, sh - 6);

      // Thatch/wood slanted roof
      const roofGrad = ctx.createLinearGradient(0, sy, 0, sy + sh * 0.68);
      roofGrad.addColorStop(0, '#C27838');
      roofGrad.addColorStop(0.55, '#9A5B25');
      roofGrad.addColorStop(1, '#6B3D16');
      ctx.fillStyle = roofGrad;
      ctx.beginPath();
      ctx.moveTo(sx + 4, sy);
      ctx.lineTo(sx + sw - 4, sy);
      ctx.lineTo(sx + sw + 4, sy + sh * 0.65);
      ctx.lineTo(sx - 4, sy + sh * 0.65);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Bamboo rib texture lines
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.22)';
      ctx.lineWidth = 1.2;
      for (let rx = sx + 12; rx < sx + sw - 8; rx += 12) {
        ctx.beginPath();
        ctx.moveTo(rx, sy + 2);
        ctx.lineTo(rx, sy + sh * 0.62);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

/**
 * Renders the Ternak Seno Ranch House (`tx: 32..37, ty: 31..34` -> 6x4 tiles).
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

  // 1. Directional ground shadow
  const ambGrad = ctx.createRadialGradient(
    x0 + w * 0.52,
    y0 + h - 4,
    w * 0.14,
    x0 + w * 0.52,
    y0 + h + 2,
    w * 0.62
  );
  ambGrad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
  ambGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.18)');
  ambGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = ambGrad;
  ctx.beginPath();
  ctx.ellipse(x0 + w * 0.52, y0 + h + 4, w * 0.56, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Stone foundation plinth
  const wallTopY = y0 + 1.55 * s;
  const wallH = y0 + h - wallTopY;
  ctx.fillStyle = '#57534E';
  ctx.beginPath();
  ctx.roundRect(x0 + 8, y0 + h - 14, w - 16, 16, 4);
  ctx.fill();

  // 3. Plaster & teak timber main walls
  const wallGrad = ctx.createLinearGradient(0, wallTopY, 0, y0 + h - 10);
  wallGrad.addColorStop(0, '#F5E6C8');
  wallGrad.addColorStop(1, '#DEC79D');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(x0 + 12, wallTopY, w - 24, wallH - 10);

  // Lower warm timber wainscot paneling
  ctx.fillStyle = '#784A28';
  ctx.fillRect(x0 + 12, y0 + h - 42, w - 24, 30);
  ctx.fillStyle = '#5C3A21';
  ctx.fillRect(x0 + 12, y0 + h - 42, w - 24, 4);

  // Structural vertical teak columns
  for (const colX of [x0 + 12, x0 + 84, x0 + 166, x0 + w - 22]) {
    ctx.fillStyle = '#4A2B16';
    ctx.fillRect(colX, wallTopY, 10, wallH - 10);
    ctx.fillStyle = '#7C4D2B';
    ctx.fillRect(colX + 2, wallTopY, 3, wallH - 10);
  }

  // Front wooden veranda step & porch deck
  ctx.fillStyle = '#8C5430';
  ctx.beginPath();
  ctx.roundRect(x0 + 92, y0 + h - 10, 74, 15, 3);
  ctx.fill();
  ctx.fillStyle = '#6B3E22';
  ctx.fillRect(x0 + 92, y0 + h + 1, 74, 4);

  // Double timber barn-style house door (left-center)
  const doorX = x0 + 102;
  const doorY = wallTopY + 34;
  const doorW = 54;
  const doorH = y0 + h - 12 - doorY;
  ctx.fillStyle = '#432818';
  ctx.beginPath();
  ctx.roundRect(doorX - 4, doorY - 4, doorW + 8, doorH + 4, [5, 5, 0, 0]);
  ctx.fill();
  ctx.fillStyle = '#7C4A26';
  ctx.fillRect(doorX, doorY, doorW / 2 - 1, doorH);
  ctx.fillRect(doorX + doorW / 2 + 1, doorY, doorW / 2 - 1, doorH);
  // Cross brace details on doors
  ctx.strokeStyle = '#5A341A';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(doorX + 3, doorY + 4, doorW / 2 - 6, doorH - 8);
  ctx.strokeRect(doorX + doorW / 2 + 3, doorY + 4, doorW / 2 - 6, doorH - 8);
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.arc(doorX + doorW / 2 - 5, doorY + doorH * 0.52, 2.3, 0, Math.PI * 2);
  ctx.arc(doorX + doorW / 2 + 5, doorY + doorH * 0.52, 2.3, 0, Math.PI * 2);
  ctx.fill();

  // Windows (left side & right twin-pane rancher window)
  const drawWindow = (wx: number, wy: number, ww: number, wh: number) => {
    ctx.fillStyle = '#432818';
    ctx.beginPath();
    ctx.roundRect(wx - 4, wy - 4, ww + 8, wh + 8, 4);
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

    ctx.strokeStyle = '#5C3A21';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy);
    ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.moveTo(wx, wy + wh / 2);
    ctx.lineTo(wx + ww, wy + wh / 2);
    ctx.stroke();

    // Window sill
    ctx.fillStyle = '#6B3E22';
    ctx.fillRect(wx - 6, wy + wh + 2, ww + 12, 5);
  };

  drawWindow(x0 + 34, wallTopY + 38, 36, 34);
  drawWindow(x0 + 190, wallTopY + 38, 66, 34);

  // 4. Terracotta Javanese pitched clay-tile roof (genteng)
  const roofTopY = y0 - 20;
  const roofBotY = wallTopY + 12;
  const roofGrad = ctx.createLinearGradient(0, roofTopY, 0, roofBotY);
  roofGrad.addColorStop(0, '#B45309');
  roofGrad.addColorStop(0.5, '#C2410C');
  roofGrad.addColorStop(1, '#7C2D12');
  ctx.fillStyle = roofGrad;
  ctx.beginPath();
  ctx.moveTo(x0 + 32, roofTopY);
  ctx.lineTo(x0 + w - 32, roofTopY);
  ctx.lineTo(x0 + w + 10, roofBotY);
  ctx.lineTo(x0 - 10, roofBotY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#451A03';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Horizontal roof tile courses
  ctx.strokeStyle = 'rgba(69, 26, 3, 0.35)';
  ctx.lineWidth = 1.4;
  for (let frac = 0.2; frac <= 0.85; frac += 0.2) {
    const ry = roofTopY + (roofBotY - roofTopY) * frac;
    const inset = (1 - frac) * 40;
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
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(x0 + 34, roofTopY - 4, w - 68, 2.5);

  // 5. "TERNAK SENO" Wooden Ranch Signboard mounted above the porch
  const signW = 138;
  const signH = 26;
  const signX = x0 + w * 0.5 - signW * 0.5;
  const signY = wallTopY + 3;
  ctx.fillStyle = '#3B2314';
  ctx.beginPath();
  ctx.roundRect(signX, signY, signW, signH, 5);
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#FEF3C7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TERNAK SENO', signX + signW / 2, signY + signH / 2 + 0.5);

  // 6. Ranch veranda props: golden hay bales (left corner) + galvanized milk cans (right corner)
  const drawHayBale = (hx: number, hy: number) => {
    ctx.fillStyle = '#CA8A04';
    ctx.beginPath();
    ctx.roundRect(hx, hy, 28, 17, 3);
    ctx.fill();
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.roundRect(hx + 2, hy + 2, 24, 9, 2);
    ctx.fill();
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(hx + 8, hy);
    ctx.lineTo(hx + 8, hy + 17);
    ctx.moveTo(hx + 20, hy);
    ctx.lineTo(hx + 20, hy + 17);
    ctx.stroke();
  };
  drawHayBale(x0 + 22, y0 + h - 18);
  drawHayBale(x0 + 48, y0 + h - 16);

  const drawMilkCan = (mx: number, my: number) => {
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.roundRect(mx, my + 4, 13, 18, 3);
    ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(mx + 2, my + 6, 4, 14);
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(mx + 2, my, 9, 5, 2);
    ctx.fill();
  };
  drawMilkCan(x0 + w - 42, y0 + h - 22);
  drawMilkCan(x0 + w - 26, y0 + h - 20);

  // Hanging lantern by the porch door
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

export interface PakSenoDrawParams {
  x: number;
  y: number;
  facingDir?: 'DOWN' | 'UP' | 'LEFT' | 'RIGHT';
  isMoving?: boolean;
  walkCycle?: number;
  elapsedTime: number;
  showLabel?: boolean;
}

export function drawPakSenoAtPos(ctx: CanvasRenderingContext2D, params: PakSenoDrawParams): void {
  const s = TILE_SIZE;
  const px = params.x * s;
  const py = params.y * s;
  const t = params.elapsedTime;
  const walkSwing = params.isMoving ? Math.sin(params.walkCycle ?? t * 7) * 4.5 : 0;
  const bob = params.isMoving ? Math.abs(Math.sin(params.walkCycle ?? t * 7)) * -2.2 : Math.sin(t * 2.6) * 1.4;
  const wave = Math.sin(t * 2.1) * 0.14;
  const flip = params.facingDir === 'LEFT' ? -1 : 1;

  ctx.save();
  ctx.translate(px, py);

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Boots & dark farmer trousers
  ctx.fillStyle = '#3F2E21';
  ctx.beginPath();
  ctx.roundRect(-8, -3 + walkSwing * 0.4, 7, 8, 2);
  ctx.roundRect(1, -3 - walkSwing * 0.4, 7, 8, 2);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(-9, -18 + walkSwing * 0.3, 8, 17, 2);
  ctx.roundRect(1, -18 - walkSwing * 0.3, 8, 17, 2);
  ctx.fill();

  // Shirt & earthy rancher vest
  ctx.save();
  ctx.translate(0, bob);
  ctx.scale(flip, 1);
  ctx.fillStyle = '#FEF3C7';
  ctx.beginPath();
  ctx.roundRect(-12, -39, 24, 23, 6);
  ctx.fill();

  // Warm brown-amber waistcoat vest + batik sash
  ctx.fillStyle = '#78350F';
  ctx.beginPath();
  ctx.roundRect(-11, -38, 9, 21, 3);
  ctx.roundRect(2, -38, 9, 21, 3);
  ctx.fill();
  ctx.fillStyle = '#B45309';
  ctx.fillRect(-10, -21, 20, 4);

  // Arms (right hand slightly raised)
  ctx.fillStyle = '#D99B66';
  ctx.beginPath();
  ctx.roundRect(-16, -36, 5, 16, 2.5);
  ctx.fill();
  ctx.save();
  ctx.translate(12, -35);
  ctx.rotate(-0.2 + wave);
  ctx.fillStyle = '#D99B66';
  ctx.beginPath();
  ctx.roundRect(-2, 0, 5, 16, 2.5);
  ctx.fill();
  ctx.restore();

  // Head & warm friendly face
  ctx.fillStyle = '#E2A874';
  ctx.beginPath();
  ctx.arc(0, -49, 11, 0, Math.PI * 2);
  ctx.fill();

  if (params.facingDir !== 'UP') {
    // Eyes & cheerful smile + greying mustache
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(-4, -49, 1.5, 0, Math.PI * 2);
    ctx.arc(4, -49, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#57534E';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5, -44.5);
    ctx.quadraticCurveTo(0, -46.2, 5, -44.5);
    ctx.stroke();
  }

  // Broad woven bamboo rancher hat (Topi Anyam Peternak)
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.ellipse(0, -56, 17, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.ellipse(0, -58, 10, 7, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#78350F';
  ctx.fillRect(-9.5, -58.5, 19, 2.6);
  ctx.restore();

  if (params.showLabel !== false) {
    // Floating subtle name tag "Pak Seno"
    ctx.save();
    ctx.translate(0, bob);
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    const tw = ctx.measureText('Pak Seno').width + 12;
    ctx.fillStyle = 'rgba(28, 25, 23, 0.78)';
    ctx.beginPath();
    ctx.roundRect(-tw / 2, -79, tw, 16, 5);
    ctx.fill();
    ctx.fillStyle = '#FDE68A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Pak Seno', 0, -71);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Renders Pak Seno standing warmly in the Ternak Seno ranch yard.
 */
export function drawPakSenoNpc(ctx: CanvasRenderingContext2D, state: RenderState): void {
  drawPakSenoAtPos(ctx, {
    x: TERNAK_SENO_LAYOUT.senoPos.x,
    y: TERNAK_SENO_LAYOUT.senoPos.y,
    facingDir: 'DOWN',
    isMoving: false,
    elapsedTime: state.elapsedTime,
    showLabel: true,
  });
}

/**
 * Draws an animated Kambing Jawa, Kambing Gembel (Domba), or Sapi Lokal (Sapiloka).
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
      ? Math.sin((1 - animal.reactTimer / 0.65) * Math.PI) * 9
      : 0;
  const legSwing = isWalking ? Math.sin(animal.walkCycle) * 4.2 : 0;
  const breathe = Math.sin(elapsedTime * 2.8 + animal.variant * 1.7) * 0.9;
  const tailSwish = Math.sin(animal.tailPhase) * 0.25;
  const headDip = isGrazing ? 7 + Math.sin(elapsedTime * 5.2 + animal.variant) * 1.8 : 0;
  const flip = animal.facing === 'LEFT' ? -1 : 1;

  ctx.save();
  ctx.translate(px, py);

  // Ground shadow
  const shadowRx = animal.species === 'SAPI_LOKAL' ? 19 : 13;
  const shadowRy = animal.species === 'SAPI_LOKAL' ? 7 : 5;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  ctx.beginPath();
  ctx.ellipse(0, 3, shadowRx, shadowRy, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -hop);
  ctx.scale(flip, 1);

  if (animal.species === 'KAMBING_JAWA') {
    const coatMain = animal.variant === 1 ? '#7C4A26' : animal.variant === 2 ? '#EFE6D5' : '#9A5B2C';
    const coatPatch = animal.variant === 2 ? '#5C3A21' : '#F8F4EC';

    // Back legs
    ctx.fillStyle = '#4A2B16';
    ctx.beginPath();
    ctx.roundRect(-10 - legSwing * 0.5, -11, 3.5, 13, 1.5);
    ctx.roundRect(5 + legSwing * 0.5, -11, 3.5, 13, 1.5);
    ctx.fill();

    // Torso
    ctx.fillStyle = coatMain;
    ctx.beginPath();
    ctx.ellipse(0, -16 + breathe * 0.5, 13, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Characteristic Javanese goat side patch
    ctx.fillStyle = coatPatch;
    ctx.beginPath();
    ctx.ellipse(-2, -16 + breathe * 0.5, 6.2, 4.8, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Front legs
    ctx.fillStyle = '#5C3A21';
    ctx.beginPath();
    ctx.roundRect(-7 + legSwing * 0.5, -11, 3.6, 13, 1.5);
    ctx.roundRect(7 - legSwing * 0.5, -11, 3.6, 13, 1.5);
    ctx.fill();

    // Short upturned tail
    ctx.save();
    ctx.translate(-12, -19);
    ctx.rotate(-0.4 + tailSwish);
    ctx.fillStyle = coatMain;
    ctx.beginPath();
    ctx.roundRect(-3, -6, 3.5, 7, 1.5);
    ctx.fill();
    ctx.restore();

    // Neck & head
    ctx.save();
    ctx.translate(10, -21 + headDip);
    ctx.rotate(isGrazing ? 0.55 : 0);

    ctx.fillStyle = coatMain;
    ctx.beginPath();
    ctx.roundRect(-4, -5, 7, 11, 3);
    ctx.fill();

    // Head
    ctx.beginPath();
    ctx.ellipse(5, -4, 6.8, 4.8, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Snout & little beard
    ctx.fillStyle = '#D6C6B2';
    ctx.beginPath();
    ctx.ellipse(10, -2.5, 2.8, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F5F5F4';
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(11, 4.5);
    ctx.lineTo(6.5, 2);
    ctx.closePath();
    ctx.fill();

    // Small curved horns & floppy ear
    ctx.strokeStyle = '#D6D3D1';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2, -8);
    ctx.quadraticCurveTo(-1, -13, -4, -12);
    ctx.stroke();

    ctx.fillStyle = '#4A2B16';
    ctx.beginPath();
    ctx.ellipse(1, -4, 2.2, 4.5, 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(6.5, -5.2, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (animal.species === 'DOMBA') {
    const woolMain = animal.variant === 2 ? '#F5EFE6' : '#FAF6EE';
    const woolShade = '#DDD2BE';

    // Dark little legs
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.roundRect(-8 - legSwing * 0.5, -10, 3.6, 12, 1.5);
    ctx.roundRect(4 + legSwing * 0.5, -10, 3.6, 12, 1.5);
    ctx.roundRect(-5 + legSwing * 0.5, -9, 3.6, 12, 1.5);
    ctx.roundRect(7 - legSwing * 0.5, -9, 3.6, 12, 1.5);
    ctx.fill();

    // Fluffy scalloped wool cloud body
    ctx.fillStyle = woolShade;
    ctx.beginPath();
    ctx.ellipse(0, -14 + breathe * 0.5, 14, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = woolMain;
    for (const [bx, by, br] of [
      [-8, -16, 6.2],
      [0, -18, 7.2],
      [7, -15, 6.0],
      [-5, -12, 5.8],
      [4, -12, 5.8],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by + breathe * 0.5, br, 0, Math.PI * 2);
      ctx.fill();
    }

    // Puff tail
    ctx.fillStyle = woolMain;
    ctx.beginPath();
    ctx.arc(-13, -15 + tailSwish * 3, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Dark face & wool tuft crown
    ctx.save();
    ctx.translate(10, -18 + headDip);
    ctx.rotate(isGrazing ? 0.5 : 0);

    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.ellipse(5, -2, 6.2, 4.9, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Drooping ears
    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.ellipse(1.5, -1.5, 2.2, 4.6, 0.55, 0, Math.PI * 2);
    ctx.fill();

    // Top wool cap
    ctx.fillStyle = woolMain;
    ctx.beginPath();
    ctx.arc(3.5, -6, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Bright eye dot
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(6.6, -3.2, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(6.9, -3.2, 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // SAPI_LOKAL (Sapiloka) — sturdy Javanese cattle
    const cowMain = animal.variant === 1 ? '#7C2D12' : animal.variant === 2 ? '#A16207' : '#9A3412';
    const cowLight = animal.variant === 1 ? '#C2410C' : '#D97706';

    // Back legs
    ctx.fillStyle = '#5B2310';
    ctx.beginPath();
    ctx.roundRect(-14 - legSwing * 0.5, -13, 5, 16, 2);
    ctx.roundRect(7 + legSwing * 0.5, -13, 5, 16, 2);
    ctx.fill();

    // Large cow torso
    ctx.fillStyle = cowMain;
    ctx.beginPath();
    ctx.ellipse(0, -21 + breathe * 0.7, 18.5, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft shoulder hump (characteristic of local Indonesian zebu/Sapiloka cattle)
    ctx.fillStyle = cowLight;
    ctx.beginPath();
    ctx.ellipse(8, -28 + breathe * 0.7, 7, 5.5, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Pale belly & Javanese cream rump accent
    ctx.fillStyle = '#FDE68A';
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.ellipse(-8, -19 + breathe * 0.7, 7, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Front legs
    ctx.fillStyle = '#6E2B14';
    ctx.beginPath();
    ctx.roundRect(-10 + legSwing * 0.5, -13, 5.2, 16, 2);
    ctx.roundRect(10 - legSwing * 0.5, -13, 5.2, 16, 2);
    ctx.fill();

    // Swishing tufted tail
    ctx.save();
    ctx.translate(-17, -25);
    ctx.rotate(tailSwish);
    ctx.strokeStyle = cowMain;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-4, 7, -2, 14);
    ctx.stroke();
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.ellipse(-2, 15, 2.3, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Neck, dewlap, & head
    ctx.save();
    ctx.translate(14, -24 + headDip);
    ctx.rotate(isGrazing ? 0.52 : 0);

    // Dewlap flap under neck
    ctx.fillStyle = cowLight;
    ctx.beginPath();
    ctx.ellipse(1, 4, 4.5, 6.5, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Cow head
    ctx.fillStyle = cowMain;
    ctx.beginPath();
    ctx.ellipse(7, -3, 8.6, 6.2, 0.18, 0, Math.PI * 2);
    ctx.fill();

    // Broad pink-cream muzzle
    ctx.fillStyle = '#FDBA74';
    ctx.beginPath();
    ctx.ellipse(13.5, -0.5, 4.2, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7C2D12';
    ctx.beginPath();
    ctx.arc(14.6, -1.5, 0.9, 0, Math.PI * 2);
    ctx.arc(14.6, 0.5, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Curved ivory horns & ear
    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, -8);
    ctx.quadraticCurveTo(2, -15, 6, -16);
    ctx.stroke();

    ctx.fillStyle = '#5B2310';
    ctx.beginPath();
    ctx.ellipse(2.5, -4, 2.6, 4.5, 0.6, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(8.5, -4.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}
