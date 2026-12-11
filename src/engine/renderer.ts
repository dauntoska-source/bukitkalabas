import { getKbtStationForScene } from '../data/kbtStations';
import { VENDING_MACHINE_FOOTPRINT } from '../data/vendingItems';
import { CROPS, SEASONS } from '../data/cropsAndItems';
import {
  PlotState,
  SceneId,
  Season,
  SoldAssetsState,
  WeatherType,
  WorldObject,
} from '../types/game';
import {
  AVG_ORNAMENTAL_BUILDING_GRASSES,
  AVG_SHORT_ORNAMENTAL_TREES,
  drawCropFoliage,
  drawGardenShadeTree,
  drawLushTreeOrObject,
  drawOrnamentalBuildingGrass,
  drawOrnamentalFlowerCluster,
  drawShortOrnamentalTree,
  drawSoilBed,
} from './botanicalRenderer';
import { drawFarmerCharacter, PlayerActionKind } from './characterRenderer';
import {
  drawArcadeBuildingExterior,
  drawBalaiDesaExterior,
  drawFarmhouseExterior,
  drawHouseDepthFurniture,
  drawHouseInteriorBase,
  drawHouseTileBase,
  drawKbtStationExterior,
  drawLabBuildingExterior,
  drawPt3BuildingExterior,
  drawRumahBlokBaratExterior,
  drawRumahBlokTimurExterior,
  drawRumahJoniExterior,
  drawRumahKosong01Exterior,
  drawRumahPakWandiExterior,
  drawSwalayanDesaExterior,
  drawVendingMachineExterior,
} from './houseRenderer';
import {
  EXPANDED_FARM_BED_BOUNDS,
  isTernakSenoKandangTile,
  POS_JAGA_LAYOUT,
  RUMAH_BLOK_BARAT_LAYOUT,
  RUMAH_BLOK_TIMUR_LAYOUT,
  RUMAH_JONI_LAYOUT,
  RUMAH_KOSONG_01_LAYOUT,
  RUMAH_PAK_WANDI_LAYOUT,
  SCENE_MAPS,
  TAMBAK_MINA_JAYA_LAYOUT,
  TERNAK_SENO_LAYOUT,
  TILE_SIZE,
  TileKind,
} from './maps';
import { CombatProjectile, drawBrownRobot, drawCombatProjectile, RobotDrawParams } from './robotRenderer';
import { drawVidiaCharacter, VidiaDrawParams } from './vidiaRenderer';
import {
  drawNidyaCharacter,
  drawRobotApiBodyguard,
  NidyaDrawParams,
  RobotApiDrawParams,
} from './nidyaRenderer';
import {
  drawLivestockAnimal,
  drawPakSenoNpc,
  drawTernakSenoBuildingExterior,
  drawTernakSenoFenceRow,
  drawTernakSenoKandangBase,
  LivestockAnimal,
  PakSenoDrawParams,
} from './senoRanch';
import {
  drawTambakMinaJayaExterior,
  drawTambakPierBoat,
} from './tambakJaya';
import { buildArea0PakWahyuPlots, drawWahyuCharacter, WahyuDrawParams } from './wahyuRenderer';
import {
  BangDwiDrawParams,
  drawBangDwiCharacter,
  drawPosJagaExterior,
} from './bangDwiRenderer';
import {
  drawTetehTinaCharacter,
  TetehTinaDrawParams,
} from './tetehTinaRenderer';
import {
  drawBuRiniCharacter,
  drawPakHartoCharacter,
  HartoRiniCharDrawParams,
} from './hartoRiniRenderer';
import {
  BuNurwatiDrawParams,
  drawBuNurwatiCharacter,
} from './buNurwatiRenderer';
import {
  drawJoniCharacter,
  JoniDrawParams,
} from './joniRenderer';
import {
  buildArea2APakWandiPlots,
  drawPakWandiCharacter,
  PakWandiDrawParams,
} from './pakWandiRenderer';
import {
  drawMaharaniCharacter,
  drawRianaCharacter,
  MaharaniDrawParams,
  RianaDrawParams,
} from './maharaniRianaRenderer';

const AREA_3A_WEST_DECORATIVE_PLOTS: PlotState[] = (() => {
  const westCrops = ['jagung_manis', 'singkong', 'kacang_tanah', 'kedelai'] as const;
  const eastCrops = ['tomat_lokal', 'cabai_rawit', 'terong_ungu', 'kangkung'] as const;
  const plots: PlotState[] = [];
  for (let ty = 58; ty <= 65; ty++) {
    const band = Math.floor((ty - 58) / 2);
    const westCropId = westCrops[band] ?? 'jagung_manis';
    const westCrop = CROPS[westCropId];
    for (let tx = 23; tx <= 28; tx++) {
      plots.push({
        key: `AREA_3A_WEST:${tx}:${ty}`,
        scene: 'FARM',
        tx,
        ty,
        tilled: true,
        watered: true,
        fertilized: false,
        dryDays: 0,
        cropId: westCropId,
        growthProgress: westCrop ? westCrop.growthDays : 4,
        readyToHarvest: true,
        wilted: false,
      });
    }
    const eastCropId = eastCrops[band] ?? 'tomat_lokal';
    const eastCrop = CROPS[eastCropId];
    for (let tx = 31; tx <= 36; tx++) {
      plots.push({
        key: `AREA_3A_WEST:${tx}:${ty}`,
        scene: 'FARM',
        tx,
        ty,
        tilled: true,
        watered: true,
        fertilized: false,
        dryDays: 0,
        cropId: eastCropId,
        growthProgress: eastCrop ? eastCrop.growthDays : 4,
        readyToHarvest: true,
        wilted: false,
      });
    }
  }
  return plots;
})();
import { getCachedWellSprite, preloadWellSprite } from '../utils/spriteLoader';
import { ARCADE_ARENA_BOUNDS, ArcadeMatchSnapshot } from '../types/arcade';
import {
  drawArcadeArenaCliffStatic,
  drawArcadeArenaEffects,
  drawArcadeArenaRingRopes,
  drawArenaFighterEntity,
  drawArenaPartnerEntity,
} from './arcadeRenderer';


export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'DUST' | 'WATER' | 'SPARKLE' | 'LEAF' | 'SEED' | 'FIREFLY' | 'TEXT' | 'SMOKE' | 'STEAM';
  text?: string;
  gravity?: number;
  groundY?: number;
}

export interface TileEffect {
  tx: number;
  ty: number;
  kind: 'TILL' | 'PLANT' | 'FERTILIZE' | 'WATER' | 'HARVEST' | 'CLEAR';
  life: number;
  maxLife: number;
}

export type FacingDir = 'DOWN' | 'UP' | 'LEFT' | 'RIGHT';

export interface RiverFish {
  id: string;
  kind: 'ikan_wader' | 'ikan_lele' | 'ikan_tomang';
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface RenderState {
  scene: SceneId;
  season: Season;
  dayInSeason?: number;
  weather: WeatherType;
  timeMinutes: number;
  playerX: number;
  playerY: number;
  facingDir: FacingDir;
  isMoving: boolean;
  walkCycle: number;
  actionKind: PlayerActionKind;
  actionProgress: number; // 0..1 when performing an action
  isBathing: boolean;
  isWading?: boolean;
  selectedItemId: string;
  plots: Record<string, PlotState>;
  worldObjects: WorldObject[];
  particles: Particle[];
  tileEffects?: TileEffect[];
  hoveredTile: { tx: number; ty: number } | null;
  moveTarget: { x: number; y: number } | null;
  cameraX: number;
  cameraY: number;
  zoom?: number;
  shakeAmount: number;
  elapsedTime: number;
  robot?: RobotDrawParams | null;
  vidia?: VidiaDrawParams | null;
  nidya?: NidyaDrawParams | null;
  wahyu?: WahyuDrawParams | null;
  bangDwi?: BangDwiDrawParams | null;
  tetehTina?: TetehTinaDrawParams | null;
  pakHarto?: HartoRiniCharDrawParams | null;
  buRini?: HartoRiniCharDrawParams | null;
  buNurwati?: BuNurwatiDrawParams | null;
  joni?: JoniDrawParams | null;
  pakWandi?: PakWandiDrawParams | null;
  maharani?: MaharaniDrawParams | null;
  riana?: RianaDrawParams | null;
  pakSeno?: PakSenoDrawParams | null;
  robotApi?: RobotApiDrawParams | null;
  projectiles?: CombatProjectile[];
  riverFish?: RiverFish[];
  senoAnimals?: LivestockAnimal[];
  expandedFarmBuilt?: boolean;
  buildFarmDaysLeft?: number;
  soldAssets?: SoldAssetsState;
  arcadeArena?: {
    snapshot: ArcadeMatchSnapshot;
    localUid: string;
  } | null;
}

function getSkyColorForTime(timeMinutes: number, weather: WeatherType): { overlay: string; nightAlpha: number } {
  let nightAlpha = 0;
  let overlay = 'rgba(0,0,0,0)';

  if (timeMinutes < 480) {
    const t = (timeMinutes - 360) / 120;
    overlay = `rgba(255, 190, 110, ${(1 - t) * 0.16})`;
  } else if (timeMinutes < 930) {
    overlay = 'rgba(0,0,0,0)';
  } else if (timeMinutes < 1110) {
    const t = (timeMinutes - 930) / 180;
    const duskAlpha = t < 0.6 ? (t / 0.6) * 0.24 : 0.24;
    const nightMix = t > 0.6 ? ((t - 0.6) / 0.4) * 0.35 : 0;
    nightAlpha = nightMix;
    overlay = `rgba(234, 88, 12, ${duskAlpha * (1 - nightMix)})`;
  } else if (timeMinutes < 1260) {
    const t = Math.min(1, (timeMinutes - 1110) / 150);
    nightAlpha = 0.35 + t * 0.35;
  } else if (timeMinutes < 1680) {
    // 21:00..04:00 malam pekat stabil
    nightAlpha = 0.70;
  } else {
    // 04:00..06:00 (1680..1800) gelap malam perlahan memudar menuju fajar 06:00
    const t = Math.min(1, (timeMinutes - 1680) / 120);
    nightAlpha = 0.70 * (1 - t);
    if (timeMinutes >= 1720) {
      const dawnT = (timeMinutes - 1720) / 80;
      overlay = `rgba(255, 180, 105, ${dawnT * 0.16})`;
    }
  }

  if (weather === 'HUJAN_DERAS') {
    nightAlpha = Math.max(nightAlpha, 0.24);
  } else if (weather === 'GERIMIS') {
    nightAlpha = Math.max(nightAlpha, 0.12);
  }

  return { overlay, nightAlpha };
}

function getGrassPalette(season: Season) {
  switch (season) {
    case 'MARENG':
      return { base: '#5B9A42', dark: '#427A2E', accent: '#75B454', light: '#8AD066' };
    case 'KEMARAU':
      return { base: '#8B9B42', dark: '#6E7C2B', accent: '#A8B153', light: '#C2C767' };
    case 'LABUH':
      return { base: '#4E944F', dark: '#377338', accent: '#68B064', light: '#81C87D' };
    case 'PENGHUJAN':
      return { base: '#3A8247', dark: '#276432', accent: '#4FA15D', light: '#68BE77' };
  }
}

function getWorldWind(wx: number, wy: number, t: number): number {
  return (
    Math.sin(t * 1.2 + wx * 0.015 + wy * 0.01) * 1.7 +
    Math.sin(t * 2.9 + wx * 0.045 - wy * 0.025) * 0.65
  );
}

function drawGrassTuft(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  wind: number,
  darkCol: string,
  lightCol: string
) {
  ctx.save();
  ctx.translate(x, y);
  const blades: [number, number, number][] = [
    [-3.2 * scale, -7.2 * scale, -2.2],
    [0, -9.5 * scale, 0.3],
    [3.1 * scale, -6.8 * scale, 2.4],
  ];
  ctx.lineCap = 'round';
  for (let i = 0; i < blades.length; i++) {
    const [tipX, tipY, lean] = blades[i];
    ctx.strokeStyle = i === 1 ? lightCol : darkCol;
    ctx.lineWidth = (i === 1 ? 1.7 : 1.4) * scale;
    ctx.beginPath();
    ctx.moveTo(lean * 0.4, 0);
    ctx.quadraticCurveTo(lean * 0.8 + wind * 0.5, tipY * 0.55, tipX + wind * 1.15, tipY);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBeachGrassClump(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  wind: number,
  dense = false
) {
  ctx.save();
  ctx.translate(x, y);

  // Warm sand shadow pocket beneath the coastal dune clump
  ctx.fillStyle = 'rgba(120, 86, 36, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 1.5 * scale, (dense ? 12 : 9) * scale, 3.6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  const blades: [number, number, number, string, number][] = dense
    ? [
        [-10.5, -10.0, -4.5, '#4D7C0F', 1.6],
        [-6.5, -14.5, -2.5, '#65A30D', 1.7],
        [-2.0, -17.0, -0.6, '#84CC16', 1.85],
        [2.2, -16.2, 1.0, '#A3E635', 1.75],
        [6.8, -13.8, 2.8, '#65A30D', 1.65],
        [10.2, -9.6, 4.4, '#CA8A04', 1.5],
        [0.4, -12.4, 1.5, '#D9B44A', 1.45],
      ]
    : [
        [-7.5, -9.2, -3.2, '#4D7C0F', 1.45],
        [-3.0, -13.4, -1.2, '#65A30D', 1.6],
        [1.0, -14.2, 0.6, '#84CC16', 1.65],
        [5.2, -11.5, 2.2, '#65A30D', 1.5],
        [8.0, -8.4, 3.6, '#CA8A04', 1.35],
      ];

  ctx.lineCap = 'round';
  for (const [tipX, tipY, baseX, col, lw] of blades) {
    const sx = tipX * scale + wind * 1.45;
    const sy = tipY * scale;
    ctx.strokeStyle = col;
    ctx.lineWidth = lw * scale;
    ctx.beginPath();
    ctx.moveTo(baseX * scale * 0.55, 0);
    ctx.quadraticCurveTo(baseX * scale * 0.9 + wind * 0.65, sy * 0.55, sx, sy);
    ctx.stroke();

    // Sea-oat wheat-like tip fleck on tall dune blades
    if (tipY <= -13) {
      ctx.fillStyle = '#EAB308';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 1.4 * scale, 2.2 * scale, (wind + tipX) * 0.04, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawTinyMeadowFlower(ctx: CanvasRenderingContext2D, x: number, y: number, wind: number, petalCol: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#365314';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.quadraticCurveTo(wind * 0.4, 0, wind * 0.8, -3);
  ctx.stroke();

  const fx = wind * 0.8;
  const fy = -3;
  ctx.fillStyle = petalCol;
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.ellipse(fx + Math.cos(a) * 2.1, fy + Math.sin(a) * 2.1, 1.8, 1.15, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(fx, fy, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawOrganicStone(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rot: number,
  topCol: string,
  baseCol: string,
  shadowCol: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(1.2, 2.1, rx * 1.02, ry * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();

  const g = ctx.createLinearGradient(-rx * 0.6, -ry, rx * 0.7, ry);
  g.addColorStop(0, topCol);
  g.addColorStop(0.55, baseCol);
  g.addColorStop(1, shadowCol);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-rx, 0);
  ctx.bezierCurveTo(-rx, -ry * 0.95, -rx * 0.2, -ry * 1.08, rx * 0.25, -ry * 0.92);
  ctx.bezierCurveTo(rx * 0.98, -ry * 0.75, rx * 1.06, ry * 0.25, rx * 0.72, ry * 0.82);
  ctx.bezierCurveTo(rx * 0.2, ry * 1.06, -rx * 0.85, ry * 0.88, -rx, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-rx * 0.55, -ry * 0.45);
  ctx.quadraticCurveTo(0, -ry * 0.78, rx * 0.5, -ry * 0.42);
  ctx.stroke();
  ctx.restore();
}

function drawNaturalSubstrateTile(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  tx: number,
  ty: number,
  state: RenderState
) {
  const s = TILE_SIZE;
  const pal = getGrassPalette(state.season);
  const hash = (tx * 73856093) ^ (ty * 19349663);
  const v = Math.abs(hash % 100);
  const v2 = Math.abs((hash >> 6) % 100);
  const fillTile = (x: number, y: number, w = s, h = s) => {
    ctx.fillRect(x - 0.45, y - 0.45, w + 0.9, h + 0.9);
  };

  if (state.scene === 'PEAK') {
    ctx.fillStyle = v % 3 === 0 ? '#2E3A4B' : '#2B3647';
    fillTile(px, py);
    if (v < 40) {
      drawOrganicStone(ctx, px + 14 + (v % 18), py + 16 + (v2 % 16), 9, 5.5, 0.15, '#475569', '#334155', '#1E293B');
    }
    return;
  }
  if (state.scene === 'CLIFF') {
    ctx.fillStyle = v % 3 === 0 ? '#3F4D61' : '#394659';
    fillTile(px, py);
    if (v < 45) {
      drawOrganicStone(ctx, px + 16 + (v % 16), py + 16 + (v2 % 16), 8.5, 5.2, 0.2, '#64748B', '#475569', '#1E293B');
    }
    return;
  }
  if (state.scene === 'AREA_3B') {
    ctx.fillStyle = v % 3 === 0 ? '#E8C67F' : '#DFBA6E';
    fillTile(px, py);
    if (v % 4 === 0) {
      ctx.strokeStyle = 'rgba(180, 130, 58, 0.18)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px + 6, py + 18 + (v2 % 12));
      ctx.quadraticCurveTo(px + 24, py + 14 + (v2 % 10), px + 42, py + 20 + (v % 10));
      ctx.stroke();
    }
    if (v < 16) {
      drawOrganicStone(ctx, px + 16 + (v % 16), py + 20 + (v2 % 12), 5.5, 3.4, 0.15, '#94A3B8', '#64748B', '#334155');
    }
    return;
  }
  if (state.scene === 'FOREST' || state.scene === 'LAB') {
    ctx.fillStyle = pal.dark;
    fillTile(px, py);
    if (v % 3 === 0) {
      ctx.fillStyle = 'rgba(10, 32, 16, 0.12)';
      ctx.beginPath();
      ctx.ellipse(px + 24, py + 26, 15, 10, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  ctx.fillStyle = v % 3 === 0 ? pal.accent : pal.base;
  fillTile(px, py);
  if (v % 4 === 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.beginPath();
    ctx.ellipse(px + 18 + (v % 12), py + 20 + (v2 % 12), 14, 9, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStaticTile(
  ctx: CanvasRenderingContext2D,
  tile: TileKind,
  tx: number,
  ty: number,
  px: number,
  py: number,
  state: RenderState
) {
  const s = TILE_SIZE;
  const fillTile = (x: number, y: number, w = s, h = s) => {
    ctx.fillRect(x - 0.35, y - 0.35, w + 0.7, h + 0.7);
  };
  const pal = getGrassPalette(state.season);
  const hash = (tx * 73856093) ^ (ty * 19349663);
  const v = Math.abs(hash % 100);
  const v2 = Math.abs((hash >> 6) % 100);

  switch (tile) {
    case 'GRASS':
    case 'DARK_GRASS':
    case 'DIRT_PATH':
    case 'WATER':
    case 'RIVER_WATER':
    case 'OCEAN_WATER':
    case 'BEACH_SAND':
    case 'RIVER_BANK':
    case 'MOUNTAIN_ROCK':
    case 'MOUNTAIN_MOSS':
    case 'CLIFF_HILL':
    case 'CLIFF_MOSS':
    case 'PEAK_CLIFF':
    case 'WOOD_BRIDGE': {
      // Base natural substrate; dynamic curved terrain layers & foliage are painted in Pass 2
      drawNaturalSubstrateTile(ctx, px, py, tx, ty, state);
      break;
    }
    case 'TAMBAK_POND': {
      const tiles = SCENE_MAPS[state.scene].tiles;
      const isWaterLink = (t?: TileKind) =>
        t === 'RIVER_WATER' || t === 'WATER' || t === 'WOOD_BRIDGE';
      const topTile = ty > 0 ? tiles[ty - 1]?.[tx] : undefined;
      const bottomTile = ty < tiles.length - 1 ? tiles[ty + 1]?.[tx] : undefined;
      const leftTile = tx > 0 ? tiles[ty]?.[tx - 1] : undefined;
      const rightTile = tx < tiles[0].length - 1 ? tiles[ty]?.[tx + 1] : undefined;

      const hasTop = topTile === 'TAMBAK_POND';
      const hasBottom = bottomTile === 'TAMBAK_POND';
      const hasLeft = leftTile === 'TAMBAK_POND';
      const hasRight = rightTile === 'TAMBAK_POND';

      const openTop = isWaterLink(topTile);
      const openBottom = isWaterLink(bottomTile);
      const openLeft = isWaterLink(leftTile);
      const openRight = isWaterLink(rightTile);

      // Rectangular aquaculture pond: brackish teal-emerald water below earthen dikes
      const pondG = ctx.createLinearGradient(px, py, px, py + s);
      pondG.addColorStop(0, '#1D6A68');
      pondG.addColorStop(1, '#145352');
      ctx.fillStyle = pondG;
      fillTile(px, py);

      // Subtle brackish sediment & algae mottling
      if (v < 45) {
        ctx.fillStyle = 'rgba(13, 59, 54, 0.34)';
        ctx.beginPath();
        ctx.ellipse(px + 12 + (v % 22), py + 14 + (v2 % 18), 8.5, 5.2, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (v2 < 30) {
        ctx.fillStyle = 'rgba(101, 163, 13, 0.16)';
        ctx.beginPath();
        ctx.ellipse(px + 18 + (v2 % 14), py + 22 + (v % 12), 6.2, 3.6, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Recessed dike embankment shadow & weathered bamboo lining along closed pond edges (skip open sluice mouths)
      if (!hasTop && !openTop) {
        ctx.fillStyle = 'rgba(20, 15, 10, 0.45)';
        ctx.fillRect(px, py, s, 6);
        ctx.fillStyle = '#785738';
        ctx.fillRect(px, py, s, 2.5);
      }
      if (!hasBottom && !openBottom) {
        ctx.fillStyle = 'rgba(255, 247, 237, 0.12)';
        ctx.fillRect(px, py + s - 3, s, 3);
        ctx.fillStyle = '#6B4E31';
        ctx.fillRect(px, py + s - 2, s, 2);
      }
      if (!hasLeft && !openLeft) {
        ctx.fillStyle = 'rgba(20, 15, 10, 0.36)';
        ctx.fillRect(px, py, 5, s);
        ctx.fillStyle = '#785738';
        ctx.fillRect(px, py, 2.5, s);
      }
      if (!hasRight && !openRight) {
        ctx.fillStyle = 'rgba(20, 15, 10, 0.24)';
        ctx.fillRect(px + s - 4, py, 4, s);
        ctx.fillStyle = '#6B4E31';
        ctx.fillRect(px + s - 2, py, 2, s);
      }

      // Timber sluice gate posts framing inflow/outflow mouths
      const drawBambooCorner = (bx: number, by: number, radius = 4) => {
        ctx.fillStyle = '#451A03';
        ctx.beginPath();
        ctx.arc(bx, by, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#B45309';
        ctx.beginPath();
        ctx.arc(bx, by - 1, radius * 0.72, 0, Math.PI * 2);
        ctx.fill();
      };
      if (openTop) {
        if (!isWaterLink(tiles[ty - 1]?.[tx - 1])) drawBambooCorner(px + 2, py + 3, 4.4);
        if (!isWaterLink(tiles[ty - 1]?.[tx + 1])) drawBambooCorner(px + s - 2, py + 3, 4.4);
      }
      if (openBottom) {
        if (!isWaterLink(tiles[ty + 1]?.[tx - 1])) drawBambooCorner(px + 2, py + s - 3, 4.4);
        if (!isWaterLink(tiles[ty + 1]?.[tx + 1])) drawBambooCorner(px + s - 2, py + s - 3, 4.4);
      }
      if (openLeft) {
        if (!isWaterLink(tiles[ty - 1]?.[tx - 1])) drawBambooCorner(px + 3, py + 2, 4.4);
        if (!isWaterLink(tiles[ty + 1]?.[tx - 1])) drawBambooCorner(px + 3, py + s - 2, 4.4);
      }
      if (openRight) {
        if (!isWaterLink(tiles[ty - 1]?.[tx + 1])) drawBambooCorner(px + s - 3, py + 2, 4.4);
        if (!isWaterLink(tiles[ty + 1]?.[tx + 1])) drawBambooCorner(px + s - 3, py + s - 2, 4.4);
      }

      if (!hasTop && !openTop && !hasLeft && !openLeft) drawBambooCorner(px + 5, py + 5);
      if (!hasTop && !openTop && !hasRight && !openRight) drawBambooCorner(px + s - 5, py + 5);
      if (!hasBottom && !openBottom && !hasLeft && !openLeft) drawBambooCorner(px + 5, py + s - 5);
      if (!hasBottom && !openBottom && !hasRight && !openRight) drawBambooCorner(px + s - 5, py + s - 5);
      break;
    }
    case 'STONE_ROAD': {
      ctx.fillStyle = '#857C6E';
      fillTile(px, py);
      // Irregular 2.5D polygonal flagstones with beveled tops & mortar crevices
      const stones: [number, number, number, number, number][] = [
        [px + 13, py + 13, 10.5, 8.5, 0.1],
        [px + 34, py + 14, 9.8, 8.2, -0.15],
        [px + 15, py + 34, 11.2, 8.5, -0.08],
        [px + 36, py + 35, 8.5, 8.2, 0.18],
      ];
      for (let i = 0; i < stones.length; i++) {
        const [sx, sy, rx, ry, rot] = stones[i];
        const shade = (v + i) % 2 === 0;
        drawOrganicStone(
          ctx,
          sx,
          sy,
          rx,
          ry,
          rot,
          shade ? '#D6CFC2' : '#C7BFA9',
          shade ? '#ACA393' : '#9E9484',
          '#575147'
        );
      }
      if (v < 34) {
        ctx.fillStyle = '#4D7C0F';
        ctx.beginPath();
        ctx.ellipse(px + 24, py + 23, 4.5, 2.8, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'ASPHALT_ROAD': {
      const tiles = SCENE_MAPS[state.scene].tiles;
      const h = tiles.length;
      const w = tiles[0].length;
      const tileAt = (nx: number, ny: number): TileKind | undefined =>
        ny >= 0 && ny < h && nx >= 0 && nx < w ? tiles[ny][nx] : undefined;
      const isAsphalt = (nx: number, ny: number): boolean => tileAt(nx, ny) === 'ASPHALT_ROAD';
      const isOpenEdge = (t?: TileKind): boolean =>
        t === undefined ||
        t === 'ASPHALT_ROAD' ||
        t === 'WOOD_BRIDGE' ||
        t === 'PAVED_ROCK' ||
        t === 'LAB_FLOOR' ||
        t === 'DOOR' ||
        t === 'DIRT_PATH';

      const topT = tileAt(tx, ty - 1);
      const botT = tileAt(tx, ty + 1);
      const leftT = tileAt(tx - 1, ty);
      const rightT = tileAt(tx + 1, ty);

      const n = topT === 'ASPHALT_ROAD';
      const sN = botT === 'ASPHALT_ROAD';
      const wN = leftT === 'ASPHALT_ROAD';
      const eN = rightT === 'ASPHALT_ROAD';

      // Dark grey asphalt base surface with smooth slate tone
      const aspG = ctx.createLinearGradient(px, py, px + s, py + s);
      aspG.addColorStop(0, '#374151');
      aspG.addColorStop(0.55, '#2E3744');
      aspG.addColorStop(1, '#28313D');
      ctx.fillStyle = aspG;
      fillTile(px, py);

      // Subtle mineral aggregate micro-flecks for realistic asphalt grain
      for (let i = 0; i < 8; i++) {
        const fh = Math.abs((tx * 31337 + ty * 7919 + i * 104729) % 997);
        const fx = px + 4 + (fh % (s - 8));
        const fy = py + 4 + (Math.floor(fh / 17) % (s - 8));
        ctx.fillStyle = i % 3 === 0 ? 'rgba(226, 232, 240, 0.065)' : 'rgba(15, 23, 42, 0.2)';
        ctx.fillRect(fx, fy, 1.4, 1.4);
      }

      // Outer thin concrete sidewalks / curbs (trotoar tipis) & white edge markings
      const curbN = !isOpenEdge(topT);
      const curbS = !isOpenEdge(botT);
      const curbW = !isOpenEdge(leftT);
      const curbE = !isOpenEdge(rightT);
      const cw = 5;

      // White edge lines just inside the outer curbs
      ctx.fillStyle = 'rgba(248, 250, 252, 0.62)';
      if (curbN) {
        const x0 = curbW ? 7.5 : 0;
        const x1 = curbE ? s - 7.5 : s;
        if (x1 > x0) ctx.fillRect(px + x0, py + cw + 2.2, x1 - x0, 1.4);
      }
      if (curbS) {
        const x0 = curbW ? 7.5 : 0;
        const x1 = curbE ? s - 7.5 : s;
        if (x1 > x0) ctx.fillRect(px + x0, py + s - cw - 3.6, x1 - x0, 1.4);
      }
      if (curbW) {
        const y0 = curbN ? 7.5 : 0;
        const y1 = curbS ? s - 7.5 : s;
        if (y1 > y0) ctx.fillRect(px + cw + 2.2, py + y0, 1.4, y1 - y0);
      }
      if (curbE) {
        const y0 = curbN ? 7.5 : 0;
        const y1 = curbS ? s - 7.5 : s;
        if (y1 > y0) ctx.fillRect(px + s - cw - 3.6, py + y0, 1.4, y1 - y0);
      }

      // Draw sidewalk curb concrete bands
      if (curbN) {
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(px, py, s, cw - 1);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(px + (curbW ? cw - 1 : 0), py + cw - 1, s - (curbW ? cw - 1 : 0) - (curbE ? cw - 1 : 0), 1.2);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
        ctx.fillRect(px + 24, py, 1, cw - 1);
      }
      if (curbS) {
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(px, py + s - cw + 1, s, cw - 1);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(px + (curbW ? cw - 1 : 0), py + s - cw, s - (curbW ? cw - 1 : 0) - (curbE ? cw - 1 : 0), 1.2);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
        ctx.fillRect(px + 24, py + s - cw + 1, 1, cw - 1);
      }
      if (curbW) {
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(px, py, cw - 1, s);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(px + cw - 1, py + (curbN ? cw - 1 : 0), 1.2, s - (curbN ? cw - 1 : 0) - (curbS ? cw - 1 : 0));
        ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
        ctx.fillRect(px, py + 24, cw - 1, 1);
      }
      if (curbE) {
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(px + s - cw + 1, py, cw - 1, s);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(px + s - cw, py + (curbN ? cw - 1 : 0), 1.2, s - (curbN ? cw - 1 : 0) - (curbS ? cw - 1 : 0));
        ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
        ctx.fillRect(px + s - cw + 1, py + 24, cw - 1, 1);
      }

      // Inner-corner curb caps & edge-line fillets at 90-degree bends & T-junctions
      const drawInnerCornerCurb = (cx: number, cy: number, ex: number, ey: number, shade: string) => {
        ctx.fillStyle = shade;
        ctx.fillRect(cx, cy, cw - 1, cw - 1);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(ex, ey, 1.4, 1.4);
      };
      if (n && wN && !isOpenEdge(tileAt(tx - 1, ty - 1))) {
        drawInnerCornerCurb(px, py, px + cw - 1, py + cw - 1, '#CBD5E1');
        ctx.fillStyle = 'rgba(248, 250, 252, 0.62)';
        ctx.fillRect(px + cw + 2.2, py + cw + 2.2, 1.6, 1.6);
      }
      if (n && eN && !isOpenEdge(tileAt(tx + 1, ty - 1))) {
        drawInnerCornerCurb(px + s - cw + 1, py, px + s - cw, py + cw - 1, '#94A3B8');
        ctx.fillStyle = 'rgba(248, 250, 252, 0.62)';
        ctx.fillRect(px + s - cw - 3.6, py + cw + 2.2, 1.6, 1.6);
      }
      if (sN && wN && !isOpenEdge(tileAt(tx - 1, ty + 1))) {
        drawInnerCornerCurb(px, py + s - cw + 1, px + cw - 1, py + s - cw, '#94A3B8');
        ctx.fillStyle = 'rgba(248, 250, 252, 0.62)';
        ctx.fillRect(px + cw + 2.2, py + s - cw - 3.6, 1.6, 1.6);
      }
      if (sN && eN && !isOpenEdge(tileAt(tx + 1, ty + 1))) {
        drawInnerCornerCurb(px + s - cw + 1, py + s - cw + 1, px + s - cw, py + s - cw, '#94A3B8');
        ctx.fillStyle = 'rgba(248, 250, 252, 0.62)';
        ctx.fillRect(px + s - cw - 3.6, py + s - cw - 3.6, 1.6, 1.6);
      }

      // 2-lane white dashed center divider (garis marka putih pemisah ruas kiri & kanan)
      ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
      const isLeftLaneVertical = !wN && eN && !isAsphalt(tx + 2, ty);
      const isRightLaneVertical = wN && !eN && !isAsphalt(tx - 2, ty);
      const isTopLaneHorizontal = !n && sN && !isAsphalt(tx, ty + 2);
      const isBottomLaneHorizontal = n && !sN && !isAsphalt(tx, ty - 2);

      if (isLeftLaneVertical) {
        ctx.fillRect(px + s - 1.3, py + 4, 1.3, 14);
        ctx.fillRect(px + s - 1.3, py + 28, 1.3, 14);
      } else if (isRightLaneVertical) {
        ctx.fillRect(px, py + 4, 1.3, 14);
        ctx.fillRect(px, py + 28, 1.3, 14);
      } else if (isTopLaneHorizontal) {
        ctx.fillRect(px + 4, py + s - 1.3, 14, 1.3);
        ctx.fillRect(px + 28, py + s - 1.3, 14, 1.3);
      } else if (isBottomLaneHorizontal) {
        ctx.fillRect(px + 4, py, 14, 1.3);
        ctx.fillRect(px + 28, py, 14, 1.3);
      } else if (n && sN && wN && eN) {
        // Curved dashed center divider inside pure 2-lane 90-degree bends
        let arcCx = 0;
        let arcCy = 0;
        let a1 = 0;
        let a2 = 0;
        let hasBendArc = false;
        if (!isAsphalt(tx - 1, ty + 1) && !isAsphalt(tx + 2, ty - 1) && !isAsphalt(tx + 1, ty - 2)) {
          arcCx = px;
          arcCy = py + s;
          a1 = -Math.PI * 0.5;
          a2 = 0;
          hasBendArc = true;
        } else if (!isAsphalt(tx + 1, ty + 1) && !isAsphalt(tx - 2, ty - 1) && !isAsphalt(tx - 1, ty - 2)) {
          arcCx = px + s;
          arcCy = py + s;
          a1 = Math.PI;
          a2 = Math.PI * 1.5;
          hasBendArc = true;
        } else if (!isAsphalt(tx - 1, ty - 1) && !isAsphalt(tx + 2, ty + 1) && !isAsphalt(tx + 1, ty + 2)) {
          arcCx = px;
          arcCy = py;
          a1 = 0;
          a2 = Math.PI * 0.5;
          hasBendArc = true;
        } else if (!isAsphalt(tx + 1, ty - 1) && !isAsphalt(tx - 2, ty + 1) && !isAsphalt(tx - 1, ty + 2)) {
          arcCx = px + s;
          arcCy = py;
          a1 = Math.PI * 0.5;
          a2 = Math.PI;
          hasBendArc = true;
        }
        if (hasBendArc) {
          ctx.save();
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.9)';
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'butt';
          ctx.setLineDash([12, 9]);
          ctx.lineDashOffset = -3;
          ctx.beginPath();
          ctx.arc(arcCx, arcCy, s, a1, a2);
          ctx.stroke();
          ctx.restore();
        }
      }
      break;
    }
    case 'PAVED_ROCK': {
      // Tanah berbatu yang dipaving: compact rocky-earth mortar bed with flat fitted paving stones
      const prG = ctx.createLinearGradient(px, py, px + s, py + s);
      prG.addColorStop(0, '#8A7E6D');
      prG.addColorStop(1, '#736859');
      ctx.fillStyle = prG;
      fillTile(px, py);

      const pavers: [number, number, number, number, number][] = [
        [px + 12, py + 12, 9.5, 7.6, 0.08],
        [px + 35, py + 13, 9.2, 7.8, -0.12],
        [px + 23, py + 24, 8.8, 7.0, 0.04],
        [px + 12, py + 36, 9.6, 7.4, -0.09],
        [px + 35, py + 36, 9.4, 7.6, 0.14],
      ];
      for (let i = 0; i < pavers.length; i++) {
        const [sx, sy, rx, ry, rot] = pavers[i];
        const tone = (v + i * 3) % 3;
        drawOrganicStone(
          ctx,
          sx,
          sy,
          rx,
          ry,
          rot,
          tone === 0 ? '#D6D3CD' : tone === 1 ? '#C7C1B5' : '#B8B0A2',
          tone === 0 ? '#A8A29E' : tone === 1 ? '#9A9387' : '#8C8478',
          '#57534E'
        );
      }
      break;
    }
    case 'PLAZA_GRASS': {
      // Manicured emerald Alun-Alun square lawn (animated tufts/flowers drawn dynamically)
      const stripe = (tx + ty) % 2 === 0;
      ctx.fillStyle = stripe ? '#5EA544' : '#53963B';
      fillTile(px, py);
      break;
    }
    case 'LAB_FLOOR': {
      const cg = ctx.createLinearGradient(px, py, px + s, py + s);
      cg.addColorStop(0, v % 2 === 0 ? '#778599' : '#69778C');
      cg.addColorStop(1, '#526072');
      ctx.fillStyle = cg;
      fillTile(px, py);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
      if (v < 36) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.26)';
        ctx.beginPath();
        ctx.moveTo(px + 8, py + 14 + (v % 12));
        ctx.lineTo(px + 20, py + 18 + (v % 10));
        ctx.lineTo(px + 28, py + 12 + (v2 % 14));
        ctx.stroke();
        ctx.fillStyle = '#4D7C0F';
        ctx.beginPath();
        ctx.ellipse(px + 14 + (v % 18), py + 16 + (v2 % 16), 5.5, 2.8, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'FARM_ZONE': {
      const fg = ctx.createLinearGradient(px, py, px + s, py + s);
      fg.addColorStop(0, '#96764E');
      fg.addColorStop(1, '#82633D');
      ctx.fillStyle = fg;
      fillTile(px, py);
      if (v < 35) {
        ctx.fillStyle = 'rgba(65, 45, 22, 0.22)';
        ctx.beginPath();
        ctx.ellipse(px + 12 + (v % 22), py + 14 + (v2 % 20), 2.8, 1.8, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'VOLCANIC_ZONE': {
      const tiles = SCENE_MAPS[state.scene].tiles;
      const hasTop = ty > 0 && tiles[ty - 1]?.[tx] === 'VOLCANIC_ZONE';
      const hasBottom = ty < tiles.length - 1 && tiles[ty + 1]?.[tx] === 'VOLCANIC_ZONE';
      const hasLeft = tx > 0 && tiles[ty]?.[tx - 1] === 'VOLCANIC_ZONE';
      const hasRight = tx < tiles[0].length - 1 && tiles[ty]?.[tx + 1] === 'VOLCANIC_ZONE';

      // Seamless rich volcanic loam bed (no per-tile diagonal grid seams)
      ctx.fillStyle = v % 3 === 0 ? '#5C4132' : '#563C2E';
      fillTile(px, py);

      // Subtle tilled soil rows & organic volcanic mineral flecks
      ctx.fillStyle = 'rgba(38, 24, 17, 0.22)';
      ctx.fillRect(px, py + 11, s, 2.2);
      ctx.fillRect(px, py + 27, s, 2.2);
      ctx.fillRect(px, py + 41, s, 2.0);
      ctx.fillStyle = 'rgba(138, 102, 80, 0.16)';
      ctx.fillRect(px, py + 9, s, 1.5);
      ctx.fillRect(px, py + 25, s, 1.5);
      ctx.fillRect(px, py + 39, s, 1.5);

      if (v < 45) {
        ctx.fillStyle = 'rgba(217, 179, 130, 0.12)';
        ctx.beginPath();
        ctx.ellipse(px + 10 + (v % 26), py + 12 + (v2 % 22), 2.4, 1.5, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      if (v2 < 35) {
        ctx.fillStyle = 'rgba(42, 26, 18, 0.28)';
        ctx.beginPath();
        ctx.ellipse(px + 16 + (v2 % 20), py + 20 + (v % 18), 2.0, 1.3, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle 2.5D perimeter bevel along outer edges of each plot block
      if (!hasTop) {
        ctx.fillStyle = 'rgba(255, 228, 196, 0.12)';
        ctx.fillRect(px, py, s, 4);
      }
      if (!hasBottom) {
        ctx.fillStyle = 'rgba(20, 12, 8, 0.28)';
        ctx.fillRect(px, py + s - 4, s, 4);
      }
      if (!hasLeft) {
        ctx.fillStyle = 'rgba(255, 228, 196, 0.08)';
        ctx.fillRect(px, py, 3.5, s);
      }
      if (!hasRight) {
        ctx.fillStyle = 'rgba(20, 12, 8, 0.22)';
        ctx.fillRect(px + s - 3.5, py, 3.5, s);
      }
      break;
    }
    case 'MYSTERIOUS_CAVE': {
      ctx.fillStyle = '#2B3647';
      fillTile(px, py);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(px + 2, py + 2, s - 4, s - 6);
      break;
    }
    case 'FENCE': {
      ctx.fillStyle = pal.dark;
      fillTile(px, py);
      if (isTernakSenoKandangTile(state.scene, tx, ty)) {
        break;
      }
      // Cast shadow on grass
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.fillRect(px + 4, py + s - 8, s - 6, 7);
      // Horizontal beveled rails
      for (const ry of [py + 13, py + 28]) {
        const rg = ctx.createLinearGradient(0, ry, 0, ry + 7);
        rg.addColorStop(0, '#925B33');
        rg.addColorStop(1, '#5C3A21');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.roundRect(px + 2, ry, s - 4, 7, 2);
        ctx.fill();
      }
      // Chamfered vertical fence posts
      for (const postX of [px + 7, px + s - 17]) {
        const pg = ctx.createLinearGradient(postX, 0, postX + 10, 0);
        pg.addColorStop(0, '#A47148');
        pg.addColorStop(0.55, '#784A28');
        pg.addColorStop(1, '#432818');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.roundRect(postX, py + 5, 10, s - 8, 3);
        ctx.fill();
      }
      break;
    }
    case 'IRON_FENCE': {
      ctx.fillStyle = pal.dark;
      fillTile(px, py);
      // Stone plinth curb under wrought-iron fence
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.fillRect(px, py + s - 10, s, 8);
      ctx.fillStyle = '#64748B';
      ctx.fillRect(px, py + s - 13, s, 6);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(px, py + s - 13, s, 2);
      if (ty === 9) {
        const labTiles = SCENE_MAPS[state.scene].tiles;
        drawIronFenceBars(
          ctx,
          tx,
          ty,
          px,
          py,
          tx > 0 && labTiles[ty][tx - 1] === 'IRON_FENCE',
          tx < labTiles[0].length - 1 && labTiles[ty][tx + 1] === 'IRON_FENCE',
          false,
          ty < labTiles.length - 1 && labTiles[ty + 1][tx] === 'IRON_FENCE',
          state
        );
      }
      break;
    }
    case 'SIGN': {
      drawNaturalSubstrateTile(ctx, px, py, tx, ty, state);
      break;
    }
    case 'WELL': {
      ctx.fillStyle = '#C9A472';
      fillTile(px, py);
      if (v < 50) {
        drawOrganicStone(ctx, px + 10 + (v % 24), py + 12 + (v2 % 22), 3.2, 2.1, 0.2, '#D6C6AA', '#A89472', '#78674B');
      }
      break;
    }
    case 'HOUSE_ROOF':
    case 'HOUSE_WALL': {
      ctx.fillStyle = pal.base;
      fillTile(px, py);
      break;
    }
    case 'DOOR': {
      if (state.scene === 'HOUSE') {
        drawHouseTileBase(ctx, tile, tx, ty, px, py);
      } else {
        ctx.fillStyle = '#C9A472';
        fillTile(px, py);
      }
      break;
    }
    case 'WALL':
    case 'BATH_FLOOR':
    case 'WOOD_FLOOR_BED':
    case 'WOOD_FLOOR_MAIN':
    case 'RUG':
    case 'FURNITURE_BED':
    case 'FURNITURE_PC':
    case 'FURNITURE_FRIDGE':
    case 'FURNITURE_CABINET':
    case 'FURNITURE_SOFA':
    case 'FURNITURE_KITCHEN':
    case 'FURNITURE_SHELF':
    case 'FURNITURE_BATH_POOL':
    case 'FURNITURE_BATH_VANITY':
    case 'FURNITURE_WC': {
      drawHouseTileBase(ctx, tile, tx, ty, px, py);
      break;
    }
  }
}

function drawIronFenceBars(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  px: number,
  py: number,
  hasLeft: boolean,
  hasRight: boolean,
  hasUp: boolean,
  hasDown: boolean,
  state: RenderState
) {
  const s = TILE_SIZE;
  const isGatePillar = ty === 22 && (tx === 23 || tx === 26);
  const isCorner = (hasUp || hasDown) && (hasLeft || hasRight);
  const isHorizontal = hasLeft || hasRight;
  const isVertical = hasUp || hasDown;
  const isDark = state.timeMinutes >= 1020;

  ctx.save();

  // Horizontal wrought-iron rails + vertical spear pickets
  if (isHorizontal) {
    const startX = hasLeft ? px : px + s * 0.5;
    const endX = hasRight ? px + s : px + s * 0.5;
    // Upper and lower iron rails
    for (const ry of [py + 12, py + s - 15]) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(startX, ry, endX - startX, 4);
      ctx.fillStyle = '#475569';
      ctx.fillRect(startX, ry, endX - startX, 1.5);
    }
    // Pointed wrought-iron pickets
    for (const ox of [8, 20, 32, 44]) {
      const bx = px + ox;
      if (bx < startX + 2 || bx > endX - 2) continue;
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(bx - 1.6, py + 5, 3.2, s - 16);
      ctx.fillStyle = '#64748B';
      ctx.fillRect(bx - 0.7, py + 6, 1.2, s - 18);
      // Spear finial tip
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.moveTo(bx, py + 1);
      ctx.lineTo(bx + 2.6, py + 6);
      ctx.lineTo(bx - 2.6, py + 6);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Vertical side spans (connecting north-south)
  if (isVertical && !isHorizontal) {
    const railX = px + s * 0.5 - 3;
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(railX, py, 6, s);
    ctx.fillStyle = '#475569';
    ctx.fillRect(railX + 1, py, 2, s);
    for (const oy of [6, 20, 34]) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(railX - 2, py + oy, 10, 4);
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.arc(railX + 3, py + oy - 1, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Stone & iron structural pillars on corners and flanking the Lab front gate
  if (isCorner || isGatePillar) {
    const postX = isGatePillar ? (tx === 23 ? px + s - 15 : px + 1) : px + s * 0.5 - 7;
    const postW = 14;
    const postY = py + 2;
    const postH = s - 10;

    const pg = ctx.createLinearGradient(postX, postY, postX + postW, postY);
    pg.addColorStop(0, '#94A3B8');
    pg.addColorStop(0.5, '#64748B');
    pg.addColorStop(1, '#334155');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.roundRect(postX, postY, postW, postH, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Stone cap + glowing security beacon on gate pillars
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.roundRect(postX - 2, postY - 3, postW + 4, 5, 2);
    ctx.fill();

    if (isGatePillar) {
      const lx = postX + postW * 0.5;
      const ly = postY - 8;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(lx - 4, ly, 8, 6);
      ctx.fillStyle = isDark ? '#5EEAD4' : '#38BDF8';
      ctx.fillRect(lx - 2.5, ly + 1, 5, 4);
      if (isDark) {
        const aura = ctx.createRadialGradient(lx, ly + 3, 2, lx, ly + 3, 28);
        aura.addColorStop(0, 'rgba(45, 212, 191, 0.48)');
        aura.addColorStop(1, 'rgba(45, 212, 191, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(lx, ly + 3, 28, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.restore();
}

function drawWellStructure(ctx: CanvasRenderingContext2D, px: number, py: number) {
  const w = TILE_SIZE * 2; // 96px (2x2 tile footprint)
  const cx = px + w / 2;
  const bottomY = py + w + 2;

  const wellSprite = getCachedWellSprite();
  if (!wellSprite) {
    void preloadWellSprite();
  }

  ctx.save();

  // Soft ground contact shadow beneath the circular stone paver base
  const shadowG = ctx.createRadialGradient(cx + 2, bottomY - 12, 10, cx + 2, bottomY - 10, 56);
  shadowG.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
  shadowG.addColorStop(0.7, 'rgba(15, 23, 42, 0.14)');
  shadowG.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = shadowG;
  ctx.beginPath();
  ctx.ellipse(cx + 2, bottomY - 10, 54, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  if (wellSprite) {
    const drawW = w * 1.15;
    const drawH = drawW * (wellSprite.height / wellSprite.width);
    const drawX = cx - drawW / 2;
    const drawY = bottomY - drawH;
    ctx.drawImage(wellSprite, drawX, drawY, drawW, drawH);
    ctx.restore();
    return;
  }

  // Minimal fallback while the well image loads
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.ellipse(cx, bottomY - 18, 38, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0284C7';
  ctx.beginPath();
  ctx.ellipse(cx, bottomY - 22, 24, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPeakHighlandsAndCaveStatic(ctx: CanvasRenderingContext2D, state: RenderState) {
  const s = TILE_SIZE;
  const pal = getGrassPalette(state.season);
  const w = 42 * s;
  const h = 42 * s;

  // 1. Deeper North Valley Retaining Cliff & Elevated Area 4B Horizon (tx: 0..10 & tx: 14..41)
  const drawNorthRidge = (xStart: number, xEnd: number) => {
    const ridgeH = 2.08 * s;
    const meadowRimY = 0.46 * s;

    // Deep cast shadow at cliff foot inside low Area 4A valley basin
    const footShadow = ctx.createLinearGradient(0, ridgeH - 4, 0, ridgeH + 18);
    footShadow.addColorStop(0, 'rgba(15, 23, 42, 0.56)');
    footShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = footShadow;
    ctx.fillRect(xStart, ridgeH - 4, xEnd - xStart, 22);

    // Steep stratified slate cliff face descending from Area 4B down into Area 4A
    const rg = ctx.createLinearGradient(0, meadowRimY, 0, ridgeH);
    rg.addColorStop(0, '#64748B');
    rg.addColorStop(0.35, '#475569');
    rg.addColorStop(0.75, '#334155');
    rg.addColorStop(1, '#1E293B');
    ctx.fillStyle = rg;
    ctx.fillRect(xStart, meadowRimY - 2, xEnd - xStart, ridgeH - meadowRimY + 2);

    for (let x = xStart + 22; x < xEnd - 16; x += 42) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
      ctx.fillRect(x - 9, meadowRimY + 6, 14, ridgeH - meadowRimY - 16);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.52)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 7, meadowRimY + 4);
      ctx.lineTo(x + 5, ridgeH - 4);
      ctx.stroke();
      drawOrganicStone(ctx, x, ridgeH - 6, 18, 9.5, 0.08, '#64748B', '#475569', '#1E293B');
    }

    // Elevated Area 4B sunlit green valley meadow rim peeking above the north cliff crest
    const upper4BG = ctx.createLinearGradient(0, 0, 0, meadowRimY + 6);
    upper4BG.addColorStop(0, pal.base);
    upper4BG.addColorStop(0.65, pal.dark);
    upper4BG.addColorStop(1, '#365314');
    ctx.fillStyle = upper4BG;
    ctx.beginPath();
    ctx.moveTo(xStart, 0);
    ctx.lineTo(xEnd, 0);
    for (let x = xEnd; x >= xStart; x -= 18) {
      ctx.lineTo(x, meadowRimY + Math.sin(x * 0.11) * 4.5);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(xStart, 6);
    ctx.lineTo(xEnd, 6);
    ctx.stroke();
  };
  drawNorthRidge(0, 10.88 * s);
  drawNorthRidge(14.12 * s, 19.95 * s);
  drawNorthRidge(22.05 * s, 38.85 * s);

  // North Valley Waterfall cascading down from higher AREA 4B through canyon gorge (tx: 11..13)
  const northFallLeft = 10.92 * s;
  const northFallRight = 14.08 * s;
  const nwG = ctx.createLinearGradient(0, 0, 0, 2.35 * s);
  nwG.addColorStop(0, '#0284C7');
  nwG.addColorStop(0.55, '#38BDF8');
  nwG.addColorStop(1, 'rgba(186, 230, 253, 0.72)');
  ctx.fillStyle = nwG;
  ctx.beginPath();
  ctx.roundRect(northFallLeft + 3, -2, northFallRight - northFallLeft - 6, 2.25 * s, 6);
  ctx.fill();

  ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
  for (const fx of [11.6 * s, 12.5 * s, 13.4 * s]) {
    ctx.beginPath();
    ctx.ellipse(fx, 2.08 * s, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawOrganicStone(ctx, northFallLeft - 4, 1.9 * s, 14, 10, -0.2, '#94A3B8', '#475569', '#1E293B');
  drawOrganicStone(ctx, northFallRight + 4, 1.9 * s, 14, 10, 0.2, '#94A3B8', '#475569', '#1E293B');

  // Steep Ascending 2.5D Earth-and-Stone Stairway climbing UP north to higher Area 4B (tx: 20..21)
  const nStairLeft = 20 * s;
  const nStairRight = 22 * s;
  const nStairW = nStairRight - nStairLeft;
  const nStairTopY = 0.06 * s;
  const nStairBotY = 2.22 * s;
  const nSteps = 6;
  const nStepH = (nStairBotY - nStairTopY) / nSteps;

  ctx.fillStyle = '#57534E';
  ctx.fillRect(nStairLeft + 2, nStairTopY, nStairW - 4, nStairBotY - nStairTopY);

  for (let i = 0; i < nSteps; i++) {
    const sy = nStairTopY + i * nStepH;
    const climbRatio = 1 - i / (nSteps - 1);
    const treadG = ctx.createLinearGradient(nStairLeft + 4, sy, nStairLeft + 4, sy + nStepH - 4);
    treadG.addColorStop(0, climbRatio > 0.45 ? '#E5D5B5' : '#D6C6A8');
    treadG.addColorStop(1, '#B89B72');
    ctx.fillStyle = treadG;
    ctx.beginPath();
    ctx.roundRect(nStairLeft + 4, sy + 1, nStairW - 8, nStepH - 4.5, 2);
    ctx.fill();

    // Sunlit north edge & crisp dark south-facing vertical riser (unmistakable north climb)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.fillRect(nStairLeft + 6, sy + 1.5, nStairW - 12, 1.8);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.54)';
    ctx.fillRect(nStairLeft + 4, sy + nStepH - 3.8, nStairW - 8, 3.8);
  }

  // Stepped mossy valley stone cheek walls flanking the ascending north stairs (clear of g[2][12] SIGN)
  for (const wallX of [nStairLeft - 4, nStairRight - 4]) {
    const wg = ctx.createLinearGradient(wallX, nStairTopY, wallX + 8, nStairBotY);
    wg.addColorStop(0, '#94A3B8');
    wg.addColorStop(0.55, '#64748B');
    wg.addColorStop(1, '#334155');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.roundRect(wallX, nStairTopY, 8, nStairBotY - nStairTopY, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // West crag wall (x: 0..1*s)
  const westWallG = ctx.createLinearGradient(0, 0, s * 1.15, 0);
  westWallG.addColorStop(0, '#1E293B');
  westWallG.addColorStop(0.65, '#334155');
  westWallG.addColorStop(1, '#475569');
  ctx.fillStyle = westWallG;
  ctx.fillRect(0, 0, s * 1.05, 39 * s);
  for (let ty = 1; ty < 39; ty++) {
    drawOrganicStone(ctx, s * 0.65 + Math.sin(ty * 0.9) * 5, ty * s + 20, 14, 18, 0.1, '#64748B', '#475569', '#1E293B');
  }

  // 2. Towering Cliff-Like Stone Wall along the ENTIRE RIGHT EDGE (x: 39*s..42*s)
  const rightCliffStart = 38.85 * s;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.44)';
  ctx.beginPath();
  ctx.ellipse(rightCliffStart - 4, 20.5 * s, 26, 19.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Inner sheer vertical granite cliff face descending from eastern wall crown
  const rightFaceG = ctx.createLinearGradient(rightCliffStart, 0, w, 0);
  rightFaceG.addColorStop(0, '#0F172A');
  rightFaceG.addColorStop(0.28, '#1E293B');
  rightFaceG.addColorStop(0.62, '#334155');
  rightFaceG.addColorStop(1, '#475569');
  ctx.fillStyle = rightFaceG;
  ctx.beginPath();
  ctx.moveTo(w, 0);
  ctx.lineTo(rightCliffStart + 12, 0);
  for (let y = 0; y <= h; y += 24) {
    const crag = Math.sin(y * 0.045) * 9 + Math.cos(y * 0.11) * 4;
    ctx.lineTo(rightCliffStart + crag, y);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Upper tiered rock bastion crown along x: 40.2*s..42*s
  const rightCrownG = ctx.createLinearGradient(40.1 * s, 0, w, 0);
  rightCrownG.addColorStop(0, '#64748B');
  rightCrownG.addColorStop(0.45, '#475569');
  rightCrownG.addColorStop(1, '#334155');
  ctx.fillStyle = rightCrownG;
  ctx.beginPath();
  ctx.moveTo(w, 0);
  for (let y = 0; y <= h; y += 22) {
    ctx.lineTo(40.2 * s + Math.cos(y * 0.06) * 7, y);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Vertical cliff strata cracks, carved granite monolith slabs & right-foot boulders
  for (let y = 20; y < 39.5 * s; y += 34) {
    const hOff = Math.sin(y * 0.17) * 5;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(rightCliffStart + 4 + hOff, y - 10);
    ctx.lineTo(40.35 * s, y - 4);
    ctx.lineTo(40.35 * s, y + 16);
    ctx.lineTo(rightCliffStart + 6 + hOff, y + 12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
    ctx.fillRect(40.15 * s, y - 4, 6, 18);

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.58)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(40.3 * s, y + 2);
    ctx.lineTo(rightCliffStart + 8, y + 7 + hOff * 0.4);
    ctx.stroke();

    if (y % 68 < 34) {
      drawOrganicStone(ctx, rightCliffStart - 2 + hOff * 0.5, y + 6, 13, 9, 0.2, '#94A3B8', '#475569', '#1E293B');
    }
  }

  // Sunlit cliff rim highlight along eastern wall crest
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let y = 0; y <= 40.2 * s; y += 22) {
    const rx = 40.2 * s + Math.cos(y * 0.06) * 7;
    if (y === 0) ctx.moveTo(rx, y);
    else ctx.lineTo(rx, y);
  }
  ctx.stroke();

  // Higher Area 0 sunny green pasture crown perched atop the right cliff crest (4A < Area 0)
  const area0RimX = 40.86 * s;
  const area0CrownG = ctx.createLinearGradient(area0RimX, 0, w, 0);
  area0CrownG.addColorStop(0, pal.dark);
  area0CrownG.addColorStop(0.55, pal.base);
  area0CrownG.addColorStop(1, pal.accent);
  ctx.fillStyle = area0CrownG;
  ctx.beginPath();
  ctx.moveTo(w, 0);
  for (let y = 0; y <= 39.4 * s; y += 20) {
    ctx.lineTo(area0RimX + Math.sin(y * 0.08) * 4.5, y);
  }
  ctx.lineTo(w, 39.4 * s);
  ctx.closePath();
  ctx.fill();

  // Warm farm fence-post hints & treetop greenery on higher Area 0 terrace rim
  ctx.fillStyle = '#365314';
  for (let y = 42; y < 38.5 * s; y += 84) {
    ctx.beginPath();
    ctx.ellipse(41.55 * s, y, 16, 22, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let y = 0; y <= 39.4 * s; y += 20) {
    const gx = area0RimX + 2 + Math.sin(y * 0.08) * 4.5;
    if (y === 0) ctx.moveTo(gx, y);
    else ctx.lineTo(gx, y);
  }
  ctx.stroke();

  // 3. Towering Cliff-Like Stone Wall along the BOTTOM EDGE split around the River Gorge (tx: 11..13 -> AREA 3A)
  const bottomWallTop = 38.85 * s;
  const gorgeLeft = 10.88 * s;
  const gorgeRight = 14.12 * s;

  const drawBottomCliffSpan = (xStart: number, xEnd: number) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.46)';
    ctx.beginPath();
    ctx.ellipse((xStart + xEnd) / 2, bottomWallTop - 2, (xEnd - xStart) * 0.48, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vertical cliff wall body ascending from bottom viewport
    const botFaceG = ctx.createLinearGradient(0, bottomWallTop, 0, h);
    botFaceG.addColorStop(0, '#64748B');
    botFaceG.addColorStop(0.22, '#475569');
    botFaceG.addColorStop(0.65, '#334155');
    botFaceG.addColorStop(1, '#0F172A');
    ctx.fillStyle = botFaceG;
    ctx.beginPath();
    ctx.moveTo(xStart, h);
    ctx.lineTo(xStart, bottomWallTop + 6);
    for (let x = xStart; x <= xEnd; x += 24) {
      const crag = Math.sin(x * 0.048) * 7 + Math.cos(x * 0.12) * 3.5;
      ctx.lineTo(x, bottomWallTop + crag);
    }
    ctx.lineTo(xEnd, h);
    ctx.closePath();
    ctx.fill();

    // Massive tiered granite buttresses & stone-wall pillars along the south edge
    for (let x = xStart + 22; x < xEnd - 18; x += 38) {
      const jOff = Math.sin(x * 0.14) * 5;
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(x - 16, bottomWallTop + 10 + jOff);
      ctx.lineTo(x - 6, bottomWallTop + 4);
      ctx.lineTo(x + 12, bottomWallTop + 8 - jOff * 0.5);
      ctx.lineTo(x + 16, h - 8);
      ctx.lineTo(x - 18, h - 8);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(226, 232, 240, 0.18)';
      ctx.beginPath();
      ctx.moveTo(x - 14, bottomWallTop + 10 + jOff);
      ctx.lineTo(x - 6, bottomWallTop + 4);
      ctx.lineTo(x + 12, bottomWallTop + 8 - jOff * 0.5);
      ctx.lineTo(x + 8, bottomWallTop + 20);
      ctx.lineTo(x - 12, bottomWallTop + 22);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.62)';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(x + 4, bottomWallTop + 10);
      ctx.lineTo(x + 7, bottomWallTop + 56 + jOff);
      ctx.lineTo(x + 3, h - 6);
      ctx.stroke();

      if (x % 76 < 38) {
        drawOrganicStone(ctx, x + 6, bottomWallTop + 2, 13, 8, 0.1, '#94A3B8', '#475569', '#1E293B');
      }
    }

    // Horizontal stratified cliff ledge seams along bottom wall
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 2.4;
    for (const seamY of [bottomWallTop + 34, bottomWallTop + 72]) {
      ctx.beginPath();
      ctx.moveTo(xStart, seamY);
      for (let x = xStart; x <= xEnd; x += 26) {
        ctx.lineTo(x, seamY + Math.sin(x * 0.06 + seamY) * 4);
      }
      ctx.stroke();
    }

    // Sunlit crest edge along the bottom stone wall parapet
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let x = xStart; x <= xEnd; x += 24) {
      const cy = bottomWallTop + Math.sin(x * 0.048) * 7 + Math.cos(x * 0.12) * 3.5;
      if (x === xStart) ctx.moveTo(x, cy);
      else ctx.lineTo(x, cy);
    }
    ctx.stroke();
  };

  drawBottomCliffSpan(0, gorgeLeft);
  drawBottomCliffSpan(gorgeRight, w);

  // Flanking granite gorge cheeks & rushing whitewater rapids where river pierces south toward AREA 3A
  drawOrganicStone(ctx, gorgeLeft - 3, bottomWallTop + 14, 15, 22, -0.1, '#64748B', '#334155', '#0F172A');
  drawOrganicStone(ctx, gorgeRight + 3, bottomWallTop + 14, 15, 22, 0.1, '#64748B', '#334155', '#0F172A');
  ctx.fillStyle = 'rgba(224, 242, 254, 0.42)';
  for (const ry of [39.3 * s, 40.5 * s, 41.4 * s]) {
    ctx.beginPath();
    ctx.ellipse(12.5 * s, ry, 42, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Southeast corner massive stone bastion lock where right cliff & bottom cliff meet
  drawOrganicStone(ctx, 40.2 * s, 39.8 * s, 54, 42, -0.15, '#64748B', '#334155', '#0F172A');
  drawOrganicStone(ctx, 39.0 * s, 38.9 * s, 26, 18, 0.2, '#94A3B8', '#475569', '#1E293B');

  // 4. Ancient Mysterious Cave set into upper cliff face (tx: 26..27, ty: 10)
  const caveLeft = 26 * s;
  const caveRight = 28 * s;
  const caveCx = (caveLeft + caveRight) / 2;
  const caveBaseY = 11 * s - 2;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.beginPath();
  ctx.ellipse(27 * s, 11 * s + 2, 2.9 * s, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  drawOrganicStone(ctx, 25 * s, 9.9 * s, 1.05 * s, 0.9 * s, -0.1, '#475569', '#334155', '#0F172A');
  drawOrganicStone(ctx, 29 * s, 9.9 * s, 1.05 * s, 0.9 * s, 0.1, '#475569', '#334155', '#0F172A');
  ctx.fillStyle = '#4D7C0F';
  ctx.beginPath();
  ctx.ellipse(25 * s, 9.2 * s, 38, 16, -0.08, 0, Math.PI * 2);
  ctx.ellipse(29 * s, 9.2 * s, 38, 16, 0.08, 0, Math.PI * 2);
  ctx.fill();

  const archGrad = ctx.createLinearGradient(caveLeft - 10, caveBaseY - 100, caveRight + 10, caveBaseY);
  archGrad.addColorStop(0, '#475569');
  archGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = archGrad;
  ctx.beginPath();
  ctx.moveTo(caveLeft - 10, caveBaseY);
  ctx.lineTo(caveLeft - 4, caveBaseY - 78);
  ctx.quadraticCurveTo(caveCx, caveBaseY - 106, caveRight + 4, caveBaseY - 78);
  ctx.lineTo(caveRight + 10, caveBaseY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.fillStyle = '#4D7C0F';
  ctx.beginPath();
  ctx.ellipse(caveLeft + 10, caveBaseY - 76, 18, 8, -0.25, 0, Math.PI * 2);
  ctx.ellipse(caveRight - 10, caveBaseY - 74, 18, 8, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Pitch-black cavern interior & forged iron gate bars
  ctx.fillStyle = '#030712';
  ctx.beginPath();
  ctx.moveTo(caveLeft + 10, caveBaseY);
  ctx.lineTo(caveLeft + 14, caveBaseY - 52);
  ctx.quadraticCurveTo(caveCx, caveBaseY - 74, caveRight - 14, caveBaseY - 52);
  ctx.lineTo(caveRight - 10, caveBaseY);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 4;
  for (const bx of [caveLeft + 22, caveLeft + 36, caveCx, caveRight - 36, caveRight - 22]) {
    ctx.beginPath();
    ctx.moveTo(bx, caveBaseY - 54);
    ctx.lineTo(bx, caveBaseY);
    ctx.stroke();
  }
  ctx.fillStyle = '#334155';
  ctx.fillRect(caveLeft + 12, caveBaseY - 34, caveRight - caveLeft - 24, 7);

  for (const bx of [caveLeft - 14, caveRight + 14]) {
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(bx - 6, caveBaseY - 18, 12, 18, 2);
    ctx.fill();
  }
}

function drawPeakHighlandsAndCaveDynamic(ctx: CanvasRenderingContext2D, state: RenderState) {
  const s = TILE_SIZE;
  const t = state.elapsedTime;
  const breeze = getWorldWind(27 * s, 14 * s, t);

  // Swaying overhanging moss drapes along the tall right & bottom cliff-like stone walls
  for (let ty = 2; ty < 39; ty += 2) {
    const py = ty * s;
    const wave = Math.sin(ty * 0.85) * 6;
    ctx.fillStyle = ty % 4 === 0 ? '#65A30D' : '#4D7C0F';
    ctx.beginPath();
    ctx.ellipse(39.2 * s + wave * 0.4 + breeze * 0.25, py + 12, 14, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let tx = 2; tx < 39; tx += 2) {
    if (tx >= 11 && tx <= 13) continue;
    const px = tx * s;
    const wave = Math.cos(tx * 0.9) * 5;
    ctx.fillStyle = tx % 4 === 0 ? '#65A30D' : '#4D7C0F';
    ctx.beginPath();
    ctx.ellipse(px + 18, 39.0 * s + wave * 0.4 + breeze * 0.2, 15, 6.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Animated mysterious cave glow, seal, gem & flickering brazier flames
  const caveLeft = 26 * s;
  const caveRight = 28 * s;
  const caveCx = (caveLeft + caveRight) / 2;
  const caveBaseY = 11 * s - 2;

  const caveGlow = 0.24 + Math.sin(t * 2.4) * 0.08;
  const innerGrad = ctx.createRadialGradient(caveCx, caveBaseY - 26, 4, caveCx, caveBaseY - 26, 38);
  innerGrad.addColorStop(0, `rgba(56, 189, 248, ${caveGlow})`);
  innerGrad.addColorStop(1, 'rgba(3, 7, 18, 0)');
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.arc(caveCx, caveBaseY - 26, 38, 0, Math.PI * 2);
  ctx.fill();

  const sealPulse = 0.65 + Math.sin(t * 4) * 0.35;
  ctx.fillStyle = `rgba(245, 158, 11, ${sealPulse})`;
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(caveCx, caveBaseY - 30, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(caveCx - 2, caveBaseY - 32, 4, 5);

  ctx.fillStyle = `rgba(34, 211, 238, ${0.55 + Math.sin(t * 3) * 0.35})`;
  ctx.beginPath();
  ctx.moveTo(caveCx, caveBaseY - 86);
  ctx.lineTo(caveCx + 6, caveBaseY - 78);
  ctx.lineTo(caveCx, caveBaseY - 70);
  ctx.lineTo(caveCx - 6, caveBaseY - 78);
  ctx.closePath();
  ctx.fill();

  for (const bx of [caveLeft - 14, caveRight + 14]) {
    const flameSway = Math.sin(t * 9 + bx) * 2.2 + breeze * 0.4;
    const fHalo = ctx.createRadialGradient(bx, caveBaseY - 22, 2, bx, caveBaseY - 22, 24);
    fHalo.addColorStop(0, 'rgba(251, 146, 60, 0.45)');
    fHalo.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = fHalo;
    ctx.beginPath();
    ctx.arc(bx, caveBaseY - 22, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(bx - 5, caveBaseY - 18);
    ctx.quadraticCurveTo(bx - 4, caveBaseY - 27, bx + flameSway, caveBaseY - 31);
    ctx.quadraticCurveTo(bx + 5, caveBaseY - 26, bx + 5, caveBaseY - 18);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(bx + flameSway * 0.3, caveBaseY - 22, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRockyHillsCliffScene(ctx: CanvasRenderingContext2D) {
  const s = TILE_SIZE;

  const drawToweringCliffPeak = (
    cx: number,
    baseY: number,
    halfW: number,
    height: number,
    litCol: string,
    midCol: string,
    shadeCol: string,
    hasMoss = true
  ) => {
    // Deep canyon base shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
    ctx.beginPath();
    ctx.ellipse(cx + 10, baseY + 14, halfW * 0.98, Math.max(18, height * 0.2), 0, 0, Math.PI * 2);
    ctx.fill();

    // Main jagged steep granite spire
    const hg = ctx.createLinearGradient(cx - halfW, baseY - height, cx + halfW, baseY + 12);
    hg.addColorStop(0, litCol);
    hg.addColorStop(0.45, midCol);
    hg.addColorStop(1, '#0F172A');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, baseY + 6);
    ctx.lineTo(cx - halfW * 0.76, baseY - height * 0.44);
    ctx.lineTo(cx - halfW * 0.46, baseY - height * 0.72);
    ctx.lineTo(cx - halfW * 0.22, baseY - height * 0.96);
    ctx.lineTo(cx + halfW * 0.04, baseY - height);
    ctx.lineTo(cx + halfW * 0.28, baseY - height * 0.86);
    ctx.lineTo(cx + halfW * 0.56, baseY - height * 0.62);
    ctx.lineTo(cx + halfW * 0.82, baseY - height * 0.32);
    ctx.lineTo(cx + halfW, baseY + 6);
    ctx.quadraticCurveTo(cx, baseY + 18, cx - halfW, baseY + 6);
    ctx.closePath();
    ctx.fill();

    // Sunlit northwest rock facet
    ctx.fillStyle = 'rgba(226, 232, 240, 0.17)';
    ctx.beginPath();
    ctx.moveTo(cx - halfW * 0.88, baseY + 2);
    ctx.lineTo(cx - halfW * 0.46, baseY - height * 0.72);
    ctx.lineTo(cx - halfW * 0.18, baseY - height * 0.96);
    ctx.lineTo(cx + halfW * 0.04, baseY - height);
    ctx.lineTo(cx - halfW * 0.06, baseY - height * 0.42);
    ctx.lineTo(cx - halfW * 0.22, baseY + 8);
    ctx.closePath();
    ctx.fill();

    // Steep shaded eastern cliff wall
    ctx.fillStyle = shadeCol;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(cx + halfW * 0.04, baseY - height);
    ctx.lineTo(cx + halfW * 0.28, baseY - height * 0.86);
    ctx.lineTo(cx + halfW * 0.56, baseY - height * 0.62);
    ctx.lineTo(cx + halfW * 0.82, baseY - height * 0.32);
    ctx.lineTo(cx + halfW, baseY + 6);
    ctx.lineTo(cx - halfW * 0.06, baseY + 10);
    ctx.lineTo(cx - halfW * 0.06, baseY - height * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Vertical geological rock strata & deep cliff fractures
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.58)';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(cx - halfW * 0.34, baseY - height * 0.62);
    ctx.lineTo(cx - halfW * 0.42, baseY - height * 0.18);
    ctx.lineTo(cx - halfW * 0.36, baseY + 6);
    ctx.moveTo(cx + halfW * 0.16, baseY - height * 0.76);
    ctx.lineTo(cx + halfW * 0.24, baseY - height * 0.28);
    ctx.lineTo(cx + halfW * 0.18, baseY + 8);
    ctx.moveTo(cx - halfW * 0.55, baseY - height * 0.36);
    ctx.lineTo(cx + halfW * 0.42, baseY - height * 0.25);
    ctx.stroke();

    // Terraced mossy shelf clinging to steep slope
    if (hasMoss) {
      ctx.fillStyle = 'rgba(77, 124, 15, 0.72)';
      ctx.beginPath();
      ctx.ellipse(cx - halfW * 0.24, baseY - height * 0.24, halfW * 0.28, Math.max(6, height * 0.07), -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(132, 204, 22, 0.42)';
      ctx.beginPath();
      ctx.ellipse(cx - halfW * 0.26, baseY - height * 0.26, halfW * 0.18, Math.max(4, height * 0.04), -0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // Back horizon towering mountain backdrop (upper north cliff ridge across 42x42)
  const backRidgePeaks: [number, number, number, number, string, string, string][] = [
    [3.5, 2.3, 142, 132, '#94A3B8', '#475569', '#0F172A'],
    [10.5, 2.4, 154, 156, '#CBD5E1', '#64748B', '#1E293B'],
    [17.8, 2.3, 160, 164, '#94A3B8', '#475569', '#0F172A'],
    [25.2, 2.4, 156, 152, '#CBD5E1', '#64748B', '#1E293B'],
    [32.4, 2.3, 150, 158, '#94A3B8', '#475569', '#0F172A'],
    [38.5, 2.5, 146, 146, '#64748B', '#334155', '#0F172A'],
  ];
  for (const [hx, hy, hw, hh, lit, mid, shade] of backRidgePeaks) {
    drawToweringCliffPeak(hx * s, hy * s, hw, hh, lit, mid, shade, true);
  }

  // Steep protruding north & east crag spurs (tx: 14.5/25.0 north, tx: 36.8/39.5 east)
  const midSpurs: [number, number, number, number, string, string, string][] = [
    [14.5, 4.2, 110, 120, '#94A3B8', '#475569', '#0F172A'],
    [25.0, 4.6, 124, 128, '#94A3B8', '#3B485B', '#0F172A'],
    [39.8, 8.2, 120, 142, '#64748B', '#334155', '#0F172A'],
    [39.8, 20.5, 124, 152, '#94A3B8', '#3B485B', '#0F172A'],
    [39.8, 33.0, 120, 144, '#64748B', '#334155', '#0F172A'],
    [36.8, 13.5, 64, 98, '#64748B', '#334155', '#0F172A'],
    [36.8, 28.5, 64, 98, '#64748B', '#334155', '#0F172A'],
  ];
  for (const [hx, hy, hw, hh, lit, mid, shade] of midSpurs) {
    drawToweringCliffPeak(hx * s, hy * s, hw, hh, lit, mid, shade, true);
  }

  // Southern jagged valley escarpment split open at tx: 20..22 (bukit terbelah) to Area 3B
  const southCrags: [number, number, number, number, string, string, string][] = [
    [4.5, 40.6, 138, 122, '#94A3B8', '#475569', '#0F172A'],
    [10.5, 38.6, 108, 112, '#64748B', '#334155', '#0F172A'],
    [16.8, 39.8, 104, 130, '#94A3B8', '#3B485B', '#0F172A'],
    [25.2, 39.8, 104, 128, '#94A3B8', '#475569', '#0F172A'],
    [32.0, 38.6, 116, 116, '#64748B', '#334155', '#0F172A'],
    [37.5, 40.6, 136, 122, '#64748B', '#334155', '#0F172A'],
  ];
  for (const [hx, hy, hw, hh, lit, mid, shade] of southCrags) {
    drawToweringCliffPeak(hx * s, hy * s, hw, hh, lit, mid, shade, true);
  }

  // Canyon floor scree & fallen talus boulders along the steep walls + split-hill pass shoulders
  const talusBoulders: [number, number, number, number][] = [
    [5.4, 4.2, 15, 10],
    [11.8, 4.5, 15, 9],
    [19.5, 4.8, 16, 10],
    [29.5, 4.9, 15, 9],
    [36.4, 10.2, 14, 10],
    [36.5, 21.5, 15, 10],
    [36.4, 32.2, 14, 10],
    [13.8, 37.8, 15, 9],
    [19.2, 38.8, 13, 9],
    [23.7, 38.7, 13, 9],
    [28.4, 37.6, 15, 10],
  ];
  for (const [bx, by, rx, ry] of talusBoulders) {
    drawOrganicStone(ctx, bx * s, by * s, rx, ry, 0.12, '#94A3B8', '#475569', '#0F172A');
  }

  // Soft curved cliff-base ambient gorge shadows (with split opening at tx: 20..22)
  for (const [sx, sy, rx, ry] of [
    [9.5, 4.0, 7.5, 0.48],
    [29.5, 4.2, 7.5, 0.48],
    [37.6, 21.0, 0.52, 13.5],
    [9.5, 38.4, 8.2, 0.48],
    [31.5, 38.4, 7.2, 0.48],
  ]) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(sx * s, sy * s, rx * s, ry * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Western Granite Cliff Escarpment overlooking lower Area 2A Forest canopy (Area 2B > Area 2A)
  ctx.save();
  const canopyRight = 0.72 * s;
  const cliffLipX = 1.24 * s;
  const stairTopY = 20 * s;
  const stairBottomY = 23 * s;

  // 1. Lower-elevation Area 2A lush dark-green forest canopy peeking along far-left (x: 0..0.72s)
  const lowerForestG = ctx.createLinearGradient(0, 0, canopyRight, 0);
  lowerForestG.addColorStop(0, '#14532D');
  lowerForestG.addColorStop(1, '#052E16');
  ctx.fillStyle = lowerForestG;
  ctx.fillRect(0, 3.1 * s, canopyRight + 8, 35.3 * s);

  // Treetop canopy crowns below cliff wall
  for (let cy = 3.5 * s; cy < 38.1 * s; cy += 22) {
    if (cy >= stairTopY - 6 && cy <= stairBottomY + 6) continue;
    const crownX = 10 + Math.abs(Math.sin(cy * 0.14)) * 14;
    ctx.fillStyle = cy % 44 < 22 ? '#166534' : '#15803D';
    ctx.beginPath();
    ctx.arc(crownX, cy, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(134, 239, 172, 0.18)';
    ctx.beginPath();
    ctx.arc(crownX - 3, cy - 3, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Forest dirt path continuation peeking at bottom of western stairs
  ctx.fillStyle = '#9C7A54';
  ctx.fillRect(0, stairTopY + 4, canopyRight + 4, stairBottomY - stairTopY - 8);

  // Deep westward cliff shadow falling onto Area 2A canopy
  const westDropShadow = ctx.createLinearGradient(0.45 * s, 0, 0.92 * s, 0);
  westDropShadow.addColorStop(0, 'rgba(15, 23, 42, 0)');
  westDropShadow.addColorStop(1, 'rgba(15, 23, 42, 0.62)');
  ctx.fillStyle = westDropShadow;
  ctx.fillRect(0.42 * s, 3.1 * s, 0.5 * s, stairTopY - 3.1 * s);
  ctx.fillRect(0.42 * s, stairBottomY, 0.5 * s, 38.3 * s - stairBottomY);

  // 2. Steep west-facing granite escarpment spans (y: 3.1s..13s & 16s..24.4s)
  const drawWestGraniteSpan = (yStart: number, yEnd: number) => {
    const wallG = ctx.createLinearGradient(0.58 * s, 0, cliffLipX, 0);
    wallG.addColorStop(0, '#1E293B');
    wallG.addColorStop(0.42, '#334155');
    wallG.addColorStop(0.82, '#475569');
    wallG.addColorStop(1, '#64748B');
    ctx.fillStyle = wallG;
    ctx.beginPath();
    ctx.moveTo(cliffLipX + 6, yStart);
    ctx.lineTo(cliffLipX + 6, yEnd);
    ctx.lineTo(0.64 * s, yEnd);
    for (let y = yEnd; y >= yStart; y -= 20) {
      const crag = Math.sin(y * 0.08) * 4.5;
      ctx.lineTo(0.64 * s + crag, y);
    }
    ctx.closePath();
    ctx.fill();

    // Faceted rock ribs & fractures
    for (let y = yStart + 14; y < yEnd - 12; y += 34) {
      const wOff = Math.sin(y * 0.13) * 4;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
      ctx.beginPath();
      ctx.moveTo(cliffLipX - 4, y - 8);
      ctx.lineTo(cliffLipX + 3, y - 5);
      ctx.lineTo(0.76 * s + wOff, y + 6);
      ctx.lineTo(0.70 * s + wOff, y - 2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.52)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cliffLipX + 2, y + 4);
      ctx.lineTo(0.68 * s, y + 10);
      ctx.stroke();
    }

    // Sunlit rocky crest line & clinging alpine moss
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let y = yStart; y <= yEnd; y += 18) {
      const rx = cliffLipX + Math.cos(y * 0.09) * 3;
      if (y === yStart) ctx.moveTo(rx, y);
      else ctx.lineTo(rx, y);
    }
    ctx.stroke();

    for (let y = yStart + 22; y < yEnd - 18; y += 54) {
      drawOrganicStone(ctx, 0.64 * s, y, 6.5, 9.5, 0.1, '#94A3B8', '#475569', '#1E293B');
    }
  };

  drawWestGraniteSpan(3.15 * s, stairTopY + 2);
  drawWestGraniteSpan(stairBottomY - 2, 38.35 * s);

  // 3. Carved Granite Cliffside Stairway descending westward at ty: 20..22 (x: 0.08s..1.95s)
  const stairLeftX = 0.08 * s;
  const stairRightX = 1.95 * s;
  const stairH = stairBottomY - stairTopY;
  const stepCount = 6;
  const stepW = (stairRightX - stairLeftX) / stepCount;

  const bedG = ctx.createLinearGradient(stairLeftX, 0, stairRightX, 0);
  bedG.addColorStop(0, '#475569');
  bedG.addColorStop(1, '#78716C');
  ctx.fillStyle = bedG;
  ctx.fillRect(stairLeftX, stairTopY + 4, stairRightX - stairLeftX, stairH - 8);

  for (let i = 0; i < stepCount; i++) {
    const sx = stairLeftX + i * stepW;
    const shadeFactor = i / (stepCount - 1);
    const treadG = ctx.createLinearGradient(sx, stairTopY, sx + stepW, stairBottomY);
    treadG.addColorStop(0, shadeFactor > 0.5 ? '#CBD5E1' : '#94A3B8');
    treadG.addColorStop(1, shadeFactor > 0.5 ? '#94A3B8' : '#64748B');
    ctx.fillStyle = treadG;
    ctx.beginPath();
    ctx.roundRect(sx + 3.5, stairTopY + 5, stepW - 4, stairH - 10, 2);
    ctx.fill();

    // West-facing shadow riser on left of each step (unmistakably drops downward to left/west)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
    ctx.fillRect(sx, stairTopY + 5, 4, stairH - 10);

    // Sunlit bevel edge along upper/right tread edge
    ctx.fillStyle = 'rgba(248, 250, 252, 0.34)';
    ctx.fillRect(sx + 4.5, stairTopY + 6.5, stepW - 6, 2);
  }

  // Granite stone retaining cheek buttresses framing north & south edges of stairway
  for (const cheekY of [stairTopY - 3, stairBottomY - 5]) {
    const cg = ctx.createLinearGradient(stairLeftX, cheekY, stairRightX, cheekY + 8);
    cg.addColorStop(0, '#475569');
    cg.addColorStop(0.5, '#64748B');
    cg.addColorStop(1, '#94A3B8');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.roundRect(stairLeftX, cheekY, stairRightX - stairLeftX + 6, 8, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
  ctx.restore();

  // Golden sand dunes of lower Area 3B peeking beyond the southern split-hill pass (tx: 20..22)
  ctx.save();
  const cleftSandG = ctx.createLinearGradient(0, 40.2 * s, 0, 42 * s);
  cleftSandG.addColorStop(0, 'rgba(223, 185, 110, 0)');
  cleftSandG.addColorStop(1, 'rgba(232, 198, 127, 0.85)');
  ctx.fillStyle = cleftSandG;
  ctx.fillRect(19.6 * s, 40.2 * s, 3.8 * s, 1.8 * s);
  ctx.restore();
}

function drawArea3BCliffsAndDunesStatic(ctx: CanvasRenderingContext2D) {
  const s = TILE_SIZE;

  const drawDuneRidge = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    rot: number,
    crestColor: string,
    shadeColor: string
  ) => {
    ctx.save();
    ctx.translate(cx * s, cy * s);
    ctx.rotate(rot);

    // Warm windward dune slope shadow
    const sg = ctx.createLinearGradient(0, -ry * s, 0, ry * s);
    sg.addColorStop(0, crestColor);
    sg.addColorStop(0.55, 'rgba(223, 185, 110, 0.45)');
    sg.addColorStop(1, shadeColor);
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * s, ry * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sweeping sunlit S-crest ridge highlight
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.52)';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-rx * 0.78 * s, ry * 0.1 * s);
    ctx.bezierCurveTo(
      -rx * 0.25 * s,
      -ry * 0.42 * s,
      rx * 0.3 * s,
      -ry * 0.32 * s,
      rx * 0.8 * s,
      ry * 0.08 * s
    );
    ctx.stroke();

    // Leeward shadow crease right underneath the dune crest
    ctx.strokeStyle = 'rgba(146, 94, 28, 0.24)';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.72 * s, ry * 0.22 * s);
    ctx.bezierCurveTo(
      -rx * 0.2 * s,
      -ry * 0.26 * s,
      rx * 0.32 * s,
      -ry * 0.16 * s,
      rx * 0.74 * s,
      ry * 0.22 * s
    );
    ctx.stroke();

    ctx.restore();
  };

  // Sculpted golden sand dunes (Bukit Pasir) spanning expanded 93x42 desert canyon
  const dunes: [number, number, number, number, number, string, string][] = [
    [13.5, 16.5, 6.2, 2.5, -0.08, 'rgba(253, 230, 138, 0.45)', 'rgba(180, 126, 48, 0.26)'],
    [29.5, 14.5, 6.8, 2.6, 0.06, 'rgba(253, 230, 138, 0.42)', 'rgba(180, 126, 48, 0.25)'],
    [47.5, 22.8, 7.2, 2.8, -0.05, 'rgba(253, 230, 138, 0.48)', 'rgba(161, 108, 38, 0.28)'],
    [22.5, 28.5, 6.4, 2.4, 0.09, 'rgba(253, 230, 138, 0.44)', 'rgba(161, 108, 38, 0.26)'],
    [66.5, 29.0, 6.2, 2.4, -0.07, 'rgba(253, 230, 138, 0.44)', 'rgba(161, 108, 38, 0.26)'],
    [76.5, 15.8, 5.8, 2.3, 0.05, 'rgba(253, 230, 138, 0.40)', 'rgba(180, 126, 48, 0.24)'],
    [11.5, 31.5, 5.4, 2.1, -0.1, 'rgba(253, 230, 138, 0.42)', 'rgba(161, 108, 38, 0.25)'],
    [40.5, 34.2, 6.5, 2.2, 0.07, 'rgba(253, 230, 138, 0.44)', 'rgba(180, 126, 48, 0.24)'],
    [78.5, 33.8, 5.8, 2.1, -0.06, 'rgba(253, 230, 138, 0.42)', 'rgba(161, 108, 38, 0.24)'],
  ];
  for (const [cx, cy, rx, ry, rot, crest, shade] of dunes) {
    drawDuneRidge(cx, cy, rx, ry, rot, crest, shade);
  }

  const drawCliffCrag = (
    cx: number,
    baseY: number,
    halfW: number,
    height: number,
    litCol: string,
    midCol: string,
    shadeCol: string
  ) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cx + 8, baseY + 12, halfW * 0.96, Math.max(16, height * 0.2), 0, 0, Math.PI * 2);
    ctx.fill();

    const hg = ctx.createLinearGradient(cx - halfW, baseY - height, cx + halfW, baseY + 10);
    hg.addColorStop(0, litCol);
    hg.addColorStop(0.48, midCol);
    hg.addColorStop(1, '#0F172A');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, baseY + 6);
    ctx.lineTo(cx - halfW * 0.72, baseY - height * 0.5);
    ctx.lineTo(cx - halfW * 0.34, baseY - height * 0.88);
    ctx.lineTo(cx + halfW * 0.05, baseY - height);
    ctx.lineTo(cx + halfW * 0.44, baseY - height * 0.76);
    ctx.lineTo(cx + halfW * 0.82, baseY - height * 0.36);
    ctx.lineTo(cx + halfW, baseY + 6);
    ctx.quadraticCurveTo(cx, baseY + 16, cx - halfW, baseY + 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = shadeCol;
    ctx.globalAlpha = 0.56;
    ctx.beginPath();
    ctx.moveTo(cx + halfW * 0.05, baseY - height);
    ctx.lineTo(cx + halfW * 0.44, baseY - height * 0.76);
    ctx.lineTo(cx + halfW * 0.82, baseY - height * 0.36);
    ctx.lineTo(cx + halfW, baseY + 6);
    ctx.lineTo(cx - halfW * 0.05, baseY + 8);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.52)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - halfW * 0.32, baseY - height * 0.6);
    ctx.lineTo(cx - halfW * 0.38, baseY + 4);
    ctx.moveTo(cx + halfW * 0.2, baseY - height * 0.72);
    ctx.lineTo(cx + halfW * 0.26, baseY + 6);
    ctx.stroke();
  };

  // Northern rock cliff range (split cleanly around tx: 62..64 across 93x42)
  const northPeaks: [number, number, number, number, string, string, string][] = [
    [6.5, 2.7, 148, 134, '#94A3B8', '#475569', '#0F172A'],
    [16.5, 3.3, 162, 146, '#CBD5E1', '#64748B', '#1E293B'],
    [26.5, 2.8, 152, 138, '#94A3B8', '#475569', '#0F172A'],
    [35.5, 3.4, 164, 148, '#CBD5E1', '#64748B', '#1E293B'],
    [45.5, 2.8, 152, 136, '#94A3B8', '#475569', '#0F172A'],
    [52.5, 3.2, 138, 140, '#CBD5E1', '#64748B', '#1E293B'],
    [58.6, 3.4, 128, 146, '#94A3B8', '#3B485B', '#0F172A'], // Left shoulder of split-hill cleft
    [67.8, 3.4, 130, 148, '#CBD5E1', '#475569', '#0F172A'], // Right shoulder of split-hill cleft
    [76.5, 3.0, 154, 144, '#64748B', '#334155', '#0F172A'],
    [86.0, 2.9, 146, 140, '#475569', '#1E293B', '#0F172A'],
  ];
  for (const [hx, hy, hw, hh, lit, mid, shade] of northPeaks) {
    drawCliffCrag(hx * s, hy * s, hw, hh, lit, mid, shade);
  }

  // Eastern & Western canyon cliff walls
  const sidePeaks: [number, number, number, number, string, string, string][] = [
    [89.4, 10.5, 130, 142, '#94A3B8', '#475569', '#0F172A'],
    [89.2, 22.0, 134, 148, '#64748B', '#334155', '#0F172A'],
    [89.0, 33.5, 136, 144, '#94A3B8', '#3B485B', '#0F172A'],
    [1.6, 10.2, 114, 128, '#94A3B8', '#475569', '#0F172A'],
    [1.6, 22.0, 118, 134, '#64748B', '#334155', '#0F172A'],
    [1.8, 33.2, 114, 128, '#94A3B8', '#475569', '#0F172A'],
  ];
  for (const [hx, hy, hw, hh, lit, mid, shade] of sidePeaks) {
    drawCliffCrag(hx * s, hy * s, hw, hh, lit, mid, shade);
  }

  // Southern rock spurs & scattered boulders framing the southern dunes
  const southBoulders: [number, number, number, number][] = [
    [12.5, 40.3, 38, 19],
    [33.5, 40.4, 36, 18],
    [55.5, 40.3, 38, 19],
    [76.5, 40.2, 36, 18],
    [60.4, 5.2, 18, 12],
    [66.2, 5.2, 18, 12],
    [76.5, 16.0, 17, 11],
    [11.5, 8.2, 16, 10],
  ];
  for (const [bx, by, rx, ry] of southBoulders) {
    drawOrganicStone(ctx, bx * s, by * s, rx, ry, 0.1, '#94A3B8', '#475569', '#1E293B');
  }
}

function drawForestWestWoodlandBluffStatic(ctx: CanvasRenderingContext2D, state: RenderState) {
  const s = TILE_SIZE;
  const pal = getGrassPalette(state.season);
  const h = 42 * s;
  const lowerRight = 0.68 * s;
  const cliffLipX = 1.18 * s;
  const stairTopY = 20 * s;
  const stairBottomY = 23 * s;
  const riverTopY = 29 * s;
  const riverBottomY = 32 * s;

  ctx.save();

  // 1. Lower-elevation Area 0 sunny meadow grass & dirt trail preview on far-left (x: 0..0.68s)
  const lowerGrassG = ctx.createLinearGradient(0, 0, lowerRight + 8, 0);
  lowerGrassG.addColorStop(0, pal.base);
  lowerGrassG.addColorStop(1, pal.accent);
  ctx.fillStyle = lowerGrassG;
  ctx.fillRect(0, 0, lowerRight + 8, h);

  // Subtle Area 0 pasture tufts below embankment
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let py = 24; py < h - 24; py += 58) {
    if ((py >= stairTopY && py <= stairBottomY) || (py >= riverTopY && py <= riverBottomY)) continue;
    ctx.beginPath();
    ctx.ellipse(12 + (py % 10), py, 7, 4, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Area 0 warm dirt path continuation at foot of western stairs
  ctx.fillStyle = '#B89768';
  ctx.fillRect(0, stairTopY + 4, lowerRight + 4, stairBottomY - stairTopY - 8);

  // Deep westward cliff shadow falling onto lower Area 0 grass
  const dropShadowG = ctx.createLinearGradient(0.40 * s, 0, 0.90 * s, 0);
  dropShadowG.addColorStop(0, 'rgba(15, 23, 42, 0)');
  dropShadowG.addColorStop(1, 'rgba(15, 23, 42, 0.50)');
  ctx.fillStyle = dropShadowG;
  ctx.fillRect(0.38 * s, 0, 0.52 * s, stairTopY);
  ctx.fillRect(0.38 * s, stairBottomY, 0.52 * s, riverTopY - stairBottomY);
  ctx.fillRect(0.38 * s, riverBottomY, 0.52 * s, h - riverBottomY);

  // 2. Steep Woodland Earthen-and-Rock Embankment (x: 0.62s..1.18s)
  const drawWoodlandEmbankmentSpan = (yStart: number, yEnd: number) => {
    const faceG = ctx.createLinearGradient(0.60 * s, 0, cliffLipX, 0);
    faceG.addColorStop(0, '#2A1D12');
    faceG.addColorStop(0.45, '#4A3420');
    faceG.addColorStop(0.85, '#6B4E31');
    faceG.addColorStop(1, '#7D5C3B');
    ctx.fillStyle = faceG;
    ctx.beginPath();
    ctx.moveTo(cliffLipX + 4, yStart);
    ctx.lineTo(cliffLipX + 4, yEnd);
    ctx.lineTo(0.62 * s, yEnd);
    for (let y = yEnd; y >= yStart; y -= 18) {
      ctx.lineTo(0.62 * s + Math.sin(y * 0.08) * 3.5, y);
    }
    ctx.closePath();
    ctx.fill();

    // Embedded mossy rock ribs & gnarled tree roots clinging down embankment
    for (let y = yStart + 18; y < yEnd - 14; y += 44) {
      drawOrganicStone(ctx, 0.86 * s, y, 8, 11, 0.14, '#64748B', '#475569', '#1E293B');
      ctx.strokeStyle = '#3B2313';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cliffLipX + 1, y + 18);
      ctx.quadraticCurveTo(0.92 * s, y + 22, 0.66 * s, y + 28);
      ctx.stroke();
    }

    // Overhanging dark-forest moss & turf rim spilling westward
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.moveTo(cliffLipX + 6, yStart);
    ctx.lineTo(cliffLipX + 6, yEnd);
    for (let y = yEnd; y >= yStart; y -= 14) {
      ctx.lineTo(cliffLipX - 6 - Math.sin(y * 0.14) * 3.5, y);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#4D7C0F';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cliffLipX - 1, yStart);
    ctx.lineTo(cliffLipX - 1, yEnd);
    ctx.stroke();
  };

  drawWoodlandEmbankmentSpan(0, stairTopY + 2);
  drawWoodlandEmbankmentSpan(stairBottomY - 2, riverTopY + 4);
  drawWoodlandEmbankmentSpan(riverBottomY - 4, h);

  // 3. Forest River Cascade plunging westward off the embankment (ty: 22..24)
  const fallG = ctx.createLinearGradient(0.45 * s, riverTopY, 1.24 * s, riverTopY);
  fallG.addColorStop(0, 'rgba(224, 242, 254, 0.35)');
  fallG.addColorStop(0.35, 'rgba(125, 211, 252, 0.78)');
  fallG.addColorStop(1, 'rgba(14, 165, 233, 0.85)');
  ctx.fillStyle = fallG;
  ctx.beginPath();
  ctx.roundRect(0.46 * s, riverTopY + 6, 0.82 * s, riverBottomY - riverTopY - 12, 8);
  ctx.fill();

  ctx.fillStyle = 'rgba(224, 242, 254, 0.68)';
  for (const fy of [riverTopY + 28, riverTopY + 68, riverTopY + 108]) {
    ctx.beginPath();
    ctx.ellipse(0.46 * s, fy, 7, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Timber-and-Stone Descending Forest Stairway (ty: 13..15, x: 0.08s..1.90s)
  const stairLeftX = 0.08 * s;
  const stairRightX = 1.90 * s;
  const stairH = stairBottomY - stairTopY;
  const stepCount = 6;
  const stepW = (stairRightX - stairLeftX) / stepCount;

  ctx.fillStyle = '#6B4E31';
  ctx.fillRect(stairLeftX, stairTopY + 4, stairRightX - stairLeftX, stairH - 8);

  for (let i = 0; i < stepCount; i++) {
    const sx = stairLeftX + i * stepW;
    const treadG = ctx.createLinearGradient(sx, stairTopY, sx + stepW, stairBottomY);
    treadG.addColorStop(0, i % 2 === 0 ? '#D6C7B2' : '#CBB99F');
    treadG.addColorStop(1, '#A48C6B');
    ctx.fillStyle = treadG;
    ctx.beginPath();
    ctx.roundRect(sx + 3.5, stairTopY + 5, stepW - 4, stairH - 10, 2);
    ctx.fill();

    // Dark west-facing timber/stone riser
    ctx.fillStyle = 'rgba(28, 19, 11, 0.56)';
    ctx.fillRect(sx, stairTopY + 5, 3.8, stairH - 10);

    ctx.fillStyle = 'rgba(255, 251, 235, 0.30)';
    ctx.fillRect(sx + 4.5, stairTopY + 6.5, stepW - 6, 1.8);
  }

  // Mossy stone & timber cheek retaining borders
  for (const cheekY of [stairTopY - 3, stairBottomY - 5]) {
    const cg = ctx.createLinearGradient(stairLeftX, cheekY, stairRightX, cheekY + 8);
    cg.addColorStop(0, '#5C3A21');
    cg.addColorStop(0.55, '#784A28');
    cg.addColorStop(1, '#925B33');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.roundRect(stairLeftX, cheekY, stairRightX - stairLeftX + 6, 8, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#3B2110';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  ctx.restore();
}

function drawArea1AAlunAlunStatic(ctx: CanvasRenderingContext2D) {
  const s = TILE_SIZE;
  const outerLeft = 22 * s;
  const outerTop = 12 * s;
  const outerSize = 12 * s;

  const lawnLeft = 24 * s;
  const lawnTop = 14 * s;
  const lawnSize = 8 * s;
  const cx = 28 * s;
  const cy = 18 * s;

  ctx.save();

  // Concentric square green grass field: Hijau Muda -> Hijau -> Hijau Tua
  ctx.fillStyle = '#86DF64';
  ctx.fillRect(lawnLeft, lawnTop, lawnSize, lawnSize);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let row = 0; row < 8; row += 2) {
    ctx.fillRect(lawnLeft, lawnTop + row * s, lawnSize, s);
  }

  const midPad = s * 1.25;
  ctx.fillStyle = '#34A84B';
  ctx.beginPath();
  ctx.roundRect(lawnLeft + midPad, lawnTop + midPad, lawnSize - midPad * 2, lawnSize - midPad * 2, 10);
  ctx.fill();

  ctx.strokeStyle = 'rgba(52, 168, 75, 0.45)';
  ctx.lineWidth = 10;
  ctx.strokeRect(lawnLeft + midPad, lawnTop + midPad, lawnSize - midPad * 2, lawnSize - midPad * 2);

  const corePad = s * 2.5;
  ctx.fillStyle = '#166534';
  ctx.beginPath();
  ctx.roundRect(lawnLeft + corePad, lawnTop + corePad, lawnSize - corePad * 2, lawnSize - corePad * 2, 10);
  ctx.fill();

  const coreGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, s * 1.4);
  coreGrad.addColorStop(0, '#0F4D26');
  coreGrad.addColorStop(1, 'rgba(22, 101, 52, 0)');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.roundRect(lawnLeft + corePad, lawnTop + corePad, lawnSize - corePad * 2, lawnSize - corePad * 2, 10);
  ctx.fill();

  // Carved stone curbs framing lawn and outer Alun-Alun
  ctx.strokeStyle = 'rgba(28, 25, 23, 0.38)';
  ctx.lineWidth = 4.5;
  ctx.strokeRect(lawnLeft, lawnTop, lawnSize, lawnSize);
  ctx.strokeStyle = '#E7E0D3';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(lawnLeft, lawnTop, lawnSize, lawnSize);

  ctx.strokeStyle = 'rgba(41, 37, 36, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(outerLeft + 2, outerTop + 2, outerSize - 4, outerSize - 4);
  ctx.strokeStyle = 'rgba(231, 224, 211, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(outerLeft + 2, outerTop + 2, outerSize - 4, outerSize - 4);

  // Corner stone lantern pedestals
  for (const [pxCorner, pyCorner] of [
    [lawnLeft - 10, lawnTop - 10],
    [lawnLeft + lawnSize + 10, lawnTop - 10],
    [lawnLeft - 10, lawnTop + lawnSize + 10],
    [lawnLeft + lawnSize + 10, lawnTop + lawnSize + 10],
  ]) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(pxCorner + 2, pyCorner + 6, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#57534E';
    ctx.beginPath();
    ctx.roundRect(pxCorner - 6, pyCorner - 6, 12, 12, 3);
    ctx.fill();
  }

  // Underground Village Irrigation Culvert (Terowongan Irigasi Bawah Tanah)
  // 1) North Stone Culvert Intake Portal where irrigation river (tx: 21..23, ty: 10) dives beneath north Alun-Alun road
  const drawTunnelPortal = (cxTile: number, headTopTile: number, archH: number, isOutlet: boolean) => {
    const px = cxTile * s;
    const py = headTopTile * s;
    const halfW = 1.65 * s;

    // Stone wingwalls & masonry headwall
    ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.beginPath();
    ctx.ellipse(px, py + archH * 0.65, halfW + 6, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    const wallG = ctx.createLinearGradient(px - halfW, py, px + halfW, py + archH);
    wallG.addColorStop(0, '#94A3B8');
    wallG.addColorStop(0.5, '#64748B');
    wallG.addColorStop(1, '#334155');
    ctx.fillStyle = wallG;
    ctx.beginPath();
    ctx.roundRect(px - halfW, py, halfW * 2, archH, 5);
    ctx.fill();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Capstone parapet & central keystone
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.roundRect(px - halfW - 3, py - 5, halfW * 2 + 6, 9, 3);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Dark recessed tunnel arch throat
    const throatLeft = px - 1.05 * s;
    const throatRight = px + 1.05 * s;
    const throatTop = isOutlet ? py + 8 : py + 6;
    const throatBot = py + archH;
    ctx.fillStyle = '#030712';
    ctx.beginPath();
    ctx.moveTo(throatLeft, throatBot);
    ctx.lineTo(throatLeft + 4, throatTop + 14);
    ctx.quadraticCurveTo(px, throatTop - 6, throatRight - 4, throatTop + 14);
    ctx.lineTo(throatRight, throatBot);
    ctx.closePath();
    ctx.fill();

    // Wrought-iron culvert safety grate bars inside tunnel mouth
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    for (const bx of [px - 32, px - 16, px, px + 16, px + 32]) {
      ctx.beginPath();
      ctx.moveTo(bx, throatTop + 10);
      ctx.lineTo(bx, throatBot - 2);
      ctx.stroke();
    }

    // Water surging into north portal or gushing out of south portal
    const foamG = ctx.createLinearGradient(0, throatBot - 10, 0, throatBot + 14);
    foamG.addColorStop(0, 'rgba(14, 165, 233, 0.85)');
    foamG.addColorStop(1, 'rgba(186, 230, 253, 0.15)');
    ctx.fillStyle = foamG;
    ctx.beginPath();
    ctx.roundRect(throatLeft + 4, throatBot - 12, throatRight - throatLeft - 8, 20, 4);
    ctx.fill();

    ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
    ctx.beginPath();
    ctx.ellipse(px, throatBot - 2, 34, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  drawTunnelPortal(18.5, 5.45, 42, false);
  drawTunnelPortal(18.5, 36.92, 46, true);

  // Subtle cast-iron drainage inspection grates showing subterranean culvert trace straight down beneath west lawn to Area 0
  for (const [gx, gy] of [
    [18.5, 9.0],
    [18.5, 17.0],
    [18.5, 26.5],
    [18.5, 33.5],
  ]) {
    const cxG = gx * s;
    const cyG = gy * s;
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(cxG - 10, cyG - 8, 20, 16, 3);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    for (const slot of [-5, 0, 5]) {
      ctx.fillRect(cxG + slot - 1.5, cyG - 5, 3, 10);
    }
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(cxG - 10, cyG - 8, 20, 16);
  }

  ctx.restore();
}

function drawArea1AElevationBordersStatic(ctx: CanvasRenderingContext2D, state: RenderState) {
  const s = TILE_SIZE;
  const pal = getGrassPalette(state.season);
  const w = 84 * s;
  const h = 42 * s;

  ctx.save();

  // =========================================================================
  // PART A: SOUTH BORDER — Area 1A higher than Area 0 (ty: 39..42)
  // =========================================================================
  const topY = 40 * s;
  const lowerY = 41.24 * s;
  const southRoadLeft = 14 * s;
  const southRoadRight = 16 * s;
  const irrigLeft = 17 * s;
  const irrigRight = 20 * s;
  const riverLeft = 63 * s;
  const riverRight = 66 * s;
  const eastCliffFootX = 81.85 * s;

  // 1. Lower-elevation Area 0 farm meadow preview peeking along south edge (y: 41.24s..42s)
  const lowerFarmG = ctx.createLinearGradient(0, lowerY, 0, h);
  lowerFarmG.addColorStop(0, pal.dark);
  lowerFarmG.addColorStop(0.5, pal.base);
  lowerFarmG.addColorStop(1, pal.accent);
  ctx.fillStyle = lowerFarmG;
  ctx.fillRect(0, lowerY, eastCliffFootX, h - lowerY);

  // Subtle distant warm terracotta farmhouse rooftop & dirt lane peeking in Area 0 below
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.roundRect(4.5 * s, 41.45 * s, 3.2 * s, 0.42 * s, 4);
  ctx.fill();
  ctx.fillStyle = '#9C7A54';
  ctx.fillRect(southRoadLeft + 4, lowerY, southRoadRight - southRoadLeft - 8, h - lowerY);

  // Deep downward cast shadow below Area 1A south retaining cliff
  const southDropShadow = ctx.createLinearGradient(0, lowerY - 2, 0, lowerY + 18);
  southDropShadow.addColorStop(0, 'rgba(15, 23, 42, 0.56)');
  southDropShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = southDropShadow;
  ctx.fillRect(0, lowerY - 2, southRoadLeft, 20);
  ctx.fillRect(southRoadRight, lowerY - 2, irrigLeft - southRoadRight, 20);
  ctx.fillRect(irrigRight, lowerY - 2, riverLeft - irrigRight, 20);
  ctx.fillRect(riverRight, lowerY - 2, eastCliffFootX - riverRight, 20);

  // 2. Dressed Civic Stone Retaining Wall & Turf Lip along south rim
  const drawSouthCivicCliffSpan = (xStart: number, xEnd: number) => {
    const faceG = ctx.createLinearGradient(0, topY, 0, lowerY + 4);
    faceG.addColorStop(0, '#78716C');
    faceG.addColorStop(0.28, '#57534E');
    faceG.addColorStop(0.72, '#44403C');
    faceG.addColorStop(1, '#1C1917');
    ctx.fillStyle = faceG;
    ctx.beginPath();
    ctx.moveTo(xStart, topY - 2);
    ctx.lineTo(xEnd, topY - 2);
    ctx.lineTo(xEnd, lowerY);
    for (let x = xEnd; x >= xStart; x -= 24) {
      ctx.lineTo(x, lowerY + Math.sin(x * 0.05) * 3);
    }
    ctx.closePath();
    ctx.fill();

    // Dressed stone masonry buttresses & mortar seams
    for (let x = xStart + 22; x < xEnd - 14; x += 42) {
      ctx.fillStyle = 'rgba(231, 224, 211, 0.14)';
      ctx.fillRect(x - 10, topY + 6, 18, lowerY - topY - 12);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 10, topY + 6, 18, lowerY - topY - 12);
    }
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.36)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(xStart, topY + 26);
    ctx.lineTo(xEnd, topY + 26);
    ctx.stroke();

    // Overhanging emerald meadow grass lip
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.moveTo(xStart, topY - 4);
    ctx.lineTo(xEnd, topY - 4);
    for (let x = xEnd; x >= xStart; x -= 16) {
      ctx.lineTo(x, topY + 7 + Math.sin(x * 0.12) * 3);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = pal.base;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(xStart, topY + 1);
    ctx.lineTo(xEnd, topY + 1);
    ctx.stroke();

    for (let x = xStart + 28; x < xEnd - 22; x += 72) {
      drawOrganicStone(ctx, x, lowerY + 1, 9.5, 5.2, 0.08, '#94A3B8', '#57534E', '#1E293B');
    }
  };

  drawSouthCivicCliffSpan(0, southRoadLeft);
  drawSouthCivicCliffSpan(southRoadRight, irrigLeft);
  drawSouthCivicCliffSpan(irrigRight, riverLeft);
  drawSouthCivicCliffSpan(riverRight, eastCliffFootX);

  // 3. Dual South Cliff Waterfalls: Village Irrigation Outfall (tx: 17..19 -> Area 0) & Eastern River (tx: 63..65 -> Area 2A)
  for (const [wLeft, wRight] of [
    [irrigLeft, irrigRight],
    [riverLeft, riverRight],
  ]) {
    const wfGrad = ctx.createLinearGradient(0, topY - 4, 0, lowerY + 12);
    wfGrad.addColorStop(0, 'rgba(14, 165, 233, 0.88)');
    wfGrad.addColorStop(0.55, 'rgba(125, 211, 252, 0.82)');
    wfGrad.addColorStop(1, 'rgba(224, 242, 254, 0.35)');
    ctx.fillStyle = wfGrad;
    ctx.beginPath();
    ctx.roundRect(wLeft + 4, topY - 2, wRight - wLeft - 8, lowerY - topY + 12, 8);
    ctx.fill();

    ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
    for (const fx of [wLeft + 26, wLeft + 72, wLeft + 114]) {
      ctx.beginPath();
      ctx.ellipse(fx, lowerY + 8, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Descending 2.5D Stone Stairway & Balustrades to Area 0 (tx: 14..15, ty: 39.45..41.92)
  const sTopY = 39.45 * s;
  const sBotY = 41.92 * s;
  const sW = southRoadRight - southRoadLeft;
  const sRampG = ctx.createLinearGradient(0, sTopY, 0, sBotY);
  sRampG.addColorStop(0, '#B8B0A2');
  sRampG.addColorStop(1, '#78716C');
  ctx.fillStyle = sRampG;
  ctx.fillRect(southRoadLeft + 3, sTopY, sW - 6, sBotY - sTopY);

  const southSteps = 7;
  const southStepH = (sBotY - sTopY) / southSteps;
  for (let i = 0; i < southSteps; i++) {
    const sy = sTopY + i * southStepH;
    const treadG = ctx.createLinearGradient(southRoadLeft + 5, sy, southRoadLeft + 5, sy + southStepH - 4);
    treadG.addColorStop(0, i % 2 === 0 ? '#E7E0D3' : '#DCD4C5');
    treadG.addColorStop(1, '#B8B0A2');
    ctx.fillStyle = treadG;
    ctx.beginPath();
    ctx.roundRect(southRoadLeft + 5, sy + 1, sW - 10, southStepH - 4.5, 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(southRoadLeft + 7, sy + 1.5, sW - 14, 1.8);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.44)';
    ctx.fillRect(southRoadLeft + 5, sy + southStepH - 3.5, sW - 10, 3.5);
  }

  for (const wallX of [southRoadLeft - 3, southRoadRight - 5]) {
    const wg = ctx.createLinearGradient(wallX, sTopY, wallX + 8, sBotY);
    wg.addColorStop(0, '#E2E8F0');
    wg.addColorStop(0.5, '#94A3B8');
    wg.addColorStop(1, '#475569');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.roundRect(wallX, sTopY - 4, 8, sBotY - sTopY + 4, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // =========================================================================
  // PART B: EAST BORDER — Area 1D higher than Area 1A (drawn in 1A at tx: 80.8..84)
  // Ascending sunlit stone stairway & rising stepped retaining cliff wall
  // =========================================================================
  const eStairTopY = 23 * s;
  const eStairBottomY = 25 * s;
  const eWallWestX = 81.85 * s;
  const eWallCrestX = 83.02 * s;

  const drawEastRisingRetainingWall = (yStart: number, yEnd: number) => {
    // Cast shadow projecting westward onto lower Area 1A lawn
    const westShadowG = ctx.createLinearGradient(eWallWestX - 24, 0, eWallWestX + 2, 0);
    westShadowG.addColorStop(0, 'rgba(15, 23, 42, 0)');
    westShadowG.addColorStop(1, 'rgba(15, 23, 42, 0.42)');
    ctx.fillStyle = westShadowG;
    ctx.fillRect(eWallWestX - 24, yStart, 26, yEnd - yStart);

    // Rising west-facing stepped volcanic-ashlar retaining wall ascending east toward Area 1D
    const cliffFaceG = ctx.createLinearGradient(eWallWestX, 0, eWallCrestX, 0);
    cliffFaceG.addColorStop(0, '#44403C');
    cliffFaceG.addColorStop(0.45, '#57534E');
    cliffFaceG.addColorStop(0.85, '#78716C');
    cliffFaceG.addColorStop(1, '#5C3A21');
    ctx.fillStyle = cliffFaceG;
    ctx.beginPath();
    ctx.moveTo(eWallCrestX, yStart);
    ctx.lineTo(eWallCrestX, yEnd);
    ctx.lineTo(eWallWestX, yEnd);
    for (let y = yEnd; y >= yStart; y -= 22) {
      ctx.lineTo(eWallWestX + Math.sin(y * 0.06) * 4, y);
    }
    ctx.closePath();
    ctx.fill();

    // Terraced masonry buttress ribs climbing from lower left to higher right
    for (let y = yStart + 18; y < yEnd - 14; y += 38) {
      ctx.fillStyle = 'rgba(231, 224, 211, 0.16)';
      ctx.beginPath();
      ctx.roundRect(eWallWestX + 8, y - 9, 22, 18, 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(28, 25, 23, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(eWallWestX + 8, y - 9, 22, 18);

      // Sunlit stepped ledge ridge
      ctx.fillStyle = '#A8A29E';
      ctx.fillRect(eWallCrestX - 10, y - 10, 6, 20);
    }

    // Elevated Area 1D upper orchard turf plateau crest along x: 83.0s..84s
    const upperOrchardG = ctx.createLinearGradient(eWallCrestX, 0, w, 0);
    upperOrchardG.addColorStop(0, '#3F6212');
    upperOrchardG.addColorStop(0.45, pal.dark);
    upperOrchardG.addColorStop(1, '#14532D');
    ctx.fillStyle = upperOrchardG;
    ctx.fillRect(eWallCrestX - 2, yStart, w - eWallCrestX + 2, yEnd - yStart);

    // Warm volcanic stone parapet rim framing Area 1D crest edge
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(eWallCrestX, yStart);
    ctx.lineTo(eWallCrestX, yEnd);
    ctx.stroke();

    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(eWallCrestX + 2, yStart);
    ctx.lineTo(eWallCrestX + 2, yEnd);
    ctx.stroke();
  };

  // Split upper east cliff cleanly around the Area 1D waterfall chute at ty: 3..4
  drawEastRisingRetainingWall(0, 3 * s + 2);
  drawEastRisingRetainingWall(5 * s - 2, eStairTopY + 2);
  drawEastRisingRetainingWall(eStairBottomY - 2, 40.2 * s);

  // Area 1D Cascade plunging down Area 1A's eastern terraced cliff at ty: 3..4
  {
    const wfTopY = 3 * s;
    const wfBotY = 5 * s;
    const wfG = ctx.createLinearGradient(eWallWestX - 8, 0, w, 0);
    wfG.addColorStop(0, 'rgba(14, 165, 233, 0.85)');
    wfG.addColorStop(0.55, 'rgba(125, 211, 252, 0.9)');
    wfG.addColorStop(1, 'rgba(224, 242, 254, 0.94)');
    ctx.fillStyle = wfG;
    ctx.beginPath();
    ctx.roundRect(eWallWestX - 6, wfTopY + 2, w - eWallWestX + 6, wfBotY - wfTopY - 4, 6);
    ctx.fill();

    ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
    for (const fy of [wfTopY + 22, wfTopY + 48, wfTopY + 72]) {
      ctx.beginPath();
      ctx.ellipse(eWallWestX + 2, fy, 9, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Corner masonry bastion locking east rising cliff & south cliff at SE corner (81.85s..84s, 40s..42s)
  const bastionG = ctx.createLinearGradient(eWallWestX, 40 * s, w, h);
  bastionG.addColorStop(0, '#78716C');
  bastionG.addColorStop(0.5, '#57534E');
  bastionG.addColorStop(1, '#292524');
  ctx.fillStyle = bastionG;
  ctx.fillRect(eWallWestX, 40 * s, w - eWallWestX, h - 40 * s);
  drawOrganicStone(ctx, 82.8 * s, 40.9 * s, 24, 18, -0.1, '#A8A29E', '#57534E', '#1C1917');

  // Ascending East 2.5D Sunlit Stone Stairway climbing UP to Area 1D (tx: 80.85..83.92, ty: 23..24)
  const eStairStartX = 80.85 * s;
  const eStairEndX = 83.92 * s;
  const eStairH = eStairBottomY - eStairTopY;
  const eastSteps = 7;
  const eastStepW = (eStairEndX - eStairStartX) / eastSteps;

  ctx.fillStyle = '#78716C';
  ctx.fillRect(eStairStartX, eStairTopY + 2, eStairEndX - eStairStartX, eStairH - 4);

  for (let i = 0; i < eastSteps; i++) {
    const sx = eStairStartX + i * eastStepW;
    const climbRatio = i / (eastSteps - 1);
    const treadG = ctx.createLinearGradient(sx, eStairTopY, sx + eastStepW, eStairBottomY);
    treadG.addColorStop(0, climbRatio > 0.5 ? '#F5EFE6' : '#E7E0D3');
    treadG.addColorStop(1, climbRatio > 0.5 ? '#D6CFC2' : '#BEB5A4');
    ctx.fillStyle = treadG;
    ctx.beginPath();
    ctx.roundRect(sx + 3.8, eStairTopY + 3, eastStepW - 4.2, eStairH - 6, 2);
    ctx.fill();

    // West-facing shadow riser (left edge of each tread) showing unmistakable uphill step!
    ctx.fillStyle = 'rgba(28, 25, 23, 0.52)';
    ctx.fillRect(sx, eStairTopY + 3, 4.0, eStairH - 6);

    // Sunlit top-left step nosing highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.fillRect(sx + 4.5, eStairTopY + 4.5, eastStepW - 7, 2);
  }

  // Stepped rising stone retaining cheek walls flanking north & south sides of ascending stairway
  for (const cheekY of [eStairTopY - 4, eStairBottomY - 4]) {
    for (let tier = 0; tier < 4; tier++) {
      const tx0 = eStairStartX + tier * ((eStairEndX - eStairStartX) / 4);
      const tw = (eStairEndX - eStairStartX) / 4 + 2;
      const tierLift = tier * 1.4;
      const wallG = ctx.createLinearGradient(tx0, cheekY - tierLift, tx0 + tw, cheekY + 8);
      wallG.addColorStop(0, '#CBD5E1');
      wallG.addColorStop(0.55, '#94A3B8');
      wallG.addColorStop(1, '#475569');
      ctx.fillStyle = wallG;
      ctx.beginPath();
      ctx.roundRect(tx0, cheekY - tierLift, tw, 8 + tierLift * 0.6, 2);
      ctx.fill();
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    // Warm stone lantern post guarding foot of ascending stairs (placed inside tx: 53 cleanly clear of g[15][52] SIGN)
    const postX = eStairStartX + 14;
    ctx.fillStyle = '#57534E';
    ctx.beginPath();
    ctx.roundRect(postX - 5, cheekY - 5, 10, 12, 2.5);
    ctx.fill();
    ctx.fillStyle = '#FCD34D';
    ctx.beginPath();
    ctx.arc(postX, cheekY - 1, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawArea4BEastTerraceStatic(ctx: CanvasRenderingContext2D, state: RenderState) {
  // AREA 4B (42x84) sits lower than Area 1B (north half ty: 0..41) and Area 1A (south half ty: 42..83)
  const s = TILE_SIZE;
  const pal = getGrassPalette(state.season);
  const w = 42 * s;
  const h = 84 * s;
  const stairTopY = 54 * s;
  const stairBotY = 56 * s;
  const wallWestX = 39.78 * s;
  const wallCrestX = 40.98 * s;

  ctx.save();

  const drawEastSlopeSpan = (yStart: number, yEnd: number) => {
    // Westward drop shadow cast by higher eastern highlands onto AREA 4B valley lawn
    const westShadowG = ctx.createLinearGradient(wallWestX - 24, 0, wallWestX + 2, 0);
    westShadowG.addColorStop(0, 'rgba(15, 23, 42, 0)');
    westShadowG.addColorStop(1, 'rgba(15, 23, 42, 0.42)');
    ctx.fillStyle = westShadowG;
    ctx.fillRect(wallWestX - 24, yStart, 26, yEnd - yStart);

    // West-facing stratified mossy slate & dressed stone retaining wall ascending eastward
    const faceG = ctx.createLinearGradient(wallWestX, 0, wallCrestX, 0);
    faceG.addColorStop(0, '#334155');
    faceG.addColorStop(0.45, '#475569');
    faceG.addColorStop(0.85, '#64748B');
    faceG.addColorStop(1, '#78716C');
    ctx.fillStyle = faceG;
    ctx.beginPath();
    ctx.moveTo(wallCrestX, yStart);
    ctx.lineTo(wallCrestX, yEnd);
    ctx.lineTo(wallWestX, yEnd);
    for (let y = yEnd; y >= yStart; y -= 24) {
      ctx.lineTo(wallWestX + Math.sin(y * 0.06) * 4, y);
    }
    ctx.closePath();
    ctx.fill();

    // Terraced stone masonry ribs & mossy boulders at the foot of the rising slope
    for (let y = yStart + 20; y < yEnd - 14; y += 40) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
      ctx.beginPath();
      ctx.roundRect(wallWestX + 8, y - 9, 20, 18, 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.46)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(wallWestX + 8, y - 9, 20, 18);

      if (y % 80 < 40) {
        drawOrganicStone(ctx, wallWestX + 2, y + 6, 10, 6, 0.14, '#94A3B8', '#475569', '#1E293B');
      }
    }

    // Elevated upper plateau preview (Area 1B on top half, Area 1A on bottom half)
    const upperGrassG = ctx.createLinearGradient(wallCrestX, 0, w, 0);
    upperGrassG.addColorStop(0, pal.dark);
    upperGrassG.addColorStop(0.55, pal.base);
    upperGrassG.addColorStop(1, pal.accent);
    ctx.fillStyle = upperGrassG;
    ctx.fillRect(wallCrestX - 2, yStart, w - wallCrestX + 2, yEnd - yStart);

    // Subtle Area 1A civic stone parapet rim on southern half (y >= 42*s), mossy earth rim on Area 1B half
    const seamSplit = Math.min(yEnd, 42 * s);
    if (yStart < seamSplit) {
      ctx.strokeStyle = '#365314';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wallCrestX, yStart);
      ctx.lineTo(wallCrestX, seamSplit);
      ctx.stroke();
    }
    if (yEnd > 42 * s) {
      const s0 = Math.max(yStart, 42 * s);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wallCrestX, s0);
      ctx.lineTo(wallCrestX, yEnd);
      ctx.stroke();
    }
  };

  const riverTopY = 21 * s;
  const riverBotY = 24 * s;
  drawEastSlopeSpan(0, riverTopY + 4);
  drawEastSlopeSpan(riverBotY - 4, stairTopY + 2);
  drawEastSlopeSpan(stairBotY - 2, h);

  // East Cliff Waterfall plunging westward down from higher Area 1B into AREA 4B (ty: 21..23)
  const fallG = ctx.createLinearGradient(wallWestX - 18, 0, wallCrestX + 6, 0);
  fallG.addColorStop(0, 'rgba(224, 242, 254, 0.32)');
  fallG.addColorStop(0.38, 'rgba(125, 211, 252, 0.82)');
  fallG.addColorStop(1, 'rgba(14, 165, 233, 0.90)');
  ctx.fillStyle = fallG;
  ctx.beginPath();
  ctx.roundRect(wallWestX - 14, riverTopY + 6, wallCrestX - wallWestX + 20, riverBotY - riverTopY - 12, 8);
  ctx.fill();

  ctx.fillStyle = 'rgba(224, 242, 254, 0.76)';
  for (const fy of [riverTopY + 26, riverTopY + 72, riverTopY + 116]) {
    ctx.beginPath();
    ctx.ellipse(wallWestX - 10, fy, 7, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawOrganicStone(ctx, wallWestX + 4, riverTopY - 2, 11, 8, -0.15, '#94A3B8', '#475569', '#1E293B');
  drawOrganicStone(ctx, wallWestX + 4, riverBotY + 2, 11, 8, 0.15, '#94A3B8', '#475569', '#1E293B');

  // Ascending East 2.5D Stone Stairway climbing UP from AREA 4B to higher Area 1A (tx: 39.28..41.94, ty: 54..55)
  const eStartX = 39.28 * s;
  const eEndX = 41.94 * s;
  const eH = stairBotY - stairTopY;
  const steps = 7;
  const stepW = (eEndX - eStartX) / steps;

  ctx.fillStyle = '#78716C';
  ctx.fillRect(eStartX, stairTopY + 2, eEndX - eStartX, eH - 4);

  for (let i = 0; i < steps; i++) {
    const sx = eStartX + i * stepW;
    const climbRatio = i / (steps - 1);
    const treadG = ctx.createLinearGradient(sx, stairTopY, sx + stepW, stairBotY);
    treadG.addColorStop(0, climbRatio > 0.5 ? '#F5EFE6' : '#E7E0D3');
    treadG.addColorStop(1, climbRatio > 0.5 ? '#D6CFC2' : '#BEB5A4');
    ctx.fillStyle = treadG;
    ctx.beginPath();
    ctx.roundRect(sx + 3.8, stairTopY + 3, stepW - 4.2, eH - 6, 2);
    ctx.fill();

    // West-facing dark shadow riser indicating upward eastward climb
    ctx.fillStyle = 'rgba(28, 25, 23, 0.54)';
    ctx.fillRect(sx, stairTopY + 3, 4.0, eH - 6);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.fillRect(sx + 4.5, stairTopY + 4.5, stepW - 7, 2);
  }

  // Stepped rising retaining cheek walls & lantern posts (safely east of g[39][25] SIGN)
  for (const cheekY of [stairTopY - 4, stairBotY - 4]) {
    for (let tier = 0; tier < 4; tier++) {
      const tx0 = eStartX + tier * ((eEndX - eStartX) / 4);
      const tw = (eEndX - eStartX) / 4 + 2;
      const tierLift = tier * 1.4;
      const wg = ctx.createLinearGradient(tx0, cheekY - tierLift, tx0 + tw, cheekY + 8);
      wg.addColorStop(0, '#CBD5E1');
      wg.addColorStop(0.55, '#94A3B8');
      wg.addColorStop(1, '#475569');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.roundRect(tx0, cheekY - tierLift, tw, 8 + tierLift * 0.6, 2);
      ctx.fill();
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    const postX = 40.28 * s;
    ctx.fillStyle = '#57534E';
    ctx.beginPath();
    ctx.roundRect(postX - 5, cheekY - 5, 10, 12, 2.5);
    ctx.fill();
    ctx.fillStyle = '#FCD34D';
    ctx.beginPath();
    ctx.arc(postX, cheekY - 1, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawLabSouthHighestPeakBluffStatic(ctx: CanvasRenderingContext2D, state: RenderState) {
  // Area 1C (LAB, 51x42) is the highest plateau (+4), towering above Area 1D Orchard on its south edge (ty: 39..42)
  const s = TILE_SIZE;
  const pal = getGrassPalette(state.season);
  const w = 51 * s;
  const h = 42 * s;
  const topY = 40 * s;
  const lowerY = 41.24 * s;
  const roadLeft = 24 * s;
  const roadRight = 26 * s;

  ctx.save();

  // 1. Lower-elevation Area 1D Orchard plain preview far below the cliff (y: 41.24*s..42*s)
  const drawLowerOrchardSpan = (xStart: number, xEnd: number) => {
    const lowG = ctx.createLinearGradient(0, lowerY, 0, h);
    lowG.addColorStop(0, '#1E3A2F');
    lowG.addColorStop(0.55, pal.dark);
    lowG.addColorStop(1, '#365314');
    ctx.fillStyle = lowG;
    ctx.fillRect(xStart, lowerY, xEnd - xStart, h - lowerY);
  };
  drawLowerOrchardSpan(0, roadLeft + 4);
  drawLowerOrchardSpan(roadRight - 4, w);

  // Subtle Area 1D volcanic soil bed strips & distant orchard tree canopy hints far below
  ctx.fillStyle = 'rgba(124, 45, 18, 0.72)';
  ctx.fillRect(12 * s, 41.42 * s, 9 * s, 0.44 * s);
  ctx.fillRect(28 * s, 41.42 * s, 9 * s, 0.44 * s);
  ctx.fillStyle = '#14532D';
  for (const cx of [6.0 * s, 17.5 * s, 33.0 * s, 44.5 * s]) {
    ctx.beginPath();
    ctx.ellipse(cx, 41.72 * s, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep cliff cast shadow over lower Area 1D orchard basin
  const dropShadowG = ctx.createLinearGradient(0, lowerY - 2, 0, lowerY + 22);
  dropShadowG.addColorStop(0, 'rgba(3, 7, 18, 0.68)');
  dropShadowG.addColorStop(1, 'rgba(3, 7, 18, 0)');
  ctx.fillStyle = dropShadowG;
  ctx.fillRect(0, lowerY - 2, roadLeft, 24);
  ctx.fillRect(roadRight, lowerY - 2, w - roadRight, 24);

  // 2. Towering High-Peak Mountain Slate & Reinforced Lab Concrete Cliff Wall
  const drawSouthPeakSpan = (xStart: number, xEnd: number) => {
    const faceG = ctx.createLinearGradient(0, topY, 0, lowerY + 4);
    faceG.addColorStop(0, '#64748B');
    faceG.addColorStop(0.26, '#475569');
    faceG.addColorStop(0.68, '#1E293B');
    faceG.addColorStop(1, '#0F172A');

    ctx.fillStyle = faceG;
    ctx.beginPath();
    ctx.moveTo(xStart, topY - 3);
    ctx.lineTo(xEnd, topY - 3);
    ctx.lineTo(xEnd, lowerY);
    for (let x = xEnd; x >= xStart; x -= 24) {
      ctx.lineTo(x, lowerY + Math.sin(x * 0.05) * 3.5);
    }
    ctx.closePath();
    ctx.fill();

    // Concrete-and-slate buttress pillars & deep rock fissures conveying maximum elevation
    for (let x = xStart + 20; x < xEnd - 14; x += 40) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
      ctx.fillRect(x - 10, topY + 6, 17, lowerY - topY - 12);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.56)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x - 10, topY + 6, 17, lowerY - topY - 12);
    }

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.44)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(xStart, topY + 28);
    ctx.lineTo(xEnd, topY + 28);
    ctx.stroke();

    // Overhanging dark highland grass lip below ty = 25 guardrail fence (clear of ty <= 24 Kalabas trees)
    ctx.fillStyle = '#14532D';
    ctx.beginPath();
    ctx.moveTo(xStart, topY - 4);
    ctx.lineTo(xEnd, topY - 4);
    for (let x = xEnd; x >= xStart; x -= 16) {
      ctx.lineTo(x, topY + 7 + Math.sin(x * 0.12) * 3);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#16A34A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(xStart, topY + 1);
    ctx.lineTo(xEnd, topY + 1);
    ctx.stroke();

    for (let x = xStart + 26; x < xEnd - 18; x += 68) {
      drawOrganicStone(ctx, x, lowerY + 1, 10, 5.5, 0.1, '#94A3B8', '#475569', '#0F172A');
    }
  };

  drawSouthPeakSpan(0, roadLeft);
  drawSouthPeakSpan(roadRight, w);

  // 3. Descending 2.5D Stone Stairway & Balustrades down toward Area 1D (tx: 24..25, ty: 39.45..41.94)
  const sTopY = 39.45 * s;
  const sBotY = 41.94 * s;
  const sW = roadRight - roadLeft;
  ctx.fillStyle = '#64748B';
  ctx.fillRect(roadLeft + 3, sTopY, sW - 6, sBotY - sTopY);

  const steps = 7;
  const stepH = (sBotY - sTopY) / steps;
  for (let i = 0; i < steps; i++) {
    const sy = sTopY + i * stepH;
    const treadG = ctx.createLinearGradient(roadLeft + 5, sy, roadLeft + 5, sy + stepH - 4);
    treadG.addColorStop(0, i % 2 === 0 ? '#E2E8F0' : '#CBD5E1');
    treadG.addColorStop(1, '#94A3B8');
    ctx.fillStyle = treadG;
    ctx.beginPath();
    ctx.roundRect(roadLeft + 5, sy + 1, sW - 10, stepH - 4.5, 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.fillRect(roadLeft + 7, sy + 1.5, sW - 14, 1.8);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.5)';
    ctx.fillRect(roadLeft + 5, sy + stepH - 3.6, sW - 10, 3.6);
  }

  for (const wallX of [roadLeft - 3, roadRight - 5]) {
    const wg = ctx.createLinearGradient(wallX, sTopY, wallX + 8, sBotY);
    wg.addColorStop(0, '#E2E8F0');
    wg.addColorStop(0.5, '#94A3B8');
    wg.addColorStop(1, '#334155');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.roundRect(wallX, sTopY - 4, 8, sBotY - sTopY + 4, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Amber safety cap at summit landing of Area 1C peak stairs
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.roundRect(wallX + 1, sTopY - 6, 6, 4, 1.5);
    ctx.fill();
  }

  // 4. Natural Mountain Spring & West Waterfall outside Lab PT TMD (tx: 0..14, ty: 13..16 -> Area 1B)
  const springCx = 13.4 * s;
  const springCy = 13.6 * s;
  const springHalo = ctx.createRadialGradient(springCx, springCy, 6, springCx, springCy, 1.8 * s);
  springHalo.addColorStop(0, 'rgba(103, 232, 249, 0.42)');
  springHalo.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = springHalo;
  ctx.beginPath();
  ctx.arc(springCx, springCy, 1.8 * s, 0, Math.PI * 2);
  ctx.fill();

  // Mossy granite springhead boulders framing the mountain source
  drawOrganicStone(ctx, 14.2 * s, 12.75 * s, 16, 10, -0.15, '#94A3B8', '#475569', '#1E293B');
  drawOrganicStone(ctx, 12.3 * s, 12.85 * s, 13, 8, 0.12, '#64748B', '#334155', '#0F172A');
  drawOrganicStone(ctx, 14.6 * s, 14.6 * s, 12, 9, 0.2, '#64748B', '#475569', '#1E293B');

  // West cliff-lip waterfall drop plunging off left side of Area 1C down toward Area 1B (tx: 0..0.95, ty: 14..16)
  const westFallG = ctx.createLinearGradient(0, 14 * s, 1.05 * s, 14 * s);
  westFallG.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
  westFallG.addColorStop(0.45, 'rgba(56, 189, 248, 0.72)');
  westFallG.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = westFallG;
  ctx.beginPath();
  ctx.roundRect(0, 14.05 * s, 1.05 * s, 2.9 * s, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
  for (const fy of [14.6 * s, 15.5 * s, 16.4 * s]) {
    ctx.beginPath();
    ctx.ellipse(10, fy, 6, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawArea1BWaterfallEdgesStatic(ctx: CanvasRenderingContext2D) {
  const s = TILE_SIZE;
  ctx.save();

  // East cliff waterfall receiving high Area 1C Lab water (tx: 82.6..84, ty: 14..16)
  const eastG = ctx.createLinearGradient(82.5 * s, 0, 84 * s, 0);
  eastG.addColorStop(0, 'rgba(14, 165, 233, 0)');
  eastG.addColorStop(0.55, 'rgba(125, 211, 252, 0.82)');
  eastG.addColorStop(1, 'rgba(224, 242, 254, 0.92)');
  ctx.fillStyle = eastG;
  ctx.beginPath();
  ctx.roundRect(82.55 * s, 14.02 * s, 1.45 * s, 2.96 * s, 8);
  ctx.fill();

  ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
  for (const fy of [14.65 * s, 15.55 * s, 16.45 * s]) {
    ctx.beginPath();
    ctx.ellipse(82.7 * s, fy, 7, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawOrganicStone(ctx, 83.2 * s, 13.75 * s, 13, 9, -0.1, '#94A3B8', '#475569', '#1E293B');
  drawOrganicStone(ctx, 83.2 * s, 17.25 * s, 13, 9, 0.1, '#94A3B8', '#475569', '#1E293B');

  // West rim spill lip dropping toward lower AREA 4B (tx: 0..0.85, ty: 21..23)
  const westG = ctx.createLinearGradient(0, 0, 0.95 * s, 0);
  westG.addColorStop(0, 'rgba(224, 242, 254, 0.82)');
  westG.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = westG;
  ctx.fillRect(0, 21.05 * s, 0.9 * s, 2.9 * s);
  drawOrganicStone(ctx, 0.55 * s, 20.78 * s, 11, 7, 0.12, '#94A3B8', '#475569', '#1E293B');
  drawOrganicStone(ctx, 0.55 * s, 24.22 * s, 11, 7, -0.12, '#94A3B8', '#475569', '#1E293B');

  ctx.restore();
}

const radialGlowStampCache = new Map<string, HTMLCanvasElement>();

function getRadialGlowStamp(
  c0: string,
  cMid: string | null,
  cEnd: string,
  midStop = 0.5
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `${c0}|${cMid ?? ''}|${cEnd}|${midStop}`;
  const cached = radialGlowStampCache.get(key);
  if (cached) return cached;
  if (radialGlowStampCache.size > 48) {
    radialGlowStampCache.clear();
  }
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const gCtx = canvas.getContext('2d');
  if (!gCtx) return null;
  const half = size / 2;
  const g = gCtx.createRadialGradient(half, half, 2, half, half, half);
  g.addColorStop(0, c0);
  if (cMid) g.addColorStop(midStop, cMid);
  g.addColorStop(1, cEnd);
  gCtx.fillStyle = g;
  gCtx.beginPath();
  gCtx.arc(half, half, half, 0, Math.PI * 2);
  gCtx.fill();
  radialGlowStampCache.set(key, canvas);
  return canvas;
}

function drawRadialGlowStamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  c0: string,
  cMid: string | null,
  cEnd: string,
  midStop = 0.5
): void {
  if (r <= 0.5) return;
  const stamp = getRadialGlowStamp(c0, cMid, cEnd, midStop);
  if (stamp) {
    ctx.drawImage(stamp, cx - r, cy - r, r * 2, r * 2);
  }
}

function drawArea1AAlunAlunDynamic(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  startTx: number,
  endTx: number,
  startTy: number,
  endTy: number
) {
  const s = TILE_SIZE;
  const lawnLeft = 24 * s;
  const lawnTop = 14 * s;
  const lawnSize = 8 * s;
  const cx = 28 * s;
  const cy = 18 * s;

  ctx.save();
  const minTx = Math.max(24, startTx);
  const maxTx = Math.min(31, endTx);
  const minTy = Math.max(14, startTy);
  const maxTy = Math.min(21, endTy);
  if (minTx <= maxTx && minTy <= maxTy) {
    const wind = getWorldWind(cx, cy, state.elapsedTime);
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const distLayer = Math.max(Math.abs(tx - 27.5), Math.abs(ty - 17.5));
        const darkCol = distLayer < 1.5 ? '#0B3B1D' : distLayer < 2.8 ? '#1E6B32' : '#4E9E35';
        const hiCol = distLayer < 1.5 ? '#228B44' : distLayer < 2.8 ? '#65D16E' : '#B7F48C';
        const h = Math.abs(((tx * 73856093) ^ (ty * 19349663)) % 100);
        drawGrassTuft(ctx, tx * s + 12 + (h % 22), ty * s + 22 + ((h * 3) % 16), 0.85, wind * 0.8, darkCol, hiCol);
        if (h < 32) {
          drawGrassTuft(ctx, tx * s + 32 - (h % 14), ty * s + 38 - (h % 12), 0.72, wind * 0.7, darkCol, hiCol);
        }
      }
    }
  }

  const isLit = state.timeMinutes >= 1020 || state.weather === 'HUJAN_DERAS';
  for (const [pxCorner, pyCorner] of [
    [lawnLeft - 10, lawnTop - 10],
    [lawnLeft + lawnSize + 10, lawnTop - 10],
    [lawnLeft - 10, lawnTop + lawnSize + 10],
    [lawnLeft + lawnSize + 10, lawnTop + lawnSize + 10],
  ]) {
    if (isLit) {
      drawRadialGlowStamp(ctx, pxCorner, pyCorner - 4, 42, 'rgba(253, 224, 71, 0.45)', null, 'rgba(253, 224, 71, 0)');
    }
    ctx.fillStyle = isLit ? '#FEF08A' : '#E7E0D3';
    ctx.beginPath();
    ctx.arc(pxCorner, pyCorner - 3, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawOrchardPlotCornerStake(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
  ctx.beginPath();
  ctx.ellipse(cx + 1.5, cy + 3, 7, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wooden post base
  const postG = ctx.createLinearGradient(cx - 4.5, cy - 12, cx + 4.5, cy + 2);
  postG.addColorStop(0, '#8B5A2B');
  postG.addColorStop(0.55, '#6B4226');
  postG.addColorStop(1, '#4A2C18');
  ctx.fillStyle = postG;
  ctx.beginPath();
  ctx.roundRect(cx - 4, cy - 11, 8, 13, 2);
  ctx.fill();
  ctx.strokeStyle = '#3B2110';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Crisp uniform yellow cap on top of stake
  const capG = ctx.createLinearGradient(cx - 5.5, cy - 17, cx + 5.5, cy - 9);
  capG.addColorStop(0, '#FEF08A');
  capG.addColorStop(0.5, '#FACC15');
  capG.addColorStop(1, '#D97706');
  ctx.fillStyle = capG;
  ctx.beginPath();
  ctx.roundRect(cx - 5.5, cy - 16.5, 11, 7.5, 2.5);
  ctx.fill();
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Top highlight band
  ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.beginPath();
  ctx.roundRect(cx - 3.5, cy - 15, 7, 2, 1);
  ctx.fill();
  ctx.restore();
}

function drawOrchardPlotsDetail(ctx: CanvasRenderingContext2D) {
  const s = TILE_SIZE;
  const plots = [
    { minTx: 12, minTy: 12, maxTx: 21, maxTy: 20 }, // Top-left (10x9)
    { minTx: 12, minTy: 26, maxTx: 21, maxTy: 31 }, // Bottom-left (10x6)
    { minTx: 28, minTy: 12, maxTx: 37, maxTy: 20 }, // Top-right (10x9)
    { minTx: 28, minTy: 26, maxTx: 37, maxTy: 31 }, // Bottom-right (10x6)
  ];

  ctx.save();
  for (const plot of plots) {
    const x = plot.minTx * s;
    const y = plot.minTy * s;
    const w = (plot.maxTx - plot.minTx + 1) * s;
    const h = (plot.maxTy - plot.minTy + 1) * s;

    // Clean raised soil bed trim outside edge
    ctx.strokeStyle = 'rgba(28, 18, 12, 0.42)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);

    // Tidy garden bed border
    ctx.strokeStyle = 'rgba(120, 82, 56, 0.75)';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);

    // One uniform yellow stake at each of the 4 exact outer corners
    const inset = 2;
    drawOrchardPlotCornerStake(ctx, x + inset, y + inset);
    drawOrchardPlotCornerStake(ctx, x + w - inset, y + inset);
    drawOrchardPlotCornerStake(ctx, x + inset, y + h - inset);
    drawOrchardPlotCornerStake(ctx, x + w - inset, y + h - inset);
  }
  // River edge markers: East entry foam at right edge (tx: 50) & West cliff drop lip toward Area 1A (tx: 0) at ty: 3..4
  const eastInG = ctx.createLinearGradient(50.0 * s, 0, 51 * s, 0);
  eastInG.addColorStop(0, 'rgba(14, 165, 233, 0)');
  eastInG.addColorStop(0.65, 'rgba(125, 211, 252, 0.55)');
  eastInG.addColorStop(1, 'rgba(224, 242, 254, 0.85)');
  ctx.fillStyle = eastInG;
  ctx.fillRect(50.0 * s, 3.05 * s, s, 1.9 * s);

  const westDropG = ctx.createLinearGradient(0, 0, 0.9 * s, 0);
  westDropG.addColorStop(0, 'rgba(224, 242, 254, 0.9)');
  westDropG.addColorStop(0.55, 'rgba(125, 211, 252, 0.55)');
  westDropG.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = westDropG;
  ctx.fillRect(0, 3.05 * s, 0.9 * s, 1.9 * s);
  drawOrganicStone(ctx, 0.52 * s, 2.78 * s, 11, 7, 0.12, '#94A3B8', '#475569', '#1E293B');
  drawOrganicStone(ctx, 0.52 * s, 5.22 * s, 11, 7, -0.12, '#94A3B8', '#475569', '#1E293B');
  ctx.restore();
}

function drawArea3ACoastAndTambakStatic(ctx: CanvasRenderingContext2D) {
  const s = TILE_SIZE;
  ctx.save();

  // 1. Bekas Tambak Ikan (tx: 50..59, ty: 10..13): weathered wooden paddlewheel aerator & sluice gate
  const wheelCx = 55.0 * s;
  const wheelCy = 11.9 * s;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.beginPath();
  ctx.ellipse(wheelCx + 2, wheelCy + 5, 24, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Float pontoons
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(wheelCx - 22, wheelCy - 7, 44, 5, 2);
  ctx.roundRect(wheelCx - 22, wheelCy + 4, 44, 5, 2);
  ctx.fill();
  // Paddle blades & shaft
  ctx.fillStyle = '#92400E';
  ctx.fillRect(wheelCx - 16, wheelCy - 3, 32, 6);
  ctx.fillStyle = '#D97706';
  for (const pxOff of [-12, -4, 4, 12]) {
    ctx.fillRect(wheelCx + pxOff - 2, wheelCy - 10, 4, 20);
  }
  // Wooden sluice gate (pintu air) on south dike edge of fish pond (tx: 55, ty: 13.9)
  ctx.fillStyle = '#5C3A21';
  ctx.beginPath();
  ctx.roundRect(54.6 * s, 13.78 * s, s * 0.8, 12, 2);
  ctx.fill();
  ctx.fillStyle = '#92400E';
  ctx.fillRect(54.75 * s, 13.82 * s, s * 0.5, 8);

  // 2. Bekas Tambak Udang (tx: 69..75, ty: 9..11): sunken bamboo shrimp-net stakes
  for (const [bx, by] of [
    [70.4, 9.8], [72.0, 9.8], [73.6, 9.8],
    [70.4, 11.0], [72.0, 11.0], [73.6, 11.0],
  ]) {
    const px = bx * s;
    const py = by * s;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
    ctx.beginPath();
    ctx.ellipse(px, py + 4, 5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(px, py + 3);
    ctx.lineTo(px + 2, py - 10);
    ctx.stroke();
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px - 0.5, py + 2);
    ctx.lineTo(px + 1.5, py - 10);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
  ctx.lineWidth = 1.3;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(70.4 * s + 2, 9.8 * s - 8);
  ctx.lineTo(73.6 * s + 2, 9.8 * s - 8);
  ctx.moveTo(70.4 * s + 2, 11.0 * s - 8);
  ctx.lineTo(73.6 * s + 2, 11.0 * s - 8);
  ctx.stroke();
  ctx.setLineDash([]);

  // 3. Bekas Tambak Lobster (tx: 69..75, ty: 14..16): submerged shelter pipes & old wicker traps (bubu)
  for (const [lx, ly] of [
    [70.8, 15.0], [72.4, 15.6], [74.1, 15.1],
  ]) {
    const px = lx * s;
    const py = ly * s;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath();
    ctx.ellipse(px, py + 3, 12, 6, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.roundRect(px - 10, py - 5, 20, 10, 4);
    ctx.fill();
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px - 5, py - 4);
    ctx.lineTo(px - 5, py + 4);
    ctx.moveTo(px, py - 4);
    ctx.lineTo(px, py + 4);
    ctx.moveTo(px + 5, py - 4);
    ctx.lineTo(px + 5, py + 4);
    ctx.stroke();
  }

  // 4. Small weathered fisherman's sampan moored gently in calm bay east of beach pier (tx: 35.5, ty: 16.2)
  const boatX = 35.5 * s;
  const boatY = 16.2 * s;
  ctx.save();
  ctx.translate(boatX, boatY);
  ctx.rotate(-0.18);
  ctx.fillStyle = 'rgba(8, 47, 73, 0.42)';
  ctx.beginPath();
  ctx.ellipse(3, 8, 30, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  const hullG = ctx.createLinearGradient(-28, -10, 28, 12);
  hullG.addColorStop(0, '#B45309');
  hullG.addColorStop(1, '#78350F');
  ctx.fillStyle = hullG;
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.quadraticCurveTo(0, -16, 30, 0);
  ctx.quadraticCurveTo(0, 16, -30, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#451A03';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Recessed inner hull & thwarts
  ctx.fillStyle = '#451A03';
  ctx.beginPath();
  ctx.ellipse(0, 0, 21, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D97706';
  ctx.fillRect(-10, -7, 4.5, 14);
  ctx.fillRect(6, -7, 4.5, 14);
  ctx.restore();

  // 5. Brackish river-estuary transition plume (tx: 0..24, ty: 11..14) & Area 0 waterfall outfall pool (tx: 70..72, ty: 0)
  const estGrad = ctx.createLinearGradient(0, 11 * s, 0, 15.2 * s);
  estGrad.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
  estGrad.addColorStop(0.55, 'rgba(20, 184, 166, 0.22)');
  estGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = estGrad;
  ctx.beginPath();
  ctx.ellipse(12.0 * s, 13.2 * s, 12.0 * s, 2.0 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(224, 242, 254, 0.56)';
  for (const fx of [70.6 * s, 71.5 * s, 72.4 * s]) {
    ctx.beginPath();
    ctx.ellipse(fx, 0.65 * s, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawFarmSouthHighlandBluffStatic(ctx: CanvasRenderingContext2D, state: RenderState) {
  const s = TILE_SIZE;
  const pal = getGrassPalette(state.season);
  const w = 42 * s;
  const topY = 40 * s;
  const roadLeft = 14 * s;
  const roadRight = 16 * s;

  ctx.save();

  // 1. Lower-elevation Area 3A coastal ground preview peeking at bottom of the highland drop (y = 41.22s .. 42s)
  const lowerY = 41.22 * s;
  // Left below bluff: golden beach sand & shallow ocean gleam
  const sandG = ctx.createLinearGradient(0, lowerY, 0, 42 * s);
  sandG.addColorStop(0, '#E9C67B');
  sandG.addColorStop(0.65, '#F5DB9A');
  sandG.addColorStop(1, '#22D3EE');
  ctx.fillStyle = sandG;
  ctx.fillRect(0, lowerY, roadLeft + 4, 42 * s - lowerY);

  // Right below bluff: lower coastal grass & former tambak plain peeking south
  const coastGrassG = ctx.createLinearGradient(0, lowerY, 0, 42 * s);
  coastGrassG.addColorStop(0, '#4D7C0F');
  coastGrassG.addColorStop(0.6, '#65A30D');
  coastGrassG.addColorStop(1, '#0EA5E9');
  ctx.fillStyle = coastGrassG;
  ctx.fillRect(roadRight - 4, lowerY, w - roadRight + 4, 42 * s - lowerY);

  // Subtle coastal dune tufts & sand ripples on lower horizon below cliff
  ctx.fillStyle = 'rgba(180, 134, 66, 0.25)';
  for (let rx = 20; rx < roadLeft - 20; rx += 56) {
    ctx.beginPath();
    ctx.ellipse(rx, 41.55 * s, 14, 2.5, -0.05, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep downward cliff cast shadow onto lower Area 3A coastal plane
  const dropShadowG = ctx.createLinearGradient(0, lowerY - 2, 0, lowerY + 18);
  dropShadowG.addColorStop(0, 'rgba(15, 23, 42, 0.52)');
  dropShadowG.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = dropShadowG;
  ctx.fillRect(0, lowerY - 2, roadLeft, 20);
  ctx.fillRect(roadRight, lowerY - 2, w - roadRight, 20);

  // 2. Steep 2.5D Highland Granite Cliff Escarpment (tx: 0..13 & tx: 16..27, ty: 26..27)
  const drawCliffSpan = (xStart: number, xEnd: number) => {
    const faceG = ctx.createLinearGradient(0, topY, 0, lowerY + 4);
    faceG.addColorStop(0, '#64748B');
    faceG.addColorStop(0.28, '#475569');
    faceG.addColorStop(0.7, '#334155');
    faceG.addColorStop(1, '#1E293B');

    ctx.fillStyle = faceG;
    ctx.beginPath();
    ctx.moveTo(xStart, topY - 3);
    ctx.lineTo(xEnd, topY - 3);
    ctx.lineTo(xEnd, lowerY);
    for (let x = xEnd; x >= xStart; x -= 24) {
      const wave = Math.sin(x * 0.05) * 3.5;
      ctx.lineTo(x, lowerY + wave);
    }
    ctx.closePath();
    ctx.fill();

    // Faceted rock ribs & vertical strata cracks emphasizing vertical drop
    for (let x = xStart + 18; x < xEnd - 12; x += 38) {
      const hOff = Math.abs(Math.sin(x * 0.13)) * 8;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
      ctx.beginPath();
      ctx.moveTo(x - 10, topY + 6);
      ctx.lineTo(x + 4, topY + 8);
      ctx.lineTo(x + 1, lowerY - 6 - hOff * 0.4);
      ctx.lineTo(x - 13, lowerY - 8 - hOff * 0.4);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 6, topY + 4);
      ctx.lineTo(x + 9, topY + 26 + hOff);
      ctx.lineTo(x + 5, lowerY - 2);
      ctx.stroke();
    }

    // Horizontal cliff strata shelf crease mid-wall
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.36)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(xStart, topY + 26);
    for (let x = xStart; x <= xEnd; x += 28) {
      ctx.lineTo(x, topY + 26 + Math.sin(x * 0.07) * 3);
    }
    ctx.stroke();

    // Sunlit green turf lip spilling naturally over top edge of cliff right below ty=17 guardrail fence
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.moveTo(xStart, topY - 4);
    ctx.lineTo(xEnd, topY - 4);
    for (let x = xEnd; x >= xStart; x -= 16) {
      const overhang = 7 + Math.sin(x * 0.12) * 3.5;
      ctx.lineTo(x, topY + overhang);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = pal.base;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(xStart, topY + 1);
    ctx.lineTo(xEnd, topY + 1);
    ctx.stroke();

    // Fallen talus boulders resting along lower cliff foot
    for (let x = xStart + 26; x < xEnd - 18; x += 68) {
      drawOrganicStone(ctx, x, lowerY + 1, 10 + (x % 5), 5.5, 0.12, '#94A3B8', '#475569', '#1E293B');
    }
  };

  const outLeft = 19 * s;
  const outRight = 22 * s;
  drawCliffSpan(0, roadLeft);
  drawCliffSpan(roadRight, outLeft);
  drawCliffSpan(outRight, w);

  // Southern Farm Lagoon Outfall Waterfall cascading down cliff toward AREA 3A (tx: 19..21)
  const fallG = ctx.createLinearGradient(0, topY, 0, lowerY + 8);
  fallG.addColorStop(0, 'rgba(14, 165, 233, 0.88)');
  fallG.addColorStop(0.65, 'rgba(125, 211, 252, 0.78)');
  fallG.addColorStop(1, 'rgba(224, 242, 254, 0.30)');
  ctx.fillStyle = fallG;
  ctx.beginPath();
  ctx.roundRect(outLeft + 6, topY - 2, outRight - outLeft - 12, lowerY - topY + 10, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
  for (const fx of [19.6 * s, 20.5 * s, 21.4 * s]) {
    ctx.beginPath();
    ctx.ellipse(fx, lowerY + 6, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // North inflow plunge ripple (receiving Area 1A tunnel waterfall at tx: 17..19, ty: 0)
  ctx.fillStyle = 'rgba(224, 242, 254, 0.62)';
  for (const fx of [17.6 * s, 18.5 * s, 19.4 * s]) {
    ctx.beginPath();
    ctx.ellipse(fx, 0.65 * s, 14, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // East cliff plunge waterfall (receiving Area 2A forest river waterfall into lagoon at tx: 41, ty: 29..31)
  const eastFallG = ctx.createLinearGradient(40.6 * s, 0, 42 * s, 0);
  eastFallG.addColorStop(0, 'rgba(14, 165, 233, 0)');
  eastFallG.addColorStop(0.55, 'rgba(125, 211, 252, 0.78)');
  eastFallG.addColorStop(1, 'rgba(224, 242, 254, 0.88)');
  ctx.fillStyle = eastFallG;
  ctx.beginPath();
  ctx.roundRect(40.75 * s, 29.1 * s, 1.25 * s, 2.8 * s, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(224, 242, 254, 0.76)';
  for (const fy of [29.6 * s, 30.5 * s, 31.4 * s]) {
    ctx.beginPath();
    ctx.ellipse(40.85 * s, fy, 6, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Descending 2.5D Stone Stairway & Balustrade Walls at central road (tx: 14..15, ty: 39.45..41.92)
  const stairTopY = 39.45 * s;
  const stairBottomY = 41.92 * s;
  const stairW = roadRight - roadLeft;

  // Recessed stone ramp bed
  const rampG = ctx.createLinearGradient(0, stairTopY, 0, stairBottomY);
  rampG.addColorStop(0, '#9E9484');
  rampG.addColorStop(1, '#78716C');
  ctx.fillStyle = rampG;
  ctx.fillRect(roadLeft + 3, stairTopY, stairW - 6, stairBottomY - stairTopY);

  // 7 descending stone stair treads with sunlit nosing + dark vertical risers
  const stepCount = 7;
  const stepH = (stairBottomY - stairTopY) / stepCount;
  for (let i = 0; i < stepCount; i++) {
    const sy = stairTopY + i * stepH;
    const treadG = ctx.createLinearGradient(roadLeft + 5, sy, roadLeft + 5, sy + stepH - 4);
    treadG.addColorStop(0, i % 2 === 0 ? '#E7E0D3' : '#DCD4C5');
    treadG.addColorStop(1, '#B8B0A2');
    ctx.fillStyle = treadG;
    ctx.beginPath();
    ctx.roundRect(roadLeft + 5, sy + 1, stairW - 10, stepH - 4.5, 2);
    ctx.fill();

    // Sunlit top nosing edge
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(roadLeft + 7, sy + 1.5, stairW - 14, 1.8);

    // Shadow riser beneath each step (creates unmistakable downhill drop illusion!)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.fillRect(roadLeft + 5, sy + stepH - 3.5, stairW - 10, 3.5);
  }

  // Stone retaining side walls flanking the descending stairway
  for (const wallX of [roadLeft - 3, roadRight - 5]) {
    const wg = ctx.createLinearGradient(wallX, stairTopY, wallX + 8, stairBottomY);
    wg.addColorStop(0, '#CBD5E1');
    wg.addColorStop(0.5, '#94A3B8');
    wg.addColorStop(1, '#475569');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.roundRect(wallX, stairTopY - 4, 8, stairBottomY - stairTopY + 4, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  ctx.restore();
}

const GEOMETRIC_TILES = new Set<TileKind>([
  'STONE_ROAD',
  'ASPHALT_ROAD',
  'PAVED_ROCK',
  'PLAZA_GRASS',
  'FARM_ZONE',
  'VOLCANIC_ZONE',
  'TAMBAK_POND',
  'LAB_FLOOR',
  'HOUSE_ROOF',
  'HOUSE_WALL',
  'DOOR',
  'WELL',
  'FENCE',
  'IRON_FENCE',
  'WALL',
  'WOOD_BRIDGE',
]);

function appendOrganicLayerPath(
  ctx: CanvasRenderingContext2D,
  tiles: TileKind[][],
  startTx: number,
  endTx: number,
  startTy: number,
  endTy: number,
  isMatch: (t: TileKind) => boolean,
  waveAmp: number,
  isFlush?: (t: TileKind) => boolean
) {
  const s = TILE_SIZE;
  const h = tiles.length;
  const w = tiles[0].length;
  const minTx = Math.max(0, startTx - 1);
  const maxTx = Math.min(w - 1, endTx + 1);
  const minTy = Math.max(0, startTy - 1);
  const maxTy = Math.min(h - 1, endTy + 1);
  const pad = 0.45;
  const filletR = 20;
  const cornerR = 21;

  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      const px = tx * s;
      const py = ty * s;
      const t = tiles[ty][tx];

      if (isMatch(t)) {
        const sameN = ty === 0 || isMatch(tiles[ty - 1][tx]);
        const sameS = ty === h - 1 || isMatch(tiles[ty + 1][tx]);
        const sameW = tx === 0 || isMatch(tiles[ty][tx - 1]);
        const sameE = tx === w - 1 || isMatch(tiles[ty][tx + 1]);
        const flushN = ty > 0 && Boolean(isFlush?.(tiles[ty - 1][tx]));
        const flushS = ty < h - 1 && Boolean(isFlush?.(tiles[ty + 1][tx]));
        const flushW = tx > 0 && Boolean(isFlush?.(tiles[ty][tx - 1]));
        const flushE = tx < w - 1 && Boolean(isFlush?.(tiles[ty][tx + 1]));

        const geoN = ty > 0 && GEOMETRIC_TILES.has(tiles[ty - 1][tx]);
        const geoS = ty < h - 1 && GEOMETRIC_TILES.has(tiles[ty + 1][tx]);
        const geoW = tx > 0 && GEOMETRIC_TILES.has(tiles[ty][tx - 1]);
        const geoE = tx < w - 1 && GEOMETRIC_TILES.has(tiles[ty][tx + 1]);

        const connN = sameN || flushN || geoN;
        const connS = sameS || flushS || geoS;
        const connW = sameW || flushW || geoW;
        const connE = sameE || flushE || geoE;

        const rTL = !connN && !connW ? cornerR : 0;
        const rTR = !connN && !connE ? cornerR : 0;
        const rBR = !connS && !connE ? cornerR : 0;
        const rBL = !connS && !connW ? cornerR : 0;

        const wN = !connN ? Math.sin(tx * 1.45 + ty * 0.85) * waveAmp : 0;
        const wE = !connE ? Math.cos((tx + 1) * 0.95 + ty * 1.55) * waveAmp : 0;
        const wS = !connS ? Math.sin(tx * 1.45 + (ty + 1) * 0.85) * waveAmp : 0;
        const wW = !connW ? Math.cos(tx * 0.95 + ty * 1.55) * waveAmp : 0;

        const xL = px - (sameW ? pad : 0);
        const xR = px + s + (sameE ? pad : 0);
        const yT = py - (sameN ? pad : 0);
        const yB = py + s + (sameS ? pad : 0);

        ctx.moveTo(xL + rTL, yT);
        ctx.quadraticCurveTo(px + s * 0.5, yT + wN, xR - rTR, yT);
        if (rTR > 0) ctx.quadraticCurveTo(xR, yT, xR, yT + rTR);
        ctx.quadraticCurveTo(xR + wE, py + s * 0.5, xR, yB - rBR);
        if (rBR > 0) ctx.quadraticCurveTo(xR, yB, xR - rBR, yB);
        ctx.quadraticCurveTo(px + s * 0.5, yB + wS, xL + rBL, yB);
        if (rBL > 0) ctx.quadraticCurveTo(xL, yB, xL, yB - rBL);
        ctx.quadraticCurveTo(xL + wW, py + s * 0.5, xL, yT + rTL);
        if (rTL > 0) ctx.quadraticCurveTo(xL, yT, xL + rTL, yT);
        ctx.closePath();
      } else if (!GEOMETRIC_TILES.has(t)) {
        // Concave elbow fillets bridging orthogonal diagonals seamlessly without affecting square roads/plots
        const mN = ty > 0 && isMatch(tiles[ty - 1][tx]);
        const mS = ty < h - 1 && isMatch(tiles[ty + 1][tx]);
        const mW = tx > 0 && isMatch(tiles[ty][tx - 1]);
        const mE = tx < w - 1 && isMatch(tiles[ty][tx + 1]);

        if (mN && mW) {
          ctx.moveTo(px - pad, py - pad);
          ctx.lineTo(px + filletR, py - pad);
          ctx.quadraticCurveTo(px + 2, py + 2, px - pad, py + filletR);
          ctx.closePath();
        }
        if (mN && mE) {
          ctx.moveTo(px + s + pad, py - pad);
          ctx.lineTo(px + s + pad, py + filletR);
          ctx.quadraticCurveTo(px + s - 2, py + 2, px + s - filletR, py - pad);
          ctx.closePath();
        }
        if (mS && mE) {
          ctx.moveTo(px + s + pad, py + s + pad);
          ctx.lineTo(px + s - filletR, py + s + pad);
          ctx.quadraticCurveTo(px + s - 2, py + s - 2, px + s + pad, py + s - filletR);
          ctx.closePath();
        }
        if (mS && mW) {
          ctx.moveTo(px - pad, py + s + pad);
          ctx.lineTo(px - pad, py + s - filletR);
          ctx.quadraticCurveTo(px + 2, py + s - 2, px + filletR, py + s + pad);
          ctx.closePath();
        }
      }
    }
  }
}

function appendOrganicExposedPerimeter(
  ctx: CanvasRenderingContext2D,
  tiles: TileKind[][],
  startTx: number,
  endTx: number,
  startTy: number,
  endTy: number,
  isMatch: (t: TileKind) => boolean,
  waveAmp: number,
  isFlush?: (t: TileKind) => boolean
) {
  const s = TILE_SIZE;
  const h = tiles.length;
  const w = tiles[0].length;
  const minTx = Math.max(0, startTx - 1);
  const maxTx = Math.min(w - 1, endTx + 1);
  const minTy = Math.max(0, startTy - 1);
  const maxTy = Math.min(h - 1, endTy + 1);
  const filletR = 20;
  const cornerR = 21;

  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      const px = tx * s;
      const py = ty * s;
      const t = tiles[ty][tx];

      if (isMatch(t)) {
        const sameN = ty === 0 || isMatch(tiles[ty - 1][tx]);
        const sameS = ty === h - 1 || isMatch(tiles[ty + 1][tx]);
        const sameW = tx === 0 || isMatch(tiles[ty][tx - 1]);
        const sameE = tx === w - 1 || isMatch(tiles[ty][tx + 1]);
        const flushN = ty > 0 && Boolean(isFlush?.(tiles[ty - 1][tx]));
        const flushS = ty < h - 1 && Boolean(isFlush?.(tiles[ty + 1][tx]));
        const flushW = tx > 0 && Boolean(isFlush?.(tiles[ty][tx - 1]));
        const flushE = tx < w - 1 && Boolean(isFlush?.(tiles[ty][tx + 1]));
        const geoN = ty > 0 && GEOMETRIC_TILES.has(tiles[ty - 1][tx]);
        const geoS = ty < h - 1 && GEOMETRIC_TILES.has(tiles[ty + 1][tx]);
        const geoW = tx > 0 && GEOMETRIC_TILES.has(tiles[ty][tx - 1]);
        const geoE = tx < w - 1 && GEOMETRIC_TILES.has(tiles[ty][tx + 1]);

        const connN = sameN || flushN || geoN;
        const connS = sameS || flushS || geoS;
        const connW = sameW || flushW || geoW;
        const connE = sameE || flushE || geoE;

        const rTL = !connN && !connW ? cornerR : 0;
        const rTR = !connN && !connE ? cornerR : 0;
        const rBR = !connS && !connE ? cornerR : 0;
        const rBL = !connS && !connW ? cornerR : 0;

        const wN = !connN ? Math.sin(tx * 1.45 + ty * 0.85) * waveAmp : 0;
        const wE = !connE ? Math.cos((tx + 1) * 0.95 + ty * 1.55) * waveAmp : 0;
        const wS = !connS ? Math.sin(tx * 1.45 + (ty + 1) * 0.85) * waveAmp : 0;
        const wW = !connW ? Math.cos(tx * 0.95 + ty * 1.55) * waveAmp : 0;

        if (!connN && ty > 0) {
          ctx.moveTo(px + rTL, py);
          ctx.quadraticCurveTo(px + s * 0.5, py + wN, px + s - rTR, py);
          if (rTR > 0) ctx.quadraticCurveTo(px + s, py, px + s, py + rTR);
        }
        if (!connE && tx < w - 1) {
          ctx.moveTo(px + s, py + rTR);
          ctx.quadraticCurveTo(px + s + wE, py + s * 0.5, px + s, py + s - rBR);
          if (rBR > 0) ctx.quadraticCurveTo(px + s, py + s, px + s - rBR, py + s);
        }
        if (!connS && ty < h - 1) {
          ctx.moveTo(px + s - rBR, py + s);
          ctx.quadraticCurveTo(px + s * 0.5, py + s + wS, px + rBL, py + s);
          if (rBL > 0) ctx.quadraticCurveTo(px, py + s, px, py + s - rBL);
        }
        if (!connW && tx > 0) {
          ctx.moveTo(px, py + s - rBL);
          ctx.quadraticCurveTo(px + wW, py + s * 0.5, px, py + rTL);
          if (rTL > 0) ctx.quadraticCurveTo(px, py, px + rTL, py);
        }
      } else if (!GEOMETRIC_TILES.has(t)) {
        const mN = ty > 0 && isMatch(tiles[ty - 1][tx]);
        const mS = ty < h - 1 && isMatch(tiles[ty + 1][tx]);
        const mW = tx > 0 && isMatch(tiles[ty][tx - 1]);
        const mE = tx < w - 1 && isMatch(tiles[ty][tx + 1]);

        if (mN && mW) {
          ctx.moveTo(px + filletR, py);
          ctx.quadraticCurveTo(px + 2, py + 2, px, py + filletR);
        }
        if (mN && mE) {
          ctx.moveTo(px + s, py + filletR);
          ctx.quadraticCurveTo(px + s - 2, py + 2, px + s - filletR, py);
        }
        if (mS && mE) {
          ctx.moveTo(px + s - filletR, py + s);
          ctx.quadraticCurveTo(px + s - 2, py + s - 2, px + s, py + s - filletR);
        }
        if (mS && mW) {
          ctx.moveTo(px, py + s - filletR);
          ctx.quadraticCurveTo(px + 2, py + s - 2, px + filletR, py + s);
        }
      }
    }
  }
}

function drawContinuousWaterCurrents(
  ctx: CanvasRenderingContext2D,
  tiles: TileKind[][],
  startTx: number,
  endTx: number,
  startTy: number,
  endTy: number,
  state: RenderState
) {
  const s = TILE_SIZE;
  const t = state.elapsedTime;

  const verticalBands: { tx: number; ty: number; px: number; py: number }[] = [];
  const upwardBands: { tx: number; ty: number; px: number; py: number }[] = [];
  const horizontalBands: { tx: number; ty: number; px: number; py: number }[] = [];
  const pondTiles: { tx: number; ty: number; px: number; py: number }[] = [];

  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      const tile = tiles[ty][tx];
      if (tile !== 'WATER' && tile !== 'RIVER_WATER' && tile !== 'OCEAN_WATER' && tile !== 'WOOD_BRIDGE') continue;
      const entry = { tx, ty, px: tx * s, py: ty * s };

      if (tile === 'OCEAN_WATER') {
        pondTiles.push(entry);
      } else if (tile === 'RIVER_WATER') {
        if (state.scene === 'AREA_3A') {
          if (tx === 61 && (ty === 13 || ty === 14)) {
            upwardBands.push(entry);
          } else if (
            (ty === 14 && tx >= 62 && tx <= 68) ||
            (ty === 12 && (tx === 60 || tx === 61 || tx === 46 || tx === 49))
          ) {
            horizontalBands.push(entry);
          } else {
            verticalBands.push(entry);
          }
        } else {
          const isWestFlow =
            (state.scene === 'LAB') ||
            (state.scene === 'AREA_1D') ||
            (state.scene === 'ORCHARD' && ty <= 6) ||
            (state.scene === 'AREA_3A_WEST' && ty <= 24 && tx >= 13) ||
            (state.scene === 'AREA_1A' && ty <= 4 && tx >= 20) ||
            (state.scene === 'FOREST' && ((ty >= 29 && tx < 21) || (ty === 28 && tx <= 24)));
          if (isWestFlow) horizontalBands.push(entry);
          else verticalBands.push(entry);
        }
      } else if (tile === 'WOOD_BRIDGE') {
        if (state.scene === 'AREA_3A') {
          if ((tx <= 13 && ty === 8) || (tx >= 70 && tx <= 72 && ty === 8) || (tx === 72 && ty === 12)) {
            verticalBands.push(entry);
          } else if ((tx >= 65 && tx <= 66 && ty === 14) || (tx >= 47 && tx <= 48 && ty === 12)) {
            horizontalBands.push(entry);
          } else {
            pondTiles.push(entry);
          }
        } else if ((state.scene === 'AREA_3A_WEST' && ty <= 24) || (state.scene === 'ORCHARD' && ty <= 6) || (state.scene === 'AREA_1A' && ty <= 5)) {
          horizontalBands.push(entry);
        } else {
          verticalBands.push(entry);
        }
      } else if (state.scene === 'FARM' && tx >= 16 && tx <= 20 && ty <= 19) {
        verticalBands.push(entry);
      } else if (state.scene === 'FARM' && tx >= 19 && tx <= 21 && ty >= 32) {
        verticalBands.push(entry);
      } else if (state.scene === 'AREA_3A' && tx >= 70 && tx <= 72 && ty === 0) {
        verticalBands.push(entry);
      } else if (state.scene === 'FARM' && ty >= 29 && ty <= 31 && tx >= 27) {
        horizontalBands.push(entry);
      } else {
        pondTiles.push(entry);
      }
    }
  }

  ctx.lineCap = 'round';
  // 1. Vertical southward (+Y) flowing sinusoidal current ribbons
  for (const b of verticalBands) {
    const colSeed = Math.abs((b.tx * 73856093) ^ 19349663) % 100;
    const stride = s;
    for (const [laneX, speed, phaseOff, len, alpha, lw] of [
      [12 + (colSeed % 7), 48, (b.tx * 19) % stride, 16, 0.5, 2.5],
      [24 + ((colSeed >> 1) % 6), 56, (b.tx * 31 + 22) % stride, 18, 0.42, 2.0],
      [36 - (colSeed % 5), 42, (b.tx * 13 + 35) % stride, 14, 0.45, 2.2],
    ] as const) {
      const localY = ((t * speed + phaseOff - b.py) % stride + stride) % stride;
      ctx.strokeStyle = `rgba(224, 242, 254, ${alpha})`;
      ctx.lineWidth = lw;
      for (const offset of [-stride, 0, stride]) {
        const yStart = b.py + localY + offset;
        if (yStart + len >= b.py - 2 && yStart <= b.py + s + 2) {
          const x0 = b.px + laneX;
          const sway = Math.sin(t * 3.1 + yStart * 0.08 + b.tx) * 2.4;
          ctx.beginPath();
          ctx.moveTo(x0, yStart);
          ctx.quadraticCurveTo(x0 + sway, yStart + len * 0.5, x0, yStart + len);
          ctx.stroke();
        }
      }
    }
  }

  // 1b. Vertical northward (-Y) flowing sinusoidal current ribbons (channel bend into Tambak Kiri)
  for (const b of upwardBands) {
    const colSeed = Math.abs((b.tx * 73856093) ^ 19349663) % 100;
    const stride = s;
    for (const [laneX, speed, phaseOff, len, alpha, lw] of [
      [14 + (colSeed % 6), 46, (b.tx * 17) % stride, 15, 0.46, 2.3],
      [26 + ((colSeed >> 1) % 5), 54, (b.tx * 29 + 20) % stride, 17, 0.4, 1.9],
      [36 - (colSeed % 4), 40, (b.tx * 11 + 32) % stride, 14, 0.42, 2.0],
    ] as const) {
      const raw = ((t * speed + phaseOff + b.py) % stride + stride) % stride;
      const localY = stride - raw;
      ctx.strokeStyle = `rgba(204, 251, 241, ${alpha})`;
      ctx.lineWidth = lw;
      for (const offset of [-stride, 0, stride]) {
        const yStart = b.py + localY + offset;
        if (yStart + len >= b.py - 2 && yStart <= b.py + s + 2) {
          const x0 = b.px + laneX;
          const sway = Math.sin(t * 3.1 + yStart * 0.08 + b.tx) * 2.2;
          ctx.beginPath();
          ctx.moveTo(x0, yStart);
          ctx.quadraticCurveTo(x0 + sway, yStart + len * 0.5, x0, yStart + len);
          ctx.stroke();
        }
      }
    }
  }

  // 2. Horizontal westward (-X) flowing sinusoidal ribbons
  for (const b of horizontalBands) {
    const rowSeed = Math.abs((b.ty * 83492791) ^ 2971215073) % 100;
    const stride = s;
    for (const [laneY, speed, phaseOff, len, alpha, lw] of [
      [13 + (rowSeed % 7), 52, (b.ty * 21) % stride, 16, 0.52, 2.5],
      [25 + ((rowSeed >> 1) % 6), 60, (b.ty * 37 + 18) % stride, 18, 0.43, 2.0],
      [37 - (rowSeed % 5), 46, (b.ty * 11 + 30) % stride, 14, 0.46, 2.2],
    ] as const) {
      const raw = ((t * speed + phaseOff + b.px) % stride + stride) % stride;
      const localX = stride - raw;
      ctx.strokeStyle = `rgba(224, 242, 254, ${alpha})`;
      ctx.lineWidth = lw;
      for (const offset of [-stride, 0, stride]) {
        const xStart = b.px + localX + offset;
        if (xStart + len >= b.px - 2 && xStart <= b.px + s + 2) {
          const y0 = b.py + laneY;
          const sway = Math.sin(t * 3.1 + xStart * 0.08 + b.ty) * 2.4;
          ctx.beginPath();
          ctx.moveTo(xStart, y0);
          ctx.quadraticCurveTo(xStart + len * 0.5, y0 + sway, xStart + len, y0);
          ctx.stroke();
        }
      }
    }
  }

  // 3. Calm spring / pond water sinusoidal shimmer
  if (pondTiles.length > 0) {
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
    ctx.lineWidth = 2.2;
    for (const b of pondTiles) {
      const wave = Math.sin(t * 2.4 + b.tx * 0.8 + b.ty * 0.5) * 4;
      ctx.beginPath();
      ctx.moveTo(b.px + 8 + wave, b.py + 15);
      ctx.quadraticCurveTo(b.px + 15 + wave, b.py + 13, b.px + 23 + wave, b.py + 15);
      ctx.moveTo(b.px + 19 - wave, b.py + 33);
      ctx.quadraticCurveTo(b.px + 26 - wave, b.py + 35, b.px + 33 - wave, b.py + 33);
      ctx.stroke();
    }
  }
}

function drawStaticOrganicTerrainPass(
  ctx: CanvasRenderingContext2D,
  tiles: TileKind[][],
  startTx: number,
  endTx: number,
  startTy: number,
  endTy: number,
  state: RenderState
) {
  const s = TILE_SIZE;
  const pal = getGrassPalette(state.season);
  const h = tiles.length;
  const w = tiles[0].length;
  if (state.scene === 'HOUSE') return;

  // A. Woodland / Meadow / Mountain Moss Layers
  if (state.scene === 'FOREST' || state.scene === 'LAB') {
    const isLightGrass = (t: TileKind) => t === 'GRASS';
    ctx.save();
    ctx.beginPath();
    appendOrganicLayerPath(ctx, tiles, startTx, endTx, startTy, endTy, isLightGrass, 6.5);
    ctx.fillStyle = pal.base;
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(20, 48, 22, 0.16)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    appendOrganicExposedPerimeter(ctx, tiles, startTx, endTx, startTy, endTy, isLightGrass, 6.5);
    ctx.stroke();
    ctx.restore();
  } else if (state.scene === 'AREA_3B') {
    const isSparseGrass = (t: TileKind) => t === 'GRASS' || t === 'DARK_GRASS';
    ctx.save();
    ctx.beginPath();
    appendOrganicLayerPath(ctx, tiles, startTx, endTx, startTy, endTy, isSparseGrass, 6.5);
    ctx.fillStyle = pal.base;
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(133, 98, 42, 0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    appendOrganicExposedPerimeter(ctx, tiles, startTx, endTx, startTy, endTy, isSparseGrass, 6.5);
    ctx.stroke();
    ctx.restore();

    const isDarkTuft = (t: TileKind) => t === 'DARK_GRASS';
    ctx.save();
    ctx.beginPath();
    appendOrganicLayerPath(ctx, tiles, startTx, endTx, startTy, endTy, isDarkTuft, 5.5);
    ctx.fillStyle = pal.dark;
    ctx.fill();
    ctx.restore();

    const isRockFloor = (t: TileKind) => t === 'MOUNTAIN_ROCK';
    ctx.save();
    ctx.beginPath();
    appendOrganicLayerPath(ctx, tiles, startTx, endTx, startTy, endTy, isRockFloor, 6.5);
    ctx.fillStyle = '#475569';
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    appendOrganicExposedPerimeter(ctx, tiles, startTx, endTx, startTy, endTy, isRockFloor, 6.5);
    ctx.stroke();
    ctx.restore();
  } else if (state.scene === 'CLIFF') {
    const isCliffGardenLawn = (t: TileKind) =>
      t === 'GRASS' || t === 'HOUSE_ROOF' || t === 'HOUSE_WALL' || t === 'SIGN';
    ctx.save();
    ctx.beginPath();
    appendOrganicLayerPath(
      ctx,
      tiles,
      startTx,
      endTx,
      startTy,
      endTy,
      isCliffGardenLawn,
      7.5,
      (nt) => nt === 'DIRT_PATH'
    );
    ctx.fillStyle = pal.base;
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(20, 83, 45, 0.34)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    appendOrganicExposedPerimeter(
      ctx,
      tiles,
      startTx,
      endTx,
      startTy,
      endTy,
      isCliffGardenLawn,
      7.5,
      (nt) => nt === 'DIRT_PATH'
    );
    ctx.stroke();
    ctx.restore();
  } else if (state.scene !== 'PEAK') {
    const isDarkGrass = (t: TileKind) => t === 'DARK_GRASS';
    ctx.save();
    ctx.beginPath();
    appendOrganicLayerPath(ctx, tiles, startTx, endTx, startTy, endTy, isDarkGrass, 7.0);
    ctx.fillStyle = pal.dark;
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(15, 36, 18, 0.22)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    appendOrganicExposedPerimeter(ctx, tiles, startTx, endTx, startTy, endTy, isDarkGrass, 7.0);
    ctx.stroke();
    ctx.restore();
  }

  // B. Alpine Highlands / Mountain Cliffs & Moss Cushions (PEAK, CLIFF & AREA_3B)
  if (state.scene === 'PEAK' || state.scene === 'CLIFF' || state.scene === 'AREA_3B') {
    if (state.scene === 'PEAK') {
      const isCliffMoss = (t: TileKind) => t === 'CLIFF_MOSS' || t === 'MOUNTAIN_MOSS';
      ctx.save();
      ctx.beginPath();
      appendOrganicLayerPath(ctx, tiles, startTx, endTx, startTy, endTy, isCliffMoss, 7.0);
      ctx.fillStyle = '#365314';
      ctx.fill();
      ctx.strokeStyle = 'rgba(132, 204, 22, 0.35)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      appendOrganicExposedPerimeter(ctx, tiles, startTx, endTx, startTy, endTy, isCliffMoss, 7.0);
      ctx.stroke();
      ctx.restore();
    }

    const isMoss = (t: TileKind) => t === 'MOUNTAIN_MOSS';
    ctx.save();
    ctx.beginPath();
    appendOrganicLayerPath(ctx, tiles, startTx, endTx, startTy, endTy, isMoss, 6.5);
    ctx.fillStyle = '#4D7C0F';
    ctx.fill();
    ctx.strokeStyle = 'rgba(163, 230, 53, 0.38)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    appendOrganicExposedPerimeter(ctx, tiles, startTx, endTx, startTy, endTy, isMoss, 6.5);
    ctx.stroke();
    ctx.restore();

    const isPeakCliff = (t: TileKind) => t === 'PEAK_CLIFF';
    ctx.save();
    ctx.beginPath();
    appendOrganicLayerPath(ctx, tiles, startTx, endTx, startTy, endTy, isPeakCliff, 6.5);
    ctx.fillStyle = '#1E293B';
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = state.scene === 'CLIFF' || state.scene === 'AREA_3B' ? '#64748B' : '#4D7C0F';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    appendOrganicExposedPerimeter(ctx, tiles, startTx, endTx, startTy, endTy, isPeakCliff, 6.5);
    ctx.stroke();
    ctx.restore();
  }

  // B2. Warm Coastal Sandy Beach Layer (BEACH_SAND)
  const isBeachSand = (t: TileKind) => t === 'BEACH_SAND';
  let hasBeach = false;
  if (state.scene !== 'AREA_3B') {
    for (let ty = startTy; ty <= endTy && !hasBeach; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        if (isBeachSand(tiles[ty][tx])) {
          hasBeach = true;
          break;
        }
      }
    }
  }
  if (hasBeach) {
    const beachFlush = (nt: TileKind) =>
      nt === 'OCEAN_WATER' ||
      nt === 'WOOD_BRIDGE' ||
      nt === 'DIRT_PATH' ||
      nt === 'RIVER_BANK' ||
      nt === 'STONE_ROAD' ||
      nt === 'ASPHALT_ROAD' ||
      nt === 'TAMBAK_POND';
    ctx.save();
    ctx.beginPath();
    appendOrganicLayerPath(ctx, tiles, startTx, endTx, startTy, endTy, isBeachSand, 7.0, beachFlush);
    const sandGrad = ctx.createLinearGradient(0, startTy * s, 0, Math.min(h, endTy + 1) * s);
    sandGrad.addColorStop(0, '#F5DB9A');
    sandGrad.addColorStop(1, '#E8C57B');
    ctx.fillStyle = sandGrad;
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(180, 136, 70, 0.34)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    appendOrganicExposedPerimeter(ctx, tiles, startTx, endTx, startTy, endTy, isBeachSand, 7.0, beachFlush);
    ctx.stroke();
    ctx.restore();
  }

  // C. Natural River Banks & Organic Dirt Trails
  const isBank = (t: TileKind) => t === 'RIVER_BANK';
  ctx.save();
  ctx.beginPath();
  appendOrganicLayerPath(
    ctx,
    tiles,
    startTx,
    endTx,
    startTy,
    endTy,
    isBank,
    6.5,
    (nt) =>
      nt === 'RIVER_WATER' ||
      nt === 'WATER' ||
      nt === 'OCEAN_WATER' ||
      nt === 'WOOD_BRIDGE' ||
      nt === 'DIRT_PATH' ||
      nt === 'TAMBAK_POND' ||
      nt === 'STONE_ROAD' ||
      nt === 'ASPHALT_ROAD'
  );
  ctx.fillStyle = '#C9B186';
  ctx.fill();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(120, 103, 75, 0.34)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  appendOrganicExposedPerimeter(
    ctx,
    tiles,
    startTx,
    endTx,
    startTy,
    endTy,
    isBank,
    6.5,
    (nt) =>
      nt === 'RIVER_WATER' ||
      nt === 'WATER' ||
      nt === 'OCEAN_WATER' ||
      nt === 'WOOD_BRIDGE' ||
      nt === 'DIRT_PATH' ||
      nt === 'TAMBAK_POND' ||
      nt === 'STONE_ROAD' ||
      nt === 'ASPHALT_ROAD'
  );
  ctx.stroke();
  ctx.restore();

  const isDirt = (t: TileKind) => t === 'DIRT_PATH';
  ctx.save();
  ctx.beginPath();
  appendOrganicLayerPath(
    ctx,
    tiles,
    startTx,
    endTx,
    startTy,
    endTy,
    isDirt,
    5.5,
    (nt) =>
      nt === 'STONE_ROAD' ||
      nt === 'ASPHALT_ROAD' ||
      nt === 'PAVED_ROCK' ||
      nt === 'WOOD_BRIDGE' ||
      nt === 'DOOR' ||
      nt === 'WELL' ||
      nt === 'FARM_ZONE' ||
      nt === 'RIVER_BANK' ||
      nt === 'BEACH_SAND' ||
      nt === 'TAMBAK_POND'
  );
  ctx.fillStyle = '#C9A472';
  ctx.fill();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(135, 100, 57, 0.32)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  appendOrganicExposedPerimeter(
    ctx,
    tiles,
    startTx,
    endTx,
    startTy,
    endTy,
    isDirt,
    5.5,
    (nt) =>
      nt === 'STONE_ROAD' ||
      nt === 'ASPHALT_ROAD' ||
      nt === 'PAVED_ROCK' ||
      nt === 'WOOD_BRIDGE' ||
      nt === 'DOOR' ||
      nt === 'WELL' ||
      nt === 'FARM_ZONE' ||
      nt === 'RIVER_BANK' ||
      nt === 'BEACH_SAND' ||
      nt === 'TAMBAK_POND'
  );
  ctx.stroke();
  ctx.restore();

  // D. Static Natural Pebbles on Dirt & River Banks & Seashells on Beach Sand
  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      const tile = tiles[ty][tx];
      const px = tx * s;
      const py = ty * s;
      const hash = (tx * 73856093) ^ (ty * 19349663);
      const v = Math.abs(hash % 100);
      const v2 = Math.abs((hash >> 6) % 100);

      if (tile === 'DIRT_PATH' && v < 48) {
        drawOrganicStone(
          ctx,
          px + 12 + (v % 22),
          py + 14 + (v2 % 18),
          3.6 + (v % 2),
          2.4,
          (v % 5) * 0.3,
          '#D6B990',
          '#B08956',
          '#876439'
        );
      } else if (tile === 'RIVER_BANK' && v < 65) {
        drawOrganicStone(ctx, px + 13 + (v % 18), py + 15 + (v2 % 16), 4.2, 2.7, 0.25, '#D6C6AA', '#A89472', '#78674B');
        drawOrganicStone(ctx, px + 30 - (v % 10), py + 32 - (v2 % 10), 3.4, 2.2, -0.3, '#C7B698', '#988565', '#6E5E44');
      } else if (tile === 'BEACH_SAND') {
        if (v < 52) {
          ctx.fillStyle = 'rgba(180, 134, 66, 0.22)';
          ctx.beginPath();
          ctx.ellipse(px + 14 + (v % 18), py + 18 + (v2 % 16), 9, 2.4, -0.1, 0, Math.PI * 2);
          ctx.fill();
        }
        if (v === 14 || v === 57 || v === 83) {
          // Tiny coastal seashell on the beach
          const sx = px + 16 + (v2 % 16);
          const sy = py + 18 + (v % 14);
          ctx.fillStyle = v === 57 ? '#FCA5A5' : '#FFFBEB';
          ctx.beginPath();
          ctx.arc(sx, sy, 3.2, Math.PI, 0);
          ctx.lineTo(sx, sy + 2.4);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }

  // E. Organic Curved Water & Ocean Bodies Base + Shoreline Stones & Lily Pads
  const isWaterTile = (t: TileKind) =>
    t === 'WATER' || t === 'RIVER_WATER' || t === 'OCEAN_WATER' || t === 'WOOD_BRIDGE';
  let hasWater = false;
  for (let ty = startTy; ty <= endTy && !hasWater; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      if (isWaterTile(tiles[ty][tx])) {
        hasWater = true;
        break;
      }
    }
  }

  if (hasWater) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle =
      state.scene === 'AREA_3A' ? 'rgba(243, 214, 146, 0.65)' : 'rgba(186, 162, 122, 0.56)';
    ctx.lineWidth = state.scene === 'AREA_3A' ? 15 : 13;
    ctx.beginPath();
    appendOrganicExposedPerimeter(ctx, tiles, startTx, endTx, startTy, endTy, isWaterTile, 6.5);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    appendOrganicLayerPath(ctx, tiles, startTx, endTx, startTy, endTy, isWaterTile, 6.5);
    ctx.clip();

    if (state.scene === 'AREA_3A') {
      const oceanGrad = ctx.createLinearGradient(0, 10 * s, 0, h * s);
      oceanGrad.addColorStop(0, '#22D3EE');
      oceanGrad.addColorStop(0.18, '#0EA5E9');
      oceanGrad.addColorStop(0.45, '#0284C7');
      oceanGrad.addColorStop(0.75, '#0369A1');
      oceanGrad.addColorStop(1, '#0C4A6E');
      ctx.fillStyle = oceanGrad;
      ctx.fillRect(Math.max(0, startTx - 1) * s, Math.max(0, startTy - 1) * s, (endTx - startTx + 3) * s, (endTy - startTy + 3) * s);

      // Authentic brackish water color inside tambak transfer & coastal drainage channels
      // Mid spillway (Tambak Atas -> Bawah) & transfer channel (Tambak Bawah -> Kiri)
      if (endTx >= 59 && startTx <= 73 && endTy >= 11 && startTy <= 15) {
        const midChGrad = ctx.createLinearGradient(69 * s, 12 * s, 60 * s, 14 * s);
        midChGrad.addColorStop(0, '#1B7B77');
        midChGrad.addColorStop(0.5, '#196A68');
        midChGrad.addColorStop(1, '#1A6E6B');
        ctx.fillStyle = midChGrad;
        ctx.fillRect(60 * s - 2, 11 * s, 14 * s, 5 * s);
      }
      // Leftmost tambak drainage channel transitioning from pond brackish teal -> coastal mixing turquoise
      if (endTx >= 45 && startTx <= 51 && endTy >= 11 && startTy <= 13) {
        const outChGrad = ctx.createLinearGradient(50 * s, 0, 46 * s, 0);
        outChGrad.addColorStop(0, '#196A68');
        outChGrad.addColorStop(0.65, '#158D8C');
        outChGrad.addColorStop(1, '#1BB0BE');
        ctx.fillStyle = outChGrad;
        ctx.fillRect(46 * s, 11 * s, 4.5 * s, 3 * s);
      }
    } else {
      const waterGrad = ctx.createLinearGradient(0, startTy * s, 0, (endTy + 1) * s);
      waterGrad.addColorStop(0, '#0EA5E9');
      waterGrad.addColorStop(0.5, '#0284C7');
      waterGrad.addColorStop(1, '#0369A1');
      ctx.fillStyle = waterGrad;
      ctx.fillRect(Math.max(0, startTx - 1) * s, Math.max(0, startTy - 1) * s, (endTx - startTx + 3) * s, (endTy - startTy + 3) * s);
    }

    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        if (!isWaterTile(tiles[ty][tx])) continue;
        const hash = (tx * 73856093) ^ (ty * 19349663);
        const v = Math.abs(hash % 100);
        const v2 = Math.abs((hash >> 6) % 100);
        if (v < 45) {
          ctx.fillStyle = tiles[ty][tx] === 'OCEAN_WATER' ? 'rgba(8, 47, 73, 0.16)' : 'rgba(12, 74, 110, 0.22)';
          ctx.beginPath();
          ctx.ellipse(tx * s + 12 + (v % 22), ty * s + 16 + (v2 % 18), 6.5, 4.2, 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        const tile = tiles[ty][tx];
        if (tile !== 'WATER' && tile !== 'RIVER_WATER' && tile !== 'OCEAN_WATER') continue;
        const hash = (tx * 73856093) ^ (ty * 19349663);
        const v = Math.abs(hash % 100);
        const px = tx * s;
        const py = ty * s;
        const leftTile = tx > 0 ? tiles[ty][tx - 1] : tile;
        const rightTile = tx < w - 1 ? tiles[ty][tx + 1] : tile;
        const topTile = ty > 0 ? tiles[ty - 1][tx] : tile;
        const bottomTile = ty < h - 1 ? tiles[ty + 1][tx] : tile;
        const leftBank = tx > 0 && !isWaterTile(leftTile) && leftTile !== 'BEACH_SAND';
        const rightBank = tx < w - 1 && !isWaterTile(rightTile) && rightTile !== 'BEACH_SAND';
        const topBank = ty > 0 && !isWaterTile(topTile) && topTile !== 'BEACH_SAND';
        const bottomBank = ty < h - 1 && !isWaterTile(bottomTile) && bottomTile !== 'BEACH_SAND';

        if (leftBank && v % 3 === 0) {
          drawOrganicStone(ctx, px + 3, py + 24, 4.8, 6.2, 0.2, '#CBD5E1', '#94A3B8', '#475569');
        } else if (rightBank && v % 3 === 1) {
          drawOrganicStone(ctx, px + s - 3, py + 22, 4.5, 5.8, -0.2, '#CBD5E1', '#94A3B8', '#475569');
        }
        if (topBank && v % 4 === 0) {
          drawOrganicStone(ctx, px + 24, py + 3, 6.2, 4.2, 0.1, '#CBD5E1', '#94A3B8', '#475569');
        } else if (bottomBank && v % 4 === 2) {
          drawOrganicStone(ctx, px + 24, py + s - 3, 6.2, 4.2, -0.1, '#CBD5E1', '#94A3B8', '#475569');
        }
        if (tile === 'WATER' && v === 22) {
          ctx.fillStyle = '#15803D';
          ctx.beginPath();
          ctx.arc(px + 25, py + 26, 7.5, 0.35, Math.PI * 2 - 0.15);
          ctx.lineTo(px + 25, py + 26);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }
}

function drawDynamicTerrainOverlays(
  ctx: CanvasRenderingContext2D,
  tiles: TileKind[][],
  startTx: number,
  endTx: number,
  startTy: number,
  endTy: number,
  state: RenderState
) {
  const s = TILE_SIZE;
  const pal = getGrassPalette(state.season);
  if (state.scene === 'HOUSE') return;

  // 1. Animated water & ocean currents + crisp shallow shoreline surf rim
  const isWaterTile = (t: TileKind) =>
    t === 'WATER' || t === 'RIVER_WATER' || t === 'OCEAN_WATER' || t === 'WOOD_BRIDGE';
  let hasWater = false;
  for (let ty = startTy; ty <= endTy && !hasWater; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      if (isWaterTile(tiles[ty][tx])) {
        hasWater = true;
        break;
      }
    }
  }
  if (hasWater) {
    ctx.save();
    ctx.beginPath();
    appendOrganicLayerPath(ctx, tiles, startTx, endTx, startTy, endTy, isWaterTile, 6.5);
    ctx.clip();
    drawContinuousWaterCurrents(ctx, tiles, startTx, endTx, startTy, endTy, state);

    // Physical fluid color-mixing plumes in coastal bay & estuaries (AREA_3A)
    if (state.scene === 'AREA_3A') {
      const t = state.elapsedTime;
      // Plume D: Brackish tambak outflow mixing southwestward into coastal bay (mouth at tx=46, ty=12)
      if (endTx >= 39 && startTx <= 48 && endTy >= 10 && startTy <= 16) {
        const mx = 46.1 * s;
        const my = 12.5 * s;
        const pulse = Math.sin(t * 2.1) * 5;
        const brackishPlume = ctx.createRadialGradient(mx, my, 4, mx - 2.4 * s + pulse * 0.4, my + 0.55 * s, 4.4 * s);
        brackishPlume.addColorStop(0, 'rgba(20, 184, 166, 0.72)');
        brackishPlume.addColorStop(0.32, 'rgba(13, 148, 136, 0.44)');
        brackishPlume.addColorStop(0.68, 'rgba(14, 165, 233, 0.16)');
        brackishPlume.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.fillStyle = brackishPlume;
        ctx.beginPath();
        ctx.ellipse(mx - 2.0 * s, my + 0.35 * s, 4.2 * s, 1.85 * s, -0.22, 0, Math.PI * 2);
        ctx.fill();

        // Animated brackish eddy streaks drifting seaward and dissolving into ocean blue
        ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const prog = (t * 0.42 + i / 6) % 1;
          const ease = 1 - Math.pow(1 - prog, 2);
          const sx = mx - prog * 3.8 * s;
          const sy = my + Math.sin(prog * 5.0 + i * 1.4 + t * 1.8) * (7 + prog * 18) + prog * 18;
          const alpha = Math.sin(prog * Math.PI) * 0.44;
          ctx.strokeStyle = i % 2 === 0 ? `rgba(94, 234, 212, ${alpha})` : `rgba(20, 184, 166, ${alpha * 1.15})`;
          ctx.lineWidth = 3.2 * (1 - ease * 0.55);
          ctx.beginPath();
          ctx.moveTo(sx + 10, sy - 2);
          ctx.quadraticCurveTo(sx, sy + Math.cos(t * 2 + i) * 4, sx - 16, sy + 4);
          ctx.stroke();
        }
      }

      // Plume E: Western AREA 4A river freshwater dispersing southward into deep ocean water
      if (endTx >= 0 && startTx <= 28 && endTy >= 10 && startTy <= 18) {
        const rx = 12.2 * s;
        const ry = 13.4 * s;
        const riverFan = ctx.createRadialGradient(rx, ry, 10, rx - 0.8 * s, ry + 1.4 * s, 5.8 * s);
        riverFan.addColorStop(0, 'rgba(56, 189, 248, 0.52)');
        riverFan.addColorStop(0.45, 'rgba(34, 211, 238, 0.24)');
        riverFan.addColorStop(1, 'rgba(2, 132, 199, 0)');
        ctx.fillStyle = riverFan;
        ctx.beginPath();
        ctx.ellipse(rx - 0.4 * s, ry + 1.1 * s, 6.2 * s, 2.5 * s, 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const surfWidth = state.scene === 'AREA_3A' ? 14 + Math.sin(state.elapsedTime * 2.4) * 3 : 11;
    ctx.strokeStyle =
      state.scene === 'AREA_3A' ? 'rgba(165, 243, 252, 0.56)' : 'rgba(103, 232, 249, 0.42)';
    ctx.lineWidth = surfWidth;
    ctx.beginPath();
    appendOrganicExposedPerimeter(ctx, tiles, startTx, endTx, startTy, endTy, isWaterTile, 6.5);
    ctx.stroke();
    ctx.strokeStyle =
      state.scene === 'AREA_3A' ? 'rgba(255, 255, 255, 0.65)' : 'rgba(224, 242, 254, 0.38)';
    ctx.lineWidth = state.scene === 'AREA_3A' ? 3.2 : 2.5;
    ctx.stroke();
    ctx.restore();
  }

  // 1b. Gentle shimmer ripples & inflow/outflow color-mixing physics inside Tambak ponds (AREA_3A)
  if (state.scene === 'AREA_3A') {
    const t = state.elapsedTime;
    ctx.save();
    ctx.strokeStyle = 'rgba(167, 243, 208, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        if (tiles[ty][tx] !== 'TAMBAK_POND') continue;
        const drift = Math.sin(t * 1.9 + tx * 0.7 + ty * 0.9) * 3.5;
        const px = tx * s;
        const py = ty * s;
        ctx.beginPath();
        ctx.moveTo(px + 10 + drift, py + 18);
        ctx.quadraticCurveTo(px + 20 + drift, py + 15, px + 30 + drift, py + 18);
        ctx.moveTo(px + 14 - drift, py + 34);
        ctx.quadraticCurveTo(px + 24 - drift, py + 36, px + 34 - drift, py + 34);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Plume A: Area 0 clear river water mixing into Tambak Kanan Atas (tx: 69..75, ty: 9..11)
    if (endTx >= 69 && startTx <= 75 && endTy >= 9 && startTy <= 11) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(69 * s, 9 * s, 7 * s, 3 * s);
      ctx.clip();
      const inX = 71.5 * s;
      const inY = 9 * s;
      const fanGrad = ctx.createRadialGradient(inX, inY, 4, inX, inY + 1.2 * s, 2.75 * s);
      fanGrad.addColorStop(0, 'rgba(34, 211, 238, 0.78)');
      fanGrad.addColorStop(0.28, 'rgba(14, 165, 233, 0.46)');
      fanGrad.addColorStop(0.62, 'rgba(20, 184, 166, 0.24)');
      fanGrad.addColorStop(1, 'rgba(29, 106, 104, 0)');
      ctx.fillStyle = fanGrad;
      ctx.beginPath();
      ctx.ellipse(inX, inY + 1.0 * s, 2.55 * s, 2.45 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Animated mixing filaments dispersing southward & curling laterally
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const prog = (t * 0.55 + i / 6) % 1;
        const spread = (i - 2.5) * (8 + prog * 34);
        const curY = inY + prog * 2.5 * s;
        const curX = inX + spread + Math.sin(t * 2.6 + i * 1.5 + prog * 4) * 5;
        const alpha = Math.sin(prog * Math.PI) * 0.5;
        ctx.strokeStyle = prog < 0.45 ? `rgba(125, 211, 252, ${alpha})` : `rgba(94, 234, 212, ${alpha * 0.85})`;
        ctx.lineWidth = 2.6 * (1 - prog * 0.45);
        ctx.beginPath();
        ctx.moveTo(curX - spread * 0.08, curY - 12);
        ctx.quadraticCurveTo(curX + Math.sin(t * 3 + i) * 4, curY, curX + spread * 0.14, curY + 14);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Plume B: Tambak Kanan Atas spillway pouring into Tambak Kanan Bawah (tx: 69..75, ty: 14..16)
    if (endTx >= 69 && startTx <= 75 && endTy >= 14 && startTy <= 16) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(69 * s, 14 * s, 7 * s, 3 * s);
      ctx.clip();
      const inX = 72.5 * s;
      const inY = 14 * s;
      const fanGrad = ctx.createRadialGradient(inX, inY, 3, inX - 0.2 * s, inY + 1.1 * s, 2.35 * s);
      fanGrad.addColorStop(0, 'rgba(45, 212, 191, 0.42)');
      fanGrad.addColorStop(0.5, 'rgba(20, 184, 166, 0.18)');
      fanGrad.addColorStop(1, 'rgba(20, 83, 82, 0)');
      ctx.fillStyle = fanGrad;
      ctx.beginPath();
      ctx.ellipse(inX - 0.15 * s, inY + 0.9 * s, 2.15 * s, 1.9 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const prog = (t * 0.48 + i / 4) % 1;
        const spread = (i - 1.5) * (7 + prog * 22);
        const curY = inY + prog * 1.95 * s;
        const curX = inX + spread;
        const alpha = Math.sin(prog * Math.PI) * 0.36;
        ctx.strokeStyle = `rgba(153, 246, 228, ${alpha})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(curX, curY - 9);
        ctx.quadraticCurveTo(curX + Math.sin(t * 2.5 + i) * 3, curY, curX + spread * 0.12, curY + 10);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Plume C: Mid-channel inflow entering Tambak Kiri from east & accelerating toward west outlet (tx: 50..59, ty: 10..13)
    if (endTx >= 50 && startTx <= 59 && endTy >= 10 && startTy <= 13) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(50 * s, 10 * s, 10 * s, 4 * s);
      ctx.clip();
      const inX = 60 * s;
      const inY = 12.5 * s;
      const fanGrad = ctx.createRadialGradient(inX, inY, 3, inX - 1.2 * s, inY - 0.1 * s, 2.75 * s);
      fanGrad.addColorStop(0, 'rgba(45, 212, 191, 0.4)');
      fanGrad.addColorStop(0.5, 'rgba(13, 148, 136, 0.18)');
      fanGrad.addColorStop(1, 'rgba(20, 83, 82, 0)');
      ctx.fillStyle = fanGrad;
      ctx.beginPath();
      ctx.ellipse(inX - 1.1 * s, inY - 0.1 * s, 2.65 * s, 1.8 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const prog = (t * 0.5 + i / 4) % 1;
        const spreadY = (i - 1.5) * (6 + prog * 20);
        const curX = inX - prog * 2.6 * s;
        const curY = inY + spreadY;
        const alpha = Math.sin(prog * Math.PI) * 0.35;
        ctx.strokeStyle = `rgba(153, 246, 228, ${alpha})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(curX + 10, curY);
        ctx.quadraticCurveTo(curX, curY + Math.cos(t * 2.4 + i) * 3, curX - 10, curY + spreadY * 0.1);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 1c. Coastal non-forageable beach grass ("rumput pantai") in AREA 3A replacing former palms/weeds
  if (state.scene === 'AREA_3A') {
    const h = tiles.length;
    const w = tiles[0].length;
    const drawClumpOnDryCoastalTile = (cxTile: number, cyTile: number, scale: number, dense: boolean) => {
      const txIdx = Math.floor(cxTile);
      const tyIdx = Math.floor(cyTile);
      if (txIdx < startTx - 1 || txIdx > endTx + 1 || tyIdx < startTy - 1 || tyIdx > endTy + 1) return;
      if (tyIdx < 0 || tyIdx >= h || txIdx < 0 || txIdx >= w) return;
      const tKind = tiles[tyIdx][txIdx];
      if (tKind !== 'BEACH_SAND' && tKind !== 'GRASS' && tKind !== 'DARK_GRASS') return;
      const wx = cxTile * s;
      const wy = cyTile * s;
      const wind = getWorldWind(wx, wy, state.elapsedTime);
      drawBeachGrassClump(ctx, wx, wy, scale, wind, dense);
    };

    // Scenic dune grass clusters spanning western dunes & coastal grass peninsula (93x42)
    const featuredBeachGrass: [number, number, number, boolean][] = [
      [4.5, 4.5, 1.06, true],
      [9.0, 5.2, 1.04, true],
      [18.4, 3.6, 1.08, true],
      [25.5, 4.2, 1.05, true],
      [34.2, 3.5, 1.04, true],
      [41.5, 4.8, 1.02, true],
      [21.5, 8.8, 1.0, true],
      [31.8, 9.5, 0.98, true],
      [38.5, 6.2, 1.02, true],
      [47.5, 15.8, 1.04, true],
      [60.5, 17.2, 1.04, true],
      [53.0, 5.5, 0.96, false],
      [74.5, 4.2, 0.96, false],
      [81.5, 6.5, 0.98, true],
      [84.5, 14.2, 0.95, false],
      [78.5, 15.2, 0.95, true],
    ];
    for (const [cxTile, cyTile, sc, dense] of featuredBeachGrass) {
      drawClumpOnDryCoastalTile(cxTile, cyTile, sc, dense);
    }

    // Scattered natural beach grass tufts along sand and coastal turf
    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        const tKind = tiles[ty][tx];
        if (tKind !== 'BEACH_SAND' && tKind !== 'GRASS' && tKind !== 'DARK_GRASS') continue;
        const hash = (tx * 73856093) ^ (ty * 19349663);
        const v = Math.abs(hash % 100);
        const v2 = Math.abs((hash >> 6) % 100);
        if (tKind === 'BEACH_SAND' && v < 24) {
          const wx = tx * s + 12 + (v % 22);
          const wy = ty * s + 22 + (v2 % 16);
          drawBeachGrassClump(ctx, wx, wy, 0.78 + (v % 3) * 0.08, getWorldWind(wx, wy, state.elapsedTime), v < 10);
        } else if ((tKind === 'GRASS' || tKind === 'DARK_GRASS') && v >= 24 && v < 46) {
          const wx = tx * s + 12 + (v2 % 22);
          const wy = ty * s + 24 + (v % 14);
          drawBeachGrassClump(ctx, wx, wy, 0.82 + (v % 3) * 0.08, getWorldWind(wx, wy, state.elapsedTime), false);
        }
      }
    }
  }

  // 2. Wind-swaying grass tufts, wildflowers, lab vines/consoles, and sealed Peak gate pulse
  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      const tile = tiles[ty][tx];
      const px = tx * s;
      const py = ty * s;
      const hash = (tx * 73856093) ^ (ty * 19349663);
      const v = Math.abs(hash % 100);
      const v2 = Math.abs((hash >> 6) % 100);
      const wind = getWorldWind(px + 24, py + 24, state.elapsedTime);

      if (tile === 'GRASS') {
        if (v < 34) {
          drawGrassTuft(ctx, px + 10 + (v % 26), py + 22 + (v2 % 16), 0.9 + (v % 3) * 0.12, wind, pal.dark, pal.light);
        }
        if (v === 42 || v === 77) {
          drawTinyMeadowFlower(
            ctx,
            px + 14 + (v2 % 20),
            py + 18 + (v % 18),
            wind,
            state.season === 'KEMARAU' ? '#FDE047' : '#FFFBEB'
          );
        }
      } else if (tile === 'DARK_GRASS' && v < 42) {
        drawGrassTuft(ctx, px + 10 + (v % 26), py + 24 + (v2 % 14), 1.05, wind, '#1E4620', pal.base);
      } else if ((tile === 'MOUNTAIN_MOSS' || tile === 'CLIFF_MOSS') && v < 42) {
        drawGrassTuft(ctx, px + 16 + (v % 14), py + 20 + (v2 % 12), 0.88, wind * 0.7, '#365314', '#A3E635');
      } else if (tile === 'PAVED_ROCK' && v % 4 === 0) {
        drawGrassTuft(ctx, px + 8 + (v2 % 30), py + 25 + (v % 12), 0.72, wind * 0.6, '#365314', pal.accent);
      } else if (tile === 'PLAZA_GRASS') {
        if (v < 26) {
          drawGrassTuft(ctx, px + 14 + (v % 20), py + 24 + (v2 % 12), 0.78, wind * 0.8, '#3B7228', '#8AD066');
        }
        if (v === 19 || v === 63) {
          drawTinyMeadowFlower(ctx, px + 22, py + 22, wind * 0.8, '#FEF3C7');
        }
      }
    }
  }
}

function drawSignpostsAfterTerrain(
  ctx: CanvasRenderingContext2D,
  tiles: TileKind[][],
  startTx: number,
  endTx: number,
  startTy: number,
  endTy: number
) {
  const s = TILE_SIZE;
  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      if (tiles[ty][tx] !== 'SIGN') continue;
      const px = tx * s;
      const py = ty * s;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.ellipse(px + 25, py + 41, 10, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5C3A21';
      ctx.beginPath();
      ctx.roundRect(px + 21, py + 24, 6, 18, 2);
      ctx.fill();
      const boardG = ctx.createLinearGradient(px + 8, py + 8, px + 40, py + 28);
      boardG.addColorStop(0, '#D97706');
      boardG.addColorStop(1, '#92400E');
      ctx.fillStyle = boardG;
      ctx.beginPath();
      ctx.roundRect(px + 8, py + 8, 32, 20, 3.5);
      ctx.fill();
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.roundRect(px + 12, py + 13, 24, 3, 1);
      ctx.roundRect(px + 12, py + 19, 18, 3, 1);
      ctx.fill();
    }
  }
}

let cachedTerrainKey = '';
let cachedTerrainCanvas: HTMLCanvasElement | null = null;

function drawSceneStaticDecor(ctx: CanvasRenderingContext2D, state: RenderState) {
  if (state.scene === 'FARM') {
    drawFarmSouthHighlandBluffStatic(ctx, state);
  } else if (state.scene === 'AREA_1A') {
    drawArea1AAlunAlunStatic(ctx);
    drawArea1AElevationBordersStatic(ctx, state);
  } else if (state.scene === 'AREA_1D') {
    drawArea1BWaterfallEdgesStatic(ctx);
  } else if (state.scene === 'AREA_3A') {
    drawArea3ACoastAndTambakStatic(ctx);
  } else if (state.scene === 'AREA_3A_WEST') {
    drawArea4BEastTerraceStatic(ctx, state);
  } else if (state.scene === 'FOREST') {
    drawForestWestWoodlandBluffStatic(ctx, state);
  } else if (state.scene === 'PEAK') {
    drawPeakHighlandsAndCaveStatic(ctx, state);
  } else if (state.scene === 'CLIFF') {
    drawRockyHillsCliffScene(ctx);
  } else if (state.scene === 'AREA_3B') {
    drawArea3BCliffsAndDunesStatic(ctx);
  } else if (state.scene === 'ORCHARD') {
    drawOrchardPlotsDetail(ctx);
  } else if (state.scene === 'LAB') {
    drawLabSouthHighestPeakBluffStatic(ctx, state);
  } else if (state.scene === 'ARCADE_ARENA') {
    drawArcadeArenaCliffStatic(ctx);
  }
}

function getOrBuildStaticTerrainCache(state: RenderState): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const map = SCENE_MAPS[state.scene];
  const worldW = map.width * TILE_SIZE;
  const worldH = map.height * TILE_SIZE;
  const farmExpKey = state.scene === 'FARM' && state.expandedFarmBuilt ? 1 : 0;
  const sa = state.soldAssets;
  const farmSoldKey =
    state.scene === 'FARM'
      ? `${sa?.house ? 1 : 0}:${sa?.northSoldCount ?? (sa?.northLand ? 40 : 0)}:${sa?.centralSoldCount ?? (sa?.centralLand ? 60 : 0)}:${sa?.southSoldCount ?? (sa?.southLand ? 80 : 0)}`
      : '';
  const key = `${state.scene}|${state.season}|${farmExpKey}|${farmSoldKey}`;

  if (cachedTerrainCanvas && cachedTerrainKey === key && cachedTerrainCanvas.width === worldW && cachedTerrainCanvas.height === worldH) {
    return cachedTerrainCanvas;
  }

  if (!cachedTerrainCanvas) {
    cachedTerrainCanvas = document.createElement('canvas');
  }
  cachedTerrainCanvas.width = worldW;
  cachedTerrainCanvas.height = worldH;
  const bCtx = cachedTerrainCanvas.getContext('2d');
  if (!bCtx) return null;

  const endTx = map.width - 1;
  const endTy = map.height - 1;
  for (let ty = 0; ty <= endTy; ty++) {
    for (let tx = 0; tx <= endTx; tx++) {
      drawStaticTile(bCtx, map.tiles[ty][tx], tx, ty, tx * TILE_SIZE, ty * TILE_SIZE, state);
    }
  }
  drawStaticOrganicTerrainPass(bCtx, map.tiles, 0, endTx, 0, endTy, state);
  drawSceneStaticDecor(bCtx, state);
  drawSignpostsAfterTerrain(bCtx, map.tiles, 0, endTx, 0, endTy);

  cachedTerrainKey = key;
  return cachedTerrainCanvas;
}

export function renderGameWorld(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderState
) {
  if (width <= 0 || height <= 0) return;
  const map = SCENE_MAPS[state.scene];
  const worldW = map.width * TILE_SIZE;
  const worldH = map.height * TILE_SIZE;
  const zoom = state.zoom ?? 1;
  const viewW = width / zoom;
  const viewH = height / zoom;
  const dpr = Math.max(1, ctx.getTransform().a || 1);

  const snapStep = state.shakeAmount > 0.01 ? 0 : 1 / Math.max(0.5, zoom * dpr);
  const camX = snapStep > 0 ? Math.round(state.cameraX / snapStep) * snapStep : state.cameraX;
  const camY = snapStep > 0 ? Math.round(state.cameraY / snapStep) * snapStep : state.cameraY;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'medium';
  ctx.fillStyle = state.scene === 'HOUSE' ? '#1C140F' : '#142416';
  ctx.fillRect(0, 0, width, height);

  const shakeX = (Math.random() - 0.5) * state.shakeAmount;
  const shakeY = (Math.random() - 0.5) * state.shakeAmount;
  ctx.translate(Math.round(width / 2 + shakeX), Math.round(height / 2 + shakeY));
  ctx.scale(zoom, zoom);
  ctx.translate(-camX, -camY);

  // 1. Static Cached Terrain Layer + Visible Dynamic Terrain Overlays
  const startTx = Math.max(0, Math.floor((camX - viewW / 2) / TILE_SIZE) - 1);
  const endTx = Math.min(map.width - 1, Math.ceil((camX + viewW / 2) / TILE_SIZE) + 1);
  const startTy = Math.max(0, Math.floor((camY - viewH / 2) / TILE_SIZE) - 1);
  const endTy = Math.min(map.height - 1, Math.ceil((camY + viewH / 2) / TILE_SIZE) + 1);

  const terrainCache = getOrBuildStaticTerrainCache(state);
  if (terrainCache) {
    const sx = Math.max(0, startTx * TILE_SIZE);
    const sy = Math.max(0, startTy * TILE_SIZE);
    const sw = Math.min(worldW - sx, (endTx - startTx + 1) * TILE_SIZE);
    const sh = Math.min(worldH - sy, (endTy - startTy + 1) * TILE_SIZE);
    if (sw > 0 && sh > 0) {
      ctx.drawImage(terrainCache, sx, sy, sw, sh, sx, sy, sw, sh);
    }
  } else {
    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        const tile = map.tiles[ty]?.[tx];
        if (tile) drawStaticTile(ctx, tile, tx, ty, tx * TILE_SIZE, ty * TILE_SIZE, state);
      }
    }
    drawStaticOrganicTerrainPass(ctx, map.tiles, startTx, endTx, startTy, endTy, state);
    drawSceneStaticDecor(ctx, state);
    drawSignpostsAfterTerrain(ctx, map.tiles, startTx, endTx, startTy, endTy);
  }

  // 1b. Dynamic viewport overlays (currents, swaying grass, glowing orbs, screens)
  drawDynamicTerrainOverlays(ctx, map.tiles, startTx, endTx, startTy, endTy, state);

  // Cohesive architectural & environmental exteriors/interiors
  if (state.scene === 'FARM') {
    drawFarmhouseExterior(ctx, state);
    if ((state.buildFarmDaysLeft ?? 0) > 0 && !state.expandedFarmBuilt) {
      const { tx1, ty1, tx2, ty2 } = EXPANDED_FARM_BED_BOUNDS;
      const bx = tx1 * TILE_SIZE;
      const by = ty1 * TILE_SIZE;
      const bw = (tx2 - tx1 + 1) * TILE_SIZE;
      const bh = (ty2 - ty1 + 1) * TILE_SIZE;
      ctx.save();
      ctx.fillStyle = 'rgba(180, 83, 9, 0.14)';
      ctx.beginPath();
      ctx.roundRect(bx + 2, by + 2, bw - 4, bh - 4, 8);
      ctx.fill();

      ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 7]);
      ctx.strokeRect(bx + 4, by + 4, bw - 8, bh - 8);
      ctx.setLineDash([]);

      // Corner wooden stakes
      const corners: [number, number][] = [
        [bx + 6, by + 6],
        [bx + bw - 6, by + 6],
        [bx + 6, by + bh - 6],
        [bx + bw - 6, by + bh - 6],
      ];
      for (const [cx, cy] of corners) {
        ctx.fillStyle = '#451A03';
        ctx.fillRect(cx - 4, cy - 12, 8, 16);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(cx - 4, cy - 12, 8, 4);
      }

      // Progress banner at center of build site
      const labelText = `Proyek Lahan 10×8 · Sisa ${state.buildFarmDaysLeft} Hari`;
      ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
      const tw = ctx.measureText(labelText).width;
      const pillW = tw + 24;
      const pillX = bx + bw / 2 - pillW / 2;
      const pillY = by + bh / 2 - 15;
      ctx.fillStyle = 'rgba(28, 25, 23, 0.88)';
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, 30, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.75)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#FDE68A';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText, bx + bw / 2, by + bh / 2);
      ctx.restore();
    }
  } else if (state.scene === 'AREA_1A') {
    drawArea1AAlunAlunDynamic(ctx, state, startTx, endTx, startTy, endTy);
  } else if (state.scene === 'HOUSE') {
    drawHouseInteriorBase(ctx, state);
  } else if (state.scene === 'LAB') {
    drawLabBuildingExterior(ctx, state);
  } else if (state.scene === 'PEAK') {
    drawPeakHighlandsAndCaveDynamic(ctx, state);
  } else if (state.scene === 'AREA_3A_WEST') {
    drawTernakSenoKandangBase(ctx, state);
  } else if (state.scene === 'AREA_3A') {
    drawTambakPierBoat(ctx, state);
  }

  // 2. Tilled Soil Beds & Active Farming Ground Feedback Pulses
  if (state.scene === 'AREA_3A_WEST') {
    for (const plot of AREA_3A_WEST_DECORATIVE_PLOTS) {
      if (plot.tx < startTx || plot.tx > endTx || plot.ty < startTy || plot.ty > endTy) continue;
      drawSoilBed(ctx, plot, plot.tx * TILE_SIZE, plot.ty * TILE_SIZE);
    }
  }

  const pakWandiPlots =
    state.scene === 'FOREST'
      ? buildArea2APakWandiPlots(state.season, state.dayInSeason ?? 1)
      : [];

  if (state.scene === 'FOREST') {
    for (const plot of pakWandiPlots) {
      if (plot.tx < startTx || plot.tx > endTx || plot.ty < startTy || plot.ty > endTy) continue;
      drawSoilBed(ctx, plot, plot.tx * TILE_SIZE, plot.ty * TILE_SIZE);
    }
  }

  const pakWahyuArea0Plots =
    state.scene === 'FARM'
      ? buildArea0PakWahyuPlots(state.season, state.dayInSeason ?? 1)
      : [];

  if (state.scene === 'FARM') {
    for (const plot of pakWahyuArea0Plots) {
      if (plot.tx < startTx || plot.tx > endTx || plot.ty < startTy || plot.ty > endTy) continue;
      drawSoilBed(ctx, plot, plot.tx * TILE_SIZE, plot.ty * TILE_SIZE);
    }
  }

  if (state.scene === 'FARM' || state.scene === 'ORCHARD') {
    for (const plot of Object.values(state.plots)) {
      if (plot.scene !== state.scene) continue;
      if (plot.tx < startTx || plot.tx > endTx || plot.ty < startTy || plot.ty > endTy) continue;
      drawSoilBed(ctx, plot, plot.tx * TILE_SIZE, plot.ty * TILE_SIZE);
    }

    if (state.tileEffects && state.tileEffects.length > 0) {
      for (const eff of state.tileEffects) {
        if (eff.tx < startTx - 1 || eff.tx > endTx + 1 || eff.ty < startTy - 1 || eff.ty > endTy + 1) continue;
        const progress = eff.maxLife > 0 ? Math.max(0, Math.min(1, 1 - eff.life / eff.maxLife)) : 1;
        const alpha = Math.max(0, 1 - progress);
        const cx = (eff.tx + 0.5) * TILE_SIZE;
        const cy = (eff.ty + 0.5) * TILE_SIZE;

        ctx.save();
        if (eff.kind === 'TILL') {
          const rx = 10 + progress * 17;
          const ry = 6 + progress * 11;
          ctx.fillStyle = `rgba(217, 119, 6, ${alpha * 0.24})`;
          ctx.beginPath();
          ctx.ellipse(cx, cy + 2, rx * 0.9, ry * 0.85, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = `rgba(253, 224, 71, ${alpha * 0.72})`;
          ctx.lineWidth = 2.2 * (1 - progress * 0.5);
          ctx.beginPath();
          ctx.ellipse(cx, cy + 2, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (eff.kind === 'WATER') {
          for (let r = 0; r < 2; r++) {
            const p = Math.max(0, Math.min(1, progress * 1.25 - r * 0.22));
            if (p <= 0) continue;
            const a = (1 - p) * (r === 0 ? 0.82 : 0.55);
            ctx.strokeStyle = r === 0 ? `rgba(56, 189, 248, ${a})` : `rgba(224, 242, 254, ${a})`;
            ctx.lineWidth = 2.0 - p * 0.8;
            ctx.beginPath();
            ctx.ellipse(cx, cy + 2, 7 + p * 18, 4.5 + p * 11.5, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.fillStyle = `rgba(56, 189, 248, ${alpha * 0.18})`;
          ctx.beginPath();
          ctx.roundRect(eff.tx * TILE_SIZE + 5, eff.ty * TILE_SIZE + 5, TILE_SIZE - 10, TILE_SIZE - 10, 6);
          ctx.fill();
        } else if (eff.kind === 'PLANT' || eff.kind === 'FERTILIZE') {
          const isFert = eff.kind === 'FERTILIZE';
          ctx.strokeStyle = isFert
            ? `rgba(163, 230, 53, ${alpha * 0.85})`
            : `rgba(74, 222, 128, ${alpha * 0.85})`;
          ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.ellipse(cx, cy + 2, 8 + progress * 15, 5 + progress * 9.5, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = isFert
            ? `rgba(190, 242, 100, ${alpha * 0.22})`
            : `rgba(134, 239, 172, ${alpha * 0.2})`;
          ctx.beginPath();
          ctx.ellipse(cx, cy + 2, 12 + progress * 6, 8 + progress * 4, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (eff.kind === 'HARVEST') {
          ctx.fillStyle = `rgba(253, 224, 71, ${alpha * 0.30})`;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 10 + progress * 16, 7 + progress * 11, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(254, 240, 138, ${alpha * 0.9})`;
          ctx.lineWidth = 2.3;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 9 + progress * 18, 6 + progress * 12, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          // CLEAR
          ctx.strokeStyle = `rgba(168, 162, 158, ${alpha * 0.7})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(cx, cy + 2, 8 + progress * 14, 5 + progress * 9, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  // 3c. Animated River Fish with S-Curve Travelling-Wave Spine Kinematics
  if ((state.scene === 'FOREST' || state.scene === 'AREA_1A' || state.scene === 'AREA_1D') && state.riverFish && state.riverFish.length > 0) {
    for (const fish of state.riverFish) {
      const fx = fish.x * TILE_SIZE;
      const fy = fish.y * TILE_SIZE;
      const phase = state.elapsedTime * 9.5 + fish.y * 2.1 + fish.x * 1.4;
      const tailBend = Math.sin(phase) * 4.5;
      const midBend = Math.sin(phase - 1.1) * 1.8;
      const nearPlayer = Math.hypot(fish.x - state.playerX, fish.y - state.playerY) <= 1.35;

      ctx.save();
      ctx.translate(fx, fy);

      // Water surface ripple ring around fish
      ctx.strokeStyle = nearPlayer ? 'rgba(253, 224, 71, 0.85)' : 'rgba(224, 242, 254, 0.58)';
      ctx.lineWidth = nearPlayer ? 2.0 : 1.3;
      ctx.beginPath();
      ctx.ellipse(0, 0, nearPlayer ? 22 : 16, nearPlayer ? 15 : 11, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Soft underwater refraction shadow
      ctx.fillStyle = 'rgba(8, 47, 73, 0.34)';
      ctx.beginPath();
      ctx.ellipse(2, 5, fish.kind === 'ikan_tomang' ? 15 : 10.5, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      const swimAngle = Math.atan2(fish.vy, fish.vx);
      ctx.rotate(swimAngle);

      const drawOrganicFish = (
        len: number,
        wid: number,
        topCol: string,
        bellyCol: string,
        finCol: string,
        eyeCol: string
      ) => {
        // Pectoral fluttering fins
        ctx.fillStyle = finCol;
        const finFlap = Math.sin(phase * 1.2) * 0.25;
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(len * 0.14, side * wid * 0.72);
          ctx.rotate(side * (0.65 + finFlap));
          ctx.beginPath();
          ctx.ellipse(0, side * 2.4, 3.8, 1.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Forked caudal tail trailing the travelling sine wave
        ctx.fillStyle = finCol;
        ctx.beginPath();
        ctx.moveTo(-len * 0.72, midBend * 0.6);
        ctx.quadraticCurveTo(-len * 1.15, -wid * 0.85 + tailBend, -len * 1.35, -wid * 0.7 + tailBend);
        ctx.lineTo(-len * 1.08, tailBend * 0.7);
        ctx.lineTo(-len * 1.35, wid * 0.7 + tailBend);
        ctx.quadraticCurveTo(-len * 1.15, wid * 0.85 + tailBend, -len * 0.72, midBend * 0.6);
        ctx.closePath();
        ctx.fill();

        // Streamlined S-curved fish body
        const bodyG = ctx.createLinearGradient(0, -wid, 0, wid);
        bodyG.addColorStop(0, topCol);
        bodyG.addColorStop(0.55, bellyCol);
        bodyG.addColorStop(1, topCol);
        ctx.fillStyle = bodyG;
        ctx.beginPath();
        ctx.moveTo(len, 0);
        ctx.bezierCurveTo(len * 0.45, -wid * 1.15, -len * 0.25, -wid * 0.9 + midBend, -len * 0.82, midBend * 0.7);
        ctx.bezierCurveTo(-len * 0.25, wid * 0.9 + midBend, len * 0.45, wid * 1.15, len, 0);
        ctx.closePath();
        ctx.fill();

        // Eye
        ctx.fillStyle = eyeCol;
        ctx.beginPath();
        ctx.arc(len * 0.66, -wid * 0.34, 1.35, 0, Math.PI * 2);
        ctx.fill();
      };

      if (fish.kind === 'ikan_wader') {
        drawOrganicFish(9.5, 4.2, '#94A3B8', '#F1F5F9', '#CBD5E1', '#0F172A');
      } else if (fish.kind === 'ikan_lele') {
        drawOrganicFish(12.5, 5.4, '#1E293B', '#475569', '#0F172A', '#FDE047');
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(11, -2);
        ctx.quadraticCurveTo(14, -4, 16, -6);
        ctx.moveTo(11, 2);
        ctx.quadraticCurveTo(14, 4, 16, 6);
        ctx.stroke();
      } else {
        drawOrganicFish(15.5, 6.6, '#0F766E', '#2DD4BF', '#115E59', '#FDE047');
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (const sx of [-5, 1, 7]) {
          ctx.moveTo(sx, -4 + midBend * 0.3);
          ctx.quadraticCurveTo(sx + 1, 0, sx + 0.5, 4 + midBend * 0.3);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 3d. 2.5D Weathered Timber Bridge & Coastal Pier Deck Overlay
  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      if (map.tiles[ty][tx] !== 'WOOD_BRIDGE') continue;
      const px = tx * TILE_SIZE;
      const py = ty * TILE_SIZE;
      const s = TILE_SIZE;
      const isTopEdge = ty === 0 || map.tiles[ty - 1][tx] !== 'WOOD_BRIDGE';
      const isBottomEdge = ty === map.height - 1 || map.tiles[ty + 1][tx] !== 'WOOD_BRIDGE';
      const isLeftEdge = tx === 0 || map.tiles[ty][tx - 1] !== 'WOOD_BRIDGE';
      const isRightEdge = tx === map.width - 1 || map.tiles[ty][tx + 1] !== 'WOOD_BRIDGE';

      const isNorthSouthBridge =
        (state.scene === 'AREA_3A' &&
          ((tx >= 31 && tx <= 32) || (tx >= 47 && tx <= 48) || (tx >= 65 && tx <= 66))) ||
        state.scene === 'AREA_3A_WEST' ||
        (state.scene === 'AREA_1A' && tx >= 32 && tx <= 33) ||
        (state.scene === 'ORCHARD' && ty <= 6);

      if (isNorthSouthBridge) {
        // Vertical N-S bridge / coastal pier with horizontal timber planks and Left/Right rails
        if (isBottomEdge) {
          ctx.fillStyle = 'rgba(8, 47, 73, 0.45)';
          ctx.fillRect(px + 2, py + s - 2, s - 4, 8);
        }
        ctx.fillStyle = '#5C3A21';
        ctx.fillRect(px + (isLeftEdge ? 2 : 0), py, s - (isLeftEdge ? 2 : 0) - (isRightEdge ? 2 : 0), s);
        for (let i = 0; i < 4; i++) {
          const plankY = py + i * 12 + 1;
          const plankX = px + (isLeftEdge ? 4 : 0);
          const plankW = s - (isLeftEdge ? 4 : 0) - (isRightEdge ? 4 : 0);
          const pg = ctx.createLinearGradient(plankX, plankY, plankX + plankW, plankY + 10);
          pg.addColorStop(0, i % 2 === 0 ? '#D97706' : '#C26709');
          pg.addColorStop(1, '#92400E');
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.roundRect(plankX, plankY, plankW, 10, 1.5);
          ctx.fill();
          ctx.fillStyle = '#451A03';
          ctx.beginPath();
          ctx.arc(plankX + 4, plankY + 3, 1, 0, Math.PI * 2);
          ctx.arc(plankX + plankW - 4, plankY + 7, 1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#451A03';
        if (isLeftEdge) {
          ctx.beginPath();
          ctx.roundRect(px + 1, py, 4.5, s, 1.5);
          ctx.fill();
        }
        if (isRightEdge) {
          ctx.beginPath();
          ctx.roundRect(px + s - 5.5, py, 4.5, s, 1.5);
          ctx.fill();
        }
        if (state.scene === 'AREA_3A' && isBottomEdge && (isLeftEdge || isRightEdge)) {
          const postX = isLeftEdge ? px + 4 : px + s - 4;
          ctx.fillStyle = '#78350F';
          ctx.beginPath();
          ctx.arc(postX, py + s - 2, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#D97706';
          ctx.beginPath();
          ctx.arc(postX, py + s - 3, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        continue;
      }

      if (isBottomEdge) {
        ctx.fillStyle = 'rgba(8, 47, 73, 0.38)';
        ctx.fillRect(px, py + s - 2, s, 7);
      }

      ctx.fillStyle = '#5C3A21';
      ctx.fillRect(px, py + (isTopEdge ? 2 : 0), s, s - (isTopEdge ? 2 : 0) - (isBottomEdge ? 2 : 0));

      for (let i = 0; i < 4; i++) {
        const plankX = px + i * 12 + 1;
        const plankY = py + (isTopEdge ? 4 : 0);
        const plankH = s - (isTopEdge ? 4 : 0) - (isBottomEdge ? 4 : 0);
        const pg = ctx.createLinearGradient(plankX, plankY, plankX + 10, plankY + plankH);
        pg.addColorStop(0, i % 2 === 0 ? '#D97706' : '#C26709');
        pg.addColorStop(1, '#92400E');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.roundRect(plankX, plankY, 10, plankH, 1.5);
        ctx.fill();
        ctx.fillStyle = '#451A03';
        ctx.beginPath();
        ctx.arc(plankX + 2.5, plankY + 4, 1, 0, Math.PI * 2);
        ctx.arc(plankX + 7.5, plankY + plankH - 4, 1, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#451A03';
      if (isTopEdge) {
        ctx.beginPath();
        ctx.roundRect(px, py + 1, s, 4.5, 1.5);
        ctx.fill();
      }
      if (isBottomEdge) {
        ctx.beginPath();
        ctx.roundRect(px, py + s - 5.5, s, 4.5, 1.5);
        ctx.fill();
      }
    }
  }

  // 3. Hovered / Target Tile Highlight
  if (state.hoveredTile && state.scene !== 'HOUSE') {
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(
      state.hoveredTile.tx * TILE_SIZE + 2,
      state.hoveredTile.ty * TILE_SIZE + 2,
      TILE_SIZE - 4,
      TILE_SIZE - 4,
      5
    );
    ctx.stroke();
  }

  // 3b. Click-to-move destination marker
  if (state.moveTarget) {
    const mx = state.moveTarget.x * TILE_SIZE;
    const my = state.moveTarget.y * TILE_SIZE;
    const pulse = 1 + Math.sin(state.elapsedTime * 8) * 0.14;
    ctx.save();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(mx, my, 12 * pulse, 7 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
    ctx.fill();
    ctx.restore();
  }

  // 4. Unified Painter's-Order Depth Sorting
  const visLeft = camX - viewW / 2 - TILE_SIZE * 4;
  const visRight = camX + viewW / 2 + TILE_SIZE * 4;
  const visTop = camY - viewH / 2 - TILE_SIZE * 4;
  const visBottom = camY + viewH / 2 + TILE_SIZE * 6;
  const sceneObjs = state.worldObjects.filter((o) => {
    if (o.scene !== state.scene) return false;
    const ox = (o.tx + 0.5) * TILE_SIZE;
    const oy = (o.ty + 0.5) * TILE_SIZE;
    return ox >= visLeft && ox <= visRight && oy >= visTop && oy <= visBottom;
  });
  const playerScreenX = state.playerX * TILE_SIZE;
  const playerScreenY = state.playerY * TILE_SIZE;

  const depthQueue: Array<{ sortY: number; order: number; draw: () => void }> = [];

  for (const o of sceneObjs) {
    const baseOffset =
      o.kind === 'TREE' || o.kind === 'FRUIT_TREE'
        ? 0.90
        : o.kind === 'ROCK'
        ? 0.78
        : 0.66;
    depthQueue.push({
      sortY: (o.ty + baseOffset) * TILE_SIZE,
      order: o.tx,
      draw: () => drawLushTreeOrObject(ctx, o, state.elapsedTime),
    });
  }

  if (state.scene === 'AREA_3A_WEST') {
    for (const plot of AREA_3A_WEST_DECORATIVE_PLOTS) {
      if (plot.tx < startTx - 1 || plot.tx > endTx + 1 || plot.ty < startTy - 1 || plot.ty > endTy + 1) continue;
      depthQueue.push({
        sortY: (plot.ty + 0.62) * TILE_SIZE,
        order: plot.tx,
        draw: () =>
          drawCropFoliage(ctx, plot, plot.tx * TILE_SIZE, plot.ty * TILE_SIZE, state.elapsedTime),
      });
    }
  }

  if (state.scene === 'FOREST') {
    for (const plot of pakWandiPlots) {
      if (plot.tx < startTx - 1 || plot.tx > endTx + 1 || plot.ty < startTy - 1 || plot.ty > endTy + 1) continue;
      depthQueue.push({
        sortY: (plot.ty + 0.62) * TILE_SIZE,
        order: plot.tx,
        draw: () =>
          drawCropFoliage(ctx, plot, plot.tx * TILE_SIZE, plot.ty * TILE_SIZE, state.elapsedTime),
      });
    }
  }

  if (state.scene === 'FARM') {
    for (const plot of pakWahyuArea0Plots) {
      if (!plot.tilled || !plot.cropId) continue;
      if (plot.tx < startTx - 1 || plot.tx > endTx + 1 || plot.ty < startTy - 1 || plot.ty > endTy + 1) continue;
      depthQueue.push({
        sortY: (plot.ty + 0.62) * TILE_SIZE,
        order: plot.tx,
        draw: () =>
          drawCropFoliage(ctx, plot, plot.tx * TILE_SIZE, plot.ty * TILE_SIZE, state.elapsedTime),
      });
    }
  }

  if (state.scene === 'FARM' || state.scene === 'ORCHARD') {
    for (const plot of Object.values(state.plots)) {
      if (plot.scene !== state.scene || !plot.tilled || !plot.cropId) continue;
      if (plot.tx < startTx - 1 || plot.tx > endTx + 1 || plot.ty < startTy - 1 || plot.ty > endTy + 1) continue;
      depthQueue.push({
        sortY: (plot.ty + 0.62) * TILE_SIZE,
        order: plot.tx,
        draw: () =>
          drawCropFoliage(ctx, plot, plot.tx * TILE_SIZE, plot.ty * TILE_SIZE, state.elapsedTime),
      });
    }
  }

  if (state.scene === 'FARM') {
    depthQueue.push({
      sortY: 5 * TILE_SIZE - 4,
      order: 10,
      draw: () => drawWellStructure(ctx, 10 * TILE_SIZE, 3 * TILE_SIZE),
    });
  }

  if (state.scene === 'AREA_1A') {
    const rk = RUMAH_KOSONG_01_LAYOUT.building;
    const rkCenterX = ((rk.tx1 + rk.tx2 + 1) * 0.5) * TILE_SIZE;
    const rkCenterY = ((rk.ty1 + rk.ty2 + 1) * 0.5) * TILE_SIZE;
    if (
      rkCenterX >= visLeft - TILE_SIZE * 8 &&
      rkCenterX <= visRight + TILE_SIZE * 8 &&
      rkCenterY >= visTop - TILE_SIZE * 7 &&
      rkCenterY <= visBottom + TILE_SIZE * 7
    ) {
      depthQueue.push({
        sortY: (rk.ty2 + 0.94) * TILE_SIZE,
        order: rk.tx1,
        draw: () => drawRumahKosong01Exterior(ctx, state),
      });
    }
    depthQueue.push({
      sortY: 8.85 * TILE_SIZE,
      order: 28,
      draw: () => drawBalaiDesaExterior(ctx, state),
    });
    const tokoCenterX = 40.3 * TILE_SIZE;
    const tokoCenterY = 8.4 * TILE_SIZE;
    if (
      tokoCenterX >= visLeft - TILE_SIZE * 7 &&
      tokoCenterX <= visRight + TILE_SIZE * 7 &&
      tokoCenterY >= visTop - TILE_SIZE * 5 &&
      tokoCenterY <= visBottom + TILE_SIZE * 5
    ) {
      depthQueue.push({
        sortY: 10.85 * TILE_SIZE,
        order: 40,
        draw: () => drawSwalayanDesaExterior(ctx, state),
      });
    }
    const arcadeCenterX = 41.35 * TILE_SIZE;
    const arcadeCenterY = 20.8 * TILE_SIZE;
    if (
      arcadeCenterX >= visLeft - TILE_SIZE * 10 &&
      arcadeCenterX <= visRight + TILE_SIZE * 10 &&
      arcadeCenterY >= visTop - TILE_SIZE * 7 &&
      arcadeCenterY <= visBottom + TILE_SIZE * 7
    ) {
      depthQueue.push({
        sortY: 21.35 * TILE_SIZE,
        order: 41,
        draw: () => drawArcadeBuildingExterior(ctx, state),
      });
      for (const grass of AVG_ORNAMENTAL_BUILDING_GRASSES) {
        const gx = grass.tx * TILE_SIZE;
        const gy = grass.ty * TILE_SIZE;
        if (gx >= visLeft && gx <= visRight && gy >= visTop && gy <= visBottom) {
          depthQueue.push({
            sortY: gy,
            order: grass.tx,
            draw: () =>
              drawOrnamentalBuildingGrass(
                ctx,
                gx,
                gy,
                grass.scale,
                grass.variant,
                state.elapsedTime
              ),
          });
        }
      }
      for (const tree of AVG_SHORT_ORNAMENTAL_TREES) {
        const txPx = tree.tx * TILE_SIZE;
        const tyPx = tree.ty * TILE_SIZE;
        if (txPx >= visLeft && txPx <= visRight && tyPx >= visTop && tyPx <= visBottom) {
          depthQueue.push({
            sortY: tyPx,
            order: tree.tx,
            draw: () =>
              drawShortOrnamentalTree(
                ctx,
                txPx,
                tyPx,
                tree.scale,
                tree.variant,
                state.elapsedTime
              ),
          });
        }
      }
    }
    const pt3CenterX = 8.0 * TILE_SIZE;
    const pt3CenterY = 27.5 * TILE_SIZE;
    if (
      pt3CenterX >= visLeft - TILE_SIZE * 9 &&
      pt3CenterX <= visRight + TILE_SIZE * 9 &&
      pt3CenterY >= visTop - TILE_SIZE * 7 &&
      pt3CenterY <= visBottom + TILE_SIZE * 7
    ) {
      depthQueue.push({
        sortY: 29.88 * TILE_SIZE,
        order: 8,
        draw: () => drawPt3BuildingExterior(ctx, state),
      });
    }
    const vendingCenterX = ((VENDING_MACHINE_FOOTPRINT.tx1 + VENDING_MACHINE_FOOTPRINT.tx2 + 1) * 0.5) * TILE_SIZE;
    const vendingCenterY = ((VENDING_MACHINE_FOOTPRINT.ty1 + VENDING_MACHINE_FOOTPRINT.ty2 + 1) * 0.5) * TILE_SIZE;
    if (
      vendingCenterX >= visLeft - TILE_SIZE * 2 &&
      vendingCenterX <= visRight + TILE_SIZE * 2 &&
      vendingCenterY >= visTop - TILE_SIZE * 2 &&
      vendingCenterY <= visBottom + TILE_SIZE * 2
    ) {
      depthQueue.push({
        sortY: (VENDING_MACHINE_FOOTPRINT.ty2 + 0.94) * TILE_SIZE,
        order: VENDING_MACHINE_FOOTPRINT.tx1,
        draw: () => drawVendingMachineExterior(ctx, state),
      });
    }
  }

  const kbtStation = getKbtStationForScene(state.scene);
  if (kbtStation) {
    const kbtCenterX = ((kbtStation.tx1 + kbtStation.tx2 + 1) * 0.5) * TILE_SIZE;
    const kbtCenterY = ((kbtStation.ty1 + kbtStation.ty2 + 1) * 0.5) * TILE_SIZE;
    if (
      kbtCenterX >= visLeft - TILE_SIZE * 2 &&
      kbtCenterX <= visRight + TILE_SIZE * 2 &&
      kbtCenterY >= visTop - TILE_SIZE * 2 &&
      kbtCenterY <= visBottom + TILE_SIZE * 2
    ) {
      depthQueue.push({
        sortY: (kbtStation.ty2 + 0.94) * TILE_SIZE,
        order: kbtStation.tx1,
        draw: () => drawKbtStationExterior(ctx, kbtStation, state),
      });
    }
  }

  if (state.scene === 'LAB') {
    for (let ty = startTy; ty <= endTy; ty++) {
      if (ty <= 9) continue;
      for (let tx = startTx; tx <= endTx; tx++) {
        if (map.tiles[ty][tx] !== 'IRON_FENCE') continue;
        const hasLeft = tx > 0 && map.tiles[ty][tx - 1] === 'IRON_FENCE';
        const hasRight = tx < map.width - 1 && map.tiles[ty][tx + 1] === 'IRON_FENCE';
        const hasUp = ty > 0 && map.tiles[ty - 1][tx] === 'IRON_FENCE';
        const hasDown = ty < map.height - 1 && map.tiles[ty + 1][tx] === 'IRON_FENCE';
        depthQueue.push({
          sortY: (ty + 0.74) * TILE_SIZE,
          order: tx,
          draw: () =>
            drawIronFenceBars(
              ctx,
              tx,
              ty,
              tx * TILE_SIZE,
              ty * TILE_SIZE,
              hasLeft,
              hasRight,
              hasUp,
              hasDown,
              state
            ),
        });
      }
    }
  }

  if (state.scene === 'AREA_3A_WEST') {
    const b = TERNAK_SENO_LAYOUT.building;
    const bCenterX = ((b.tx1 + b.tx2 + 1) * 0.5) * TILE_SIZE;
    const bCenterY = ((b.ty1 + b.ty2 + 1) * 0.5) * TILE_SIZE;
    if (
      bCenterX >= visLeft - TILE_SIZE * 5 &&
      bCenterX <= visRight + TILE_SIZE * 5 &&
      bCenterY >= visTop - TILE_SIZE * 5 &&
      bCenterY <= visBottom + TILE_SIZE * 5
    ) {
      depthQueue.push({
        sortY: (b.ty2 + 0.94) * TILE_SIZE,
        order: b.tx1,
        draw: () => drawTernakSenoBuildingExterior(ctx, state),
      });
    }

    const senoX = state.pakSeno?.x ?? TERNAK_SENO_LAYOUT.senoPos.x;
    const senoY = state.pakSeno?.y ?? TERNAK_SENO_LAYOUT.senoPos.y;
    depthQueue.push({
      sortY: senoY * TILE_SIZE + 3,
      order: Math.round(senoX * 10),
      draw: () => drawPakSenoNpc(ctx, state),
    });

    const k = TERNAK_SENO_LAYOUT.kandang;
    if (
      (k.tx2 + 1) * TILE_SIZE >= visLeft &&
      k.tx1 * TILE_SIZE <= visRight &&
      (k.ty2 + 1) * TILE_SIZE >= visTop &&
      k.ty1 * TILE_SIZE <= visBottom
    ) {
      for (let ty = k.ty1; ty <= k.ty2; ty++) {
        depthQueue.push({
          sortY: (ty + 0.65) * TILE_SIZE,
          order: k.tx1,
          draw: () => drawTernakSenoFenceRow(ctx, ty),
        });
      }
      if (state.senoAnimals) {
        for (const animal of state.senoAnimals) {
          depthQueue.push({
            sortY: animal.y * TILE_SIZE + 2,
            order: Math.round(animal.x * 10),
            draw: () => drawLivestockAnimal(ctx, animal, state.elapsedTime),
          });
        }
      }
    }

    const pj = POS_JAGA_LAYOUT.building;
    const pjCenterX = ((pj.tx1 + pj.tx2 + 1) * 0.5) * TILE_SIZE;
    const pjCenterY = ((pj.ty1 + pj.ty2 + 1) * 0.5) * TILE_SIZE;
    if (
      pjCenterX >= visLeft - TILE_SIZE * 5 &&
      pjCenterX <= visRight + TILE_SIZE * 5 &&
      pjCenterY >= visTop - TILE_SIZE * 5 &&
      pjCenterY <= visBottom + TILE_SIZE * 5
    ) {
      depthQueue.push({
        sortY: (pj.ty2 + 0.94) * TILE_SIZE,
        order: pj.tx1,
        draw: () => drawPosJagaExterior(ctx, state),
      });
    }
  }

  if (state.scene === 'AREA_3A') {
    const tb = TAMBAK_MINA_JAYA_LAYOUT.building;
    const tbCenterX = ((tb.tx1 + tb.tx2 + 1) * 0.5) * TILE_SIZE;
    const tbCenterY = ((tb.ty1 + tb.ty2 + 1) * 0.5) * TILE_SIZE;
    if (
      tbCenterX >= visLeft - TILE_SIZE * 5 &&
      tbCenterX <= visRight + TILE_SIZE * 5 &&
      tbCenterY >= visTop - TILE_SIZE * 5 &&
      tbCenterY <= visBottom + TILE_SIZE * 5
    ) {
      depthQueue.push({
        sortY: (tb.ty2 + 0.94) * TILE_SIZE,
        order: tb.tx1,
        draw: () => drawTambakMinaJayaExterior(ctx, state),
      });
    }
  }

  if (state.scene === 'AREA_1D') {
    const rj = RUMAH_JONI_LAYOUT.building;
    const rjCenterX = ((rj.tx1 + rj.tx2 + 1) * 0.5) * TILE_SIZE;
    const rjCenterY = ((rj.ty1 + rj.ty2 + 1) * 0.5) * TILE_SIZE;
    if (
      rjCenterX >= visLeft - TILE_SIZE * 6 &&
      rjCenterX <= visRight + TILE_SIZE * 6 &&
      rjCenterY >= visTop - TILE_SIZE * 6 &&
      rjCenterY <= visBottom + TILE_SIZE * 6
    ) {
      depthQueue.push({
        sortY: (rj.ty2 + 0.94) * TILE_SIZE,
        order: rj.tx1,
        draw: () => drawRumahJoniExterior(ctx, state),
      });
    }
  }

  if (state.scene === 'FOREST') {
    const pw = RUMAH_PAK_WANDI_LAYOUT.building;
    const pwCenterX = ((pw.tx1 + pw.tx2 + 1) * 0.5) * TILE_SIZE;
    const pwCenterY = ((pw.ty1 + pw.ty2 + 1) * 0.5) * TILE_SIZE;
    if (
      pwCenterX >= visLeft - TILE_SIZE * 7 &&
      pwCenterX <= visRight + TILE_SIZE * 7 &&
      pwCenterY >= visTop - TILE_SIZE * 7 &&
      pwCenterY <= visBottom + TILE_SIZE * 7
    ) {
      depthQueue.push({
        sortY: (pw.ty2 + 0.94) * TILE_SIZE,
        order: pw.tx1,
        draw: () => drawRumahPakWandiExterior(ctx, state),
      });
    }
  }

  if (state.scene === 'PEAK') {
    const rt = RUMAH_BLOK_TIMUR_LAYOUT.building;
    const rtCenterX = ((rt.tx1 + rt.tx2 + 1) * 0.5) * TILE_SIZE;
    const rtCenterY = ((rt.ty1 + rt.ty2 + 1) * 0.5) * TILE_SIZE;
    if (
      rtCenterX >= visLeft - TILE_SIZE * 8 &&
      rtCenterX <= visRight + TILE_SIZE * 8 &&
      rtCenterY >= visTop - TILE_SIZE * 7 &&
      rtCenterY <= visBottom + TILE_SIZE * 7
    ) {
      depthQueue.push({
        sortY: (rt.ty2 + 0.94) * TILE_SIZE,
        order: rt.tx1,
        draw: () => drawRumahBlokTimurExterior(ctx, state),
      });
    }
  }

  if (state.scene === 'CLIFF') {
    const rm = RUMAH_BLOK_BARAT_LAYOUT.building;
    const rmCenterX = ((rm.tx1 + rm.tx2 + 1) * 0.5) * TILE_SIZE;
    const rmCenterY = ((rm.ty1 + rm.ty2 + 1) * 0.5) * TILE_SIZE;
    if (
      rmCenterX >= visLeft - TILE_SIZE * 8 &&
      rmCenterX <= visRight + TILE_SIZE * 8 &&
      rmCenterY >= visTop - TILE_SIZE * 7 &&
      rmCenterY <= visBottom + TILE_SIZE * 7
    ) {
      depthQueue.push({
        sortY: (rm.ty2 + 0.94) * TILE_SIZE,
        order: rm.tx1,
        draw: () => drawRumahBlokBaratExterior(ctx, state),
      });
    }

    for (const tree of RUMAH_BLOK_BARAT_LAYOUT.shadeTrees) {
      const txPx = (tree.tx + 0.5) * TILE_SIZE;
      const tyPx = (tree.ty + 0.90) * TILE_SIZE;
      if (txPx >= visLeft - TILE_SIZE * 2 && txPx <= visRight + TILE_SIZE * 2 && tyPx >= visTop - TILE_SIZE * 3 && tyPx <= visBottom + TILE_SIZE * 3) {
        depthQueue.push({
          sortY: tyPx,
          order: tree.tx,
          draw: () => drawGardenShadeTree(ctx, txPx, tyPx, tree.scale, state.elapsedTime),
        });
      }
    }

    for (const ot of RUMAH_BLOK_BARAT_LAYOUT.ornamentalTrees) {
      const txPx = ot.tx * TILE_SIZE;
      const tyPx = ot.ty * TILE_SIZE;
      if (txPx >= visLeft && txPx <= visRight && tyPx >= visTop && tyPx <= visBottom) {
        depthQueue.push({
          sortY: tyPx,
          order: ot.tx,
          draw: () => drawShortOrnamentalTree(ctx, txPx, tyPx, ot.scale, ot.variant, state.elapsedTime),
        });
      }
    }

    for (const fl of RUMAH_BLOK_BARAT_LAYOUT.flowerClusters) {
      const fx = fl.tx * TILE_SIZE;
      const fy = fl.ty * TILE_SIZE;
      if (fx >= visLeft && fx <= visRight && fy >= visTop && fy <= visBottom) {
        depthQueue.push({
          sortY: fy,
          order: fl.tx,
          draw: () => drawOrnamentalFlowerCluster(ctx, fx, fy, fl.scale, fl.variant, state.elapsedTime),
        });
      }
    }

    for (const gr of RUMAH_BLOK_BARAT_LAYOUT.ornamentalGrasses) {
      const gx = gr.tx * TILE_SIZE;
      const gy = gr.ty * TILE_SIZE;
      if (gx >= visLeft && gx <= visRight && gy >= visTop && gy <= visBottom) {
        depthQueue.push({
          sortY: gy,
          order: gr.tx,
          draw: () => drawOrnamentalBuildingGrass(ctx, gx, gy, gr.scale, gr.variant, state.elapsedTime),
        });
      }
    }
  }

  if (state.scene === 'HOUSE') {
    depthQueue.push({
      sortY: playerScreenY - 0.1,
      order: -1,
      draw: () => drawHouseDepthFurniture(ctx, state, 'BEHIND_PLAYER'),
    });
    depthQueue.push({
      sortY: playerScreenY + 3.2,
      order: 9999,
      draw: () => drawHouseDepthFurniture(ctx, state, 'IN_FRONT_OF_PLAYER'),
    });
  }

  const robot = state.robot;
  if (robot) {
    depthQueue.push({
      sortY: robot.y * TILE_SIZE + 5,
      order: Math.round(robot.x * 10),
      draw: () => drawBrownRobot(ctx, robot),
    });
  }

  const vidia = state.vidia;
  if (vidia) {
    depthQueue.push({
      sortY: vidia.y * TILE_SIZE + 3,
      order: Math.round(vidia.x * 10),
      draw: () => drawVidiaCharacter(ctx, vidia),
    });
  }

  const nidya = state.nidya;
  if (nidya) {
    depthQueue.push({
      sortY: nidya.y * TILE_SIZE + 3,
      order: Math.round(nidya.x * 10),
      draw: () => drawNidyaCharacter(ctx, nidya),
    });
  }

  const robotApi = state.robotApi;
  if (robotApi) {
    depthQueue.push({
      sortY: robotApi.y * TILE_SIZE + 4,
      order: Math.round(robotApi.x * 10),
      draw: () => drawRobotApiBodyguard(ctx, robotApi),
    });
  }

  const wahyu = state.wahyu;
  if (wahyu) {
    depthQueue.push({
      sortY: wahyu.y * TILE_SIZE + 3,
      order: Math.round(wahyu.x * 10),
      draw: () => drawWahyuCharacter(ctx, wahyu),
    });
  }

  const bangDwi = state.bangDwi;
  if (bangDwi) {
    depthQueue.push({
      sortY: bangDwi.y * TILE_SIZE + 3,
      order: Math.round(bangDwi.x * 10),
      draw: () => drawBangDwiCharacter(ctx, bangDwi),
    });
  }

  const tetehTina = state.tetehTina;
  if (tetehTina) {
    depthQueue.push({
      sortY: tetehTina.y * TILE_SIZE + 3,
      order: Math.round(tetehTina.x * 10),
      draw: () => drawTetehTinaCharacter(ctx, tetehTina),
    });
  }

  const pakHarto = state.pakHarto;
  if (pakHarto) {
    depthQueue.push({
      sortY: pakHarto.y * TILE_SIZE + 3,
      order: Math.round(pakHarto.x * 10),
      draw: () => drawPakHartoCharacter(ctx, pakHarto),
    });
  }

  const buRini = state.buRini;
  if (buRini) {
    depthQueue.push({
      sortY: buRini.y * TILE_SIZE + 3,
      order: Math.round(buRini.x * 10),
      draw: () => drawBuRiniCharacter(ctx, buRini),
    });
  }

  const buNurwati = state.buNurwati;
  if (buNurwati) {
    depthQueue.push({
      sortY: buNurwati.y * TILE_SIZE + 3,
      order: Math.round(buNurwati.x * 10),
      draw: () => drawBuNurwatiCharacter(ctx, buNurwati),
    });
  }

  const joni = state.joni;
  if (joni) {
    depthQueue.push({
      sortY: joni.y * TILE_SIZE + 3,
      order: Math.round(joni.x * 10),
      draw: () => drawJoniCharacter(ctx, joni),
    });
  }

  const pakWandi = state.pakWandi;
  if (pakWandi) {
    depthQueue.push({
      sortY: pakWandi.y * TILE_SIZE + 3,
      order: Math.round(pakWandi.x * 10),
      draw: () => drawPakWandiCharacter(ctx, pakWandi),
    });
  }

  const maharani = state.maharani;
  if (maharani) {
    depthQueue.push({
      sortY: maharani.y * TILE_SIZE + 3,
      order: Math.round(maharani.x * 10),
      draw: () => drawMaharaniCharacter(ctx, maharani),
    });
  }

  const riana = state.riana;
  if (riana) {
    depthQueue.push({
      sortY: riana.y * TILE_SIZE + 3,
      order: Math.round(riana.x * 10),
      draw: () => drawRianaCharacter(ctx, riana),
    });
  }

  if (state.scene === 'ARCADE_ARENA') {
    depthQueue.push({
      sortY: ARCADE_ARENA_BOUNDS.ringMinY * TILE_SIZE,
      order: 0,
      draw: () => drawArcadeArenaRingRopes(ctx, state.elapsedTime, 'BACK'),
    });
    depthQueue.push({
      sortY: ARCADE_ARENA_BOUNDS.ringMaxY * TILE_SIZE + 12,
      order: 9999,
      draw: () => drawArcadeArenaRingRopes(ctx, state.elapsedTime, 'FRONT'),
    });

    if (state.arcadeArena) {
      const { snapshot, localUid } = state.arcadeArena;
      for (const fighter of snapshot.fighters) {
        depthQueue.push({
          sortY: fighter.y * TILE_SIZE + 3,
          order: Math.round(fighter.x * 10),
          draw: () =>
            drawArenaFighterEntity(
              ctx,
              fighter,
              fighter.uid === localUid,
              state.elapsedTime
            ),
        });
      }
      for (const partner of snapshot.partners) {
        depthQueue.push({
          sortY: partner.y * TILE_SIZE + 4,
          order: Math.round(partner.x * 10),
          draw: () => drawArenaPartnerEntity(ctx, partner, state.elapsedTime),
        });
      }
    }
  } else {
    depthQueue.push({
      sortY: playerScreenY + 3,
      order: Math.round(state.playerX * 10),
      draw: () =>
        drawFarmerCharacter(ctx, {
          x: playerScreenX,
          y: playerScreenY,
          facingDir: state.facingDir,
          walkCycle: state.walkCycle,
          isMoving: state.isMoving,
          actionKind: state.actionKind,
          actionProgress: state.actionProgress,
          isBathing: state.isBathing,
          isWading: state.isWading,
          selectedItemId: state.selectedItemId,
          elapsedTime: state.elapsedTime,
        }),
    });
  }

  depthQueue.sort((a, b) => a.sortY - b.sortY || a.order - b.order);
  for (const item of depthQueue) {
    item.draw();
  }

  // 4b. Combat Energy Projectiles & Arcade Arena Combat Effects
  if (state.scene === 'ARCADE_ARENA' && state.arcadeArena) {
    drawArcadeArenaEffects(ctx, state.arcadeArena.snapshot, state.elapsedTime);
  }
  if (state.projectiles) {
    for (const proj of state.projectiles) {
      drawCombatProjectile(ctx, proj);
    }
  }

  // 5. Physics-Styled Natural Particles
  for (const p of state.particles) {
    const alpha = p.maxLife > 0 ? Math.max(0, Math.min(1, p.life / p.maxLife)) : 0;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'TEXT' && p.text) {
      ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0F172A';
      ctx.fillText(p.text, p.x + 1, p.y + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    } else if (p.kind === 'FIREFLY') {
      const pulse = 0.75 + Math.sin(state.elapsedTime * 7 + p.x) * 0.25;
      ctx.globalAlpha = alpha * pulse;
      drawRadialGlowStamp(
        ctx,
        p.x,
        p.y,
        p.size * 3.4,
        '#FFFFFF',
        p.color,
        'rgba(190, 242, 100, 0)',
        0.35
      );
    } else if (p.kind === 'WATER') {
      ctx.translate(p.x, p.y);
      const ang = Math.atan2(p.vy, p.vx);
      ctx.rotate(ang);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.45, p.size * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.beginPath();
      ctx.arc(p.size * 0.35, -p.size * 0.15, p.size * 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'LEAF') {
      ctx.translate(p.x, p.y);
      ctx.rotate(state.elapsedTime * 3.5 + p.x * 0.05);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(-p.size * 1.4, 0);
      ctx.quadraticCurveTo(0, -p.size * 0.95, p.size * 1.4, 0);
      ctx.quadraticCurveTo(0, p.size * 0.95, -p.size * 1.4, 0);
      ctx.fill();
    } else if (p.kind === 'SEED') {
      ctx.translate(p.x, p.y);
      const ang = Math.atan2(p.vy, p.vx) + Math.PI * 0.5;
      ctx.rotate(ang);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 0.78, p.size * 1.25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(-p.size * 0.18, -p.size * 0.35, p.size * 0.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'SPARKLE') {
      ctx.translate(p.x, p.y);
      ctx.rotate(state.elapsedTime * 4 + p.x * 0.1);
      ctx.fillStyle = p.color;
      const r = p.size * 1.65;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.quadraticCurveTo(0, 0, 0, r);
      ctx.quadraticCurveTo(0, 0, -r, 0);
      ctx.quadraticCurveTo(0, 0, 0, -r);
      ctx.fill();
    } else if (p.kind === 'SMOKE') {
      // Soft expanding translucent cigarette smoke puff with gentle curl drift
      const lifeProg = 1 - alpha;
      const puffAlpha = Math.sin(Math.min(1, lifeProg * 1.15) * Math.PI * 0.85) * 0.65;
      const swayX = Math.sin(state.elapsedTime * 3.4 + p.y * 0.14) * (1.8 + lifeProg * 3.5);
      const r = p.size * (0.72 + lifeProg * 1.45);
      ctx.globalAlpha = Math.max(0, puffAlpha);
      drawRadialGlowStamp(
        ctx,
        p.x + swayX,
        p.y,
        r,
        p.color,
        'rgba(226, 232, 240, 0.36)',
        'rgba(226, 232, 240, 0)',
        0.55
      );
    } else if (p.kind === 'STEAM') {
      // Delicate narrow rising warm coffee steam wisp
      const lifeProg = 1 - alpha;
      const steamAlpha = Math.sin(Math.min(1, lifeProg * 1.15) * Math.PI * 0.85) * 0.56;
      const swayX = Math.sin(state.elapsedTime * 4.5 + p.y * 0.2) * (1.2 + lifeProg * 2.4);
      const r = p.size * (0.65 + lifeProg * 0.9);
      ctx.globalAlpha = Math.max(0, steamAlpha);
      const stStamp = getRadialGlowStamp(p.color, null, 'rgba(255, 251, 235, 0)');
      if (stStamp) {
        const rx = r * 0.85;
        const ry = r * 1.25;
        ctx.drawImage(stStamp, p.x + swayX - rx, p.y - ry, rx * 2, ry * 2);
      }
    } else {
      // DUST: soft expanding radial puff
      const r = p.size * (1.5 - alpha * 0.5);
      drawRadialGlowStamp(ctx, p.x, p.y, r, p.color, null, 'rgba(0, 0, 0, 0)');
    }
    ctx.restore();
  }

  // 6. Outdoor Weather & Day/Night Lighting
  if (state.scene !== 'HOUSE') {
    const { overlay, nightAlpha } = getSkyColorForTime(state.timeMinutes, state.weather);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, worldW, worldH);
    ctx.clip();

    if (state.weather === 'GERIMIS' || state.weather === 'HUJAN_DERAS') {
      const isHeavy = state.weather === 'HUJAN_DERAS';
      const cellSize = 160;
      const dropsPerCell = isHeavy ? 11 : 4;
      const rainMinX = Math.max(0, Math.floor((camX - viewW / 2 - 40) / cellSize));
      const rainMaxX = Math.min(Math.ceil(worldW / cellSize), Math.ceil((camX + viewW / 2 + 40) / cellSize));
      const rainMinY = Math.max(0, Math.floor((camY - viewH / 2 - 40) / cellSize));
      const rainMaxY = Math.min(Math.ceil(worldH / cellSize), Math.ceil((camY + viewH / 2 + 40) / cellSize));

      const windVx = isHeavy ? -190 : -110;
      const fallVy = isHeavy ? 760 : 540;
      const streakDx = isHeavy ? -6.5 : -4.2;
      const streakDy = isHeavy ? 22 : 14;

      ctx.strokeStyle = isHeavy ? 'rgba(186, 230, 253, 0.56)' : 'rgba(224, 242, 254, 0.42)';
      ctx.lineWidth = (isHeavy ? 1.55 : 1.1) / Math.pow(zoom, 0.35);
      ctx.lineCap = 'round';
      ctx.beginPath();

      for (let cy = rainMinY; cy <= rainMaxY; cy++) {
        for (let cx = rainMinX; cx <= rainMaxX; cx++) {
          for (let i = 0; i < dropsPerCell; i++) {
            const h = Math.abs((cx * 73856093) ^ (cy * 19349663) ^ (i * 83492791));
            const ox = (((h % cellSize) + state.elapsedTime * windVx) % cellSize + cellSize) % cellSize;
            const oy = ((((h >> 8) % cellSize) + state.elapsedTime * fallVy) % cellSize + cellSize) % cellSize;
            const rx = cx * cellSize + ox;
            const ry = cy * cellSize + oy;
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx + streakDx, ry + streakDy);
          }
        }
      }
      ctx.stroke();

      const splashCount = isHeavy ? 2 : 1;
      ctx.lineWidth = 1.1 / Math.pow(zoom, 0.35);
      for (let cy = rainMinY; cy <= rainMaxY; cy++) {
        for (let cx = rainMinX; cx <= rainMaxX; cx++) {
          for (let i = 0; i < splashCount; i++) {
            const h = Math.abs((cx * 49979687) ^ (cy * 67867967) ^ (i * 15485863));
            const phase = (state.elapsedTime * (isHeavy ? 2.4 : 1.6) + (h % 100) / 100) % 1;
            const sx = cx * cellSize + (h % cellSize);
            const sy = cy * cellSize + ((h >> 7) % cellSize);
            const r = 2 + phase * (isHeavy ? 6.5 : 4.5);
            ctx.strokeStyle = `rgba(224, 242, 254, ${(1 - phase) * (isHeavy ? 0.36 : 0.24)})`;
            ctx.beginPath();
            ctx.ellipse(sx, sy, r, r * 0.45, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
    }

    const vLeft = Math.max(0, camX - viewW / 2 - 2);
    const vTop = Math.max(0, camY - viewH / 2 - 2);
    const vWidth = Math.max(0, Math.min(worldW, camX + viewW / 2 + 2) - vLeft);
    const vHeight = Math.max(0, Math.min(worldH, camY + viewH / 2 + 2) - vTop);

    ctx.fillStyle = SEASONS[state.season].tintHex;
    ctx.fillRect(vLeft, vTop, vWidth, vHeight);

    if (overlay !== 'rgba(0,0,0,0)') {
      ctx.fillStyle = overlay;
      ctx.fillRect(vLeft, vTop, vWidth, vHeight);
    }

    if (nightAlpha > 0.01) {
      const effectiveNightAlpha = state.scene === 'AREA_1A' ? nightAlpha * 0.22 : nightAlpha;
      ctx.fillStyle = `rgba(9, 17, 34, ${effectiveNightAlpha})`;
      ctx.fillRect(vLeft, vTop, vWidth, vHeight);

      if (state.scene === 'AREA_1A') {
        const area1ALamps = [
          { x: 27.5 * TILE_SIZE, y: 17.5 * TILE_SIZE, r: 340 }, // Alun-Alun center plaza
          { x: 27.5 * TILE_SIZE, y: 13.0 * TILE_SIZE, r: 240 }, // Alun-Alun north
          { x: 27.5 * TILE_SIZE, y: 22.0 * TILE_SIZE, r: 240 }, // Alun-Alun south
          { x: 22.5 * TILE_SIZE, y: 17.5 * TILE_SIZE, r: 240 }, // Alun-Alun west
          { x: 32.5 * TILE_SIZE, y: 17.5 * TILE_SIZE, r: 240 }, // Alun-Alun east
          { x: 28.0 * TILE_SIZE, y: 7.5 * TILE_SIZE, r: 260 },  // Balai Desa front
          { x: 40.0 * TILE_SIZE, y: 9.0 * TILE_SIZE, r: 240 },  // Swalayan Desa front
          { x: 40.5 * TILE_SIZE, y: 19.5 * TILE_SIZE, r: 240 }, // Arcade front
          { x: 8.0 * TILE_SIZE, y: 28.0 * TILE_SIZE, r: 260 },  // PT3 front
        ];
        for (const lamp of area1ALamps) {
          drawRadialGlowStamp(
            ctx,
            lamp.x,
            lamp.y,
            lamp.r,
            'rgba(254, 240, 138, 0.65)',
            'rgba(251, 191, 36, 0.30)',
            'rgba(251, 191, 36, 0)',
            0.5
          );
        }
      }

      drawRadialGlowStamp(
        ctx,
        playerScreenX,
        playerScreenY - 24,
        150,
        'rgba(253, 224, 71, 0.24)',
        null,
        'rgba(253, 224, 71, 0)'
      );

      if (state.bangDwi) {
        const bx = state.bangDwi.x * TILE_SIZE;
        const by = state.bangDwi.y * TILE_SIZE - 26;
        drawRadialGlowStamp(
          ctx,
          bx,
          by,
          125,
          'rgba(254, 240, 138, 0.28)',
          null,
          'rgba(254, 240, 138, 0)'
        );
      }

      if (state.scene === 'AREA_3A_WEST') {
        const lx = POS_JAGA_LAYOUT.doorPos.x * TILE_SIZE - 10;
        const ly = POS_JAGA_LAYOUT.doorPos.y * TILE_SIZE - 18;
        drawRadialGlowStamp(
          ctx,
          lx,
          ly,
          92,
          'rgba(253, 224, 71, 0.30)',
          null,
          'rgba(253, 224, 71, 0)'
        );
      }
    }

    ctx.restore();
  }

  ctx.restore();
}
