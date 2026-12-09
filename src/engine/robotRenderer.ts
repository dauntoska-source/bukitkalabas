import { TILE_SIZE } from './maps';
import type { FacingDir } from './renderer';

export const ROBOT_TANAH_SPRITE_URL = '/assets/aistudio/robot_tanah_3eb8fbd8.png';
const ROBOT_DOWN_URL = ROBOT_TANAH_SPRITE_URL;
const ROBOT_UP_URL = '/assets/aistudio/robot_tanah-3_c5d44de8.png';
const ROBOT_SIDE_SHEET_URL = '/assets/aistudio/robot_tanah-2_61560b15.png';

// Player rendered height in characterRenderer.ts is ~60.4px (sandal sole at +2.4 to hair crown at -58.0).
// Setting target height to 181px keeps the robot strictly 3x the player's size.
const ROBOT_TARGET_HEIGHT = 181;
const ROBOT_DEFAULT_ASPECT = 537 / 473;

export function getRobotTanahDrawWidth(): number {
  return ROBOT_TARGET_HEIGHT * (cachedRobotBundle?.aspectRatio ?? ROBOT_DEFAULT_ASPECT);
}

export interface RobotDrawParams {
  x: number; // world tile X
  y: number; // world tile Y
  facingDir?: FacingDir;
  isMoving?: boolean;
  walkCycle?: number;
  hp: number;
  maxHp: number;
  owned: boolean;
  defeatedToday: boolean;
  inCombat: boolean;
  hitFlash: number; // 0..1
  attackAnim: number; // 0..1
  elapsedTime: number;
}

export interface CombatProjectile {
  x: number; // world tile X
  y: number; // world tile Y
  vx: number; // tiles/sec
  vy: number; // tiles/sec
  life: number;
  fromPlayer: boolean;
  damage: number;
  color: string;
}

interface TintedPart {
  clean: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  downed: HTMLCanvasElement;
}

interface RobotFrontBackRig {
  coreHull: TintedPart;
  leftArm: TintedPart;
  rightArm: TintedPart;
  leftLeg: TintedPart;
  rightLeg: TintedPart;
  width: number;
  height: number;
  leftShoulderX: number;
  rightShoulderX: number;
  shoulderY: number;
  leftHipX: number;
  rightHipX: number;
  hipY: number;
}

interface RobotSideRig {
  coreHull: TintedPart;
  frontLeg: TintedPart;
  backLeg: TintedPart;
  farHand: TintedPart;
  width: number;
  height: number;
  isRight: boolean;
  hipX: number;
  hipY: number;
  backHipX: number;
  backHipY: number;
  farShoulderX: number;
  farShoulderY: number;
}

interface RobotRigBundle {
  down: RobotFrontBackRig;
  up: RobotFrontBackRig | null;
  right: RobotSideRig | null;
  left: RobotSideRig | null;
  aspectRatio: number;
}

let cachedRobotBundle: RobotRigBundle | null = null;
let robotLoadingPromise: Promise<RobotRigBundle | null> | null = null;

function createTintedMask(source: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, source.width);
  c.height = Math.max(1, source.height);
  const g = c.getContext('2d');
  if (!g) return c;
  g.drawImage(source, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

function makeTintedPart(canvas: HTMLCanvasElement): TintedPart {
  return {
    clean: canvas,
    flash: createTintedMask(canvas, '#FEF3C7'),
    downed: createTintedMask(canvas, '#0F172A'),
  };
}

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

function extractTightCroppedCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const temp = document.createElement('canvas');
  temp.width = Math.max(1, srcW);
  temp.height = Math.max(1, srcH);
  const tCtx = temp.getContext('2d');
  if (!tCtx || srcW < 1 || srcH < 1) return temp;

  tCtx.drawImage(img, 0, 0);
  const raw = tCtx.getImageData(0, 0, srcW, srcH);
  const d = raw.data;

  let minX = srcW;
  let minY = srcH;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      if (d[(y * srcW + x) * 4 + 3] > 12) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) {
    minX = 0;
    minY = 0;
    maxX = srcW - 1;
    maxY = srcH - 1;
  }

  // Soften any residual white cutout fringe on outer anti-aliased edge
  for (let y = Math.max(1, minY); y <= Math.min(srcH - 2, maxY); y++) {
    for (let x = Math.max(1, minX); x <= Math.min(srcW - 2, maxX); x++) {
      const idx = y * srcW + x;
      const p = idx * 4;
      const a = d[p + 3];
      if (a === 0 || a > 220) continue;
      const hasTransparentNeighbor =
        d[(idx - 1) * 4 + 3] <= 12 ||
        d[(idx + 1) * 4 + 3] <= 12 ||
        d[(idx - srcW) * 4 + 3] <= 12 ||
        d[(idx + srcW) * 4 + 3] <= 12;
      if (hasTransparentNeighbor) {
        const r = d[p];
        const g = d[p + 1];
        const b = d[p + 2];
        const minC = Math.min(r, g, b);
        const maxC = Math.max(r, g, b);
        if (minC > 210 && maxC - minC < 30) {
          d[p] = Math.round(r * 0.25);
          d[p + 1] = Math.round(g * 0.22);
          d[p + 2] = Math.round(b * 0.18);
          d[p + 3] = Math.round(a * 0.65);
        }
      }
    }
  }
  tCtx.putImageData(raw, 0, 0);

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const clean = document.createElement('canvas');
  clean.width = cropW;
  clean.height = cropH;
  const cCtx = clean.getContext('2d');
  if (cCtx) {
    cCtx.imageSmoothingEnabled = false;
    cCtx.drawImage(temp, minX, minY, cropW, cropH, 0, 0, cropW, cropH);
  }
  temp.width = 0;
  temp.height = 0;
  return clean;
}

/**
 * Separates side poses from robot_tanah-2_61560b15.png using 4-connected BFS sorted
 * left-to-right ([RIGHT, LEFT]), filtering out tiny stray edge fragments (< 8000 px).
 */
function extractConnectedSheetPoses(img: HTMLImageElement, minPixels = 8000): HTMLCanvasElement[] {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const temp = document.createElement('canvas');
  temp.width = Math.max(1, w);
  temp.height = Math.max(1, h);
  const tCtx = temp.getContext('2d');
  if (!tCtx || w < 1 || h < 1) return [];

  tCtx.drawImage(img, 0, 0);
  const imgData = tCtx.getImageData(0, 0, w, h);
  const d = imgData.data;

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  const results: Array<{ minX: number; canvas: HTMLCanvasElement }> = [];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const startIdx = y * w + x;
      if (visited[startIdx] || d[startIdx * 4 + 3] <= 12) continue;

      let head = 0;
      let tail = 0;
      visited[startIdx] = 1;
      queue[tail++] = startIdx;

      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;

      while (head < tail) {
        const idx = queue[head++];
        const cx = idx % w;
        const cy = (idx - cx) / w;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        const neighbors = [
          cx > 0 ? idx - 1 : -1,
          cx < w - 1 ? idx + 1 : -1,
          cy > 0 ? idx - w : -1,
          cy < h - 1 ? idx + w : -1,
        ];
        for (const nIdx of neighbors) {
          if (nIdx >= 0 && !visited[nIdx] && d[nIdx * 4 + 3] > 12) {
            visited[nIdx] = 1;
            queue[tail++] = nIdx;
          }
        }
      }

      if (tail < minPixels) continue;

      const cw = maxX - minX + 1;
      const ch = maxY - minY + 1;
      const partData = new Uint8ClampedArray(cw * ch * 4);
      for (let i = 0; i < tail; i++) {
        const idx = queue[i];
        const cx = idx % w;
        const cy = (idx - cx) / w;
        const srcP = idx * 4;
        const dstP = ((cy - minY) * cw + (cx - minX)) * 4;
        partData[dstP] = d[srcP];
        partData[dstP + 1] = d[srcP + 1];
        partData[dstP + 2] = d[srcP + 2];
        partData[dstP + 3] = d[srcP + 3];
      }

      results.push({ minX, canvas: makePartCanvas(cw, ch, partData) });
    }
  }

  temp.width = 0;
  temp.height = 0;
  results.sort((a, b) => a.minX - b.minX);
  return results.map((r) => r.canvas);
}

function buildFrontBackRig(full: HTMLCanvasElement, isBack: boolean): RobotFrontBackRig {
  const w = full.width;
  const h = full.height;
  const ctx = full.getContext('2d');
  if (!ctx || w < 24 || h < 24) {
    const empty = makeTintedPart(
      makePartCanvas(w, h, new Uint8ClampedArray(Math.max(1, w) * Math.max(1, h) * 4))
    );
    return {
      coreHull: makeTintedPart(full),
      leftArm: empty,
      rightArm: empty,
      leftLeg: empty,
      rightLeg: empty,
      width: w,
      height: h,
      leftShoulderX: 0.165,
      rightShoulderX: 0.835,
      shoulderY: 0.265,
      leftHipX: 0.32,
      rightHipX: 0.68,
      hipY: 0.56,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const coreData = new Uint8ClampedArray(w * h * 4);
  const leftArmData = new Uint8ClampedArray(w * h * 4);
  const rightArmData = new Uint8ClampedArray(w * h * 4);
  const leftLegData = new Uint8ClampedArray(w * h * 4);
  const rightLegData = new Uint8ClampedArray(w * h * 4);

  const armCutL = isBack ? 0.232 : 0.222;
  const armCutR = isBack ? 0.768 : 0.778;
  const legStartV = 0.53;
  const hipOverlapV = 0.585;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const p = (y * w + x) * 4;
      const a = src[p + 3];
      if (a === 0) continue;

      const copyTo = (dst: Uint8ClampedArray) => {
        dst[p] = src[p];
        dst[p + 1] = src[p + 1];
        dst[p + 2] = src[p + 2];
        dst[p + 3] = a;
      };

      const inArmBand = v >= 0.18 && v <= 0.72;
      const isLeftArm = inArmBand && u <= (v < 0.31 ? armCutL + 0.01 : armCutL);
      const isRightArm = inArmBand && u >= (v < 0.31 ? armCutR - 0.01 : armCutR);

      if (isLeftArm) {
        copyTo(leftArmData);
        // Keep tiny inner socket overlap on coreHull so shoulder rotation never opens a seam
        if (v >= 0.20 && v <= 0.30 && u >= armCutL - 0.025) {
          copyTo(coreData);
        }
        continue;
      }
      if (isRightArm) {
        copyTo(rightArmData);
        if (v >= 0.20 && v <= 0.30 && u <= armCutR + 0.025) {
          copyTo(coreData);
        }
        continue;
      }

      const isLeftLeg = v >= legStartV && u < 0.47;
      const isRightLeg = v >= legStartV && u > 0.53;

      if (isLeftLeg) {
        copyTo(leftLegData);
        if (v <= hipOverlapV) {
          copyTo(coreData);
        }
        continue;
      }
      if (isRightLeg) {
        copyTo(rightLegData);
        if (v <= hipOverlapV) {
          copyTo(coreData);
        }
        continue;
      }

      copyTo(coreData);
    }
  }

  return {
    coreHull: makeTintedPart(makePartCanvas(w, h, coreData)),
    leftArm: makeTintedPart(makePartCanvas(w, h, leftArmData)),
    rightArm: makeTintedPart(makePartCanvas(w, h, rightArmData)),
    leftLeg: makeTintedPart(makePartCanvas(w, h, leftLegData)),
    rightLeg: makeTintedPart(makePartCanvas(w, h, rightLegData)),
    width: w,
    height: h,
    leftShoulderX: isBack ? 0.18 : 0.165,
    rightShoulderX: isBack ? 0.82 : 0.835,
    shoulderY: isBack ? 0.275 : 0.265,
    leftHipX: 0.32,
    rightHipX: 0.68,
    hipY: 0.56,
  };
}

function buildSideRig(pose: HTMLCanvasElement, isRight: boolean): RobotSideRig {
  const w = pose.width;
  const h = pose.height;
  const ctx = pose.getContext('2d');
  if (!ctx || w < 24 || h < 24) {
    const empty = makeTintedPart(
      makePartCanvas(w, h, new Uint8ClampedArray(Math.max(1, w) * Math.max(1, h) * 4))
    );
    return {
      coreHull: makeTintedPart(pose),
      frontLeg: empty,
      backLeg: empty,
      farHand: empty,
      width: w,
      height: h,
      isRight,
      hipX: isRight ? 0.56 : 0.63,
      hipY: 0.59,
      backHipX: isRight ? 0.72 : 0.27,
      backHipY: 0.61,
      farShoulderX: isRight ? 0.85 : 0.14,
      farShoulderY: 0.45,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const coreData = new Uint8ClampedArray(w * h * 4);
  const frontLegData = new Uint8ClampedArray(w * h * 4);
  const backLegData = new Uint8ClampedArray(w * h * 4);
  const farHandData = new Uint8ClampedArray(w * h * 4);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const p = (y * w + x) * 4;
      const a = src[p + 3];
      if (a === 0) continue;

      const copyTo = (dst: Uint8ClampedArray) => {
        dst[p] = src[p];
        dst[p + 1] = src[p + 1];
        dst[p + 2] = src[p + 2];
        dst[p + 3] = a;
      };

      if (isRight) {
        // Facing RIGHT (left pose of robot_tanah-2):
        // - Far hand peeks in open air at u >= 0.84, v: 0.42..0.60
        // - Forearm wheel sits at u <= 0.465, v <= 0.675
        // - Front leg (near): v >= 0.56 && u <= 0.675 && !(v <= 0.675 && u <= 0.465)
        // - Back leg (far): v >= 0.595 && u >= 0.655
        const isFarHand = v >= 0.42 && v <= 0.60 && u >= 0.84;
        const isFrontLeg = v >= 0.56 && u <= 0.675 && !(v <= 0.675 && u <= 0.465);
        const isBackLeg = v >= 0.595 && u >= 0.655;

        if (isFarHand) {
          copyTo(farHandData);
          if (u <= 0.86) copyTo(coreData);
          continue;
        }
        if (isFrontLeg) {
          copyTo(frontLegData);
          if (v <= 0.615) copyTo(coreData);
          continue;
        }
        if (isBackLeg) {
          copyTo(backLegData);
          if (v <= 0.625) copyTo(coreData);
          continue;
        }
        copyTo(coreData);
      } else {
        // Facing LEFT (right pose of robot_tanah-2):
        // - Far hand peeks in open air at u <= 0.225, v: 0.41..0.60
        // - Back leg (left/far): isolated in air at v >= 0.59 && u <= 0.44
        // - Near leg (right/front): v >= 0.57 && u >= 0.45 && !(v <= 0.67 && u >= 0.75)
        const isFarHand = v >= 0.41 && v <= 0.60 && u <= 0.225;
        const isBackLeg = v >= 0.59 && u <= 0.44;
        const isFrontLeg = v >= 0.57 && u >= 0.45 && !(v <= 0.67 && u >= 0.75);

        if (isFarHand) {
          copyTo(farHandData);
          if (u >= 0.20) copyTo(coreData);
          continue;
        }
        if (isBackLeg) {
          copyTo(backLegData);
          if (v <= 0.625) copyTo(coreData);
          continue;
        }
        if (isFrontLeg) {
          copyTo(frontLegData);
          if (v <= 0.62) copyTo(coreData);
          continue;
        }
        copyTo(coreData);
      }
    }
  }

  return {
    coreHull: makeTintedPart(makePartCanvas(w, h, coreData)),
    frontLeg: makeTintedPart(makePartCanvas(w, h, frontLegData)),
    backLeg: makeTintedPart(makePartCanvas(w, h, backLegData)),
    farHand: makeTintedPart(makePartCanvas(w, h, farHandData)),
    width: w,
    height: h,
    isRight,
    hipX: isRight ? 0.56 : 0.63,
    hipY: 0.59,
    backHipX: isRight ? 0.72 : 0.27,
    backHipY: 0.61,
    farShoulderX: isRight ? 0.85 : 0.14,
    farShoulderY: 0.45,
  };
}

export function preloadRobotSprite(): Promise<RobotRigBundle | null> {
  if (cachedRobotBundle) return Promise.resolve(cachedRobotBundle);
  if (robotLoadingPromise) return robotLoadingPromise;

  robotLoadingPromise = Promise.all([
    loadImage(ROBOT_DOWN_URL),
    loadImage(ROBOT_UP_URL),
    loadImage(ROBOT_SIDE_SHEET_URL),
  ])
    .then(([downImg, upImg, sideImg]) => {
      if (!downImg) return null;
      const downClean = extractTightCroppedCanvas(downImg);
      const downRig = buildFrontBackRig(downClean, false);

      const upRig = upImg ? buildFrontBackRig(extractTightCroppedCanvas(upImg), true) : null;

      let rightRig: RobotSideRig | null = null;
      let leftRig: RobotSideRig | null = null;
      if (sideImg) {
        // robot_tanah-2_61560b15.png left-to-right: [RIGHT, LEFT]
        const poses = extractConnectedSheetPoses(sideImg, 8000);
        if (poses[0]) rightRig = buildSideRig(poses[0], true);
        if (poses[1]) leftRig = buildSideRig(poses[1], false);
      }

      const bundle: RobotRigBundle = {
        down: downRig,
        up: upRig,
        right: rightRig,
        left: leftRig,
        aspectRatio: downRig.width / Math.max(1, downRig.height),
      };
      cachedRobotBundle = bundle;
      return bundle;
    })
    .catch(() => null);

  return robotLoadingPromise;
}

function drawTintedRigPart(
  ctx: CanvasRenderingContext2D,
  part: TintedPart,
  drawW: number,
  drawH: number,
  pivotNormX: number,
  pivotNormY: number,
  rot: number,
  offsetX: number,
  offsetY: number,
  scaleX: number,
  scaleY: number,
  isDowned: boolean,
  hitFlash: number
) {
  const px = -drawW * 0.5 + pivotNormX * drawW;
  const py = -drawH + pivotNormY * drawH;
  ctx.save();
  ctx.translate(px + offsetX, py + offsetY);
  if (rot !== 0) ctx.rotate(rot);
  if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);

  ctx.drawImage(part.clean, -pivotNormX * drawW, -pivotNormY * drawH, drawW, drawH);

  if (isDowned) {
    ctx.save();
    ctx.globalAlpha = 0.46;
    ctx.drawImage(part.downed, -pivotNormX * drawW, -pivotNormY * drawH, drawW, drawH);
    ctx.restore();
  }

  if (hitFlash > 0.02) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.85, hitFlash * 0.85);
    ctx.drawImage(part.flash, -pivotNormX * drawW, -pivotNormY * drawH, drawW, drawH);
    ctx.restore();
  }

  ctx.restore();
}

function drawLampGlow(
  ctx: CanvasRenderingContext2D,
  lx: number,
  ly: number,
  glowColor: string,
  beamColor: string,
  haloColor: string,
  isDowned: boolean,
  lampPulse: number,
  beamAlpha: number,
  beamDx: number,
  beamDy: number
) {
  if (!isDowned) {
    const beam = ctx.createRadialGradient(lx, ly, 2, lx + beamDx, ly + beamDy, 54);
    beam.addColorStop(0, beamColor);
    beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.save();
    ctx.globalAlpha = beamAlpha;
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.arc(lx + beamDx * 0.45, ly + beamDy * 0.45, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const halo = ctx.createRadialGradient(lx, ly, 1, lx, ly, isDowned ? 8 : 15);
  halo.addColorStop(0, glowColor);
  halo.addColorStop(0.45, haloColor);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.globalAlpha = isDowned ? 0.35 : lampPulse;
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(lx, ly, isDowned ? 8 : 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWalkDustPuffs(
  ctx: CanvasRenderingContext2D,
  phase: number,
  drawW: number,
  dirSign: number,
  facing: FacingDir
) {
  const stepPulseA = Math.max(0, Math.sin(phase));
  const stepPulseB = Math.max(0, -Math.sin(phase));
  const puffs = [
    {
      pulse: stepPulseA,
      x: facing === 'LEFT' || facing === 'RIGHT' ? -dirSign * drawW * 0.16 : -drawW * 0.22,
      y: -3,
    },
    {
      pulse: stepPulseB,
      x: facing === 'LEFT' || facing === 'RIGHT' ? dirSign * drawW * 0.16 : drawW * 0.22,
      y: -3,
    },
  ];
  for (const pf of puffs) {
    if (pf.pulse < 0.15) continue;
    const alpha = Math.min(0.32, (1 - Math.abs(pf.pulse - 0.55) * 1.4) * 0.34);
    if (alpha <= 0.02) continue;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#D6D3D1';
    const r = 6 + pf.pulse * 6;
    ctx.beginPath();
    ctx.ellipse(pf.x - dirSign * pf.pulse * 5, pf.y - pf.pulse * 3, r * 1.2, r * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Renders Robot Tanah using the 4-directional custom mech sprites scaled to
 * 3x the player's height, with articulated limb walking animations for DOWN,
 * UP, LEFT, and RIGHT directions, grounded shadows, headlight/exhaust glow,
 * and combat feedback.
 */
export function drawBrownRobot(ctx: CanvasRenderingContext2D, params: RobotDrawParams) {
  if (!cachedRobotBundle && !robotLoadingPromise) {
    void preloadRobotSprite();
  }

  const facing: FacingDir = params.facingDir ?? 'DOWN';
  const isMoving = Boolean(params.isMoving);
  const px = params.x * TILE_SIZE;
  const py = params.y * TILE_SIZE;
  const isDowned = params.defeatedToday && !params.owned;

  const drawH = ROBOT_TARGET_HEIGHT;
  const frontW = drawH * (cachedRobotBundle?.aspectRatio ?? ROBOT_DEFAULT_ASPECT);

  const pulseSpeed = params.inCombat ? 7.6 : isMoving ? 6.2 : 3.2;
  const wave = Math.sin(params.elapsedTime * pulseSpeed);
  const walkPhase = isMoving && !isDowned ? (params.walkCycle ?? params.elapsedTime * 5.2) * 1.75 : 0;
  const stride = isMoving && !isDowned ? Math.sin(walkPhase) : 0;
  const c = isMoving && !isDowned ? Math.cos(walkPhase) : 0;
  const bob = isDowned
    ? 5
    : isMoving
    ? -Math.abs(stride) * 3.8 + wave * 0.8
    : wave * (params.inCombat ? 3.0 : 1.9);

  const attackWave = params.attackAnim > 0 ? Math.sin(params.attackAnim * Math.PI) : 0;
  const scaleX = isDowned
    ? 1.02
    : 1 + attackWave * 0.045 + (isMoving ? Math.abs(c) * 0.022 : -wave * 0.008);
  const scaleY = isDowned
    ? 0.96
    : 1 - attackWave * 0.03 - (isMoving ? Math.abs(c) * 0.018 : -wave * 0.008);

  const glowColor = params.owned
    ? '#10B981'
    : isDowned
    ? '#38BDF8'
    : params.inCombat
    ? '#EF4444'
    : '#FDE047';
  const beamColor = params.inCombat
    ? 'rgba(248, 113, 113, 1)'
    : params.owned
    ? 'rgba(52, 211, 153, 1)'
    : 'rgba(254, 240, 138, 1)';
  const haloColor = params.inCombat
    ? 'rgba(239, 68, 68, 0.45)'
    : params.owned
    ? 'rgba(16, 185, 129, 0.4)'
    : 'rgba(253, 224, 71, 0.42)';
  const lampAlpha = params.inCombat
    ? 0.22 + Math.sin(params.elapsedTime * 11) * 0.06
    : isMoving
    ? 0.19 + Math.sin(params.elapsedTime * 4.2) * 0.04
    : 0.14 + Math.sin(params.elapsedTime * 2.5) * 0.03;
  const lampPulse = 0.65 + Math.sin(params.elapsedTime * (params.inCombat ? 12 : 3.6)) * 0.25;

  const isSide =
    (facing === 'RIGHT' && Boolean(cachedRobotBundle?.right)) ||
    (facing === 'LEFT' && Boolean(cachedRobotBundle?.left));
  const activeSideRig =
    facing === 'RIGHT' ? cachedRobotBundle?.right ?? null : cachedRobotBundle?.left ?? null;
  const activeFbRig =
    facing === 'UP' && cachedRobotBundle?.up
      ? cachedRobotBundle.up
      : cachedRobotBundle?.down ?? null;

  const drawW = isSide && activeSideRig
    ? drawH * (activeSideRig.width / Math.max(1, activeSideRig.height))
    : activeFbRig
    ? drawH * (activeFbRig.width / Math.max(1, activeFbRig.height))
    : frontW;

  ctx.save();
  ctx.translate(px, py + 5); // ground plane anchor at tire bottoms
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Soft wide ambient ground shadow
  const shadowRx = isSide ? drawW * 0.5 : drawW * 0.45;
  const groundGrad = ctx.createRadialGradient(0, 0, shadowRx * 0.12, 0, 0, shadowRx);
  groundGrad.addColorStop(0, 'rgba(0, 0, 0, 0.44)');
  groundGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.22)');
  groundGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = groundGrad;
  ctx.beginPath();
  ctx.ellipse(0, 1, shadowRx, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dual tractor-tire contact shadows shifting subtly with gait
  ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
  ctx.beginPath();
  if (isSide) {
    const strideShift = isMoving ? stride * 7 : 0;
    ctx.ellipse(-drawW * 0.16 + strideShift, 0, 20, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(drawW * 0.16 - strideShift, 0, 20, 7, 0, 0, Math.PI * 2);
  } else {
    ctx.ellipse(-drawW * 0.215, 0, 26, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(drawW * 0.22, 0, 26, 8, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  if (isMoving && !isDowned) {
    drawWalkDustPuffs(
      ctx,
      walkPhase,
      drawW,
      facing === 'RIGHT' ? 1 : facing === 'LEFT' ? -1 : 0,
      facing
    );
  }

  if (cachedRobotBundle && isSide && activeSideRig) {
    const rig = activeSideRig;
    const dirSign = rig.isRight ? 1 : -1;
    const pitch = isDowned
      ? dirSign * 0.075
      : attackWave * dirSign * 0.065 +
        (isMoving ? dirSign * (0.045 + Math.sin(walkPhase * 2) * 0.015) : dirSign * wave * 0.01);

    const frontLegRot = isMoving ? dirSign * stride * 0.16 : 0;
    const backLegRot = isMoving ? -dirSign * stride * 0.16 : 0;
    const frontLegLift = isMoving ? Math.max(0, c) * 4.5 : 0;
    const backLegLift = isMoving ? Math.max(0, -c) * 4.5 : 0;
    const frontLegSlideX = isMoving ? dirSign * stride * 3.5 : 0;
    const backLegSlideX = isMoving ? -dirSign * stride * 3.5 : 0;
    const farHandSwing = isMoving ? -dirSign * stride * 0.18 : wave * 0.025;

    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(pitch);
    ctx.scale(scaleX, scaleY);

    // 1. Far hand peeking ahead
    drawTintedRigPart(
      ctx,
      rig.farHand,
      drawW,
      drawH,
      rig.farShoulderX,
      rig.farShoulderY,
      farHandSwing,
      0,
      isMoving ? -stride * 2.2 : 0,
      1,
      1,
      isDowned,
      params.hitFlash
    );

    // 2. Back leg
    drawTintedRigPart(
      ctx,
      rig.backLeg,
      drawW,
      drawH,
      rig.backHipX,
      rig.backHipY,
      backLegRot,
      backLegSlideX,
      -backLegLift,
      1,
      1 - (isMoving ? Math.max(0, -c) * 0.04 : 0),
      isDowned,
      params.hitFlash
    );

    // 3. Core chassis + side arm
    drawTintedRigPart(
      ctx,
      rig.coreHull,
      drawW,
      drawH,
      0.5,
      0.5,
      0,
      0,
      0,
      1,
      1,
      isDowned,
      params.hitFlash
    );

    // 4. Front leg
    drawTintedRigPart(
      ctx,
      rig.frontLeg,
      drawW,
      drawH,
      rig.hipX,
      rig.hipY,
      frontLegRot,
      frontLegSlideX,
      -frontLegLift,
      1,
      1 - (isMoving ? Math.max(0, c) * 0.04 : 0),
      isDowned,
      params.hitFlash
    );

    // Side headlight glow & cockpit glass specular sheen
    const x0 = -drawW / 2;
    const y0 = -drawH;
    const lampX = x0 + drawW * (rig.isRight ? 0.786 : 0.217);
    const lampY = y0 + drawH * (rig.isRight ? 0.374 : 0.364);
    drawLampGlow(
      ctx,
      lampX,
      lampY,
      glowColor,
      beamColor,
      haloColor,
      isDowned,
      lampPulse,
      lampAlpha,
      dirSign * 26,
      18
    );

    if (!isDowned) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(
        x0 + drawW * (rig.isRight ? 0.69 : 0.26),
        y0 + drawH * 0.21,
        drawW * 0.16,
        drawH * 0.11,
        rig.isRight ? 0.35 : -0.35,
        0,
        Math.PI * 2
      );
      ctx.clip();
      const sheenX = x0 + drawW * (rig.isRight ? 0.69 : 0.26) + Math.sin(params.elapsedTime * 0.9) * drawW * 0.12;
      const sheenGrad = ctx.createLinearGradient(sheenX - 18, y0, sheenX + 18, y0 + drawH * 0.35);
      sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      sheenGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.15)');
      sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(x0, y0, drawW, drawH * 0.4);
      ctx.restore();
    }

    ctx.restore();
  } else if (cachedRobotBundle && activeFbRig) {
    const rig = activeFbRig;
    const isUp = facing === 'UP' && cachedRobotBundle.up !== null;

    const leftLift = isMoving ? Math.pow(Math.max(0, c), 0.75) : 0;
    const rightLift = isMoving ? Math.pow(Math.max(0, -c), 0.75) : 0;
    const weightShiftX = isMoving ? c * 2.4 : 0;
    const tilt = isDowned
      ? 0.075
      : attackWave * 0.055 * (Math.cos(params.elapsedTime * 5) >= 0 ? 1 : -1) +
        (isMoving ? stride * 0.026 : wave * 0.006);

    const armSwing = isMoving ? stride * 0.14 : wave * 0.024;
    const leftArmLift = isMoving ? -stride * 3.8 : wave * 1.2;
    const rightArmLift = isMoving ? stride * 3.8 : wave * 1.2;

    ctx.save();
    ctx.translate(weightShiftX, bob);
    ctx.rotate(tilt);
    ctx.scale(scaleX, scaleY);

    // 1. Articulated legs with heavy alternating stomp
    drawTintedRigPart(
      ctx,
      rig.leftLeg,
      drawW,
      drawH,
      rig.leftHipX,
      rig.hipY,
      -leftLift * 0.045,
      0,
      -leftLift * 6.8,
      1,
      1 - leftLift * 0.045,
      isDowned,
      params.hitFlash
    );
    drawTintedRigPart(
      ctx,
      rig.rightLeg,
      drawW,
      drawH,
      rig.rightHipX,
      rig.hipY,
      rightLift * 0.045,
      0,
      -rightLift * 6.8,
      1,
      1 - rightLift * 0.045,
      isDowned,
      params.hitFlash
    );

    // 2. Core cockpit / back armor hull
    drawTintedRigPart(
      ctx,
      rig.coreHull,
      drawW,
      drawH,
      0.5,
      0.5,
      0,
      0,
      0,
      1,
      1,
      isDowned,
      params.hitFlash
    );

    // 3. Articulated arms with forearm wheels
    drawTintedRigPart(
      ctx,
      rig.leftArm,
      drawW,
      drawH,
      rig.leftShoulderX,
      rig.shoulderY,
      armSwing,
      0,
      leftArmLift,
      1,
      1,
      isDowned,
      params.hitFlash
    );
    drawTintedRigPart(
      ctx,
      rig.rightArm,
      drawW,
      drawH,
      rig.rightShoulderX,
      rig.shoulderY,
      armSwing,
      0,
      rightArmLift,
      1,
      1,
      isDowned,
      params.hitFlash
    );

    const x0 = -drawW / 2;
    const y0 = -drawH;

    if (isUp) {
      // Rear triple exhaust vent warm heat glow when active
      if (!isDowned) {
        const exhaustPulse = (isMoving ? 0.52 : 0.24) + Math.sin(params.elapsedTime * (isMoving ? 14 : 4)) * 0.1;
        const vents = [
          { u: 0.52, v: 0.43, r: 15 },
          { u: 0.41, v: 0.51, r: 12 },
          { u: 0.62, v: 0.51, r: 12 },
        ];
        for (const vt of vents) {
          const vx = x0 + drawW * vt.u;
          const vy = y0 + drawH * vt.v;
          const vg = ctx.createRadialGradient(vx, vy, 1, vx, vy, vt.r);
          vg.addColorStop(
            0,
            params.inCombat
              ? `rgba(248, 113, 113, ${exhaustPulse})`
              : params.owned
              ? `rgba(52, 211, 153, ${exhaustPulse})`
              : `rgba(251, 191, 36, ${exhaustPulse})`
          );
          vg.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = vg;
          ctx.beginPath();
          ctx.arc(vx, vy, vt.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      // Front cockpit glass specular sheen + dual headlights
      if (!isDowned) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, y0 + drawH * 0.21, drawW * 0.145, drawH * 0.12, -0.18, 0, Math.PI * 2);
        ctx.clip();
        const sheenX = Math.sin(params.elapsedTime * 0.9) * drawW * 0.12;
        const sheenGrad = ctx.createLinearGradient(sheenX - 24, y0, sheenX + 24, y0 + drawH * 0.36);
        sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        sheenGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.14)');
        sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = sheenGrad;
        ctx.fillRect(x0, y0, drawW, drawH * 0.42);
        ctx.restore();
      }

      for (const lx of [x0 + drawW * 0.364, x0 + drawW * 0.664]) {
        const ly = y0 + drawH * 0.382;
        drawLampGlow(
          ctx,
          lx,
          ly,
          glowColor,
          beamColor,
          haloColor,
          isDowned,
          lampPulse,
          lampAlpha,
          0,
          26
        );
      }
    }

    ctx.restore();
  } else {
    // Brief proportional fallback only while images load
    ctx.save();
    ctx.translate(0, bob);
    ctx.fillStyle = '#D99B26';
    ctx.beginPath();
    ctx.roundRect(-drawW * 0.34, -drawH * 0.92, drawW * 0.68, drawH * 0.85, 28);
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(-drawW * 0.2, -drawH * 0.8, drawW * 0.4, drawH * 0.28, 16);
    ctx.fill();
    ctx.restore();
  }

  // Electric sparks when defeated/downed
  if (isDowned && cachedRobotBundle) {
    const sparkPhase = Math.floor(params.elapsedTime * 7) % 3;
    ctx.save();
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.78;
    const sx = sparkPhase === 0 ? -drawW * 0.14 : sparkPhase === 1 ? drawW * 0.16 : 0;
    const sy = -drawH * (sparkPhase === 2 ? 0.52 : 0.34) + bob;
    ctx.beginPath();
    ctx.moveTo(sx - 8, sy - 4);
    ctx.lineTo(sx - 1, sy + 2);
    ctx.lineTo(sx + 5, sy - 5);
    ctx.lineTo(sx + 10, sy + 3);
    ctx.stroke();
    ctx.restore();
  }

  // Minimal HP Bar above unowned active mech
  if (!params.owned && !isDowned) {
    ctx.save();
    const barY = -drawH - 12 + bob * 0.4;
    const bw = 116;
    const bh = 7;
    ctx.fillStyle = 'rgba(17, 15, 13, 0.92)';
    ctx.beginPath();
    ctx.roundRect(-bw / 2, barY, bw, bh, 3.5);
    ctx.fill();

    const ratio = Math.max(0, Math.min(1, params.hp / Math.max(1, params.maxHp)));
    if (ratio > 0) {
      const fillW = Math.max(4, (bw - 2) * ratio);
      const hpGrad = ctx.createLinearGradient(-bw / 2, barY + 1, bw / 2, barY + 1);
      if (ratio > 0.45) {
        hpGrad.addColorStop(0, '#D97706');
        hpGrad.addColorStop(1, '#FBBF24');
      } else {
        hpGrad.addColorStop(0, '#DC2626');
        hpGrad.addColorStop(1, '#F87171');
      }
      ctx.fillStyle = hpGrad;
      ctx.beginPath();
      ctx.roundRect(-bw / 2 + 1, barY + 1, fillW, bh - 2, 2.5);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

export function drawCombatProjectile(ctx: CanvasRenderingContext2D, proj: CombatProjectile) {
  const px = proj.x * TILE_SIZE;
  const py = proj.y * TILE_SIZE - 18;
  ctx.save();
  ctx.translate(px, py);
  const angle = Math.atan2(proj.vy, proj.vx);
  ctx.rotate(angle);

  const aura = ctx.createRadialGradient(0, 0, 1, 0, 0, 13);
  aura.addColorStop(0, proj.color);
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.ellipse(-2, 0, 13, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = proj.color;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8.5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(2, 0, 4.2, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
