import { SceneId, SoldAssetsState, WorldObject } from '../types/game';

export const TILE_SIZE = 48;

export type TileKind =
  | 'GRASS' | 'DARK_GRASS' | 'DIRT_PATH' | 'STONE_ROAD' | 'ASPHALT_ROAD' | 'PAVED_ROCK' | 'PLAZA_GRASS' | 'FARM_ZONE' | 'VOLCANIC_ZONE'
  | 'WATER' | 'RIVER_WATER' | 'OCEAN_WATER' | 'BEACH_SAND' | 'TAMBAK_POND' | 'RIVER_BANK' | 'WOOD_BRIDGE' | 'MOUNTAIN_ROCK' | 'MOUNTAIN_MOSS'
  | 'CLIFF_HILL' | 'CLIFF_MOSS' | 'PEAK_CLIFF' | 'MYSTERIOUS_CAVE' | 'FENCE' | 'IRON_FENCE' | 'WALL'
  | 'LAB_FLOOR' | 'HOUSE_ROOF' | 'HOUSE_WALL' | 'DOOR' | 'WELL'
  | 'WOOD_FLOOR_BED' | 'WOOD_FLOOR_MAIN'
  | 'BATH_FLOOR' | 'RUG' | 'FURNITURE_BED' | 'FURNITURE_PC' | 'FURNITURE_CABINET' | 'FURNITURE_FRIDGE' | 'FURNITURE_SOFA'
  | 'FURNITURE_KITCHEN' | 'FURNITURE_SHELF' | 'FURNITURE_BATH_POOL' | 'FURNITURE_BATH_VANITY' | 'FURNITURE_WC' | 'SIGN';

interface ScenePortal {
  x1: number; y1: number; x2: number; y2: number; targetScene: SceneId;
  spawnX: number; spawnY: number;
}
export interface InteractZone {
  id: 'DOOR_IN' | 'DOOR_OUT' | 'PC' | 'BED' | 'CABINET' | 'FRIDGE' | 'WELL' | 'STREAM' | 'BATH' | 'WC' | 'LAB_DOOR' | 'MYSTERIOUS_CAVE';
  x1: number; y1: number; x2: number; y2: number;
}
interface SceneMap {
  id: SceneId; name: string; width: number; height: number; tiles: TileKind[][];
  portals: ScenePortal[]; interactZones: InteractZone[];
}

function createGrid(w: number, h: number, fill: TileKind): TileKind[][] {
  return Array.from({ length: h }, () => Array.from({ length: w }, () => fill));
}
function fillRect(g: TileKind[][], x1: number, y1: number, x2: number, y2: number, kind: TileKind) {
  for (let y = Math.max(0, y1); y <= Math.min(g.length - 1, y2); y++)
    for (let x = Math.max(0, x1); x <= Math.min(g[0].length - 1, x2); x++) g[y][x] = kind;
}
const SOLID_TILE_SET = new Set<TileKind>([
  'WATER',
  'OCEAN_WATER',
  'TAMBAK_POND',
  'FENCE',
  'IRON_FENCE',
  'CLIFF_HILL',
  'CLIFF_MOSS',
  'PEAK_CLIFF',
  'MYSTERIOUS_CAVE',
  'WALL',
  'HOUSE_ROOF',
  'HOUSE_WALL',
  'WELL',
  'FURNITURE_BED',
  'FURNITURE_PC',
  'FURNITURE_CABINET',
  'FURNITURE_FRIDGE',
  'FURNITURE_SOFA',
  'FURNITURE_KITCHEN',
  'FURNITURE_SHELF',
  'FURNITURE_BATH_POOL',
  'FURNITURE_BATH_VANITY',
  'FURNITURE_WC',
  'SIGN',
]);
export function isTileSolid(tile: TileKind): boolean {
  return SOLID_TILE_SET.has(tile);
}
function map(id: SceneId, name: string, w: number, h: number, fill: TileKind): SceneMap {
  return { id, name, width: w, height: h, tiles: createGrid(w, h, fill), portals: [], interactZones: [] };
}

function fillEllipse(
  g: TileKind[][],
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  kind: TileKind,
  onlyOn?: TileKind[]
) {
  const minY = Math.max(0, Math.floor(cy - ry));
  const maxY = Math.min(g.length - 1, Math.ceil(cy + ry));
  const minX = Math.max(0, Math.floor(cx - rx));
  const maxX = Math.min(g[0].length - 1, Math.ceil(cx + rx));
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = (x - cx) / Math.max(0.5, rx);
      const dy = (y - cy) / Math.max(0.5, ry);
      if (dx * dx + dy * dy <= 1.0) {
        if (!onlyOn || onlyOn.includes(g[y][x])) {
          g[y][x] = kind;
        }
      }
    }
  }
}

export const EXPANDED_FARM_BED_BOUNDS = {
  tx1: 3,
  ty1: 25,
  tx2: 12,
  ty2: 32,
} as const;

export const PAK_WAHYU_AREA0_PLOT_LAYOUT = {
  scene: 'FARM' as const,
  // Lahan 12x5 petak milik Pak Wahyu di Area 0 sisi bawah, sebelah kanan sungai selatan (60 petak)
  tx1: 25,
  ty1: 33,
  tx2: 36,
  ty2: 37,
  bridge: { tx1: 19, ty1: 35, tx2: 21, ty2: 36 },
  signTile: { tx: 23, ty: 34 },
  plotClickBounds: { x1: 25, y1: 33, x2: 37, y2: 38 },
  signClickBounds: { x1: 23, y1: 34, x2: 24, y2: 35 },
} as const;

export function stripObjectsInPakWahyuArea0Plot(objects: WorldObject[]): WorldObject[] {
  return objects.filter((o) => {
    if (o.scene !== 'FARM') return true;
    // Keep Pak Wahyu's 12x5 plot, western path/signboard, and bridge approach completely clear
    const inPlotOrPerimeter = o.tx >= 22 && o.tx <= 37 && o.ty >= 32 && o.ty <= 38;
    const inBridgeApproach = o.tx >= 16 && o.tx <= 22 && o.ty >= 35 && o.ty <= 36;
    return !inPlotOrPerimeter && !inBridgeApproach;
  });
}

let farmExpandedBaselineTiles: TileKind[][] = [];

function buildFarmMap(): SceneMap {
  // Area 0: Expanded 1.5x to 42x42 (Right +14, Bottom +14; top-left core anchored).
  const m = map('FARM', 'Area 0 · Kebun Kita', 42, 42, 'GRASS'), g = m.tiles;

  // Perimeter fences on top, left, right (up to ty: 39), and raised southern cliff guardrail at ty: 39
  fillRect(g, 0, 0, 41, 0, 'FENCE');
  fillRect(g, 0, 39, 41, 39, 'FENCE');
  fillRect(g, 0, 0, 0, 39, 'FENCE');
  fillRect(g, 41, 0, 41, 39, 'FENCE');

  // Southern highland bluff rows (ty: 40..41) creating sharp elevation drop down toward lower Area 3A beach
  fillRect(g, 0, 40, 41, 41, 'PEAK_CLIFF');

  // Curved organic dark grass groves framing the homestead & expanded east/south pastures
  fillEllipse(g, 1.8, 6.0, 2.4, 5.0, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 1.8, 20.5, 2.5, 3.8, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 7.5, 23.6, 4.6, 1.5, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 24.5, 4.2, 4.2, 3.8, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 25.0, 17.0, 3.2, 3.0, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 34.5, 7.5, 4.8, 4.2, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 35.8, 26.0, 4.4, 2.4, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 7.2, 33.0, 5.2, 4.2, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 29.0, 35.5, 5.8, 2.8, 'DARK_GRASS', ['GRASS']);

  // Central N-S 2-lane Asphalt Road (tx: 14..15) descending down south cliff stairs into AREA 3A
  fillRect(g, 14, 0, 15, 41, 'ASPHALT_ROAD');

  // Farmhouse (tx: 3..8, ty: 2..5), Well (tx: 10..11, ty: 3..4) & front courtyard
  fillRect(g, 3, 2, 8, 3, 'HOUSE_ROOF');
  fillRect(g, 3, 4, 8, 5, 'HOUSE_WALL');
  g[5][5] = 'DOOR';
  fillRect(g, 5, 6, 5, 7, 'DIRT_PATH');
  fillRect(g, 5, 7, 13, 7, 'DIRT_PATH');
  fillRect(g, 10, 3, 11, 4, 'WELL');
  fillRect(g, 9, 5, 11, 6, 'DIRT_PATH');

  // Proportional dual agricultural fields separated by central horizontal corridor (ty: 13..14)
  fillRect(g, 5, 8, 12, 12, 'FARM_ZONE');    // Upper bed: 8x5 (40 tiles)
  fillRect(g, 3, 14, 13, 14, 'DIRT_PATH');  // Central divider walkway
  fillRect(g, 3, 16, 12, 21, 'FARM_ZONE');  // Lower bed: 10x6 (60 tiles)

  // East exit trail across wooden bridge, continuing eastward to Forest portal (ty: 20..22)
  fillRect(g, 16, 13, 30, 14, 'DIRT_PATH');
  fillRect(g, 29, 14, 30, 22, 'DIRT_PATH');
  fillRect(g, 29, 20, 41, 22, 'DIRT_PATH');

  // Curved natural stream (receiving Area 1A tunnel waterfall at tx: 17..19, ty: 0)
  // merging with Area 2A forest waterfall (tx: 41, ty: 29..31) in lagoon & draining south (tx: 19..21, ty: 32..41)
  const farmStreamRows: [number, number, number][] = [
    [0, 17, 19], [1, 17, 19], [2, 16, 18], [3, 16, 18],
    [4, 16, 19], [5, 17, 19], [6, 17, 19], [7, 17, 19],
    [8, 17, 19], [9, 17, 19], [10, 17, 19], [11, 17, 19],
    [12, 17, 19], [15, 17, 20], [16, 16, 21], [17, 16, 22],
    [18, 16, 24], [19, 16, 25], [20, 17, 25], [21, 17, 26],
    [22, 18, 26], [23, 18, 26], [24, 18, 26], [25, 18, 25],
    [26, 18, 25], [27, 18, 25], [28, 18, 25],
    [29, 19, 41], [30, 19, 41], [31, 19, 41],
  ];
  for (const [y, x1, x2] of farmStreamRows) {
    fillRect(g, x1, y, x2, y, 'WATER');
  }
  fillRect(g, 19, 32, 21, 41, 'WATER');
  fillRect(g, 17, 13, 19, 14, 'WOOD_BRIDGE');

  // Southern river crossing & dirt access path to Pak Wahyu's 12x5 wet-season plot (tx: 25..36, ty: 33..37)
  fillRect(g, 16, 35, 18, 36, 'DIRT_PATH');
  fillRect(
    g,
    PAK_WAHYU_AREA0_PLOT_LAYOUT.bridge.tx1,
    PAK_WAHYU_AREA0_PLOT_LAYOUT.bridge.ty1,
    PAK_WAHYU_AREA0_PLOT_LAYOUT.bridge.tx2,
    PAK_WAHYU_AREA0_PLOT_LAYOUT.bridge.ty2,
    'WOOD_BRIDGE'
  );
  fillRect(g, 22, 35, 24, 36, 'DIRT_PATH');
  fillRect(g, 24, 33, 24, 37, 'DIRT_PATH');
  // Keep Pak Wahyu's 12x5 plot ground as grassy terrace (non-FARM_ZONE so player cannot hoe/overwrite it)
  fillRect(
    g,
    PAK_WAHYU_AREA0_PLOT_LAYOUT.tx1,
    PAK_WAHYU_AREA0_PLOT_LAYOUT.ty1,
    PAK_WAHYU_AREA0_PLOT_LAYOUT.tx2,
    PAK_WAHYU_AREA0_PLOT_LAYOUT.ty2,
    'GRASS'
  );

  g[2][13] = 'SIGN';
  g[19][39] = 'SIGN';
  g[38][13] = 'SIGN';
  g[PAK_WAHYU_AREA0_PLOT_LAYOUT.signTile.ty][PAK_WAHYU_AREA0_PLOT_LAYOUT.signTile.tx] = 'SIGN';

  farmExpandedBaselineTiles = [];
  for (let ty = EXPANDED_FARM_BED_BOUNDS.ty1; ty <= EXPANDED_FARM_BED_BOUNDS.ty2; ty++) {
    const row: TileKind[] = [];
    for (let tx = EXPANDED_FARM_BED_BOUNDS.tx1; tx <= EXPANDED_FARM_BED_BOUNDS.tx2; tx++) {
      row.push(g[ty][tx]);
    }
    farmExpandedBaselineTiles.push(row);
  }

  m.portals = [
    { x1: 4.8, y1: 5, x2: 6.2, y2: 5.85, targetScene: 'HOUSE', spawnX: 15.0, spawnY: 12.6 },
    { x1: 41.2, y1: 19.6, x2: 42, y2: 22.4, targetScene: 'FOREST', spawnX: 1.5, spawnY: 21.0 },
    { x1: 13.6, y1: 0, x2: 16.4, y2: 0.9, targetScene: 'AREA_1A', spawnX: 15.0, spawnY: 39.8 },
    { x1: 13.6, y1: 41.1, x2: 16.4, y2: 42, targetScene: 'AREA_3A', spawnX: 66.0, spawnY: 1.5 },
  ];
  m.interactZones = [
    { id: 'DOOR_IN', x1: 4.3, y1: 5, x2: 6.7, y2: 6.8 },
    { id: 'WELL', x1: 9.2, y1: 2.6, x2: 12.6, y2: 5.9 },
    { id: 'STREAM', x1: 15.5, y1: 7.0, x2: 20.5, y2: 12.2 },
  ];
  return m;
}

function buildHouseMap(): SceneMap {
  const m = map('HOUSE', 'Area 0 · Rumah Kita', 30, 15, 'WALL'), g = m.tiles;
  fillRect(g, 1, 3, 10, 13, 'BATH_FLOOR');
  fillRect(g, 5, 3, 8, 4, 'FURNITURE_BATH_VANITY');
  fillRect(g, 2, 6, 7, 9, 'FURNITURE_BATH_POOL');
  fillRect(g, 9, 5, 10, 6, 'FURNITURE_WC');
  fillRect(g, 11, 8, 11, 10, 'WOOD_FLOOR_MAIN');
  fillRect(g, 12, 3, 18, 13, 'WOOD_FLOOR_MAIN');
  fillRect(g, 12, 3, 14, 4, 'FURNITURE_KITCHEN');
  fillRect(g, 15, 3, 16, 4, 'FURNITURE_FRIDGE');
  fillRect(g, 17, 3, 18, 4, 'FURNITURE_CABINET');
  fillRect(g, 14, 6, 16, 7, 'FURNITURE_SOFA');
  fillRect(g, 13, 9, 17, 11, 'RUG');
  g[14][14] = 'DOOR';
  g[14][15] = 'DOOR';
  fillRect(g, 19, 8, 19, 10, 'WOOD_FLOOR_MAIN');
  fillRect(g, 20, 3, 28, 13, 'WOOD_FLOOR_BED');
  fillRect(g, 21, 3, 23, 8, 'FURNITURE_BED');
  g[3][24] = 'FURNITURE_BED';
  fillRect(g, 25, 3, 28, 4, 'FURNITURE_SHELF');
  fillRect(g, 25, 6, 27, 9, 'RUG');
  fillRect(g, 23, 11, 26, 12, 'FURNITURE_PC');
  m.portals = [{ x1: 13.6, y1: 13.65, x2: 16.4, y2: 15, targetScene: 'FARM', spawnX: 5.5, spawnY: 6.45 }];
  m.interactZones = [
    { id: 'BATH', x1: 1.2, y1: 5.2, x2: 8.6, y2: 10.6 },
    { id: 'WC', x1: 8.3, y1: 4.4, x2: 11.0, y2: 7.8 },
    { id: 'FRIDGE', x1: 14.8, y1: 4.2, x2: 17.1, y2: 6.1 },
    { id: 'CABINET', x1: 17.1, y1: 4.2, x2: 19.0, y2: 6.1 },
    { id: 'BED', x1: 20.0, y1: 3.0, x2: 24.8, y2: 9.2 },
    { id: 'PC', x1: 22.0, y1: 9.8, x2: 27.4, y2: 13.6 },
    { id: 'DOOR_OUT', x1: 13.5, y1: 12.6, x2: 16.5, y2: 14.5 },
  ];
  return m;
}

function buildAlunAlunDistrictTiles(): TileKind[][] {
  // Area 1A: Expanded 1.5x to 84x42 (Right +28, Bottom +14; Alun-Alun, Balai, Swalayan, KBT2, Vending & Arcade stay anchored).
  const g = createGrid(84, 42, 'GRASS');
  fillRect(g, 0, 0, 83, 0, 'FENCE');
  fillRect(g, 0, 39, 83, 39, 'FENCE');
  fillRect(g, 0, 40, 83, 41, 'PEAK_CLIFF');
  fillRect(g, 0, 0, 0, 41, 'FENCE');
  fillRect(g, 82, 0, 83, 41, 'PEAK_CLIFF');

  // Natural undulating woodland/dark-grass curves across civic lawns & expanded east/south belt
  fillEllipse(g, 6.5, 6.0, 4.8, 3.8, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 7.2, 20.5, 4.8, 4.5, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 19.2, 5.0, 3.8, 3.0, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 37.5, 4.2, 3.8, 2.2, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 34.0, 29.5, 6.5, 4.2, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 60.0, 5.2, 7.0, 3.0, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 62.5, 22.5, 6.8, 4.8, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 62.0, 34.0, 7.2, 3.5, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 6.8, 33.5, 4.8, 3.8, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 77.5, 5.2, 3.2, 3.0, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 77.5, 33.5, 3.5, 3.8, 'DARK_GRASS', ['GRASS']);

  // Rumah Kosong 01 west of Alun-Alun north of west asphalt road (tx: 6..12, ty: 7..10)
  fillRect(g, 6, 7, 12, 8, 'HOUSE_ROOF');
  fillRect(g, 6, 9, 12, 10, 'HOUSE_WALL');

  // Balai Desa north of Alun-Alun (tx: 25..30, ty: 5..8)
  fillRect(g, 25, 5, 30, 6, 'HOUSE_ROOF');
  fillRect(g, 25, 7, 30, 8, 'HOUSE_WALL');

  // Swalayan Desa north of east avenue (tx: 35..45, ty: 7..10)
  fillRect(g, 35, 7, 45, 8, 'HOUSE_ROOF');
  fillRect(g, 35, 9, 45, 10, 'HOUSE_WALL');

  // Arcade (AVG by TMD) south of KBT2 & Vending Machine (tx: 37..44, ty: 18..21)
  fillRect(g, 37, 18, 44, 19, 'HOUSE_ROOF');
  fillRect(g, 37, 20, 44, 21, 'HOUSE_WALL');

  // PT3 (Paguyuban Tani Ternak & Tambak) southwest of Alun-Alun (tx: 4..11, ty: 26..29)
  fillRect(g, 4, 26, 11, 27, 'HOUSE_ROOF');
  fillRect(g, 4, 28, 11, 29, 'HOUSE_WALL');

  // Square Alun-Alun: 12 x 12 tiles at tx: 22..33, ty: 12..23
  fillRect(g, 22, 12, 33, 13, 'PAVED_ROCK');
  fillRect(g, 22, 22, 33, 23, 'PAVED_ROCK');
  fillRect(g, 22, 12, 23, 23, 'PAVED_ROCK');
  fillRect(g, 32, 12, 33, 23, 'PAVED_ROCK');
  fillRect(g, 24, 14, 31, 21, 'PLAZA_GRASS');

  // Around 8 blocks from Alun-Alun center (cx: 27.5, cy: 17.5), change green to European light grey paving (PAVED_ROCK)
  // except central plaza and directly in front of Balai Desa (tx: 24..31, ty: 8..11)
  const alunCenterX = 27.5;
  const alunCenterY = 17.5;
  for (let y = 9; y <= 26; y++) {
    for (let x = 18; x <= 37; x++) {
      const dist = Math.hypot(x + 0.5 - alunCenterX, y + 0.5 - alunCenterY);
      if (dist <= 8.5) {
        if (x >= 24 && x <= 31 && y >= 14 && y <= 21) continue; // central plaza
        if (x >= 24 && x <= 31 && y >= 8 && y <= 11) continue;  // front of Balai Desa
        const current = g[y]?.[x];
        if (current === 'GRASS' || current === 'DARK_GRASS') {
          g[y][x] = 'PAVED_ROCK';
        }
      }
    }
  }

  // 1) West connection (to AREA 4B at ty: 12..13) & South connector (ty: 24..41) to Area 0
  fillRect(g, 0, 12, 21, 13, 'ASPHALT_ROAD');
  fillRect(g, 14, 22, 21, 23, 'ASPHALT_ROAD');
  fillRect(g, 14, 24, 15, 41, 'ASPHALT_ROAD');

  // Stone apron & footpath from downward road (tx: 14..15) west to PT3 front door (tx: 8..14, ty: 30)
  fillRect(g, 8, 30, 14, 30, 'PAVED_ROCK');

  // 2) North connection (to Area 1B at tx: 32..33)
  fillRect(g, 32, 0, 33, 11, 'ASPHALT_ROAD');

  // 3) East connection across bridge & eastern lawn climbing stairs at ty: 23..24 to Orchard
  fillRect(g, 34, 12, 76, 13, 'ASPHALT_ROAD');
  fillRect(g, 75, 12, 76, 24, 'ASPHALT_ROAD');
  fillRect(g, 75, 23, 83, 24, 'ASPHALT_ROAD');

  // East river entering from Orchard escarpment at ty: 3..4 (tx: 83 -> west above Swalayan & Balai Desa to tx: 17),
  // crossing north road via wooden bridge (tx: 32..33), branching straight south along tx: 63..65 to Area 2A (tx: 21..23),
  // and entering tunnel intake on the left side of Balai Desa (tx: 17..19, ty: 5) straight down to South Outlet (tx: 17..19, ty: 38..41 -> Area 0).
  fillRect(g, 17, 3, 83, 4, 'RIVER_WATER');
  fillRect(g, 17, 5, 19, 5, 'RIVER_WATER');
  fillRect(g, 32, 3, 33, 4, 'WOOD_BRIDGE');

  for (let tx = 16; tx <= 81; tx++) {
    if (tx !== 32 && tx !== 33 && (g[2][tx] === 'GRASS' || g[2][tx] === 'DARK_GRASS')) {
      g[2][tx] = 'RIVER_BANK';
    }
    if (tx >= 20 && tx !== 32 && tx !== 33 && (tx < 63 || tx > 65) && (g[5][tx] === 'GRASS' || g[5][tx] === 'DARK_GRASS')) {
      g[5][tx] = 'RIVER_BANK';
    }
  }
  for (let ty = 3; ty <= 5; ty++) {
    if (g[ty][16] === 'GRASS' || g[ty][16] === 'DARK_GRASS') g[ty][16] = 'RIVER_BANK';
    if (ty >= 5 && (g[ty][20] === 'GRASS' || g[ty][20] === 'DARK_GRASS')) g[ty][20] = 'RIVER_BANK';
  }

  for (let ty = 5; ty <= 41; ty++) {
    if (ty >= 6 && ty <= 38 && ty !== 12 && ty !== 13) {
      if (g[ty][62] === 'GRASS' || g[ty][62] === 'DARK_GRASS') g[ty][62] = 'RIVER_BANK';
      if (g[ty][66] === 'GRASS' || g[ty][66] === 'DARK_GRASS') g[ty][66] = 'RIVER_BANK';
    }
    fillRect(g, 63, ty, 65, ty, 'RIVER_WATER');
  }
  fillRect(g, 63, 12, 65, 13, 'WOOD_BRIDGE');

  // South Tunnel Outlet emerging at south cliff directly beneath tunnel line (tx: 17..19, ty: 38..41 -> Area 0)
  fillRect(g, 17, 38, 19, 41, 'RIVER_WATER');
  if (g[38][16] === 'GRASS' || g[38][16] === 'DARK_GRASS') g[38][16] = 'RIVER_BANK';
  if (g[38][20] === 'GRASS' || g[38][20] === 'DARK_GRASS') g[38][20] = 'RIVER_BANK';

  // Stone apron connecting west asphalt road (ty: 12) up to Rumah Kosong 01 front door
  fillRect(g, 8, 11, 10, 11, 'PAVED_ROCK');

  g[11][2] = 'SIGN';
  g[11][11] = 'SIGN';
  g[38][13] = 'SIGN';
  g[11][34] = 'SIGN';
  g[22][80] = 'SIGN';
  g[11][31] = 'SIGN';
  g[38][21] = 'SIGN';
  return g;
}

function buildArea1AMap(): SceneMap {
  const m = map('AREA_1A', 'Area 1A · Alun-Alun', 84, 42, 'GRASS');
  m.tiles = buildAlunAlunDistrictTiles();
  m.portals = [
    { x1: 13.5, y1: 41.1, x2: 16.5, y2: 42, targetScene: 'FARM', spawnX: 15.0, spawnY: 1.5 },
    { x1: 0, y1: 11.5, x2: 0.9, y2: 14.5, targetScene: 'AREA_3A_WEST', spawnX: 39.8, spawnY: 55.0 },
    { x1: 83.1, y1: 22.5, x2: 84, y2: 25.5, targetScene: 'ORCHARD', spawnX: 1.5, spawnY: 23.5 },
    { x1: 31.5, y1: 0, x2: 34.5, y2: 0.9, targetScene: 'AREA_1D', spawnX: 33.0, spawnY: 39.8 },
  ];
  m.interactZones = [
    { id: 'STREAM', x1: 66.0, y1: 1.8, x2: 78.0, y2: 5.8 },
    { id: 'STREAM', x1: 16.5, y1: 1.8, x2: 24.5, y2: 6.2 },
  ];
  return m;
}

function buildArea1DMap(): SceneMap {
  // Area 1B: Balanced 1.5x expansion (56x28 -> 84x42, core shifted dx=+14, dy=+7).
  const m = map('AREA_1D', 'Area 1B · Hamparan Hijau', 84, 42, 'GRASS');
  const g = m.tiles;
  fillRect(g, 0, 0, 83, 0, 'FENCE');
  fillRect(g, 0, 41, 83, 41, 'FENCE');
  fillRect(g, 0, 0, 0, 41, 'FENCE');
  fillRect(g, 83, 0, 83, 41, 'FENCE');

  // Curved natural dark-grass meadow hills across the wide 84x42 green field
  fillEllipse(g, 8.5, 6.0, 5.2, 3.0, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 22.5, 11.5, 5.2, 2.8, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 36.0, 11.2, 5.8, 2.6, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 56.0, 11.8, 6.4, 2.8, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 74.5, 6.5, 5.5, 3.2, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 64.5, 27.2, 4.2, 4.0, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 26.5, 28.0, 5.5, 3.6, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 39.0, 28.5, 4.4, 3.2, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 54.0, 27.8, 5.2, 3.6, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 11.5, 34.5, 6.2, 3.8, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 73.5, 34.5, 6.2, 3.8, 'DARK_GRASS', ['GRASS']);

  // 2-lane asphalt road aligned straight with Area 1A north road (tx: 32..33, ty: 41) up to ty: 26..27, turning west to tx: 1
  fillRect(g, 32, 26, 33, 41, 'ASPHALT_ROAD');
  fillRect(g, 1, 26, 33, 27, 'ASPHALT_ROAD');

  // Rumah Bu Nurwati & Joni (sisi kanan/timur jalan sebelum tikungan, tx: 37..42, ty: 33..36)
  const rj = RUMAH_JONI_LAYOUT.building;
  fillRect(g, rj.tx1, rj.ty1, rj.tx2, rj.ty2, 'HOUSE_WALL');
  fillRect(g, 34, 37, 42, 37, 'DIRT_PATH');

  // Continuous river flowing west from Area 1C Lab waterfall (tx: 83, ty: 14..16),
  // curving smoothly southwest on the west side to exit at Area 4B (tx: 0, ty: 21..23)
  for (let tx = 0; tx <= 83; tx++) {
    let centerY: number;
    if (tx >= 76) {
      centerY = 15;
    } else if (tx >= 26) {
      centerY = Math.round(15 + Math.sin((tx - 26) * 0.19) * 1.1);
    } else if (tx >= 7) {
      const t = (26 - tx) / 20;
      centerY = Math.round(15 + 7 * 0.5 * (1 - Math.cos(Math.PI * t)));
    } else {
      centerY = 22;
    }
    fillRect(g, tx, centerY - 1, tx, centerY + 1, 'RIVER_WATER');
  }
  for (let ty = 1; ty <= 40; ty++) {
    for (let tx = 1; tx <= 82; tx++) {
      if (g[ty][tx] !== 'GRASS' && g[ty][tx] !== 'DARK_GRASS') continue;
      if (
        g[ty - 1]?.[tx] === 'RIVER_WATER' ||
        g[ty + 1]?.[tx] === 'RIVER_WATER' ||
        g[ty]?.[tx - 1] === 'RIVER_WATER' ||
        g[ty]?.[tx + 1] === 'RIVER_WATER'
      ) {
        g[ty][tx] = 'RIVER_BANK';
      }
    }
  }

  m.portals = [
    { x1: 31.5, y1: 41.1, x2: 34.5, y2: 42, targetScene: 'AREA_1A', spawnX: 33.0, spawnY: 1.6 },
  ];
  m.interactZones = [{ id: 'STREAM', x1: 41.0, y1: 12.5, x2: 48.0, y2: 18.5 }];
  return m;
}

export const RUMAH_PAK_WANDI_LAYOUT = {
  scene: 'FOREST' as const,
  // Rumah Pak Wandi (kakak ayah player) di pelataran selatan Area 2A (8x4 tile)
  building: { tx1: 16, ty1: 35, tx2: 23, ty2: 38 },
  // Sebelah kiri rumah: lahan 6x6 Tembakau Lokal
  leftPlot: { tx1: 8, ty1: 35, tx2: 13, ty2: 40, cropId: 'tembakau_lokal', label: 'Kebun Tembakau Lokal Pak Wandi' },
  // Sebelah kanan rumah: lahan 6x6 Kopi Arabika
  rightPlot: { tx1: 26, ty1: 35, tx2: 31, ty2: 40, cropId: 'kopi_arabika', label: 'Kebun Kopi Arabika Pak Wandi' },
  doorPos: { x: 20.0, y: 39.15 },
  talkPos: { x: 20.0, y: 39.95 },
  buildingClickBounds: { x1: 15.6, y1: 33.4, x2: 24.4, y2: 39.35 },
  leftPlotClickBounds: { x1: 8.0, y1: 34.4, x2: 14.0, y2: 41.0 },
  rightPlotClickBounds: { x1: 26.0, y1: 34.4, x2: 32.0, y2: 41.0 },
} as const;

export function stripObjectsInRumahPakWandi(objects: WorldObject[]): WorldObject[] {
  return objects.filter((o) => {
    if (o.scene !== 'FOREST') return true;
    const inHomesteadOrPlots = o.tx >= 7 && o.tx <= 32 && o.ty >= 31 && o.ty <= 43;
    const inSouthBridgeApproach = o.tx >= 17 && o.tx <= 21 && o.ty >= 26 && o.ty <= 31;
    return !(inHomesteadOrPlots || inSouthBridgeApproach);
  });
}

function buildForestMap(): SceneMap {
  // Area 2A: Expanded south bank (42x48) hosting Pak Wandi's homestead & twin 6x6 tobacco/arabica coffee estates.
  const m = map('FOREST', 'Area 2A · Hutan & Sungai', 42, 48, 'DARK_GRASS'), g = m.tiles;
  fillRect(g, 0, 0, 0, 47, 'PEAK_CLIFF');
  fillEllipse(g, 13.5, 15.5, 3.4, 2.6, 'GRASS', ['DARK_GRASS']);
  fillEllipse(g, 21.0, 23.5, 3.8, 2.8, 'GRASS', ['DARK_GRASS']);
  fillEllipse(g, 6.5, 8.5, 3.2, 2.4, 'GRASS', ['DARK_GRASS']);
  fillEllipse(g, 34.5, 10.5, 3.4, 2.8, 'GRASS', ['DARK_GRASS']);
  fillEllipse(g, 35.0, 36.5, 3.5, 2.8, 'GRASS', ['DARK_GRASS']);
  fillEllipse(g, 20.0, 38.0, 12.5, 5.4, 'GRASS', ['DARK_GRASS']);
  fillRect(g, 0, 20, 27, 22, 'DIRT_PATH');
  fillRect(g, 17, 13, 20, 27, 'DIRT_PATH');

  // Winding S-curve river aligned at ty: 0 (tx: 21..23) flowing through bridge (28..30, 20..22)
  // and curving west down the bluff into Area 0 (tx: 0, ty: 29..31)
  const northSouthBends: [number, number, number][] = [
    [0, 21, 23], [1, 21, 23], [2, 21, 23], [3, 21, 23],
    [4, 21, 23], [5, 21, 23], [6, 21, 23], [7, 21, 23],
    [8, 22, 24], [9, 22, 24], [10, 22, 25],
    [11, 23, 26], [12, 24, 26], [13, 25, 27], [14, 25, 28],
    [15, 26, 29], [16, 27, 29], [17, 27, 30], [18, 28, 30],
    [19, 28, 30], [20, 28, 30], [21, 28, 30], [22, 28, 30],
    [23, 27, 29], [24, 27, 29], [25, 26, 28], [26, 25, 28],
    [27, 23, 27], [28, 21, 26],
  ];
  for (const [y, x1, x2] of northSouthBends) {
    fillRect(g, x1, y, x2, y, 'RIVER_WATER');
  }
  fillRect(g, 20, 28, 24, 30, 'RIVER_WATER');
  fillRect(g, 17, 29, 20, 31, 'RIVER_WATER');
  fillRect(g, 14, 28, 17, 30, 'RIVER_WATER');
  fillRect(g, 11, 27, 14, 29, 'RIVER_WATER');
  fillRect(g, 8, 28, 11, 30, 'RIVER_WATER');
  fillRect(g, 0, 29, 8, 31, 'RIVER_WATER');

  fillRect(g, 28, 20, 30, 22, 'WOOD_BRIDGE');
  fillRect(g, 31, 20, 41, 22, 'DIRT_PATH');

  // Southern river footbridge & neat dirt walkways framing Pak Wandi's house and twin 6x6 fields
  fillRect(g, 18, 28, 20, 31, 'WOOD_BRIDGE');
  fillRect(g, 18, 32, 20, 33, 'DIRT_PATH');
  fillRect(g, 14, 32, 25, 33, 'DIRT_PATH');
  fillRect(g, 14, 34, 15, 42, 'DIRT_PATH');
  fillRect(g, 24, 34, 25, 42, 'DIRT_PATH');
  fillRect(g, 8, 41, 31, 42, 'DIRT_PATH');
  fillRect(g, 16, 39, 23, 40, 'DIRT_PATH');

  // Pak Wandi house solid collision footprint (tx: 16..23, ty: 35..38)
  const pw = RUMAH_PAK_WANDI_LAYOUT.building;
  fillRect(g, pw.tx1, pw.ty1, pw.tx2, pw.ty1 + 1, 'HOUSE_ROOF');
  fillRect(g, pw.tx1, pw.ty1 + 2, pw.tx2, pw.ty2, 'HOUSE_WALL');

  g[19][2] = 'SIGN';
  g[19][27] = 'SIGN';
  g[19][39] = 'SIGN';
  g[41][15] = 'SIGN';
  g[41][24] = 'SIGN';

  m.portals = [
    { x1: 0, y1: 19.6, x2: 0.85, y2: 22.4, targetScene: 'FARM', spawnX: 40.2, spawnY: 21.0 },
    { x1: 41.15, y1: 19.6, x2: 42, y2: 22.4, targetScene: 'CLIFF', spawnX: 1.5, spawnY: 21.0 },
  ];
  m.interactZones = [{ id: 'STREAM', x1: 26.2, y1: 17.6, x2: 28.6, y2: 19.9 }];
  return m;
}

function buildPeakMap(): SceneMap {
  // AREA 4A · Lembah Misteri: Balanced 1.5x expansion (28x28 -> 42x42, core shifted dx=+7, dy=+7).
  const m = map('PEAK', 'AREA 4A · Lembah Misteri', 42, 42, 'MOUNTAIN_ROCK'), g = m.tiles;

  // Walkable mossy highland clearings inside the expanded sheltered valley
  fillEllipse(g, 13.5, 14.5, 4.4, 3.6, 'MOUNTAIN_MOSS');
  fillEllipse(g, 26.5, 18.5, 3.6, 3.2, 'MOUNTAIN_MOSS');
  fillEllipse(g, 14.0, 24.5, 4.6, 3.8, 'MOUNTAIN_MOSS');
  fillEllipse(g, 25.5, 27.0, 4.0, 3.0, 'MOUNTAIN_MOSS');
  fillEllipse(g, 6.2, 8.2, 3.0, 2.8, 'MOUNTAIN_MOSS');
  fillEllipse(g, 33.5, 10.5, 3.2, 3.0, 'MOUNTAIN_MOSS');
  fillEllipse(g, 32.5, 32.5, 3.4, 2.8, 'MOUNTAIN_MOSS');

  // West perimeter stone ridge & north mountain backdrop flanking the entrance
  fillRect(g, 0, 0, 0, 41, 'PEAK_CLIFF');
  fillRect(g, 0, 0, 19, 1, 'PEAK_CLIFF');
  fillRect(g, 22, 0, 41, 2, 'PEAK_CLIFF');

  // Tall cliff-like stone wall along the entire right edge (tx: 39..41) & bottom edge (ty: 39..41)
  fillRect(g, 39, 0, 41, 41, 'PEAK_CLIFF');
  fillRect(g, 0, 39, 41, 41, 'PEAK_CLIFF');

  // Western river descending from AREA 4B, curving left around ty: 10..26 (tx: 4..6) to avoid Rumah Blok Timur & KBT, then rejoining tx: 11..13
  for (let ty = 0; ty <= 41; ty++) {
    const rtx = ty >= 10 && ty <= 26 ? 5 : 12;
    fillRect(g, rtx - 1, ty, rtx - 1, ty, 'RIVER_BANK');
    fillRect(g, rtx + 1, ty, rtx + 1, ty, 'RIVER_BANK');
    fillRect(g, rtx, ty, rtx + 1, ty, 'RIVER_WATER');
  }

  // Yellow Earth (Tanah Kuning) courtyard surrounding Rumah Blok Timur (tx: 12..22, ty: 13..22)
  fillRect(g, 12, 13, 22, 22, 'BEACH_SAND');

  // Rumah Blok Timur in Area 4A (tx: 14..20, ty: 15..18)
  fillRect(g, 14, 15, 20, 16, 'HOUSE_ROOF');
  fillRect(g, 14, 17, 20, 18, 'HOUSE_WALL');

  // Asphalt road connecting main N-S path (tx: 20..21) west to Rumah Blok Timur front door
  fillRect(g, 14, 19, 21, 20, 'ASPHALT_ROAD');

  // Rock outcrop framing Ancient Mysterious Cave (tx: 26..27, ty: 10)
  fillRect(g, 25, 7, 28, 9, 'PEAK_CLIFF');
  g[10][26] = 'MYSTERIOUS_CAVE';
  g[10][27] = 'MYSTERIOUS_CAVE';

  // Sole trail entering from AREA 4B (tx: 20..21, ty: 0) and leading to valley & cave plaza
  fillRect(g, 20, 0, 21, 16, 'DIRT_PATH');
  fillRect(g, 20, 15, 27, 16, 'DIRT_PATH');
  fillRect(g, 26, 11, 27, 15, 'DIRT_PATH');

  g[2][19] = 'SIGN';
  g[12][25] = 'SIGN';
  g[21][19] = 'SIGN';

  m.portals = [
    { x1: 19.6, y1: 0, x2: 22.4, y2: 0.9, targetScene: 'AREA_3A_WEST', spawnX: 21.0, spawnY: 82.0 },
  ];
  m.interactZones = [
    { id: 'MYSTERIOUS_CAVE', x1: 25.2, y1: 10.5, x2: 28.8, y2: 12.5 },
    { id: 'STREAM', x1: 6.2, y1: 15.0, x2: 8.8, y2: 20.0 },
  ];
  return m;
}

function buildOrchardMap(): SceneMap {
  // Area 1D: Balanced 1.5x expansion (34x28 -> 51x42, core shifted dx=+8, dy=+7).
  const m = map('ORCHARD', 'Area 1D · Kebun PT TMD', 51, 42, 'GRASS'), g = m.tiles;
  fillRect(g, 0, 0, 50, 0, 'FENCE');
  fillRect(g, 0, 41, 50, 41, 'FENCE');
  fillRect(g, 0, 0, 0, 41, 'FENCE');
  fillRect(g, 50, 0, 50, 41, 'FENCE');

  // Curved organic dark-grass orchard groves framing the outer margins & balanced 51x42 belt
  fillEllipse(g, 4.5, 4.5, 4.0, 3.2, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 18.5, 4.2, 4.8, 2.4, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 33.0, 4.2, 4.8, 2.4, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 45.5, 4.8, 4.0, 3.2, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 45.5, 21.0, 3.8, 6.2, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 45.5, 36.8, 4.2, 3.2, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 5.2, 36.5, 4.2, 3.2, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 4.8, 16.0, 3.2, 3.8, 'DARK_GRASS', ['GRASS']);

  // 2-lane asphalt roads: West entrance from Area 1A (ty: 23..24 -> tx: 0..25) & N-S avenue to Lab (tx: 24..25)
  fillRect(g, 0, 23, 25, 24, 'ASPHALT_ROAD');
  fillRect(g, 24, 0, 25, 35, 'ASPHALT_ROAD');

  // Four volcanic plot blocks (+8, +7) separated cleanly around crossroads
  fillRect(g, 12, 12, 21, 20, 'VOLCANIC_ZONE');
  fillRect(g, 12, 26, 21, 31, 'VOLCANIC_ZONE');
  fillRect(g, 28, 12, 37, 20, 'VOLCANIC_ZONE');
  fillRect(g, 28, 26, 37, 31, 'VOLCANIC_ZONE');

  // Long northern river cutting through from far right edge (tx: 50) westward to left cliff edge (tx: 0) at ty: 3..4
  for (let tx = 0; tx <= 50; tx++) {
    if (tx !== 24 && tx !== 25 && tx >= 1 && tx <= 49) {
      if (g[2][tx] === 'GRASS' || g[2][tx] === 'DARK_GRASS') g[2][tx] = 'RIVER_BANK';
      if (g[5][tx] === 'GRASS' || g[5][tx] === 'DARK_GRASS') g[5][tx] = 'RIVER_BANK';
    }
    fillRect(g, tx, 3, tx, 4, 'RIVER_WATER');
  }
  fillRect(g, 24, 3, 25, 4, 'WOOD_BRIDGE');

  // Natural curved irrigation spring south-west of the entrance boulevard (dx=+8, dy=+7)
  g[26][9] = 'WATER';
  g[27][9] = 'WATER';
  g[27][10] = 'WATER';
  g[28][9] = 'WATER';
  g[28][10] = 'WATER';
  g[29][9] = 'WATER';
  g[26][10] = 'RIVER_BANK';
  g[29][10] = 'RIVER_BANK';
  g[12][23] = 'SIGN';
  g[22][2] = 'SIGN';

  m.portals = [
    { x1: 0, y1: 22.5, x2: 0.9, y2: 25.5, targetScene: 'AREA_1A', spawnX: 81.5, spawnY: 24.0 },
    { x1: 23.5, y1: 0, x2: 26.5, y2: 0.9, targetScene: 'LAB', spawnX: 25, spawnY: 39.8 },
  ];
  m.interactZones = [
    { id: 'STREAM', x1: 11.0, y1: 2.2, x2: 39.0, y2: 5.8 },
    { id: 'STREAM', x1: 8.2, y1: 25.2, x2: 11.6, y2: 29.8 },
  ];
  return m;
}

function buildLabMap(): SceneMap {
  // Area 1C: Balanced 1.5x expansion (34x28 -> 51x42, core shifted dx=+8, dy=+7).
  const m = map('LAB', 'Area 1C · Kebun Kalabas & Lab PT TMD', 51, 42, 'DARK_GRASS'), g = m.tiles;
  fillRect(g, 0, 0, 50, 0, 'FENCE');
  fillRect(g, 0, 39, 50, 39, 'FENCE');
  fillRect(g, 0, 40, 50, 41, 'PEAK_CLIFF');
  fillRect(g, 0, 0, 0, 39, 'FENCE');
  fillRect(g, 50, 0, 50, 39, 'FENCE');

  // Curved natural clearings in surrounding expanded Kalabas forest outside compound
  fillEllipse(g, 6.2, 6.5, 4.0, 3.8, 'GRASS', ['DARK_GRASS']);
  fillEllipse(g, 43.5, 6.5, 4.0, 3.8, 'GRASS', ['DARK_GRASS']);
  fillEllipse(g, 11.5, 23.0, 3.2, 5.2, 'GRASS', ['DARK_GRASS']);
  fillEllipse(g, 38.5, 22.5, 3.2, 5.4, 'GRASS', ['DARK_GRASS']);
  fillEllipse(g, 16.0, 34.5, 5.2, 3.2, 'GRASS', ['DARK_GRASS']);
  fillEllipse(g, 34.5, 34.5, 5.2, 3.2, 'GRASS', ['DARK_GRASS']);

  // Spacious Lab compound enclosed by wrought-iron fence (tx: 16..33, ty: 9..22)
  fillRect(g, 17, 10, 32, 21, 'GRASS');
  fillRect(g, 18, 16, 31, 19, 'LAB_FLOOR');
  fillRect(g, 20, 20, 29, 21, 'ASPHALT_ROAD');
  fillRect(g, 24, 16, 25, 41, 'ASPHALT_ROAD');
  fillRect(g, 23, 23, 26, 26, 'ASPHALT_ROAD');

  // Iron fence perimeter with 2-tile central gateway at tx: 24..25, ty: 22
  fillRect(g, 16, 9, 33, 9, 'IRON_FENCE');
  fillRect(g, 16, 9, 16, 22, 'IRON_FENCE');
  fillRect(g, 33, 9, 33, 22, 'IRON_FENCE');
  fillRect(g, 16, 22, 23, 22, 'IRON_FENCE');
  fillRect(g, 26, 22, 33, 22, 'IRON_FENCE');

  // Lab building collision footprint centered at tx: 25
  fillRect(g, 19, 10, 30, 12, 'HOUSE_ROOF');
  fillRect(g, 19, 13, 30, 15, 'HOUSE_WALL');
  g[23][22] = 'SIGN';

  // Natural spring & cascading waterfall outside left wall of Lab PT TMD flowing west off escarpment (tx: 0..14, ty: 13..16)
  fillRect(g, 12, 13, 14, 13, 'WATER');
  fillRect(g, 0, 14, 14, 15, 'RIVER_WATER');
  fillRect(g, 0, 16, 13, 16, 'RIVER_WATER');
  fillRect(g, 1, 13, 11, 13, 'RIVER_BANK');
  fillRect(g, 12, 12, 14, 12, 'RIVER_BANK');
  fillRect(g, 1, 17, 13, 17, 'RIVER_BANK');

  m.portals = [{ x1: 23.5, y1: 41, x2: 26.5, y2: 42, targetScene: 'ORCHARD', spawnX: 25, spawnY: 1.5 }];
  m.interactZones = [
    { id: 'LAB_DOOR', x1: 23.2, y1: 15.4, x2: 26.8, y2: 17.2 },
    { id: 'STREAM', x1: 11.5, y1: 12.2, x2: 15.5, y2: 17.4 },
  ];
  return m;
}

export const RUMAH_KOSONG_01_LAYOUT = {
  scene: 'AREA_1A' as const,
  // Rumah Kosong 01 (bekas aset rumah sebelumnya) dipindahkan ke barat Alun-Alun sisi utara jalan aspal
  building: { tx1: 6, ty1: 7, tx2: 12, ty2: 10 },
  doorPos: { x: 9.5, y: 11.05 },
  talkPos: { x: 9.5, y: 12.1 },
  signTile: { tx: 11, ty: 11 },
  signClickBounds: { x1: 10.75, y1: 10.65, x2: 12.25, y2: 12.25 },
  buildingClickBounds: { x1: 5.55, y1: 5.55, x2: 13.45, y2: 11.25 },
} as const;

export function stripObjectsInRumahKosong01(objects: WorldObject[]): WorldObject[] {
  return objects.filter((o) => {
    if (o.scene !== 'AREA_1A') return true;
    const inFootprintOrApron = o.tx >= 5 && o.tx <= 13 && o.ty >= 6 && o.ty <= 11;
    return !inFootprintOrApron;
  });
}

export const RUMAH_BLOK_TIMUR_LAYOUT = {
  scene: 'PEAK' as const,
  // Rumah Blok Timur (kediaman Maharani CS & Riana GM di Area 4A / PEAK)
  building: { tx1: 14, ty1: 15, tx2: 20, ty2: 18 },
  lawnBounds: { tx1: 12, ty1: 13, tx2: 22, ty2: 22 },
  doorPos: { x: 17.5, y: 19.05 },
  talkPos: { x: 17.5, y: 20.35 },
  signTile: { tx: 21, ty: 19 },
  signClickBounds: { x1: 20.8, y1: 18.65, x2: 22.2, y2: 20.2 },
  buildingClickBounds: { x1: 13.55, y1: 14.35, x2: 20.45, y2: 19.25 },
} as const;

export const RUMAH_BLOK_BARAT_LAYOUT = {
  scene: 'CLIFF' as const,
  // Rumah Blok Barat (kediaman Maharani CS & Riana GM) di sisi utara jalan masuk Area 2B sebelum KBT1
  building: { tx1: 4, ty1: 12, tx2: 10, ty2: 15 },
  lawnBounds: { tx1: 2, ty1: 8, tx2: 12, ty2: 19 },
  southGardenBounds: { tx1: 3, ty1: 23, tx2: 12, ty2: 25 },
  doorPos: { x: 7.5, y: 16.05 },
  talkPos: { x: 7.5, y: 17.35 },
  signTile: { tx: 9, ty: 17 },
  signClickBounds: { x1: 8.8, y1: 16.65, x2: 10.2, y2: 18.2 },
  buildingClickBounds: { x1: 3.55, y1: 10.35, x2: 11.45, y2: 16.25 },
  shadeTrees: [
    { tx: 3, ty: 10, scale: 1.06 },
    { tx: 7, ty: 9, scale: 1.08 },
    { tx: 11, ty: 10, scale: 1.04 },
    { tx: 2, ty: 13, scale: 1.02 },
    { tx: 2, ty: 17, scale: 0.98 },
    { tx: 12, ty: 14, scale: 1.00 },
    { tx: 4, ty: 24, scale: 1.02 },
    { tx: 11, ty: 24, scale: 0.98 },
  ] as readonly { tx: number; ty: number; scale: number }[],
  ornamentalTrees: [
    { tx: 3.65, ty: 16.55, scale: 0.96, variant: 0 as const },
    { tx: 11.45, ty: 16.55, scale: 0.96, variant: 1 as const },
    { tx: 5.05, ty: 17.65, scale: 0.88, variant: 2 as const },
    { tx: 11.15, ty: 18.85, scale: 0.92, variant: 0 as const },
    { tx: 2.85, ty: 19.25, scale: 0.90, variant: 1 as const },
    { tx: 6.15, ty: 23.85, scale: 0.88, variant: 2 as const },
    { tx: 9.25, ty: 23.85, scale: 0.90, variant: 1 as const },
  ],
  flowerClusters: [
    { tx: 4.35, ty: 16.35, scale: 1.06, variant: 0 as const },
    { tx: 5.35, ty: 16.40, scale: 1.02, variant: 1 as const },
    { tx: 9.65, ty: 16.40, scale: 1.04, variant: 2 as const },
    { tx: 10.65, ty: 16.35, scale: 1.06, variant: 3 as const },
    { tx: 5.65, ty: 18.35, scale: 1.00, variant: 1 as const },
    { tx: 5.75, ty: 19.35, scale: 0.98, variant: 0 as const },
    { tx: 8.35, ty: 18.35, scale: 1.02, variant: 2 as const },
    { tx: 8.45, ty: 19.35, scale: 1.00, variant: 3 as const },
    { tx: 9.55, ty: 19.15, scale: 1.04, variant: 1 as const },
    { tx: 3.45, ty: 18.65, scale: 1.02, variant: 2 as const },
    { tx: 3.35, ty: 14.55, scale: 0.98, variant: 3 as const },
    { tx: 11.55, ty: 12.65, scale: 0.98, variant: 0 as const },
    { tx: 5.15, ty: 23.55, scale: 1.04, variant: 1 as const },
    { tx: 7.45, ty: 23.65, scale: 1.08, variant: 0 as const },
    { tx: 8.45, ty: 23.70, scale: 1.02, variant: 2 as const },
    { tx: 10.35, ty: 23.60, scale: 1.04, variant: 3 as const },
  ],
  ornamentalGrasses: [
    { tx: 3.95, ty: 16.20, scale: 1.00, variant: 1 as const },
    { tx: 4.85, ty: 16.25, scale: 0.96, variant: 0 as const },
    { tx: 10.15, ty: 16.25, scale: 0.98, variant: 2 as const },
    { tx: 11.05, ty: 16.20, scale: 1.02, variant: 1 as const },
    { tx: 5.45, ty: 17.15, scale: 0.94, variant: 2 as const },
    { tx: 8.65, ty: 17.25, scale: 0.96, variant: 0 as const },
    { tx: 3.85, ty: 19.35, scale: 1.04, variant: 1 as const },
    { tx: 4.75, ty: 19.45, scale: 0.96, variant: 2 as const },
    { tx: 10.25, ty: 19.40, scale: 1.02, variant: 0 as const },
    { tx: 11.95, ty: 18.25, scale: 0.98, variant: 1 as const },
    { tx: 3.15, ty: 11.85, scale: 1.02, variant: 2 as const },
    { tx: 5.35, ty: 10.85, scale: 0.96, variant: 0 as const },
    { tx: 9.65, ty: 10.85, scale: 0.96, variant: 1 as const },
    { tx: 11.75, ty: 11.85, scale: 1.02, variant: 2 as const },
    { tx: 3.55, ty: 23.55, scale: 0.96, variant: 0 as const },
    { tx: 6.75, ty: 24.45, scale: 1.00, variant: 2 as const },
    { tx: 9.85, ty: 24.45, scale: 0.98, variant: 1 as const },
    { tx: 11.85, ty: 23.55, scale: 0.96, variant: 0 as const },
  ],
} as const;

export function isMaharaniGardenShadeTreeTile(scene: SceneId, tx: number, ty: number): boolean {
  if (scene !== 'CLIFF') return false;
  return RUMAH_BLOK_BARAT_LAYOUT.shadeTrees.some((t) => t.tx === tx && t.ty === ty);
}

export function stripObjectsInRumahBlokBarat(objects: WorldObject[]): WorldObject[] {
  return objects.filter((o) => {
    if (o.scene !== 'CLIFF') return true;
    const inNorthCourtyard = o.tx >= 1 && o.tx <= 13 && o.ty >= 8 && o.ty <= 19;
    const inSouthGarden = o.tx >= 2 && o.tx <= 13 && o.ty >= 23 && o.ty <= 26;
    const onMainEntryPath = o.tx >= 1 && o.tx <= 15 && o.ty >= 20 && o.ty <= 22;
    return !(inNorthCourtyard || inSouthGarden || onMainEntryPath);
  });
}

function buildCliffMap(): SceneMap {
  // Area 2B: Balanced 1.5x expansion (28x28 -> 42x42, core shifted dx=+7, dy=+7).
  const m = map('CLIFF', 'Area 2B · Tebing dan Bukit Batu', 42, 42, 'MOUNTAIN_ROCK'), g = m.tiles;
  fillRect(g, 0, 0, 41, 2, 'CLIFF_HILL');
  fillRect(g, 0, 3, 41, 3, 'PEAK_CLIFF');
  fillRect(g, 39, 0, 41, 41, 'CLIFF_HILL');
  fillRect(g, 38, 3, 38, 38, 'PEAK_CLIFF');

  // Southern cliff rim split open at tx: 20..22 (bukit terbelah) as exclusive pass to Area 3B
  fillRect(g, 0, 39, 18, 41, 'CLIFF_HILL');
  fillRect(g, 24, 39, 41, 41, 'CLIFF_HILL');
  fillRect(g, 0, 38, 19, 38, 'PEAK_CLIFF');
  fillRect(g, 23, 38, 41, 38, 'PEAK_CLIFF');
  g[39][19] = 'PEAK_CLIFF';
  g[40][19] = 'CLIFF_HILL';
  g[41][19] = 'CLIFF_HILL';
  g[39][23] = 'PEAK_CLIFF';
  g[40][23] = 'CLIFF_HILL';
  g[41][23] = 'CLIFF_HILL';
  fillRect(g, 0, 4, 0, 19, 'PEAK_CLIFF');
  fillRect(g, 0, 23, 0, 37, 'PEAK_CLIFF');

  // Curved protruding cliff spurs & terraced crags
  fillEllipse(g, 14.5, 4.2, 2.2, 1.3, 'PEAK_CLIFF');
  fillEllipse(g, 25.0, 4.6, 2.8, 1.4, 'PEAK_CLIFF');
  fillEllipse(g, 36.8, 13.5, 1.5, 2.4, 'PEAK_CLIFF');
  fillEllipse(g, 36.8, 28.5, 1.5, 2.4, 'PEAK_CLIFF');
  fillEllipse(g, 13.5, 36.8, 2.3, 1.4, 'PEAK_CLIFF');
  fillEllipse(g, 27.5, 36.5, 2.3, 1.4, 'PEAK_CLIFF');

  // Organic mossy rock ledges (including expanded outer basin clearings)
  fillEllipse(g, 10.2, 15.0, 2.2, 1.6, 'MOUNTAIN_MOSS');
  fillEllipse(g, 22.0, 15.8, 2.4, 1.7, 'MOUNTAIN_MOSS');
  fillEllipse(g, 25.2, 25.4, 2.4, 1.6, 'MOUNTAIN_MOSS');
  fillEllipse(g, 11.5, 25.8, 2.2, 1.6, 'MOUNTAIN_MOSS');
  fillEllipse(g, 18.4, 34.5, 1.4, 1.2, 'MOUNTAIN_MOSS');
  fillEllipse(g, 24.0, 34.5, 1.4, 1.2, 'MOUNTAIN_MOSS');
  fillEllipse(g, 6.5, 8.5, 2.4, 1.8, 'MOUNTAIN_MOSS');
  fillEllipse(g, 32.5, 8.8, 2.5, 1.8, 'MOUNTAIN_MOSS');
  fillEllipse(g, 32.0, 32.5, 2.2, 1.6, 'MOUNTAIN_MOSS');

  // Canyon floor & western stair descent aligned with Forest east portal (ty: 20..22)
  fillRect(g, 0, 20, 13, 22, 'DIRT_PATH');
  fillEllipse(g, 16.5, 20.8, 4.8, 2.4, 'RIVER_BANK');
  fillEllipse(g, 19.5, 21.0, 2.6, 7.2, 'RIVER_BANK');
  fillEllipse(g, 25.5, 21.0, 5.2, 2.2, 'RIVER_BANK');
  fillRect(g, 20, 28, 22, 41, 'MOUNTAIN_ROCK');

  // Maharani CS lush grass garden courtyard north of the entry road (tx: 2..12, ty: 8..19) + south border
  fillEllipse(g, 7.2, 14.5, 5.2, 5.4, 'GRASS', ['MOUNTAIN_ROCK', 'MOUNTAIN_MOSS']);
  fillRect(g, 3, 11, 12, 19, 'GRASS');
  fillEllipse(g, 7.5, 24.0, 4.8, 1.5, 'GRASS', ['MOUNTAIN_ROCK', 'MOUNTAIN_MOSS']);

  // Front doorstep apron & footpath connecting Maharani CS house down to main road (ty: 20..22)
  fillRect(g, 6, 16, 8, 16, 'DIRT_PATH');
  fillRect(g, 6, 17, 7, 19, 'DIRT_PATH');

  // Solid collision footprint for Rumah Blok Barat (tx: 4..10, ty: 12..15)
  const rm = RUMAH_BLOK_BARAT_LAYOUT.building;
  fillRect(g, rm.tx1, rm.ty1, rm.tx2, rm.ty1 + 1, 'HOUSE_ROOF');
  fillRect(g, rm.tx1, rm.ty1 + 2, rm.tx2, rm.ty2, 'HOUSE_WALL');

  g[19][2] = 'SIGN';
  g[RUMAH_BLOK_BARAT_LAYOUT.signTile.ty][RUMAH_BLOK_BARAT_LAYOUT.signTile.tx] = 'SIGN';
  m.portals = [
    { x1: 0, y1: 19.6, x2: 0.85, y2: 22.4, targetScene: 'FOREST', spawnX: 40.2, spawnY: 21.0 },
    { x1: 19.6, y1: 41.1, x2: 22.4, y2: 42, targetScene: 'AREA_3B', spawnX: 63.0, spawnY: 1.8 },
  ];
  m.interactZones = [];
  return m;
}

function buildArcadeArenaMap(): SceneMap {
  // Arena Duel Arcade: terinspirasi desain Area 2B (42x42) dengan lantai terbuka luas dan pembatas ring di seluruh tepi.
  const m = map('ARCADE_ARENA', 'Arcade Arena · Area 2B Ring', 42, 42, 'MOUNTAIN_ROCK'),
    g = m.tiles;

  // Border tebing batu di luar ring (tepi arena)
  fillRect(g, 0, 0, 41, 2, 'CLIFF_HILL');
  fillRect(g, 0, 3, 41, 3, 'PEAK_CLIFF');
  fillRect(g, 0, 39, 41, 41, 'CLIFF_HILL');
  fillRect(g, 0, 38, 41, 38, 'PEAK_CLIFF');
  fillRect(g, 0, 3, 1, 38, 'PEAK_CLIFF');
  fillRect(g, 40, 3, 41, 38, 'PEAK_CLIFF');

  // Lantai terbuka Area 2B (lumut batu & jalur pasir batu yang leluasa dilari)
  fillEllipse(g, 10.2, 13.0, 2.8, 2.0, 'MOUNTAIN_MOSS');
  fillEllipse(g, 31.8, 13.0, 2.8, 2.0, 'MOUNTAIN_MOSS');
  fillEllipse(g, 10.2, 29.0, 2.8, 2.0, 'MOUNTAIN_MOSS');
  fillEllipse(g, 31.8, 29.0, 2.8, 2.0, 'MOUNTAIN_MOSS');
  fillEllipse(g, 21.0, 9.5, 3.2, 1.8, 'MOUNTAIN_MOSS');
  fillEllipse(g, 21.0, 32.5, 3.2, 1.8, 'MOUNTAIN_MOSS');

  fillEllipse(g, 21.0, 21.0, 8.2, 4.6, 'RIVER_BANK');
  fillEllipse(g, 11.0, 21.0, 4.5, 2.8, 'DIRT_PATH');
  fillEllipse(g, 31.0, 21.0, 4.5, 2.8, 'DIRT_PATH');

  m.portals = [];
  m.interactZones = [];
  return m;
}



export const TAMBAK_MINA_JAYA_LAYOUT = {
  scene: 'AREA_3A' as const,
  // Rumah Petambak Tambak Mina Jaya (sebelah kanan sungai saluran tambak): 6x4 tile
  building: { tx1: 79, ty1: 2, tx2: 84, ty2: 5 },
  // Dermaga kayu kecil selatan tanggul timur
  jetty: { tx1: 80, ty1: 18, tx2: 81, ty2: 20 },
  wahyuPos: { x: 81.5, y: 6.85 },
  talkPos: { x: 81.5, y: 7.65 },
  buildingClickBounds: { x1: 78.5, y1: 0.8, x2: 85.4, y2: 6.4 },
  wahyuClickBounds: { x1: 80.5, y1: 5.0, x2: 82.5, y2: 7.35 },
} as const;

function buildArea3AMap(): SceneMap {
  // AREA 3A: Balanced 1.5x expansion (62x28 -> 93x42, tambak complex shifted dx=+15, dy=+7).
  const m = map('AREA_3A', 'AREA 3A · Pantai & Tambak', 93, 42, 'GRASS');
  const g = m.tiles;

  fillRect(g, 0, 0, 92, 0, 'FENCE');
  fillRect(g, 0, 0, 0, 10, 'FENCE');
  fillRect(g, 92, 0, 92, 18, 'FENCE');

  // Extended coastal dark-grass dunes framing the wider western shoreline
  fillEllipse(g, 25.5, 4.5, 5.2, 2.2, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 35.5, 4.2, 5.8, 2.4, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 44.5, 4.0, 4.8, 2.0, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 80.5, 4.2, 5.4, 2.2, 'DARK_GRASS', ['GRASS']);

  // Wider golden western sandy beach (tx: 1..43) curving down toward the bay
  fillRect(g, 1, 2, 10, 8, 'BEACH_SAND');
  fillRect(g, 14, 2, 43, 10, 'BEACH_SAND');
  fillRect(g, 18, 11, 41, 11, 'BEACH_SAND');
  fillRect(g, 22, 12, 39, 12, 'BEACH_SAND');
  fillRect(g, 26, 13, 35, 13, 'BEACH_SAND');
  fillRect(g, 29, 14, 33, 14, 'BEACH_SAND');
  fillEllipse(g, 27.5, 8.6, 4.2, 1.0, 'BEACH_SAND', ['GRASS', 'DARK_GRASS']);

  // Transition dirt path from beach into northern tambak dike
  fillRect(g, 41, 8, 46, 9, 'DIRT_PATH');
  fillRect(g, 40, 9, 43, 9, 'BEACH_SAND');

  // Right coastal grass peninsula holding the 3 aquaculture ponds (tx: 46..91, ty: 1..18)
  fillRect(g, 46, 1, 91, 18, 'GRASS');
  fillEllipse(g, 47.8, 13.2, 1.8, 2.2, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 56.0, 17.2, 3.5, 1.1, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 78.5, 14.6, 6.2, 2.2, 'DARK_GRASS', ['GRASS']);

  // 2-lane asphalt avenue continuing straight south from Area 0 cliff stairs (tx: 65..66, ty: 0..18) down to ocean pier
  fillRect(g, 65, 0, 66, 18, 'ASPHALT_ROAD');

  // Dike footpaths & former tambak embankments aligned with Area 0 road (65..66) & outfall (70..72)
  fillRect(g, 46, 8, 64, 8, 'DIRT_PATH');
  fillRect(g, 67, 8, 90, 8, 'DIRT_PATH');
  fillRect(g, 47, 9, 48, 16, 'DIRT_PATH');
  fillRect(g, 48, 15, 64, 16, 'DIRT_PATH');
  fillRect(g, 67, 12, 78, 12, 'DIRT_PATH');
  fillRect(g, 67, 17, 84, 17, 'DIRT_PATH');

  fillRect(g, 49, 9, 60, 14, 'RIVER_BANK');
  fillRect(g, 68, 9, 76, 12, 'RIVER_BANK');
  fillRect(g, 68, 13, 76, 17, 'RIVER_BANK');
  fillRect(g, 68, 12, 76, 12, 'DIRT_PATH');
  fillRect(g, 68, 17, 76, 17, 'DIRT_PATH');

  fillRect(g, 50, 10, 59, 13, 'TAMBAK_POND');
  fillRect(g, 69, 9, 75, 11, 'TAMBAK_POND');
  fillRect(g, 69, 14, 75, 16, 'TAMBAK_POND');

  // Freshwater outfall receiving Area 0 southern lagoon overflow (tx: 70..72, ty: 0..7)
  fillRect(g, 70, 0, 72, 0, 'WATER');
  fillRect(g, 70, 1, 72, 7, 'RIVER_WATER');
  fillRect(g, 69, 1, 69, 7, 'RIVER_BANK');
  fillRect(g, 73, 1, 73, 7, 'RIVER_BANK');

  // Expansive southern & western sea waters
  fillRect(g, 0, 19, 92, 41, 'OCEAN_WATER');
  fillRect(g, 0, 15, 45, 18, 'OCEAN_WATER');
  const northOceanRows: [number, number, number][] = [
    [10, 44, 45],
    [11, 42, 45],
    [12, 40, 45],
    [13, 0, 29],
    [13, 36, 45],
    [14, 0, 29],
    [14, 33, 45],
    [17, 46, 47],
    [18, 46, 49],
  ];
  for (const [y, x1, x2] of northOceanRows) {
    fillRect(g, x1, y, x2, y, 'OCEAN_WATER');
  }

  // Western River entering straight from AREA 4A (tx: 11..13, ty: 0) and flaring into a broad estuary to tx: 0
  const area3AEstuaryRows: [number, number, number][] = [
    [0, 11, 13],
    [1, 11, 13],
    [2, 11, 13],
    [3, 11, 13],
    [4, 11, 13],
    [5, 11, 13],
    [6, 11, 13],
    [7, 11, 13],
    [8, 11, 13],
    [9, 10, 14],
    [10, 8, 15],
    [11, 0, 19],
    [12, 0, 23],
    [13, 0, 27],
  ];
  for (const [y, x1, x2] of area3AEstuaryRows) {
    fillRect(g, x1, y, x2, y, 'RIVER_WATER');
  }

  // Sequential hydrological network aligned with Area 0 road (65..66) & outfall (70..72)
  fillRect(g, 70, 8, 72, 8, 'WOOD_BRIDGE');
  g[12][72] = 'WOOD_BRIDGE';
  g[13][72] = 'RIVER_WATER';

  g[14][68] = 'RIVER_WATER';
  g[14][67] = 'RIVER_WATER';
  fillRect(g, 65, 14, 66, 14, 'WOOD_BRIDGE');
  g[14][64] = 'RIVER_WATER';
  g[14][63] = 'RIVER_WATER';
  g[14][62] = 'RIVER_WATER';
  g[14][61] = 'RIVER_WATER';
  g[13][61] = 'RIVER_WATER';
  g[12][61] = 'RIVER_WATER';
  g[12][60] = 'RIVER_WATER';

  g[12][49] = 'RIVER_WATER';
  fillRect(g, 47, 12, 48, 12, 'WOOD_BRIDGE');
  g[11][46] = 'BEACH_SAND';
  g[13][46] = 'BEACH_SAND';
  g[12][46] = 'RIVER_WATER';

  // Coastal footbridges & beach/ocean piers
  fillRect(g, 11, 8, 13, 8, 'WOOD_BRIDGE');
  fillRect(g, 31, 15, 32, 17, 'WOOD_BRIDGE');
  fillRect(g, 65, 19, 66, 20, 'WOOD_BRIDGE');

  // Tambak Mina Jaya complex (right side of freshwater outfall river, tx: 79..84, ty: 2..5) + front yard & small coastal jetty
  const { building: tmjB, jetty: tmjJ } = TAMBAK_MINA_JAYA_LAYOUT;
  fillRect(g, tmjB.tx1, tmjB.ty2 + 1, tmjB.tx2, tmjB.ty2 + 2, 'DIRT_PATH');
  fillRect(g, tmjB.tx1, tmjB.ty1, tmjB.tx2, tmjB.ty1 + 1, 'HOUSE_ROOF');
  fillRect(g, tmjB.tx1, tmjB.ty1 + 2, tmjB.tx2, tmjB.ty2, 'HOUSE_WALL');
  fillRect(g, tmjJ.tx1, tmjJ.ty1, tmjJ.tx2, tmjJ.ty2, 'WOOD_BRIDGE');

  g[9][34] = 'SIGN';
  g[9][64] = 'SIGN';
  g[17][64] = 'SIGN';

  m.portals = [
    { x1: 64.5, y1: 0, x2: 67.5, y2: 0.9, targetScene: 'FARM', spawnX: 15.0, spawnY: 40.0 },
  ];
  m.interactZones = [];
  return m;
}

export const TERNAK_SENO_LAYOUT = {
  scene: 'AREA_3A_WEST' as const,
  // Rumah Peternak Ternak Seno: 6x4 tile (seukuran rumah pemain)
  building: { tx1: 32, ty1: 31, tx2: 37, ty2: 34 },
  // Kandang memanjang ke selatan di sebelah KIRI bangunan: 7x14 = 98 tile (~4.08x luas rumah)
  kandang: { tx1: 23, ty1: 30, tx2: 29, ty2: 43 },
  fenceRows: [30, 34, 38, 43] as const,
  paddocks: {
    KAMBING_JAWA: { tx1: 24, ty1: 31, tx2: 28, ty2: 33 },
    DOMBA: { tx1: 24, ty1: 35, tx2: 28, ty2: 37 },
    SAPI_LOKAL: { tx1: 24, ty1: 39, tx2: 28, ty2: 42 },
  },
  senoPos: { x: 34.5, y: 35.85 },
  talkPos: { x: 34.5, y: 36.65 },
  buildingClickBounds: { x1: 31.6, y1: 29.8, x2: 38.4, y2: 35.4 },
  senoClickBounds: { x1: 33.6, y1: 34.0, x2: 35.4, y2: 36.3 },
} as const;

export function isTernakSenoKandangTile(scene: SceneId, tx: number, ty: number): boolean {
  if (scene !== 'AREA_3A_WEST') return false;
  const k = TERNAK_SENO_LAYOUT.kandang;
  return tx >= k.tx1 && tx <= k.tx2 && ty >= k.ty1 && ty <= k.ty2;
}

export const POS_JAGA_LAYOUT = {
  scene: 'AREA_3A_WEST' as const,
  // Pos Penjagaan Bukit Kalabas (Area 4B, sisi utara jalan timur menuju Area 1A): 4x3 tile
  building: { tx1: 32, ty1: 50, tx2: 35, ty2: 52 },
  bangDwiPos: { x: 34.0, y: 53.65 },
  doorPos: { x: 34.0, y: 53.15 },
  talkPos: { x: 34.0, y: 54.1 },
  buildingClickBounds: { x1: 31.6, y1: 49.0, x2: 36.4, y2: 53.35 },
} as const;

export const BALAI_DESA_LAYOUT = {
  scene: 'AREA_1A' as const,
  building: { tx1: 25, ty1: 5, tx2: 30, ty2: 8 },
  doorPos: { x: 28.0, y: 9.25 },
  talkPos: { x: 28.0, y: 9.85 },
  buildingClickBounds: { x1: 24.4, y1: 4.3, x2: 31.6, y2: 9.25 },
} as const;

export const PT3_LAYOUT = {
  scene: 'AREA_1A' as const,
  // PT3 (Paguyuban Tani Ternak & Tambak) di barat daya Alun-Alun (tx: 4..11, ty: 26..29)
  building: { tx1: 4, ty1: 26, tx2: 11, ty2: 29 },
  doorPos: { x: 7.5, y: 30.15 },
  talkPos: { x: 7.5, y: 31.15 },
  buildingClickBounds: { x1: 3.4, y1: 24.8, x2: 11.6, y2: 30.3 },
} as const;

export function stripObjectsInPt3(objects: WorldObject[]): WorldObject[] {
  return objects.filter((o) => {
    if (o.scene !== 'AREA_1A') return true;
    return !(o.tx >= 3 && o.tx <= 12 && o.ty >= 25 && o.ty <= 31);
  });
}

export const ARCADE_BUILDING_LAYOUT = {
  scene: 'AREA_1A' as const,
  // Arcade (AVG by TMD) di tenggara Alun-Alun (tx: 37..44, ty: 18..21)
  building: { tx1: 37, ty1: 18, tx2: 44, ty2: 21 },
  doorPos: { x: 40.5, y: 22.15 },
  talkPos: { x: 40.5, y: 23.0 },
  buildingClickBounds: { x1: 36.2, y1: 16.0, x2: 45.8, y2: 22.5 },
} as const;

export const RUMAH_JONI_LAYOUT = {
  scene: 'AREA_1D' as const,
  // Rumah Bu Nurwati & Joni di Area 1B sisi timur jalan sebelum tikungan (tx: 37..42, ty: 33..36)
  building: { tx1: 37, ty1: 33, tx2: 42, ty2: 36 },
  doorPos: { x: 40.8, y: 37.15 },
  talkPos: { x: 40.8, y: 37.85 },
  buildingClickBounds: { x1: 36.4, y1: 31.4, x2: 43.6, y2: 37.25 },
} as const;

export function stripObjectsInRumahJoni(objects: WorldObject[]): WorldObject[] {
  return objects.filter((o) => {
    if (o.scene !== 'AREA_1D') return true;
    return !(o.tx >= 36 && o.tx <= 43 && o.ty >= 32 && o.ty <= 37);
  });
}

function buildArea3AWestMap(): SceneMap {
  // AREA 4B · Lembah Barat: Balanced 1.5x expansion (28x56 -> 42x84, core shifted dx=+7, dy=+14).
  const m = map('AREA_3A_WEST', 'AREA 4B · Lembah Barat', 42, 84, 'GRASS');
  const g = m.tiles;

  fillRect(g, 0, 0, 39, 0, 'FENCE');
  fillRect(g, 0, 83, 39, 83, 'FENCE');
  fillRect(g, 0, 0, 0, 83, 'FENCE');
  // Rising east retaining cliff escarpment ascending toward higher Area 1B (north) & Area 1A (south)
  fillRect(g, 40, 0, 41, 83, 'PEAK_CLIFF');

  // Curved natural dark-grass meadow hills across the tall 42x84 valley + lush pasture surrounding Ternak Seno
  fillEllipse(g, 14.5, 8.5, 5.2, 3.2, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 29.5, 9.0, 5.4, 3.2, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 17.5, 32.0, 3.0, 5.8, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 26.5, 27.2, 6.2, 2.4, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 35.0, 37.5, 4.8, 10.5, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 28.5, 47.0, 7.2, 3.6, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 17.5, 46.5, 2.8, 4.5, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 17.5, 62.5, 3.8, 3.5, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 29.0, 62.5, 4.6, 3.2, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 18.5, 76.5, 5.2, 3.4, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 31.5, 75.5, 4.8, 3.4, 'DARK_GRASS', ['GRASS']);

  // Pertigaan (T-junction) aligned with Area 1A west road (tx: 20..21, ty: 54..55)
  fillRect(g, 20, 2, 21, 53, 'DIRT_PATH');
  fillRect(g, 20, 56, 21, 83, 'DIRT_PATH');
  fillRect(g, 20, 54, 41, 55, 'ASPHALT_ROAD');

  // Ternak Seno Complex in middle Area 4B (tx: 22..37, ty: 29..43)
  // 1. Connecting dirt lane from main N-S road to Ternak Seno yard
  fillRect(g, 22, 29, 35, 29, 'DIRT_PATH');
  fillRect(g, 30, 29, 31, 36, 'DIRT_PATH');
  fillRect(g, 30, 35, 37, 36, 'DIRT_PATH');

  // 2. Kandang memanjang ke selatan di sebelah kiri bangunan (tx: 23..29, ty: 30..43 -> 7x14 = 98 tiles)
  const { kandang, fenceRows, building } = TERNAK_SENO_LAYOUT;
  fillRect(g, kandang.tx1 + 1, kandang.ty1 + 1, kandang.tx2 - 1, kandang.ty2 - 1, 'GRASS');
  fillEllipse(g, 26.0, 32.0, 2.0, 1.0, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 26.0, 36.0, 2.0, 1.0, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 26.0, 40.5, 2.0, 1.3, 'DARK_GRASS', ['GRASS']);
  fillRect(g, kandang.tx1, kandang.ty1, kandang.tx1, kandang.ty2, 'FENCE');
  fillRect(g, kandang.tx2, kandang.ty1, kandang.tx2, kandang.ty2, 'FENCE');
  for (const row of fenceRows) {
    fillRect(g, kandang.tx1, row, kandang.tx2, row, 'FENCE');
  }

  // 3. Bangunan rumah peternak Ternak Seno (tx: 32..37, ty: 31..34 -> 6x4 = 24 tiles)
  fillRect(g, building.tx1, building.ty1, building.tx2, building.ty1 + 1, 'HOUSE_ROOF');
  fillRect(g, building.tx1, building.ty1 + 2, building.tx2, building.ty2, 'HOUSE_WALL');

  // 4. Pos Jaga Bukit Kalabas milik Bang Dwi (tx: 32..35, ty: 50..52) + halaman depan menyambung jalan aspal
  const pj = POS_JAGA_LAYOUT.building;
  fillRect(g, pj.tx1, pj.ty2 + 1, pj.tx2, pj.ty2 + 1, 'DIRT_PATH');
  fillRect(g, pj.tx1, pj.ty1, pj.tx2, pj.ty1, 'HOUSE_ROOF');
  fillRect(g, pj.tx1, pj.ty1 + 1, pj.tx2, pj.ty2, 'HOUSE_WALL');

  // 5. Dua Petak Lahan Pertanian 6x8 Berdampingan di Selatan Jalan Aspal Area 4B
  // Jalan setapak inspeksi tengah & akses langsung dari jalan aspal (tx: 25..26, tx: 29..30, tx: 33..34)
  fillRect(g, 29, 56, 30, 66, 'DIRT_PATH');
  fillRect(g, 25, 56, 26, 57, 'DIRT_PATH');
  fillRect(g, 33, 56, 34, 57, 'DIRT_PATH');

  // Blok Barat (6x8 tile: tx: 23..28, ty: 58..65)
  fillRect(g, 23, 58, 28, 65, 'FARM_ZONE');

  // Blok Timur (6x8 tile: tx: 31..36, ty: 58..65)
  fillRect(g, 31, 58, 36, 65, 'FARM_ZONE');

  // Pagar pembatas perimeter luar dengan bukaan gerbang masuk yang lega
  fillRect(g, 22, 58, 22, 65, 'FENCE');
  fillRect(g, 37, 58, 37, 65, 'FENCE');
  // Pagar utara dengan gerbang masuk terbuka di tx: 25..26 dan tx: 33..34
  fillRect(g, 22, 57, 24, 57, 'FENCE');
  fillRect(g, 27, 57, 28, 57, 'FENCE');
  fillRect(g, 31, 57, 32, 57, 'FENCE');
  fillRect(g, 35, 57, 37, 57, 'FENCE');
  // Pagar selatan
  fillRect(g, 22, 66, 28, 66, 'FENCE');
  fillRect(g, 31, 66, 37, 66, 'FENCE');
  // Pagar lorong tengah (tx: 29 dan tx: 30) dengan bukaan gerbang samping di ty: 61..62
  fillRect(g, 29, 58, 29, 60, 'FENCE');
  fillRect(g, 29, 63, 29, 65, 'FENCE');
  fillRect(g, 30, 58, 30, 60, 'FENCE');
  fillRect(g, 30, 63, 30, 65, 'FENCE');

  // Continuous River: Westward from east cliff (tx: 41, ty: 21..23) -> Bridge over dirt road -> Turn south to AREA 4A (tx: 11..13, ty: 83)
  for (let tx = 13; tx <= 41; tx++) {
    const wave = tx >= 18 && tx <= 24 ? 0 : tx < 18 ? 1 : Math.round(Math.sin((tx - 25) * 0.35) * 0.5);
    const y1 = 21 + wave;
    const y2 = 23 + wave;
    if (tx <= 39 && tx !== 20 && tx !== 21) {
      if (g[y1 - 1]?.[tx] === 'GRASS' || g[y1 - 1]?.[tx] === 'DARK_GRASS') g[y1 - 1][tx] = 'RIVER_BANK';
      if (g[y2 + 1]?.[tx] === 'GRASS' || g[y2 + 1]?.[tx] === 'DARK_GRASS') g[y2 + 1][tx] = 'RIVER_BANK';
    }
    fillRect(g, tx, y1, tx, y2, 'RIVER_WATER');
  }
  fillRect(g, 12, 22, 13, 25, 'RIVER_WATER');
  fillRect(g, 11, 23, 12, 25, 'RIVER_WATER');
  for (let ty = 25; ty <= 83; ty++) {
    const xWave = ty >= 78 ? 0 : Math.round(Math.sin((ty - 26) * 0.2) * 0.6);
    const x1 = 11 + xWave;
    const x2 = 13 + xWave;
    if (ty <= 82) {
      if (g[ty][x1 - 1] === 'GRASS' || g[ty][x1 - 1] === 'DARK_GRASS') g[ty][x1 - 1] = 'RIVER_BANK';
      if (g[ty][x2 + 1] === 'GRASS' || g[ty][x2 + 1] === 'DARK_GRASS') g[ty][x2 + 1] = 'RIVER_BANK';
    }
    fillRect(g, x1, ty, x2, ty, 'RIVER_WATER');
  }
  fillRect(g, 20, 21, 21, 23, 'WOOD_BRIDGE');

  g[53][39] = 'SIGN';
  g[80][19] = 'SIGN';

  m.portals = [
    { x1: 41.1, y1: 53.5, x2: 42, y2: 56.5, targetScene: 'AREA_1A', spawnX: 1.8, spawnY: 13.0 },
    { x1: 19.6, y1: 83.1, x2: 22.4, y2: 84, targetScene: 'PEAK', spawnX: 21.0, spawnY: 1.8 },
  ];
  m.interactZones = [{ id: 'STREAM', x1: 22.0, y1: 20.2, x2: 26.5, y2: 24.6 }];
  return m;
}

function buildArea3BMap(): SceneMap {
  // AREA 3B: Balanced 1.5x expansion (62x28 -> 93x42, core shifted dx=+15, dy=+7).
  const m = map('AREA_3B', 'AREA 3B · Tebing & Bukit Pasir', 93, 42, 'BEACH_SAND');
  const g = m.tiles;

  // Western rock boundary separating Area 3B cleanly from Area 3A
  fillRect(g, 0, 0, 1, 41, 'CLIFF_HILL');
  fillRect(g, 2, 0, 2, 41, 'PEAK_CLIFF');
  fillEllipse(g, 3.8, 12.5, 1.5, 2.8, 'PEAK_CLIFF');
  fillEllipse(g, 3.8, 28.5, 1.5, 2.8, 'PEAK_CLIFF');

  // Towering northern rock cliff wall split open at tx: 62..64 (bukit terbelah) to Area 2B
  fillRect(g, 0, 0, 60, 2, 'CLIFF_HILL');
  fillRect(g, 0, 3, 60, 3, 'PEAK_CLIFF');
  fillRect(g, 66, 0, 92, 2, 'CLIFF_HILL');
  fillRect(g, 66, 3, 92, 3, 'PEAK_CLIFF');
  fillRect(g, 61, 0, 61, 4, 'PEAK_CLIFF');
  fillRect(g, 65, 0, 65, 4, 'PEAK_CLIFF');
  fillEllipse(g, 59.5, 4.2, 1.8, 1.4, 'PEAK_CLIFF');
  fillEllipse(g, 66.8, 4.4, 1.9, 1.4, 'PEAK_CLIFF');

  // Eastern rock cliff escarpment & jagged headlands
  fillRect(g, 89, 0, 92, 41, 'CLIFF_HILL');
  fillRect(g, 88, 3, 88, 39, 'PEAK_CLIFF');
  fillEllipse(g, 86.6, 12.8, 1.8, 2.6, 'PEAK_CLIFF');
  fillEllipse(g, 86.8, 23.5, 1.6, 2.4, 'PEAK_CLIFF');
  fillEllipse(g, 86.0, 32.8, 2.1, 2.0, 'PEAK_CLIFF');

  // Protruding northern cliff crags & rocky foothills
  fillEllipse(g, 16.5, 4.4, 3.0, 1.4, 'PEAK_CLIFF');
  fillEllipse(g, 34.0, 4.6, 3.4, 1.5, 'PEAK_CLIFF');
  fillEllipse(g, 49.5, 4.2, 2.6, 1.3, 'PEAK_CLIFF');
  fillEllipse(g, 76.5, 4.4, 2.4, 1.3, 'PEAK_CLIFF');

  // Southern dune-cliff border keeping exploration cleanly within the 93x42 basin
  fillRect(g, 0, 41, 92, 41, 'CLIFF_HILL');
  fillEllipse(g, 12.5, 40.3, 3.8, 1.1, 'PEAK_CLIFF');
  fillEllipse(g, 33.5, 40.5, 3.2, 1.0, 'PEAK_CLIFF');
  fillEllipse(g, 55.5, 40.4, 3.4, 1.1, 'PEAK_CLIFF');
  fillEllipse(g, 76.5, 40.2, 3.2, 1.1, 'PEAK_CLIFF');

  // Natural rocky floor inside the split-hill cleft & KBT overlook terrace (+15, +7)
  fillRect(g, 62, 0, 64, 11, 'MOUNTAIN_ROCK');
  fillEllipse(g, 63.0, 13.2, 2.6, 1.4, 'MOUNTAIN_ROCK');
  fillEllipse(g, 55.0, 15.6, 3.8, 2.1, 'MOUNTAIN_ROCK');
  fillEllipse(g, 23.5, 13.0, 3.2, 1.5, 'MOUNTAIN_ROCK');
  fillEllipse(g, 69.0, 19.2, 2.4, 2.2, 'MOUNTAIN_ROCK');

  // Sparse grass tufts sheltered near rock outcrops & dune hollows
  fillEllipse(g, 24.8, 17.8, 2.6, 1.6, 'GRASS', ['BEACH_SAND']);
  fillEllipse(g, 24.6, 17.9, 1.3, 0.8, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 35.5, 24.8, 2.8, 1.6, 'GRASS', ['BEACH_SAND']);
  fillEllipse(g, 36.0, 24.9, 1.4, 0.9, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 46.5, 16.5, 2.2, 1.3, 'GRASS', ['BEACH_SAND']);
  fillEllipse(g, 58.2, 22.8, 2.4, 1.5, 'GRASS', ['BEACH_SAND']);
  fillEllipse(g, 58.0, 22.8, 1.2, 0.8, 'DARK_GRASS', ['GRASS']);
  fillEllipse(g, 67.2, 26.4, 2.1, 1.4, 'GRASS', ['BEACH_SAND']);
  fillEllipse(g, 29.5, 29.6, 2.3, 1.2, 'GRASS', ['BEACH_SAND']);
  fillEllipse(g, 11.5, 12.0, 2.2, 1.4, 'GRASS', ['BEACH_SAND']);
  fillEllipse(g, 79.5, 31.5, 2.4, 1.4, 'GRASS', ['BEACH_SAND']);

  m.portals = [
    { x1: 61.6, y1: 0, x2: 64.4, y2: 0.9, targetScene: 'CLIFF', spawnX: 21.0, spawnY: 39.8 },
  ];
  m.interactZones = [];
  return m;
}

export const SCENE_MAPS: Record<SceneId, SceneMap> = {
  FARM: buildFarmMap(),
  HOUSE: buildHouseMap(),
  AREA_1A: buildArea1AMap(),
  AREA_1D: buildArea1DMap(),
  AREA_3A: buildArea3AMap(),
  AREA_3B: buildArea3BMap(),
  AREA_3A_WEST: buildArea3AWestMap(),
  FOREST: buildForestMap(),
  ORCHARD: buildOrchardMap(),
  LAB: buildLabMap(),
  PEAK: buildPeakMap(),
  CLIFF: buildCliffMap(),
  ARCADE_ARENA: buildArcadeArenaMap(),
};

export const ARCADE_HOUSE_PRICE = 1_750_000;
export const ARCADE_PLOT_PRICE = 50_000;

export type FarmZoneAssetKey = 'north' | 'central' | 'south';

export const FARM_LAND_ZONES: Record<
  FarmZoneAssetKey,
  {
    key: FarmZoneAssetKey;
    name: string;
    desc: string;
    tx1: number;
    ty1: number;
    tx2: number;
    ty2: number;
    totalPlots: number;
    requiresRobotBuild?: boolean;
  }
> = {
  north: {
    key: 'north',
    name: 'Lahan Pertanian Utara',
    desc: 'Petak subur bagian atas kebun (8×5 petak)',
    tx1: 5,
    ty1: 8,
    tx2: 12,
    ty2: 12,
    totalPlots: 40,
  },
  central: {
    key: 'central',
    name: 'Lahan Pertanian Tengah',
    desc: 'Petak strategis bagian tengah kebun (10×6 petak)',
    tx1: 3,
    ty1: 16,
    tx2: 12,
    ty2: 21,
    totalPlots: 60,
  },
  south: {
    key: 'south',
    name: 'Lahan Pertanian Selatan',
    desc: 'Petak ekspansi Robot Mecha bagian bawah (10×8 petak)',
    tx1: 3,
    ty1: 25,
    tx2: 12,
    ty2: 32,
    totalPlots: 80,
    requiresRobotBuild: true,
  },
};

export function getNormalizedSoldAssets(
  soldAssets?: SoldAssetsState,
  expandedFarmBuilt = false
): {
  house: boolean;
  northSoldCount: number;
  centralSoldCount: number;
  southSoldCount: number;
} {
  const clamp = (val: unknown, max: number) =>
    typeof val === 'number' && Number.isFinite(val)
      ? Math.max(0, Math.min(max, Math.floor(val)))
      : 0;

  const northSoldCount =
    typeof soldAssets?.northSoldCount === 'number'
      ? clamp(soldAssets.northSoldCount, FARM_LAND_ZONES.north.totalPlots)
      : soldAssets?.northLand
      ? FARM_LAND_ZONES.north.totalPlots
      : 0;

  const centralSoldCount =
    typeof soldAssets?.centralSoldCount === 'number'
      ? clamp(soldAssets.centralSoldCount, FARM_LAND_ZONES.central.totalPlots)
      : soldAssets?.centralLand
      ? FARM_LAND_ZONES.central.totalPlots
      : 0;

  const southSoldCount = expandedFarmBuilt
    ? typeof soldAssets?.southSoldCount === 'number'
      ? clamp(soldAssets.southSoldCount, FARM_LAND_ZONES.south.totalPlots)
      : soldAssets?.southLand
      ? FARM_LAND_ZONES.south.totalPlots
      : 0
    : 0;

  return {
    house: Boolean(soldAssets?.house),
    northSoldCount,
    centralSoldCount,
    southSoldCount,
  };
}

function getFarmZonePlotCoords(zoneKey: FarmZoneAssetKey): Array<{ tx: number; ty: number }> {
  const z = FARM_LAND_ZONES[zoneKey];
  const coords: Array<{ tx: number; ty: number }> = [];
  for (let ty = z.ty1; ty <= z.ty2; ty++) {
    for (let tx = z.tx1; tx <= z.tx2; tx++) {
      coords.push({ tx, ty });
    }
  }
  return coords;
}

export function syncFarmAssets(
  expandedFarmBuilt: boolean,
  soldAssets?: SoldAssetsState
): void {
  const tiles = SCENE_MAPS.FARM.tiles;
  const norm = getNormalizedSoldAssets(soldAssets, expandedFarmBuilt);

  // 1. Sync Farmhouse tiles (tx: 3..8, ty: 2..5)
  if (norm.house) {
    fillRect(tiles, 3, 2, 8, 5, 'GRASS');
  } else {
    fillRect(tiles, 3, 2, 8, 3, 'HOUSE_ROOF');
    fillRect(tiles, 3, 4, 8, 5, 'HOUSE_WALL');
    tiles[5][5] = 'DOOR';
  }

  // 2. Sync North & Central plots
  const northCoords = getFarmZonePlotCoords('north');
  const northActiveCount = northCoords.length - norm.northSoldCount;
  northCoords.forEach(({ tx, ty }, idx) => {
    tiles[ty][tx] = idx < northActiveCount ? 'FARM_ZONE' : 'GRASS';
  });

  const centralCoords = getFarmZonePlotCoords('central');
  const centralActiveCount = centralCoords.length - norm.centralSoldCount;
  centralCoords.forEach(({ tx, ty }, idx) => {
    tiles[ty][tx] = idx < centralActiveCount ? 'FARM_ZONE' : 'GRASS';
  });

  // 3. Sync South (Expanded) plots
  const { tx1, ty1 } = EXPANDED_FARM_BED_BOUNDS;
  const southCoords = getFarmZonePlotCoords('south');
  if (!expandedFarmBuilt) {
    southCoords.forEach(({ tx, ty }) => {
      tiles[ty][tx] = farmExpandedBaselineTiles[ty - ty1]?.[tx - tx1] ?? 'GRASS';
    });
  } else {
    const southActiveCount = southCoords.length - norm.southSoldCount;
    southCoords.forEach(({ tx, ty }, idx) => {
      tiles[ty][tx] =
        idx < southActiveCount
          ? 'FARM_ZONE'
          : farmExpandedBaselineTiles[ty - ty1]?.[tx - tx1] ?? 'GRASS';
    });
  }
}

export function syncExpandedFarmZone(
  expanded: boolean,
  soldAssets?: SoldAssetsState
): void {
  syncFarmAssets(expanded, soldAssets);
}

const LAB_KALABAS_DROP_SPOTS: [number, number][] = [
  [11, 11], [14, 18], [11, 20], [14, 23], [11, 27], [18, 31],
  [38, 11], [35, 15], [38, 20], [35, 23], [38, 27], [31, 31],
];

function makeObj(
  scene: SceneId,
  tx: number,
  ty: number,
  kind: WorldObject['kind'],
  id: string,
  itemId?: string,
  label?: string
): WorldObject {
  return {
    id,
    scene,
    tx,
    ty,
    kind,
    ...(itemId ? { itemId } : {}),
    hp: kind === 'FRUIT_TREE' ? 99 : kind === 'TREE' ? 4 : kind === 'ROCK' ? 3 : 1,
    maxHp: kind === 'FRUIT_TREE' ? 99 : kind === 'TREE' ? 4 : kind === 'ROCK' ? 3 : 1,
    ...(kind === 'FRUIT_TREE' ? { harvestReady: true, regrowTimer: 0 } : {}),
    ...(label ? { label } : {}),
  };
}

export function createForestSceneObjects(startSeq = 200): WorldObject[] {
  const objs: WorldObject[] = [];
  let seq = startSeq;
  // Area 2A Woodland: Spaced timber & fruit trees with open walking lanes (>= 2 tile clearance around paths/forage)
  const trees: [number, number][] = [
    // North-west canopy
    [3, 3], [7, 2], [11, 5], [15, 3], [19, 4],
    [3, 10], [8, 7], [13, 8], [18, 8],
    [4, 15], [8, 13], [12, 15], [16, 15],
    // North-east canopy
    [27, 3], [32, 3], [37, 2],
    [30, 7], [35, 6], [40, 5],
    [32, 12], [38, 11], [35, 15], [39, 16],
    // South-west & south perimeter woodland (clear of Pak Wandi homestead tx:7..32, ty:31..43)
    [3, 25], [8, 25], [12, 27], [17, 26],
    [4, 33], [3, 39], [5, 45], [10, 45], [16, 45], [22, 45], [28, 45],
    // South-east woods
    [34, 25], [37, 25], [34, 30], [39, 30],
    [35, 36], [39, 39], [35, 44], [39, 45],
  ];
  for (const [x, y] of trees) objs.push(makeObj('FOREST', x, y, 'TREE', `obj_${seq++}`, '', 'Pohon Hutan Rimbun'));

  const fruitTrees: [number, number, string][] = [
    // Spaced fruit trees (mangga, durian, kelapa_gading) with clear aisles around every tree
    [10, 8, 'buah_mangga'], [14, 8, 'buah_durian'], [17, 10, 'kelapa_gading'],
    [9, 14, 'buah_durian'], [14, 14, 'buah_mangga'], [21, 14, 'kelapa_gading'],
    [31, 17, 'buah_mangga'], [9, 23, 'kelapa_gading'], [15, 24, 'buah_durian'],
    [21, 18, 'buah_mangga'], [34, 33, 'buah_durian'],
    [5, 6, 'buah_mangga'], [36, 8, 'kelapa_gading'], [36, 26, 'buah_mangga'], [5, 38, 'buah_durian'],
    [3, 7, 'buah_mangga'], [12, 3, 'buah_durian'], [19, 6, 'kelapa_gading'],
    [6, 10, 'buah_durian'], [16, 12, 'buah_mangga'],
    [25, 4, 'buah_mangga'], [34, 4, 'buah_durian'], [38, 6, 'kelapa_gading'],
    [27, 7, 'buah_durian'], [36, 11, 'buah_mangga'], [39, 14, 'kelapa_gading'],
    [34, 17, 'buah_durian'], [24, 14, 'kelapa_gading'],
    [5, 23, 'buah_durian'], [13, 22, 'buah_mangga'], [24, 24, 'kelapa_gading'],
    [34, 23, 'buah_mangga'], [38, 23, 'buah_durian'], [33, 29, 'kelapa_gading'],
    [38, 28, 'buah_durian'], [4, 42, 'buah_mangga'], [13, 45, 'kelapa_gading'],
    [19, 46, 'buah_mangga'], [25, 45, 'buah_durian'], [33, 42, 'kelapa_gading'],
    [30, 45, 'buah_mangga'], [38, 43, 'buah_durian'], [39, 36, 'kelapa_gading'],
  ];
  for (const [x, y, fruitId] of fruitTrees) objs.push(makeObj('FOREST', x, y, 'FRUIT_TREE', `obj_${seq++}`, fruitId));

  const rocks: [number, number][] = [
    [11, 24], [16, 25], [22, 24], [29, 13], [15, 10],
    [29, 10], [32, 26], [28, 30], [5, 44],
    [6, 15], [35, 33], [36, 44],
  ];
  for (const [x, y] of rocks) objs.push(makeObj('FOREST', x, y, 'ROCK', `obj_${seq++}`));

  const forage: [number, number, string][] = [
    [11, 12, 'jamur_liar'], [16, 12, 'daun_herbal'], [15, 25, 'jamur_liar'],
    [23, 23, 'daun_herbal'], [16, 11, 'akar_ginseng'], [11, 25, 'jamur_liar'],
    [13, 25, 'jamur_liar'], [29, 29, 'jamur_liar'], [30, 27, 'daun_herbal'],
    [22, 25, 'daun_herbal'], [5, 12, 'akar_ginseng'], [37, 29, 'jamur_liar'],
  ];
  for (const [x, y, id] of forage) objs.push(makeObj('FOREST', x, y, 'FORAGE', `obj_${seq++}`, id));

  const extras: [number, number, 'WEED' | 'TWIG'][] = [
    [13, 24, 'WEED'], [14, 24, 'TWIG'], [16, 24, 'WEED'],
    [27, 29, 'WEED'], [31, 26, 'TWIG'], [30, 25, 'WEED'],
    [35, 28, 'TWIG'], [6, 42, 'WEED'], [34, 41, 'TWIG'],
    [6, 33, 'WEED'], [36, 14, 'TWIG'], [11, 4, 'WEED'],
  ];
  for (const [x, y, k] of extras) objs.push(makeObj('FOREST', x, y, k, `obj_${seq++}`));
  return stripObjectsInRumahPakWandi(objs);
}

export function createFarmSceneObjects(startSeq = 1): WorldObject[] {
  const coords: [number, number][] = [
    // Existing homestead trees
    [1, 2], [1, 6], [1, 10], [1, 17], [1, 21], [2, 24],
    [6, 23], [10, 23], [13, 22], [11, 2],
    [21, 1], [25, 1], [24, 5], [23, 9], [22, 16], [26, 18], [25, 15],
    // Expanded right & bottom orchard/pasture trees
    [29, 3], [33, 2], [37, 4], [32, 8], [38, 9], [34, 15], [39, 16], [33, 25], [38, 25],
    [3, 28], [7, 30], [11, 28], [3, 35], [8, 36], [12, 34], [39, 34], [39, 37],
  ];
  return coords.map(([x, y], i) => makeObj('FARM', x, y, 'TREE', `obj_${startSeq + i}`, '', 'Pohon Kayu Kebun'));
}

export function createArea1AObjects(startSeq = 6000): WorldObject[] {
  const coords: [number, number][] = [
    [5, 4], [9, 5], [5, 18], [10, 19], [6, 31], [11, 32],
    [19, 9], [37, 4], [47, 5], [55, 4], [68, 4], [78, 4],
    [48, 14], [57, 15], [70, 16], [78, 15],
    [46, 28], [56, 29], [69, 29], [78, 29],
    [50, 37], [60, 36], [72, 37], [79, 36],
    [22, 9], [47, 20], [49, 23],
  ];
  return coords.map(([x, y], i) => makeObj('AREA_1A', x, y, 'TREE', `obj_${startSeq + i}`, '', 'Pohon Perindang Alun-Alun'));
}

export function createArea1DObjects(startSeq = 7000): WorldObject[] {
  // Area 1B (scene 'AREA_1D'): expanded 84x42 field with 2x Kalabas trees (16 -> 32), weeds & stones.
  const out: WorldObject[] = [];
  let n = startSeq;
  const westKalabasTrees: [number, number][] = [
    // Original 16 Kalabas trees
    [17, 9], [23, 10], [31, 9], [36, 10],
    [16, 23], [21, 24], [31, 24],
    [17, 31], [24, 31], [46, 31],
    [5, 5], [11, 6], [6, 30], [11, 35], [29, 36], [4, 38],
    // +16 additional Kalabas trees (total 32 = 2x)
    [44, 5], [51, 6], [59, 5], [67, 6], [75, 5], [79, 9], [43, 9], [64, 9],
    [46, 22], [54, 23], [69, 22], [77, 23], [48, 33], [57, 34], [74, 37], [79, 31],
  ];
  for (const [x, y] of westKalabasTrees) {
    out.push(makeObj('AREA_1D', x, y, 'FRUIT_TREE', `obj_${n++}`, 'buah_kalabas', 'Pohon Kalabas Barat'));
  }
  const weeds: [number, number][] = [
    [20, 10], [28, 10], [36, 25], [49, 10], [61, 24],
    [22, 30], [28, 32], [51, 27], [58, 26], [64, 29],
    [8, 10], [10, 16], [72, 9], [75, 28], [68, 35], [45, 37],
  ];
  for (const [x, y] of weeds) {
    out.push(makeObj('AREA_1D', x, y, 'WEED', `obj_${n++}`));
  }
  const stones: [number, number][] = [
    [18, 24], [25, 25], [33, 10], [43, 26], [55, 10],
    [65, 24], [19, 28], [29, 29], [52, 30], [62, 27],
    [7, 29], [71, 25], [76, 34], [39, 8],
  ];
  for (const [x, y] of stones) {
    out.push({ ...makeObj('AREA_1D', x, y, 'FORAGE', `obj_${n++}`, 'batu_alam', 'Batu'), quantity: 1 });
  }
  return out;
}

function createKebunAtasObjects(startSeq = 500): WorldObject[] {
  const out: WorldObject[] = [];
  let n = startSeq;
  // Area 1D: 2x Kalabas trees (16 -> 32)
  for (const [x, y] of [
    // Original 16 Kalabas trees
    [10, 14], [10, 19], [9, 33], [40, 33], [14, 32], [20, 32], [30, 32], [36, 32],
    [4, 7], [15, 7], [34, 7], [45, 7], [4, 37], [17, 37], [34, 37], [45, 37],
    // +16 additional Kalabas trees (total 32 = 2x)
    [9, 8], [20, 8], [29, 8], [40, 8],
    [4, 13], [7, 16], [4, 20], [4, 29], [6, 33],
    [45, 11], [43, 21], [47, 24], [43, 35],
    [10, 38], [24, 38], [28, 37],
  ] as [number, number][]) {
    out.push(makeObj('ORCHARD', x, y, 'FRUIT_TREE', `obj_${n++}`, 'buah_kalabas', 'Pohon Kalabas Tua'));
  }
  for (const [x, y, item] of [
    [39, 14, 'buah_mangga'], [39, 19, 'buah_durian'], [39, 28, 'buah_mangga'], [39, 23, 'kelapa_gading'],
    [44, 15, 'buah_mangga'], [45, 29, 'buah_durian'],
  ] as [number, number, string][]) {
    out.push(makeObj('ORCHARD', x, y, 'FRUIT_TREE', `obj_${n++}`, item));
  }
  return out;
}

export function spawnFallenKalabasDrops(existingObjs: WorldObject[], startSeq = 3000): WorldObject[] {
  const out = [...existingObjs];
  let n = startSeq;
  for (const [x, y] of LAB_KALABAS_DROP_SPOTS) {
    if (!out.some((o) => o.scene === 'LAB' && o.tx === x && o.ty === y)) {
      out.push({ ...makeObj('LAB', x, y, 'FORAGE', `kalabas_drop_${n++}_${x}_${y}`, 'buah_kalabas', 'Buah Kalabas Jatuh'), quantity: 1 });
    }
  }
  return out;
}

function createLabSceneObjects(startSeq = 2000): WorldObject[] {
  // Area 1C (Lab PT TMD): Spaced Kalabas trees with wide walking aisles (no diagonal pinch traps)
  const coords: [number, number][] = [
    [10, 9], [13, 12], [10, 18], [13, 21], [10, 25], [14, 31],
    [39, 9], [36, 12], [39, 16], [36, 19], [39, 23], [36, 26], [39, 30], [35, 31],
    [18, 28], [21, 31], [28, 31], [31, 28],
    [4, 4], [12, 4], [25, 4], [38, 4], [46, 4],
    [4, 10], [45, 11], [46, 21], [45, 33], [5, 34], [14, 36], [36, 36], [46, 36],
    [8, 4], [17, 3], [34, 3], [42, 4], [19, 6], [31, 6],
    [3, 16], [6, 21], [3, 25], [7, 27], [3, 30], [8, 33],
    [42, 15], [47, 17], [43, 25], [47, 28], [43, 30],
    [18, 34], [21, 36], [31, 35],
  ];
  const trees = coords.map(([x, y], i) => makeObj('LAB', x, y, 'FRUIT_TREE', `obj_${startSeq + i}`, 'buah_kalabas', 'Pohon Kalabas Tua Rimbun'));
  return spawnFallenKalabasDrops(trees, startSeq + 100);
}

export function createPeakSceneObjects(startSeq = 4500): WorldObject[] {
  const coords: [number, number][] = [
    [16, 14], [16, 27], [25, 24], [29, 19], [29, 28],
    [6, 8], [7, 25], [33, 10], [34, 24], [18, 34], [31, 34],
  ];
  return coords.map(([x, y], i) => makeObj('PEAK', x, y, 'ROCK', `peak_rock_${startSeq + i}`, '', 'Batu Lembah'));
}

export function createCliffSceneObjects(startSeq = 5500): WorldObject[] {
  const coords: [number, number][] = [
    [17, 12], [21, 13], [28, 12], [28, 14], [27, 16], [29, 18],
    [13, 28], [15, 27], [11, 29], [14, 30], [18, 29], [21, 29], [26, 26], [28, 25], [28, 28], [24, 28],
    [23, 19], [27, 19], [29, 22],
    [18, 8], [33, 9], [6, 32], [33, 33],
  ];
  return coords.map(([x, y], i) => makeObj('CLIFF', x, y, 'ROCK', `cliff_rock_${startSeq + i}`, '', 'Batu Bukit'));
}

export function createArea3AObjects(startSeq = 8000): WorldObject[] {
  const out: WorldObject[] = [];
  let n = startSeq;
  const rocks: [number, number][] = [
    [17, 9], [37, 11], [62, 11], [77, 11], [53, 17],
    [4, 4], [87, 5], [88, 14],
  ];
  for (const [x, y] of rocks) {
    out.push(makeObj('AREA_3A', x, y, 'ROCK', `obj_${n++}`, '', 'Batu Karang Pantai'));
  }
  const extras: [number, number][] = [
    [27, 10], [32, 12], [42, 9], [51, 17], [74, 18],
    [7, 6], [81, 11], [86, 6],
  ];
  for (const [x, y] of extras) {
    out.push(makeObj('AREA_3A', x, y, 'TWIG', `obj_${n++}`));
  }
  const stones: [number, number][] = [
    [30, 13], [55, 17], [73, 18], [8, 3], [84, 16],
  ];
  for (const [x, y] of stones) {
    out.push({ ...makeObj('AREA_3A', x, y, 'FORAGE', `obj_${n++}`, 'batu_alam', 'Batu Karang'), quantity: 1 });
  }
  return out;
}

export function createArea3AWestObjects(startSeq = 9000): WorldObject[] {
  const out: WorldObject[] = [];
  let n = startSeq;
  const trees: [number, number][] = [
    // Valley perimeter & existing landmark trees (clear of twin 6x8 farm plots tx:22..37, ty:56..66)
    [10, 18], [18, 18], [29, 18], [16, 49], [16, 62],
    [5, 6], [14, 7], [31, 7], [36, 15], [6, 42], [6, 72], [34, 76], [26, 78],
    // Dense natural shade grove north of Pak Seno's house & kandang (ty: 26..28)
    [23, 26], [26, 26], [29, 26], [32, 26], [35, 26], [38, 26],
    [24, 28], [27, 28], [31, 28], [34, 28], [37, 28], [39, 28],
    // Dense eastern woodland flank right behind/beside Pak Seno's house (tx: 38..39, west of cliff)
    [38, 30], [39, 32], [38, 34], [39, 36], [38, 37], [39, 39], [38, 41], [39, 43], [38, 45], [39, 47], [37, 48],
    // Southern shade grove below Pak Seno's house & kandang (clear of Pak Seno patrol tx:30..36, ty:35..41 & KBT1/Pos Jaga)
    [32, 43], [35, 43], [37, 43],
    [31, 46], [34, 46], [37, 46],
    [23, 45], [26, 45], [29, 45],
    [25, 48], [28, 48], [31, 49],
    // Western flank beside kandang & across main dirt road (tx: 15..22, clear of river & road)
    [22, 32], [22, 36], [22, 40], [22, 44],
    [16, 28], [18, 30], [16, 32], [18, 35], [16, 38], [18, 42], [16, 45], [18, 48],
    // Framing trees around the twin 6x8 southern farm plots (tx: 22..37, ty: 56..66 kept open)
    [18, 67], [24, 69], [31, 69], [38, 61], [39, 66],
  ];
  const occupied = new Set<string>();
  for (const [x, y] of trees) {
    occupied.add(`${x}:${y}`);
    out.push(makeObj('AREA_3A_WEST', x, y, 'TREE', `obj_${n++}`, '', 'Pohon Lembah'));
  }

  const isBlockedByFarmOrTree = (x: number, y: number) =>
    occupied.has(`${x}:${y}`) || (x >= 22 && x <= 37 && y >= 56 && y <= 66);

  // Abundant wild grass (Rumput Liar) blanketing the vast pasture around Ternak Seno
  const weeds: [number, number][] = [
    // North & south valley weeds
    [8, 12], [19, 60], [7, 56], [30, 72],
    // North meadow (above Ternak Seno, below river bank)
    [28, 26], [31, 26], [34, 26], [37, 26],
    [22, 27], [25, 27], [27, 27], [30, 27], [33, 27], [36, 27], [38, 27],
    [29, 28], [32, 28], [35, 28],
    // East & right-side ranch meadow (around Ternak Seno building)
    [38, 32], [38, 39], [38, 43],
    [32, 38], [34, 38], [36, 38],
    [31, 40], [33, 40], [35, 40], [37, 40],
    [32, 42], [34, 42], [36, 42],
    [31, 44], [33, 44], [35, 44], [38, 46],
    // South ranch pasture (below elongated kandang & building, clear of KBT1)
    [24, 44], [26, 44], [28, 44],
    [25, 45], [27, 45], [32, 45], [34, 45],
    [22, 46], [24, 46], [26, 46], [28, 46], [30, 46], [33, 46], [36, 46],
    [23, 47], [25, 47], [27, 47], [29, 47], [31, 47], [35, 47], [38, 48],
    [22, 48], [26, 48], [34, 48], [36, 49], [28, 50],
    // West pasture across the dirt road beside Ternak Seno
    [15, 27], [17, 27], [18, 28], [16, 29], [19, 30],
    [15, 31], [17, 33], [19, 34], [16, 35], [18, 36],
    [15, 37], [17, 39], [19, 40], [16, 41], [15, 43],
    [17, 44], [19, 45], [16, 46], [18, 47], [15, 50],
  ];
  for (const [x, y] of weeds) {
    if (isBlockedByFarmOrTree(x, y)) continue;
    occupied.add(`${x}:${y}`);
    out.push(makeObj('AREA_3A_WEST', x, y, 'WEED', `obj_${n++}`));
  }

  const stones: [number, number][] = [
    [22, 26], [16, 39], [28, 45], [16, 65], [19, 64],
    [28, 10], [8, 32], [32, 68], [16, 78],
  ];
  for (const [x, y] of stones) {
    if (isBlockedByFarmOrTree(x, y)) continue;
    out.push({ ...makeObj('AREA_3A_WEST', x, y, 'FORAGE', `obj_${n++}`, 'batu_alam', 'Batu'), quantity: 1 });
  }
  return out;
}

export function randomizeHalfKalabasFruiting(objs: WorldObject[]): WorldObject[] {
  const ids = objs.map((o, i) => (o.kind === 'FRUIT_TREE' && o.itemId === 'buah_kalabas' ? i : -1)).filter((i) => i >= 0);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  const ready = new Set(ids.slice(0, Math.floor(ids.length / 2)));
  return objs.map((o, i) => (o.kind === 'FRUIT_TREE' && o.itemId === 'buah_kalabas' ? { ...o, harvestReady: ready.has(i), regrowTimer: 0 } : o));
}

export function createInitialWorldObjects(): WorldObject[] {
  return randomizeHalfKalabasFruiting([
    ...createFarmSceneObjects(),
    ...createArea1AObjects(),
    ...createArea1DObjects(),
    ...createArea3AObjects(),
    ...createArea3AWestObjects(),
    ...createForestSceneObjects(),
    ...createKebunAtasObjects(),
    ...createLabSceneObjects(),
    ...createPeakSceneObjects(),
    ...createCliffSceneObjects(),
  ]);
}

/**
 * Upgrades existing saved worldObjects to the latest 2x Kalabas & 3x Forest tree layout
 * while preserving existing fruit-tree harvest timers/states on matching coordinates.
 */
export function upgradeWorldObjectsToLatestTreeLayout(existingObjs: WorldObject[]): WorldObject[] {
  const savedFruitByKey = new Map<string, WorldObject>();
  for (const o of existingObjs) {
    if (
      o &&
      o.kind === 'FRUIT_TREE' &&
      (o.scene === 'AREA_1D' || o.scene === 'ORCHARD' || o.scene === 'LAB' || o.scene === 'FOREST')
    ) {
      savedFruitByKey.set(`${o.scene}:${o.tx}:${o.ty}`, o);
    }
  }

  const preserveOrNewKalabas = (fresh: WorldObject[]): WorldObject[] => {
    const newKalabas: WorldObject[] = [];
    const preserved: WorldObject[] = [];
    for (const o of fresh) {
      const match = savedFruitByKey.get(`${o.scene}:${o.tx}:${o.ty}`);
      if (match) {
        preserved.push({ ...o, harvestReady: match.harvestReady, regrowTimer: match.regrowTimer });
      } else if (o.kind === 'FRUIT_TREE' && o.itemId === 'buah_kalabas') {
        newKalabas.push(o);
      } else {
        preserved.push(o);
      }
    }
    const randomizedNew = randomizeHalfKalabasFruiting(newKalabas);
    return [...preserved, ...randomizedNew];
  };

  const area1DUpgraded = preserveOrNewKalabas(createArea1DObjects(7000));
  const orchardUpgraded = preserveOrNewKalabas(createKebunAtasObjects(500));
  const labTreesUpgraded = preserveOrNewKalabas(
    createLabSceneObjects(2000).filter((o) => o.kind === 'FRUIT_TREE')
  );
  const forestUpgraded = createForestSceneObjects(200).map((o) => {
    if (o.kind === 'FRUIT_TREE') {
      const match = savedFruitByKey.get(`FOREST:${o.tx}:${o.ty}`);
      if (match) {
        return { ...o, harvestReady: match.harvestReady, regrowTimer: match.regrowTimer };
      }
    }
    return o;
  });

  const retained = existingObjs.filter(
    (o) =>
      o &&
      o.scene !== 'AREA_1D' &&
      o.scene !== 'ORCHARD' &&
      o.scene !== 'FOREST' &&
      !(o.scene === 'LAB' && (o.kind === 'FRUIT_TREE' || o.kind === 'FORAGE'))
  );

  return stripObjectsInRumahBlokTimurPeak(
    stripObjectsInPt3(
      stripObjectsInRumahKosong01(
        stripObjectsInRumahBlokBarat(
          stripObjectsInPakWahyuArea0Plot(
            stripObjectsInRumahPakWandi(
              spawnFallenKalabasDrops([
                ...retained,
                ...area1DUpgraded,
                ...orchardUpgraded,
                ...labTreesUpgraded,
                ...forestUpgraded,
              ])
            )
          )
        )
      )
    )
  );
}
