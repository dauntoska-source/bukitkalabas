export const FARMER_IMAGE_URL = '/assets/aistudio/player_1_ada044b5.png';
export const FARMER_SHEET_URL = '/assets/aistudio/player_3_c9e18a97.png';

export interface FarmerFrontBackPartRig {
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
  rightHandX: number;
  handY: number;
  leftHipX: number;
  rightHipX: number;
  hipY: number;
  ankleY: number;
  eyeCenterY: number;
  leftEyeX: number;
  rightEyeX: number;
}

export interface FarmerSideRig {
  torsoHead: HTMLCanvasElement;
  arm: HTMLCanvasElement;
  frontLeg: HTMLCanvasElement;
  backLeg: HTMLCanvasElement;
  width: number;
  height: number;
  isRight: boolean;
  shoulderX: number;
  shoulderY: number;
  handX: number;
  handY: number;
  hipX: number;
  hipY: number;
  eyeX: number;
  eyeY: number;
}

export interface FarmerSpriteRig {
  down: FarmerFrontBackPartRig;
  up: FarmerFrontBackPartRig;
  left: FarmerSideRig | null;
  right: FarmerSideRig | null;
  // Compatibility aliases referencing front/back rigs
  torsoHead: HTMLCanvasElement;
  torsoHeadBack: HTMLCanvasElement;
  leftArm: HTMLCanvasElement;
  rightArm: HTMLCanvasElement;
  leftUpperLeg: HTMLCanvasElement;
  leftFoot: HTMLCanvasElement;
  leftFootBack: HTMLCanvasElement;
  rightUpperLeg: HTMLCanvasElement;
  rightFoot: HTMLCanvasElement;
  rightFootBack: HTMLCanvasElement;
  width: number;
  height: number;
  leftShoulderX: number;
  rightShoulderX: number;
  shoulderY: number;
  rightHandX: number;
  handY: number;
  leftHipX: number;
  rightHipX: number;
  hipY: number;
  ankleY: number;
}

let cachedFarmerSprite: HTMLCanvasElement | null = null;
let cachedFarmerRig: FarmerSpriteRig | null = null;
let loadingPromise: Promise<HTMLCanvasElement> | null = null;

export function getCachedFarmerSpriteRig(): FarmerSpriteRig | null {
  return cachedFarmerRig;
}

function makePartCanvas(w: number, h: number, data: Uint8ClampedArray): HTMLCanvasElement {
  const safeW = Math.max(1, Math.floor(w));
  const safeH = Math.max(1, Math.floor(h));
  const c = document.createElement('canvas');
  c.width = safeW;
  c.height = safeH;
  const ctx = c.getContext('2d');
  if (ctx && data.length === safeW * safeH * 4) {
    const imgData = new ImageData(new Uint8ClampedArray(data), safeW, safeH);
    ctx.putImageData(imgData, 0, 0);
  }
  return c;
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

function loadImg(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function extractTightCroppedRgba(img: HTMLImageElement): HTMLCanvasElement {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const temp = document.createElement('canvas');
  temp.width = Math.max(1, w);
  temp.height = Math.max(1, h);
  const tCtx = temp.getContext('2d');
  if (!tCtx || w < 1 || h < 1) return temp;

  tCtx.drawImage(img, 0, 0);
  const data = tCtx.getImageData(0, 0, w, h).data;

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 12) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return temp;

  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const clean = document.createElement('canvas');
  clean.width = cw;
  clean.height = ch;
  const cCtx = clean.getContext('2d');
  if (cCtx) {
    cCtx.imageSmoothingEnabled = false;
    cCtx.drawImage(temp, minX, minY, cw, ch, 0, 0, cw, ch);
  }
  temp.width = 0;
  temp.height = 0;
  return clean;
}

function extractConnectedSheetPoses(img: HTMLImageElement): HTMLCanvasElement[] {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const temp = document.createElement('canvas');
  temp.width = Math.max(1, w);
  temp.height = Math.max(1, h);
  const tCtx = temp.getContext('2d');
  if (!tCtx || w < 1 || h < 1) return [];

  tCtx.drawImage(img, 0, 0);
  const d = tCtx.getImageData(0, 0, w, h).data;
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

      if (tail < 200) continue;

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

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function buildFrontBackFarmerRig(full: HTMLCanvasElement, isBack: boolean): FarmerFrontBackPartRig {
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
      leftShoulderX: 0.14,
      rightShoulderX: 0.86,
      shoulderY: 0.35,
      rightHandX: 0.90,
      handY: 0.58,
      leftHipX: 0.32,
      rightHipX: 0.68,
      hipY: 0.54,
      ankleY: 0.92,
      eyeCenterY: 0.145,
      leftEyeX: 0.40,
      rightEyeX: 0.60,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const isOpaque = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 28;

  // 1. Crotch gap between black jeans legs (~0.56..0.64*h)
  let crotchY = Math.round(h * 0.58);
  let crotchX = Math.round(w * 0.5);
  const cxStart = Math.round(w * 0.42);
  const cxEnd = Math.round(w * 0.58);
  for (let y = Math.round(h * 0.50); y <= Math.round(h * 0.70); y++) {
    let gapRun = 0;
    let gapMid = crotchX;
    for (let x = cxStart; x <= cxEnd; x++) {
      if (!isOpaque(x, y)) {
        gapRun++;
        gapMid = x - Math.floor(gapRun / 2);
      } else {
        if (gapRun >= 2) break;
        gapRun = 0;
      }
    }
    if (gapRun >= 2) {
      crotchY = y;
      crotchX = gapMid;
      break;
    }
  }

  // 2. Waist line (white t-shirt hem -> black jeans ~0.488..0.505*h)
  let waistY = Math.round(h * (isBack ? 0.504 : 0.488));
  let seenWhiteShirt = false;
  for (let y = Math.round(h * 0.36); y < crotchY; y++) {
    let lumSum = 0;
    let cnt = 0;
    for (let x = Math.round(w * 0.40); x <= Math.round(w * 0.60); x++) {
      const p = (y * w + x) * 4;
      if (src[p + 3] > 100) {
        lumSum += (src[p] + src[p + 1] + src[p + 2]) / 3;
        cnt++;
      }
    }
    if (cnt > 0) {
      const avgLum = lumSum / cnt;
      if (avgLum > 175) {
        seenWhiteShirt = true;
      } else if (seenWhiteShirt && avgLum < 95) {
        waistY = y;
        break;
      }
    }
  }

  // 3. White short sleeve cuffs -> bare tan arms (~0.34..0.38*h)
  const isSkinPx = (p: number) => src[p + 3] > 70 && src[p] > 145 && src[p] - src[p + 2] > 26;
  const fallbackCuffY = Math.round(h * (isBack ? 0.365 : 0.355));

  const findColumnCuffY = (x: number, fallback: number): number => {
    let seenWhite = false;
    for (let y = Math.round(h * 0.28); y <= Math.round(h * 0.44); y++) {
      const p = (y * w + x) * 4;
      if (src[p + 3] < 60) continue;
      const lum = (src[p] + src[p + 1] + src[p + 2]) / 3;
      if (lum > 180 && Math.max(src[p], src[p + 1], src[p + 2]) - Math.min(src[p], src[p + 1], src[p + 2]) < 28) {
        seenWhite = true;
      } else if (seenWhite && isSkinPx(p)) {
        return y;
      }
    }
    return fallback;
  };

  const leftCuffYByX = new Int32Array(w).fill(fallbackCuffY);
  const rightCuffYByX = new Int32Array(w).fill(fallbackCuffY);
  let lastLCuff = fallbackCuffY;
  for (let x = Math.round(w * 0.01); x <= Math.round(w * 0.24); x++) {
    const c = findColumnCuffY(x, -1);
    if (c > 0) lastLCuff = c;
    leftCuffYByX[x] = lastLCuff;
  }
  let lastRCuff = fallbackCuffY;
  for (let x = Math.round(w * 0.99); x >= Math.round(w * 0.76); x--) {
    const c = findColumnCuffY(x, -1);
    if (c > 0) lastRCuff = c;
    rightCuffYByX[x] = lastRCuff;
  }

  const leftCuffY = leftCuffYByX[Math.round(w * 0.10)];
  const rightCuffY = rightCuffYByX[Math.round(w * 0.90)];

  // 4. Arm separation gaps separating bare arms from torso & jeans
  const findArmGapOuterX = (y: number, side: 'LEFT' | 'RIGHT'): number | null => {
    const step = side === 'LEFT' ? -1 : 1;
    let inBody = false;
    let gapStart: number | null = null;
    for (let x = crotchX; x >= 0 && x < w; x += step) {
      const op = isOpaque(x, y);
      if (op) {
        if (gapStart !== null) {
          return Math.round((gapStart + x) / 2);
        }
        inBody = true;
      } else if (inBody && gapStart === null) {
        gapStart = x;
      }
    }
    return null;
  };

  const leftSplitX = new Int32Array(h).fill(-1);
  const rightSplitX = new Int32Array(h).fill(w);
  let prevLeftGap = Math.round(w * 0.17);
  let prevRightGap = Math.round(w * 0.83);
  const initL = findArmGapOuterX(Math.round(h * 0.44), 'LEFT');
  if (initL !== null) prevLeftGap = initL;
  const initR = findArmGapOuterX(Math.round(h * 0.44), 'RIGHT');
  if (initR !== null) prevRightGap = initR;

  for (let y = Math.round(h * 0.34); y <= Math.round(h * 0.66); y++) {
    const lGap = findArmGapOuterX(y, 'LEFT');
    if (lGap !== null && lGap < Math.round(w * 0.25)) prevLeftGap = lGap;
    leftSplitX[y] = prevLeftGap;

    const rGap = findArmGapOuterX(y, 'RIGHT');
    if (rGap !== null && rGap > Math.round(w * 0.75)) prevRightGap = rGap;
    rightSplitX[y] = prevRightGap;
  }

  // 5. Ankle line where black jeans meet tan ankle / navy sandal (~0.925*h)
  let ankleY = Math.round(h * 0.925);
  for (let y = Math.round(h * 0.86); y <= Math.round(h * 0.96); y++) {
    let footPx = 0;
    for (let x = Math.round(w * 0.16); x <= Math.round(w * 0.40); x++) {
      if (isOpaque(x, y)) {
        const p = (y * w + x) * 4;
        const r = src[p];
        const b = src[p + 2];
        if ((r > 135 && r - b > 22) || b > r + 16) footPx++;
      }
    }
    if (footPx >= 2) {
      ankleY = y;
      break;
    }
  }

  const sampleColor = (x0: number, y0: number, x1: number, y1: number, fallback: string) => {
    let r = 0;
    let g = 0;
    let b = 0;
    let c = 0;
    for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y += 2) {
      for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x += 2) {
        const p = (y * w + x) * 4;
        if (src[p + 3] > 180) {
          r += src[p];
          g += src[p + 1];
          b += src[p + 2];
          c++;
        }
      }
    }
    return c > 0 ? rgbToHex(r / c, g / c, b / c) : fallback;
  };

  const pantsColor = sampleColor(
    Math.round(w * 0.30),
    Math.round(crotchY + h * 0.02),
    Math.round(w * 0.42),
    Math.round(crotchY + h * 0.10),
    '#1A1D24'
  );

  const torsoData = new Uint8ClampedArray(w * h * 4);
  const leftArmData = new Uint8ClampedArray(w * h * 4);
  const rightArmData = new Uint8ClampedArray(w * h * 4);
  const leftUpperLegData = new Uint8ClampedArray(w * h * 4);
  const leftFootData = new Uint8ClampedArray(w * h * 4);
  const rightUpperLegData = new Uint8ClampedArray(w * h * 4);
  const rightFootData = new Uint8ClampedArray(w * h * 4);

  const legTopY = waistY + 1;
  const torsoBottomY = waistY + Math.round(h * 0.015);
  const armMaxY = Math.round(h * 0.65);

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

      const isBareLeftArm = lSplit >= 0 && x <= lSplit && y >= leftCuffYByX[x] && y <= armMaxY;
      const isBareRightArm = rSplit < w && x >= rSplit && y >= rightCuffYByX[x] && y <= armMaxY;

      if (isBareLeftArm) {
        copyTo(leftArmData);
      } else if (isBareRightArm) {
        copyTo(rightArmData);
      } else if (y < legTopY) {
        copyTo(torsoData);
      } else {
        if (y <= torsoBottomY) copyTo(torsoData);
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

  const leftCuffCenter = measureRowCenter(leftArmData, leftCuffY + 5, Math.round(w * 0.11));
  const rightCuffCenter = measureRowCenter(rightArmData, rightCuffY + 5, Math.round(w * 0.89));
  const hipPivotY = waistY + Math.round(h * 0.032);
  const leftHipCenter = measureRowCenter(leftUpperLegData, hipPivotY + 3, Math.round(crotchX - w * 0.18));
  const rightHipCenter = measureRowCenter(rightUpperLegData, hipPivotY + 3, Math.round(crotchX + w * 0.18));

  const leftArmCanvas = makePartCanvas(w, h, leftArmData);
  const rightArmCanvas = makePartCanvas(w, h, rightArmData);
  const skinColor = sampleColor(
    Math.round(leftCuffCenter.x - 3),
    leftCuffY + 5,
    Math.round(leftCuffCenter.x + 3),
    leftCuffY + 14,
    '#CD8F61'
  );

  for (const [armCanvas, cx, cy, r] of [
    [leftArmCanvas, leftCuffCenter.x, leftCuffY, leftCuffCenter.r * 0.92],
    [rightArmCanvas, rightCuffCenter.x, rightCuffY, rightCuffCenter.r * 0.92],
  ] as const) {
    const aCtx = armCanvas.getContext('2d');
    if (aCtx) {
      aCtx.save();
      aCtx.globalCompositeOperation = 'destination-over';
      aCtx.fillStyle = skinColor;
      aCtx.beginPath();
      aCtx.ellipse(cx, cy - h * 0.008, r, h * 0.018, 0, 0, Math.PI * 2);
      aCtx.fill();
      aCtx.restore();
    }
  }

  const torsoCanvas = makePartCanvas(w, h, torsoData);
  const tCtx = torsoCanvas.getContext('2d');
  if (tCtx) {
    tCtx.save();
    tCtx.globalCompositeOperation = 'destination-over';
    tCtx.fillStyle = pantsColor;
    tCtx.beginPath();
    tCtx.ellipse(
      crotchX,
      hipPivotY + h * 0.012,
      w * 0.28,
      Math.max(3, crotchY - waistY + h * 0.014),
      0,
      0,
      Math.PI * 2
    );
    tCtx.fill();
    tCtx.restore();
  }

  const findHandAnchor = (armData: Uint8ClampedArray, fallbackX: number) => {
    let minX = w;
    let maxX = -1;
    let maxY = 0;
    for (let y = Math.round(h * 0.45); y <= Math.round(h * 0.65); y++) {
      for (let x = 0; x < w; x++) {
        if (armData[(y * w + x) * 4 + 3] > 60) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxY === 0 || maxX < minX) return { x: fallbackX, y: Math.round(h * 0.59) };
    return { x: Math.round((minX + maxX) * 0.5), y: Math.round(maxY - h * 0.025) };
  };

  const rightHand = findHandAnchor(rightArmData, Math.round(w * 0.89));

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
    leftShoulderX: leftCuffCenter.x / w,
    rightShoulderX: rightCuffCenter.x / w,
    shoulderY: ((leftCuffY + rightCuffY) * 0.5) / h,
    rightHandX: rightHand.x / w,
    handY: rightHand.y / h,
    leftHipX: leftHipCenter.x / w,
    rightHipX: rightHipCenter.x / w,
    hipY: hipPivotY / h,
    ankleY: ankleY / h,
    eyeCenterY: 0.145,
    leftEyeX: 0.39,
    rightEyeX: 0.61,
  };
}

function buildSidePlayerRig(pose: HTMLCanvasElement): FarmerSideRig {
  const w = pose.width;
  const h = pose.height;
  const ctx = pose.getContext('2d');
  if (!ctx || w < 12 || h < 32) {
    const empty = makePartCanvas(w, h, new Uint8ClampedArray(Math.max(1, w) * Math.max(1, h) * 4));
    return {
      torsoHead: pose,
      arm: empty,
      frontLeg: empty,
      backLeg: empty,
      width: w,
      height: h,
      isRight: false,
      shoulderX: 0.65,
      shoulderY: 0.37,
      handX: 0.50,
      handY: 0.58,
      hipX: 0.54,
      hipY: 0.50,
      eyeX: 0.25,
      eyeY: 0.14,
    };
  }

  const src = ctx.getImageData(0, 0, w, h).data;
  const torsoData = new Uint8ClampedArray(w * h * 4);
  const armData = new Uint8ClampedArray(w * h * 4);
  const frontLegData = new Uint8ClampedArray(w * h * 4);
  const backLegData = new Uint8ClampedArray(w * h * 4);

  // Pose1 (LEFT idle): sleeve cuff ends around v=0.365; bare tan arm runs v=0.365..0.635 along u=0.36..0.79
  const cuffV = 0.365;
  const waistV = 0.495;
  const armMaxV = 0.635;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const a = src[p + 3];
      if (a === 0) continue;
      const u = x / w;

      const copyTo = (dst: Uint8ClampedArray, shade = 1) => {
        dst[p] = Math.round(src[p] * shade);
        dst[p + 1] = Math.round(src[p + 1] * shade);
        dst[p + 2] = Math.round(src[p + 2] * shade);
        dst[p + 3] = a;
      };

      // Arm envelope below white sleeve cuff
      let isArm = false;
      if (v >= cuffV && v <= armMaxV) {
        const t = (v - cuffV) / (armMaxV - cuffV);
        const uMin = 0.51 - t * 0.14;
        const uMax = 0.80 - t * 0.14;
        isArm = u >= uMin && u <= uMax;
      }

      if (isArm) {
        copyTo(armData, 1);
      } else if (v < waistV) {
        copyTo(torsoData, 1);
      } else {
        if (v <= waistV + 0.015) copyTo(torsoData, 1);
        copyTo(frontLegData, 1);
        copyTo(backLegData, 0.78);
      }
    }
  }

  // White shirt & dark jeans backing behind movable bare arm so swings reveal solid garment underneath
  const torsoCanvas = makePartCanvas(w, h, torsoData);
  const tCtx = torsoCanvas.getContext('2d');
  if (tCtx) {
    tCtx.save();
    tCtx.globalCompositeOperation = 'destination-over';
    tCtx.fillStyle = '#E6ECF3';
    tCtx.beginPath();
    tCtx.ellipse(w * 0.56, h * 0.425, w * 0.24, h * 0.068, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.fillStyle = '#181B22';
    tCtx.beginPath();
    tCtx.ellipse(w * 0.55, h * 0.51, w * 0.23, h * 0.028, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.restore();
  }

  const armCanvas = makePartCanvas(w, h, armData);
  const aCtx = armCanvas.getContext('2d');
  if (aCtx) {
    aCtx.save();
    aCtx.globalCompositeOperation = 'destination-over';
    aCtx.fillStyle = '#CD8F61';
    aCtx.beginPath();
    aCtx.ellipse(w * 0.65, h * cuffV, w * 0.11, h * 0.02, 0, 0, Math.PI * 2);
    aCtx.fill();
    aCtx.restore();
  }

  const frontLegCanvas = makePartCanvas(w, h, frontLegData);
  const backLegCanvas = makePartCanvas(w, h, backLegData);
  for (const [legCanvas, shadeColor] of [
    [frontLegCanvas, '#1A1D24'],
    [backLegCanvas, '#13161B'],
  ] as const) {
    const lCtx = legCanvas.getContext('2d');
    if (lCtx) {
      lCtx.save();
      lCtx.globalCompositeOperation = 'destination-over';
      lCtx.fillStyle = shadeColor;
      lCtx.beginPath();
      lCtx.ellipse(w * 0.54, h * 0.555, w * 0.21, h * 0.075, 0, 0, Math.PI * 2);
      lCtx.fill();
      lCtx.restore();
    }
  }

  return {
    torsoHead: torsoCanvas,
    arm: armCanvas,
    frontLeg: frontLegCanvas,
    backLeg: backLegCanvas,
    width: w,
    height: h,
    isRight: false,
    shoulderX: 0.65,
    shoulderY: cuffV,
    handX: 0.49,
    handY: 0.585,
    hipX: 0.54,
    hipY: 0.505,
    eyeX: 0.24,
    eyeY: 0.145,
  };
}

function mirrorSideRigRight(leftRig: FarmerSideRig): FarmerSideRig {
  return {
    torsoHead: flipCanvasHorizontally(leftRig.torsoHead),
    arm: flipCanvasHorizontally(leftRig.arm),
    frontLeg: flipCanvasHorizontally(leftRig.frontLeg),
    backLeg: flipCanvasHorizontally(leftRig.backLeg),
    width: leftRig.width,
    height: leftRig.height,
    isRight: true,
    shoulderX: 1 - leftRig.shoulderX,
    shoulderY: leftRig.shoulderY,
    handX: 1 - leftRig.handX,
    handY: leftRig.handY,
    hipX: 1 - leftRig.hipX,
    hipY: leftRig.hipY,
    eyeX: 1 - leftRig.eyeX,
    eyeY: leftRig.eyeY,
  };
}

/**
 * Loads the official transparent Player PNG assets (front + 3-pose left/up sheet),
 * extracts clean articulated rigs for DOWN, UP, LEFT, and mirrored RIGHT at exact 96px height.
 */
export function loadCleanFarmerSprite(): Promise<HTMLCanvasElement> {
  if (cachedFarmerSprite) return Promise.resolve(cachedFarmerSprite);
  if (loadingPromise) return loadingPromise;

  loadingPromise = Promise.all([loadImg(FARMER_IMAGE_URL), loadImg(FARMER_SHEET_URL)])
    .then(([frontImg, sheetImg]) => {
      if (!frontImg) {
        const fallback = document.createElement('canvas');
        fallback.width = 64;
        fallback.height = 128;
        cachedFarmerSprite = fallback;
        return fallback;
      }

      const frontClean = extractTightCroppedRgba(frontImg);
      const downRig = buildFrontBackFarmerRig(frontClean, false);
      let upRig = downRig;
      let leftRig: FarmerSideRig | null = null;
      let rightRig: FarmerSideRig | null = null;

      if (sheetImg) {
        // player_3 pose order: [0: LEFT walk stride, 1: LEFT upright idle, 2: UP back-facing]
        const poses = extractConnectedSheetPoses(sheetImg);
        const sideBase = poses[1] ?? poses[0];
        if (sideBase) {
          leftRig = buildSidePlayerRig(sideBase);
          rightRig = mirrorSideRigRight(leftRig);
        }
        if (poses[2]) {
          upRig = buildFrontBackFarmerRig(poses[2], true);
        }
      }

      cachedFarmerSprite = frontClean;
      cachedFarmerRig = {
        down: downRig,
        up: upRig,
        left: leftRig,
        right: rightRig,
        torsoHead: downRig.torsoHead,
        torsoHeadBack: upRig.torsoHead,
        leftArm: downRig.leftArm,
        rightArm: downRig.rightArm,
        leftUpperLeg: downRig.leftUpperLeg,
        leftFoot: downRig.leftFoot,
        leftFootBack: upRig.leftFoot,
        rightUpperLeg: downRig.rightUpperLeg,
        rightFoot: downRig.rightFoot,
        rightFootBack: upRig.rightFoot,
        width: downRig.width,
        height: downRig.height,
        leftShoulderX: downRig.leftShoulderX,
        rightShoulderX: downRig.rightShoulderX,
        shoulderY: downRig.shoulderY,
        rightHandX: downRig.rightHandX,
        handY: downRig.handY,
        leftHipX: downRig.leftHipX,
        rightHipX: downRig.rightHipX,
        hipY: downRig.hipY,
        ankleY: downRig.ankleY,
      };
      return frontClean;
    })
    .catch(() => {
      const fallback = document.createElement('canvas');
      fallback.width = 64;
      fallback.height = 128;
      cachedFarmerSprite = fallback;
      return fallback;
    });

  return loadingPromise;
}

const FRIDGE_IMAGE_URL = '/assets/aistudio/image_7843d006_732b1e25.jpg';
const CABINET_IMAGE_URL = '/assets/aistudio/image_d94e271_8fa47976.jpg';
const PLAYER_HOUSE_IMAGE_URL = '/assets/aistudio/image_83956dc_8847c5b8.jpg';
const LAB_BUILDING_IMAGE_URL = '/assets/aistudio/image_261b815_3b974f0f.jpg';
const BALAI_DESA_IMAGE_URL = '/assets/aistudio/Balai_Desa_1115c17d.jpg';
const SWALAYAN_DESA_IMAGE_URL = '/assets/aistudio/Gemini_Generated_Image_r6hnokr6hnokr6hn_0d4b3ba5.jpeg';
const ARCADE_BUILDING_IMAGE_URL = '/assets/aistudio/AVG_by_TMD_f37068bb.png';
const JATI_TREE_IMAGE_URL = '/assets/aistudio/pohon_jati_18db1260.jpg';
const FRUIT_TREE_IMAGE_URL = '/assets/aistudio/pohon_buah_84473ba6.jpg';
const KALABAS_TREE_IMAGE_URL = '/assets/aistudio/pohon_kalabas_974a3a88.jpg';
export const KBT1_IMAGE_URL = '/assets/aistudio/KBT_TMD_6653197b.png';
export const KBT2_IMAGE_URL = '/assets/aistudio/KBT2_TMD_d6cac749.png';
export const VENDING_MACHINE_IMAGE_URL = '/assets/aistudio/Vending_Machen_TMD_f4b50e2a.png';
const WELL_IMAGE_URL = '/assets/aistudio/Sumur_player_05b8efff.png';
export const PT3_BUILDING_IMAGE_URL = '/assets/aistudio/PGT3_8bd87ab1.jpeg';

let cachedFridgeSprite: HTMLCanvasElement | null = null;
let fridgeLoadingPromise: Promise<HTMLCanvasElement | null> | null = null;
let cachedCabinetSprite: HTMLCanvasElement | null = null;
let cabinetLoadingPromise: Promise<HTMLCanvasElement | null> | null = null;
let cachedPlayerHouseSprite: HTMLCanvasElement | null = null;
let playerHouseLoadingPromise: Promise<HTMLCanvasElement | null> | null = null;
let cachedLabBuildingSprite: HTMLCanvasElement | null = null;
let labBuildingLoadingPromise: Promise<HTMLCanvasElement | null> | null = null;
let cachedBalaiDesaSprite: HTMLCanvasElement | null = null;
let balaiDesaLoadingPromise: Promise<HTMLCanvasElement | null> | null = null;
let cachedSwalayanDesaSprite: HTMLCanvasElement | null = null;
let swalayanDesaLoadingPromise: Promise<HTMLCanvasElement | null> | null = null;
let cachedArcadeBuildingSprite: HTMLCanvasElement | null = null;
let arcadeBuildingLoadingPromise: Promise<HTMLCanvasElement | null> | null = null;
let cachedPt3BuildingSprite: HTMLCanvasElement | null = null;
let pt3BuildingLoadingPromise: Promise<HTMLCanvasElement | null> | null = null;
let cachedJatiTreeSprite: HTMLCanvasElement | null = null;
let jatiTreeLoadingPromise: Promise<HTMLCanvasElement | null> | null = null;
let cachedFruitTreeSprite: HTMLCanvasElement | null = null;
let fruitTreeLoadingPromise: Promise<HTMLCanvasElement | null> | null = null;
let cachedKalabasTreeSprite: HTMLCanvasElement | null = null;
let kalabasTreeLoadingPromise: Promise<HTMLCanvasElement | null> | null = null;
let cachedKbt1Sprite: HTMLCanvasElement | null = null;
let kbt1LoadingPromise: Promise<HTMLCanvasElement | null> | null = null;
let cachedKbt2Sprite: HTMLCanvasElement | null = null;
let kbt2LoadingPromise: Promise<HTMLCanvasElement | null> | null = null;
let cachedVendingMachineSprite: HTMLCanvasElement | null = null;
let vendingMachineLoadingPromise: Promise<HTMLCanvasElement | null> | null = null;
let cachedWellSprite: HTMLCanvasElement | null = null;
let wellLoadingPromise: Promise<HTMLCanvasElement | null> | null = null;

interface WhiteStripOptions {
  minWhiteThreshold?: number;
  maxColorDelta?: number;
  stripBottomShadow?: boolean;
  highQualitySmoothing?: boolean;
  maxHeight?: number;
}

function downscaleCanvas(src: HTMLCanvasElement, maxHeight: number): HTMLCanvasElement {
  if (maxHeight <= 0 || src.height <= maxHeight) return src;
  const scale = maxHeight / src.height;
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(src.width * scale));
  out.height = maxHeight;
  const oCtx = out.getContext('2d');
  if (oCtx) {
    oCtx.imageSmoothingEnabled = true;
    oCtx.imageSmoothingQuality = 'high';
    oCtx.drawImage(src, 0, 0, out.width, out.height);
  }
  return out;
}

function loadWhiteStrippedCroppedSprite(
  url: string,
  options: WhiteStripOptions = {}
): Promise<HTMLCanvasElement | null> {
  const {
    minWhiteThreshold = 224,
    maxColorDelta = 26,
    stripBottomShadow = false,
    highQualitySmoothing = false,
    maxHeight = 0,
  } = options;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (w < 1 || h < 1) {
        resolve(null);
        return;
      }
      const temp = document.createElement('canvas');
      temp.width = w;
      temp.height = h;
      const tCtx = temp.getContext('2d');
      if (!tCtx) {
        resolve(null);
        return;
      }
      tCtx.drawImage(img, 0, 0);
      const imgData = tCtx.getImageData(0, 0, w, h);
      const data = imgData.data;

      const visited = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let head = 0;
      let tail = 0;
      const shadowStartY = Math.floor(h * 0.78);

      const isBackgroundPixel = (idx: number, y: number) => {
        const p = idx * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        if (min > minWhiteThreshold && max - min < maxColorDelta) {
          return true;
        }
        // Studio drop-shadow beneath tree roots (neutral light/mid grey on white)
        if (stripBottomShadow && y >= shadowStartY && min > 175 && max - min < 16) {
          return true;
        }
        return false;
      };

      const push = (x: number, y: number) => {
        if (x < 0 || y < 0 || x >= w || y >= h) return;
        const idx = y * w + x;
        if (visited[idx] || !isBackgroundPixel(idx, y)) return;
        visited[idx] = 1;
        queue[tail++] = idx;
      };

      for (let x = 0; x < w; x++) {
        push(x, 0);
        push(x, h - 1);
      }
      for (let y = 0; y < h; y++) {
        push(0, y);
        push(w - 1, y);
      }

      while (head < tail) {
        const idx = queue[head++];
        data[idx * 4 + 3] = 0;
        const x = idx % w;
        const y = (idx / w) | 0;
        push(x + 1, y);
        push(x - 1, y);
        push(x, y + 1);
        push(x, y - 1);
      }

      // Soften 1px fringe around removed white background
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = y * w + x;
          if (visited[idx]) continue;
          const p = idx * 4;
          const min = Math.min(data[p], data[p + 1], data[p + 2]);
          const max = Math.max(data[p], data[p + 1], data[p + 2]);
          const fringeMin = stripBottomShadow && y >= shadowStartY ? 160 : 195;
          if (min > fringeMin && max - min < 28) {
            const hasBgNeighbor =
              visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w];
            if (hasBgNeighbor) {
              data[p + 3] = Math.min(data[p + 3], 90);
            }
          }
        }
      }

      tCtx.putImageData(imgData, 0, 0);

      // Tight crop around opaque sprite pixels
      let minX = w;
      let minY = h;
      let maxX = -1;
      let maxY = -1;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (data[(y * w + x) * 4 + 3] > 18) {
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
        maxX = w - 1;
        maxY = h - 1;
      }

      const cropW = maxX - minX + 1;
      const cropH = maxY - minY + 1;
      const clean = document.createElement('canvas');
      clean.width = cropW;
      clean.height = cropH;
      const cCtx = clean.getContext('2d');
      if (cCtx) {
        cCtx.imageSmoothingEnabled = highQualitySmoothing;
        if (highQualitySmoothing) {
          cCtx.imageSmoothingQuality = 'high';
        }
        cCtx.drawImage(temp, minX, minY, cropW, cropH, 0, 0, cropW, cropH);
      }
      temp.width = 0;
      temp.height = 0;

      const finalCanvas = maxHeight > 0 ? downscaleCanvas(clean, maxHeight) : clean;
      if (finalCanvas !== clean) {
        clean.width = 0;
        clean.height = 0;
      }
      resolve(finalCanvas);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function loadTransparentCroppedSprite(
  url: string,
  maxHeight = 0
): Promise<HTMLCanvasElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (w < 1 || h < 1) {
        resolve(null);
        return;
      }
      const temp = document.createElement('canvas');
      temp.width = w;
      temp.height = h;
      const tCtx = temp.getContext('2d');
      if (!tCtx) {
        resolve(null);
        return;
      }
      tCtx.drawImage(img, 0, 0);
      const data = tCtx.getImageData(0, 0, w, h).data;

      let minX = w;
      let minY = h;
      let maxX = -1;
      let maxY = -1;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (data[(y * w + x) * 4 + 3] > 18) {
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
        maxX = w - 1;
        maxY = h - 1;
      }

      const cropW = maxX - minX + 1;
      const cropH = maxY - minY + 1;
      const clean = document.createElement('canvas');
      clean.width = cropW;
      clean.height = cropH;
      const cCtx = clean.getContext('2d');
      if (cCtx) {
        cCtx.imageSmoothingEnabled = true;
        cCtx.imageSmoothingQuality = 'high';
        cCtx.drawImage(temp, minX, minY, cropW, cropH, 0, 0, cropW, cropH);
      }
      temp.width = 0;
      temp.height = 0;

      const finalCanvas = maxHeight > 0 ? downscaleCanvas(clean, maxHeight) : clean;
      if (finalCanvas !== clean) {
        clean.width = 0;
        clean.height = 0;
      }
      resolve(finalCanvas);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function loadSwalayanDesaCleanSprite(
  url: string,
  maxHeight = 520
): Promise<HTMLCanvasElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const rawW = img.naturalWidth || img.width;
      const rawH = img.naturalHeight || img.height;
      if (rawW < 1 || rawH < 1) {
        resolve(null);
        return;
      }
      const scale = rawW > 1400 ? 1400 / rawW : 1;
      const w = Math.max(1, Math.round(rawW * scale));
      const h = Math.max(1, Math.round(rawH * scale));
      const temp = document.createElement('canvas');
      temp.width = w;
      temp.height = h;
      const tCtx = temp.getContext('2d');
      if (!tCtx) {
        resolve(null);
        return;
      }
      tCtx.imageSmoothingEnabled = true;
      tCtx.imageSmoothingQuality = 'high';
      tCtx.drawImage(img, 0, 0, w, h);
      const imgData = tCtx.getImageData(0, 0, w, h);
      const data = imgData.data;

      // Pass 1: Strip white sky from top/left/right edges
      const visitedSky = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let head = 0;
      let tail = 0;
      const isSkyPixel = (idx: number) => {
        const p = idx * 4;
        const min = Math.min(data[p], data[p + 1], data[p + 2]);
        const max = Math.max(data[p], data[p + 1], data[p + 2]);
        return min > 232 && max - min < 18;
      };
      const pushSky = (x: number, y: number) => {
        if (x < 0 || y < 0 || x >= w || y >= h) return;
        const idx = y * w + x;
        if (visitedSky[idx] || !isSkyPixel(idx)) return;
        visitedSky[idx] = 1;
        queue[tail++] = idx;
      };
      for (let x = 0; x < w; x++) pushSky(x, 0);
      for (let y = 0; y < Math.floor(h * 0.78); y++) {
        pushSky(0, y);
        pushSky(w - 1, y);
      }
      while (head < tail) {
        const idx = queue[head++];
        data[idx * 4 + 3] = 0;
        const x = idx % w;
        const y = (idx / w) | 0;
        pushSky(x + 1, y);
        pushSky(x - 1, y);
        pushSky(x, y + 1);
        pushSky(x, y - 1);
      }

      // Pass 2: Strip bottom tan/brown ground strip up to the dark sidewalk/pot ink borders
      const visitedDirt = new Uint8Array(w * h);
      head = 0;
      tail = 0;
      const dirtFloorY = Math.floor(h * 0.76);
      const isDirtPixel = (idx: number) => {
        const p = idx * 4;
        if (data[p + 3] === 0) return false;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        return (
          r >= 124 &&
          r <= 198 &&
          g >= 108 &&
          g <= 182 &&
          b >= 92 &&
          b <= 165 &&
          r - b >= 18 &&
          r - b <= 48 &&
          g - b >= 8
        );
      };
      const pushDirt = (x: number, y: number) => {
        if (x < 0 || y < dirtFloorY || x >= w || y >= h) return;
        const idx = y * w + x;
        if (visitedDirt[idx] || !isDirtPixel(idx)) return;
        visitedDirt[idx] = 1;
        queue[tail++] = idx;
      };
      for (let x = 0; x < w; x++) {
        pushDirt(x, h - 1);
        pushDirt(x, h - 2);
      }
      for (let y = dirtFloorY; y < h; y++) {
        pushDirt(0, y);
        pushDirt(w - 1, y);
      }
      while (head < tail) {
        const idx = queue[head++];
        data[idx * 4 + 3] = 0;
        const x = idx % w;
        const y = (idx / w) | 0;
        pushDirt(x + 1, y);
        pushDirt(x - 1, y);
        pushDirt(x, y + 1);
        pushDirt(x, y - 1);
      }

      // Pass 3: Remove isolated tiny pebble specks inside the cleaned dirt strip
      const pebbleFloorY = Math.floor(h * 0.855);
      const seenSolid = new Uint8Array(w * h);
      for (let y = pebbleFloorY; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const startIdx = y * w + x;
          if (seenSolid[startIdx] || data[startIdx * 4 + 3] <= 18) continue;
          let pHead = 0;
          let pTail = 0;
          let touchesAbove = false;
          seenSolid[startIdx] = 1;
          queue[pTail++] = startIdx;
          while (pHead < pTail) {
            const idx = queue[pHead++];
            const cx = idx % w;
            const cy = (idx / w) | 0;
            if (cy < pebbleFloorY) touchesAbove = true;
            const nbrs = [
              cx > 0 ? idx - 1 : -1,
              cx < w - 1 ? idx + 1 : -1,
              cy > Math.floor(h * 0.82) ? idx - w : -1,
              cy < h - 1 ? idx + w : -1,
            ];
            for (const nIdx of nbrs) {
              if (nIdx >= 0 && !seenSolid[nIdx] && data[nIdx * 4 + 3] > 18) {
                seenSolid[nIdx] = 1;
                queue[pTail++] = nIdx;
              }
            }
          }
          if (!touchesAbove && pTail < 220) {
            for (let k = 0; k < pTail; k++) {
              data[queue[k] * 4 + 3] = 0;
            }
          }
        }
      }

      tCtx.putImageData(imgData, 0, 0);

      let minX = w;
      let minY = h;
      let maxX = -1;
      let maxY = -1;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (data[(y * w + x) * 4 + 3] > 18) {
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
        maxX = w - 1;
        maxY = h - 1;
      }

      const cropW = maxX - minX + 1;
      const cropH = maxY - minY + 1;
      const clean = document.createElement('canvas');
      clean.width = cropW;
      clean.height = cropH;
      const cCtx = clean.getContext('2d');
      if (cCtx) {
        cCtx.imageSmoothingEnabled = true;
        cCtx.imageSmoothingQuality = 'high';
        cCtx.drawImage(temp, minX, minY, cropW, cropH, 0, 0, cropW, cropH);
      }
      temp.width = 0;
      temp.height = 0;

      const finalCanvas = maxHeight > 0 ? downscaleCanvas(clean, maxHeight) : clean;
      if (finalCanvas !== clean) {
        clean.width = 0;
        clean.height = 0;
      }
      resolve(finalCanvas);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export function getCachedFridgeSprite(): HTMLCanvasElement | null {
  return cachedFridgeSprite;
}

export function preloadFridgeSprite(): Promise<HTMLCanvasElement | null> {
  if (cachedFridgeSprite) return Promise.resolve(cachedFridgeSprite);
  if (fridgeLoadingPromise) return fridgeLoadingPromise;
  fridgeLoadingPromise = loadWhiteStrippedCroppedSprite(FRIDGE_IMAGE_URL, {
    maxHeight: 260,
    highQualitySmoothing: true,
  }).then((clean) => {
    cachedFridgeSprite = clean;
    return clean;
  });
  return fridgeLoadingPromise;
}

export function getCachedCabinetSprite(): HTMLCanvasElement | null {
  return cachedCabinetSprite;
}

export function preloadCabinetSprite(): Promise<HTMLCanvasElement | null> {
  if (cachedCabinetSprite) return Promise.resolve(cachedCabinetSprite);
  if (cabinetLoadingPromise) return cabinetLoadingPromise;
  cabinetLoadingPromise = loadWhiteStrippedCroppedSprite(CABINET_IMAGE_URL, {
    maxHeight: 260,
    highQualitySmoothing: true,
  }).then((clean) => {
    cachedCabinetSprite = clean;
    return clean;
  });
  return cabinetLoadingPromise;
}

export function getCachedPlayerHouseSprite(): HTMLCanvasElement | null {
  return cachedPlayerHouseSprite;
}

export function preloadPlayerHouseSprite(): Promise<HTMLCanvasElement | null> {
  if (cachedPlayerHouseSprite) return Promise.resolve(cachedPlayerHouseSprite);
  if (playerHouseLoadingPromise) return playerHouseLoadingPromise;
  playerHouseLoadingPromise = loadWhiteStrippedCroppedSprite(PLAYER_HOUSE_IMAGE_URL, {
    minWhiteThreshold: 236,
    maxColorDelta: 16,
    stripBottomShadow: false,
    highQualitySmoothing: true,
    maxHeight: 420,
  }).then((clean) => {
    cachedPlayerHouseSprite = clean;
    return clean;
  });
  return playerHouseLoadingPromise;
}

export function getCachedJatiTreeSprite(): HTMLCanvasElement | null {
  return cachedJatiTreeSprite;
}

export function preloadJatiTreeSprite(): Promise<HTMLCanvasElement | null> {
  if (cachedJatiTreeSprite) return Promise.resolve(cachedJatiTreeSprite);
  if (jatiTreeLoadingPromise) return jatiTreeLoadingPromise;
  jatiTreeLoadingPromise = loadWhiteStrippedCroppedSprite(JATI_TREE_IMAGE_URL, {
    minWhiteThreshold: 230,
    maxColorDelta: 22,
    stripBottomShadow: false,
    highQualitySmoothing: true,
    maxHeight: 380,
  }).then((clean) => {
    cachedJatiTreeSprite = clean;
    return clean;
  });
  return jatiTreeLoadingPromise;
}

export function getCachedFruitTreeSprite(): HTMLCanvasElement | null {
  return cachedFruitTreeSprite;
}

export function preloadFruitTreeSprite(): Promise<HTMLCanvasElement | null> {
  if (cachedFruitTreeSprite) return Promise.resolve(cachedFruitTreeSprite);
  if (fruitTreeLoadingPromise) return fruitTreeLoadingPromise;
  fruitTreeLoadingPromise = loadWhiteStrippedCroppedSprite(FRUIT_TREE_IMAGE_URL, {
    minWhiteThreshold: 228,
    maxColorDelta: 22,
    stripBottomShadow: true,
    highQualitySmoothing: true,
    maxHeight: 380,
  }).then((clean) => {
    cachedFruitTreeSprite = clean;
    return clean;
  });
  return fruitTreeLoadingPromise;
}

export function getCachedKalabasTreeSprite(): HTMLCanvasElement | null {
  return cachedKalabasTreeSprite;
}

export function preloadKalabasTreeSprite(): Promise<HTMLCanvasElement | null> {
  if (cachedKalabasTreeSprite) return Promise.resolve(cachedKalabasTreeSprite);
  if (kalabasTreeLoadingPromise) return kalabasTreeLoadingPromise;
  kalabasTreeLoadingPromise = loadWhiteStrippedCroppedSprite(KALABAS_TREE_IMAGE_URL, {
    minWhiteThreshold: 228,
    maxColorDelta: 22,
    stripBottomShadow: true,
    highQualitySmoothing: true,
    maxHeight: 380,
  }).then((clean) => {
    cachedKalabasTreeSprite = clean;
    return clean;
  });
  return kalabasTreeLoadingPromise;
}

export function getCachedLabBuildingSprite(): HTMLCanvasElement | null {
  return cachedLabBuildingSprite;
}

export function preloadLabBuildingSprite(): Promise<HTMLCanvasElement | null> {
  if (cachedLabBuildingSprite) return Promise.resolve(cachedLabBuildingSprite);
  if (labBuildingLoadingPromise) return labBuildingLoadingPromise;
  labBuildingLoadingPromise = loadWhiteStrippedCroppedSprite(LAB_BUILDING_IMAGE_URL, {
    minWhiteThreshold: 236,
    maxColorDelta: 16,
    stripBottomShadow: false,
    highQualitySmoothing: true,
    maxHeight: 820,
  }).then((clean) => {
    cachedLabBuildingSprite = clean;
    return clean;
  });
  return labBuildingLoadingPromise;
}

export function getCachedBalaiDesaSprite(): HTMLCanvasElement | null {
  return cachedBalaiDesaSprite;
}

export function preloadBalaiDesaSprite(): Promise<HTMLCanvasElement | null> {
  if (cachedBalaiDesaSprite) return Promise.resolve(cachedBalaiDesaSprite);
  if (balaiDesaLoadingPromise) return balaiDesaLoadingPromise;
  balaiDesaLoadingPromise = loadWhiteStrippedCroppedSprite(BALAI_DESA_IMAGE_URL, {
    minWhiteThreshold: 236,
    maxColorDelta: 16,
    stripBottomShadow: false,
    highQualitySmoothing: true,
    maxHeight: 520,
  }).then((clean) => {
    cachedBalaiDesaSprite = clean;
    return clean;
  });
  return balaiDesaLoadingPromise;
}

export function getCachedKbt1Sprite(): HTMLCanvasElement | null {
  return cachedKbt1Sprite;
}

export function preloadKbt1Sprite(): Promise<HTMLCanvasElement | null> {
  if (cachedKbt1Sprite) return Promise.resolve(cachedKbt1Sprite);
  if (kbt1LoadingPromise) return kbt1LoadingPromise;
  kbt1LoadingPromise = loadWhiteStrippedCroppedSprite(KBT1_IMAGE_URL, {
    minWhiteThreshold: 236,
    maxColorDelta: 16,
    stripBottomShadow: false,
    highQualitySmoothing: true,
    maxHeight: 360,
  }).then((clean) => {
    cachedKbt1Sprite = clean;
    return clean;
  });
  return kbt1LoadingPromise;
}

export function getCachedKbt2Sprite(): HTMLCanvasElement | null {
  return cachedKbt2Sprite;
}

export function preloadKbt2Sprite(): Promise<HTMLCanvasElement | null> {
  if (cachedKbt2Sprite) return Promise.resolve(cachedKbt2Sprite);
  if (kbt2LoadingPromise) return kbt2LoadingPromise;
  kbt2LoadingPromise = loadWhiteStrippedCroppedSprite(KBT2_IMAGE_URL, {
    minWhiteThreshold: 236,
    maxColorDelta: 16,
    stripBottomShadow: false,
    highQualitySmoothing: true,
    maxHeight: 380,
  }).then((clean) => {
    cachedKbt2Sprite = clean;
    return clean;
  });
  return kbt2LoadingPromise;
}

export function getCachedWellSprite(): HTMLCanvasElement | null {
  return cachedWellSprite;
}

export function preloadWellSprite(): Promise<HTMLCanvasElement | null> {
  if (cachedWellSprite) return Promise.resolve(cachedWellSprite);
  if (wellLoadingPromise) return wellLoadingPromise;
  wellLoadingPromise = loadWhiteStrippedCroppedSprite(WELL_IMAGE_URL, {
    minWhiteThreshold: 232,
    maxColorDelta: 18,
    stripBottomShadow: false,
    highQualitySmoothing: true,
    maxHeight: 340,
  }).then((clean) => {
    cachedWellSprite = clean;
    return clean;
  });
  return wellLoadingPromise;
}

export function getCachedArcadeBuildingSprite(): HTMLCanvasElement | null {
  return cachedArcadeBuildingSprite;
}

export function preloadArcadeBuildingSprite(): Promise<HTMLCanvasElement | null> {
  if (cachedArcadeBuildingSprite) return Promise.resolve(cachedArcadeBuildingSprite);
  if (arcadeBuildingLoadingPromise) return arcadeBuildingLoadingPromise;
  arcadeBuildingLoadingPromise = loadTransparentCroppedSprite(ARCADE_BUILDING_IMAGE_URL, 620).then(
    (clean) => {
      cachedArcadeBuildingSprite = clean;
      return clean;
    }
  );
  return arcadeBuildingLoadingPromise;
}

export function getCachedSwalayanDesaSprite(): HTMLCanvasElement | null {
  return cachedSwalayanDesaSprite;
}

export function preloadSwalayanDesaSprite(): Promise<HTMLCanvasElement | null> {
  if (cachedSwalayanDesaSprite) return Promise.resolve(cachedSwalayanDesaSprite);
  if (swalayanDesaLoadingPromise) return swalayanDesaLoadingPromise;
  swalayanDesaLoadingPromise = loadSwalayanDesaCleanSprite(SWALAYAN_DESA_IMAGE_URL, 520).then(
    (clean) => {
      cachedSwalayanDesaSprite = clean;
      return clean;
    }
  );
  return swalayanDesaLoadingPromise;
}

export function getCachedVendingMachineSprite(): HTMLCanvasElement | null {
  return cachedVendingMachineSprite;
}

export function preloadVendingMachineSprite(): Promise<HTMLCanvasElement | null> {
  if (cachedVendingMachineSprite) return Promise.resolve(cachedVendingMachineSprite);
  if (vendingMachineLoadingPromise) return vendingMachineLoadingPromise;
  vendingMachineLoadingPromise = loadTransparentCroppedSprite(VENDING_MACHINE_IMAGE_URL, 520).then(
    (clean) => {
      cachedVendingMachineSprite = clean;
      return clean;
    }
  );
  return vendingMachineLoadingPromise;
}

export function getCachedPt3BuildingSprite(): HTMLCanvasElement | null {
  return cachedPt3BuildingSprite;
}

export function preloadPt3BuildingSprite(): Promise<HTMLCanvasElement | null> {
  if (cachedPt3BuildingSprite) return Promise.resolve(cachedPt3BuildingSprite);
  if (pt3BuildingLoadingPromise) return pt3BuildingLoadingPromise;
  pt3BuildingLoadingPromise = loadWhiteStrippedCroppedSprite(PT3_BUILDING_IMAGE_URL, {
    minWhiteThreshold: 235,
    maxColorDelta: 18,
    stripBottomShadow: false,
    highQualitySmoothing: true,
    maxHeight: 540,
  }).then((clean) => {
    cachedPt3BuildingSprite = clean;
    return clean;
  });
  return pt3BuildingLoadingPromise;
}
