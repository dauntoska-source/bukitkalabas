import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import {
  createArea1AObjects,
  createArea3AObjects,
  createArea3AWestObjects,
  createCliffSceneObjects,
  createFarmSceneObjects,
  createPeakSceneObjects,
  EXPANDED_FARM_BED_BOUNDS,
  SCENE_MAPS,
  stripObjectsInPakWahyuArea0Plot,
  stripObjectsInPt3,
  stripObjectsInRumahBlokBarat,
  stripObjectsInRumahKosong01,
  syncExpandedFarmZone,
  upgradeWorldObjectsToLatestTreeLayout,
} from './engine/maps';
import type { WorldObject } from './types/game';
import {
  getSaveSlotKey,
  LEGACY_SAVE_KEY,
  migrateLegacySaveToSlot1,
  SAVE_SLOT_IDS,
  TREE_LAYOUT_VERSION,
} from './utils/saveStorage';
import { AuthProvider } from './utils/AuthContext';
import './index.css';

function migrateWorldLayoutForKey(storageKey: string): void {
  const raw = localStorage.getItem(storageKey);
  if (!raw) return;
  const save = JSON.parse(raw) as {
    treeLayoutVersion?: number;
    scene?: string;
    playerX?: number;
    playerY?: number;
    plots?: Record<string, { scene?: string; tx?: number; ty?: number }>;
    worldObjects?: Array<{
      id: string;
      scene: string;
      kind: string;
      itemId?: string;
      tx?: number;
      ty?: number;
    }>;
  };
  if (!save || typeof save !== 'object') return;
  if (save.treeLayoutVersion !== TREE_LAYOUT_VERSION && Array.isArray(save.worldObjects)) {
    const farmTrees = createFarmSceneObjects(1).filter((object) => object.kind === 'TREE');
    const area1AObjects = createArea1AObjects(6000);
    const area3AObjects = createArea3AObjects(8000);
    const area3AWestObjects = createArea3AWestObjects(9000);
    const peakObjects = createPeakSceneObjects(4500);
    const cliffObjects = createCliffSceneObjects(5500);

    const baseObjects = [
      ...save.worldObjects.filter(
        (object) =>
          !(object.scene === 'FARM' && object.kind === 'TREE') &&
          object.scene !== 'AREA_1A' &&
          object.scene !== 'AREA_3A' &&
          object.scene !== 'AREA_3B' &&
          object.scene !== 'AREA_3A_WEST' &&
          object.scene !== 'PEAK' &&
          object.scene !== 'CLIFF'
      ),
      ...farmTrees,
      ...area1AObjects,
      ...area3AObjects,
      ...area3AWestObjects,
      ...peakObjects,
      ...cliffObjects,
    ] as WorldObject[];
    const expandedFarmBuilt = Boolean(
      (save as { robot?: { expandedFarmBuilt?: boolean } }).robot?.expandedFarmBuilt
    );
    syncExpandedFarmZone(expandedFarmBuilt);

    const spawnedObjects = stripObjectsInPt3(
      stripObjectsInRumahKosong01(
        stripObjectsInRumahBlokBarat(
          stripObjectsInPakWahyuArea0Plot(
            upgradeWorldObjectsToLatestTreeLayout(baseObjects)
          )
        )
      )
    );
    save.worldObjects = expandedFarmBuilt
      ? spawnedObjects.filter(
          (o) =>
            !(
              o.scene === 'FARM' &&
              o.tx >= EXPANDED_FARM_BED_BOUNDS.tx1 &&
              o.tx <= EXPANDED_FARM_BED_BOUNDS.tx2 &&
              o.ty >= EXPANDED_FARM_BED_BOUNDS.ty1 &&
              o.ty <= EXPANDED_FARM_BED_BOUNDS.ty2
            )
        )
      : spawnedObjects;

    if (save.plots && typeof save.plots === 'object') {
      const nextPlots: Record<string, { key?: string; scene?: string; tx?: number; ty?: number }> = {};
      const farmTiles = SCENE_MAPS.FARM.tiles;
      const orchardTiles = SCENE_MAPS.ORCHARD.tiles;

      for (const [k, p] of Object.entries(save.plots)) {
        if (!p || typeof p.tx !== 'number' || typeof p.ty !== 'number') {
          nextPlots[k] = p;
          continue;
        }
        let finalTx = p.tx;
        let finalTy = p.ty;
        if (p.scene === 'FARM') {
          if (farmTiles[finalTy]?.[finalTx] !== 'FARM_ZONE') {
            finalTy = p.ty === 12 ? 19 : p.ty >= 13 && p.ty <= 15 ? p.ty + 3 : p.ty;
          }
          if (farmTiles[finalTy]?.[finalTx] !== 'FARM_ZONE') continue;
        } else if (p.scene === 'ORCHARD') {
          if ((save.treeLayoutVersion ?? 0) < 18) {
            finalTy =
              p.ty >= 3 && p.ty <= 4
                ? p.ty + 2
                : p.ty >= 14 && p.ty <= 17
                ? p.ty + 7
                : finalTy;
            if (finalTx >= 16 && finalTx <= 23) {
              finalTx += 4;
            }
          }
          if ((save.treeLayoutVersion ?? 0) < 21) {
            finalTx += 8;
            finalTy += 7;
          }
          if (orchardTiles[finalTy]?.[finalTx] !== 'VOLCANIC_ZONE') continue;
        }
        const canonicalKey = p.scene ? `${p.scene}:${finalTx}:${finalTy}` : k;
        if (!nextPlots[canonicalKey] || k === canonicalKey) {
          nextPlots[canonicalKey] = { ...p, key: canonicalKey, tx: finalTx, ty: finalTy };
        }
      }
      save.plots = nextPlots;
    }

    if (save.scene === 'AREA_1A') {
      save.playerX = 28;
      save.playerY = 18;
    } else if (save.scene === 'AREA_1D') {
      save.playerX = 33.0;
      save.playerY = 27.0;
    } else if (save.scene === 'AREA_3A_WEST') {
      save.playerX = 21.0;
      save.playerY = 55.0;
    } else if (save.scene === 'PEAK') {
      save.playerX = 21.0;
      save.playerY = 2.0;
    } else if (save.scene === 'ORCHARD') {
      save.playerX = 25;
      save.playerY = 22;
    } else if (save.scene === 'LAB') {
      save.playerX = 25;
      save.playerY = 38.0;
    } else if (save.scene === 'AREA_3A') {
      save.playerX = 66.0;
      save.playerY = 1.5;
    } else if (save.scene === 'FOREST') {
      save.playerX = 1.5;
      save.playerY = 21.0;
    } else if (save.scene === 'CLIFF') {
      save.playerX = 21.0;
      save.playerY = 39.5;
    } else if (save.scene === 'AREA_3B') {
      save.playerX = 63.0;
      save.playerY = 2.0;
    }

    save.treeLayoutVersion = TREE_LAYOUT_VERSION;
    localStorage.setItem(storageKey, JSON.stringify(save));
  }
}

migrateLegacySaveToSlot1();
for (const storageKey of [LEGACY_SAVE_KEY, ...SAVE_SLOT_IDS.map((slotId) => getSaveSlotKey(slotId))]) {
  try {
    migrateWorldLayoutForKey(storageKey);
  } catch (error) {
    console.error(`Could not update saved world object layout for ${storageKey}:`, error);
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <AuthProvider>
      <App />
    </AuthProvider>
  );
}
