import { FacingDir } from './renderer';
import { TILE_SIZE } from './maps';
import { CROPS, ITEMS } from '../data/cropsAndItems';
import {
  FarmerFrontBackPartRig,
  FarmerSideRig,
  FarmerSpriteRig,
  getCachedFarmerSpriteRig,
} from '../utils/spriteLoader';

export type PlayerActionKind =
  | 'NONE'
  | 'HOE'
  | 'AXE'
  | 'SCYTHE'
  | 'SWORD'
  | 'RIFLE'
  | 'WATER'
  | 'PLANT'
  | 'HARVEST'
  | 'STRIKE'
  | 'CONSUME';

interface FarmerDrawParams {
  x: number;
  y: number;
  facingDir: FacingDir;
  walkCycle: number;
  isMoving: boolean;
  actionKind: PlayerActionKind;
  actionProgress: number; // 0 when idle/walking, 0..1 during active action
  selectedItemId: string;
  isBathing?: boolean;
  isWading?: boolean;
  elapsedTime: number;
}

const EDGE_TOOL = 'rgba(20, 26, 38, 0.62)';

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

type ConsumeVariant = 'FOOD' | 'DRINK_OTHER' | 'COFFEE' | 'CIGARETTE';

interface ConsumeProfile {
  variant: ConsumeVariant;
  durationSec: number;
  isHotCoffee: boolean;
  isSlimCigarette: boolean;
  toastVerb: string;
}

export function getConsumeProfile(itemId: string): ConsumeProfile {
  const id = (itemId || '').toLowerCase();
  if (id.startsWith('rokok_')) {
    return {
      variant: 'CIGARETTE',
      durationSec: 5.0,
      isHotCoffee: false,
      isSlimCigarette: id === 'rokok_esse',
      toastVerb: 'Menghisap',
    };
  }
  if (
    id === 'hot_espresso' ||
    id === 'iced_americano' ||
    id === 'hot_cappuccino' ||
    id === 'hot_mocca' ||
    id.includes('kopi') ||
    id.includes('espresso') ||
    id.includes('americano') ||
    id.includes('cappuccino') ||
    id.includes('mocca')
  ) {
    return {
      variant: 'COFFEE',
      durationSec: 5.0,
      isHotCoffee: !id.includes('iced') && !id.includes('es_'),
      isSlimCigarette: false,
      toastVerb: 'Menyeruput',
    };
  }
  if (
    id === 'chocolatos_boba' ||
    id === 'milkshake_segar' ||
    id === 'iced_matcha' ||
    id === 'kelapa_gading' ||
    id.includes('kelapa') ||
    id.includes('matcha') ||
    id.includes('boba') ||
    id.includes('milkshake') ||
    id.includes('teh') ||
    id.includes('jamu') ||
    id.includes('jus') ||
    id.includes('susu') ||
    id.includes('es_')
  ) {
    return {
      variant: 'DRINK_OTHER',
      durationSec: 2.0,
      isHotCoffee: false,
      isSlimCigarette: false,
      toastVerb: 'Meminum',
    };
  }
  return {
    variant: 'FOOD',
    durationSec: 2.0,
    isHotCoffee: false,
    isSlimCigarette: false,
    toastVerb: 'Memakan',
  };
}

interface ActionPose {
  squatY: number;
  torsoLean: number;
  headTilt: number;
  stanceSpread: number;
  armForward: number;
  wristAngle: number;
  frontArcArm: number;
  sweepSide: number;
  slashAlpha: number;
  pourAlpha: number;
  seedAlpha: number;
  consumeHold: number;
  consumeActionTilt: number;
  emberGlow: number;
  biteRemaining: number;
}

function computeActionPose(
  kind: PlayerActionKind,
  p: number,
  selectedItemId = ''
): ActionPose {
  const neutral: ActionPose = {
    squatY: 0,
    torsoLean: 0,
    headTilt: 0,
    stanceSpread: 0,
    armForward: 0,
    wristAngle: 0,
    frontArcArm: 0,
    sweepSide: 0,
    slashAlpha: 0,
    pourAlpha: 0,
    seedAlpha: 0,
    consumeHold: 0,
    consumeActionTilt: 0,
    emberGlow: 0,
    biteRemaining: 1,
  };

  if (kind === 'NONE' || p <= 0) return neutral;

  if (kind === 'HOE') {
    // Dedicated overhead-to-ground digging stroke with soil bite & slight pull-back
    if (p < 0.28) {
      const t = easeOutCubic(p / 0.28);
      return {
        ...neutral,
        squatY: lerp(0, -1.5, t),
        torsoLean: lerp(0, -0.20, t),
        headTilt: lerp(0, -0.09, t),
        stanceSpread: lerp(0, 2.2, t),
        armForward: lerp(-0.12, -2.82, t),
        wristAngle: lerp(0.12, -0.36, t),
        frontArcArm: lerp(0, -1.1, t),
      };
    } else if (p < 0.52) {
      const t = easeInOutCubic((p - 0.28) / 0.24);
      return {
        ...neutral,
        squatY: lerp(-1.5, 4.9, t),
        torsoLean: lerp(-0.20, 0.36, t),
        headTilt: lerp(-0.09, 0.18, t),
        stanceSpread: 2.2 + t * 0.85,
        armForward: lerp(-2.82, -1.16, t),
        wristAngle: lerp(-0.36, -0.18, t),
        frontArcArm: lerp(-1.1, 1.05, t),
        slashAlpha: Math.sin(t * Math.PI) * 0.92,
      };
    } else if (p < 0.72) {
      // Blade bites into earth and pulls back slightly
      const t = (p - 0.52) / 0.20;
      const pull = Math.sin(t * Math.PI);
      return {
        ...neutral,
        squatY: 4.9 - pull * 0.85,
        torsoLean: 0.36 - pull * 0.06,
        headTilt: 0.18,
        stanceSpread: 3.05,
        armForward: lerp(-1.16, -0.84, t),
        wristAngle: lerp(-0.18, 0.08, t),
        frontArcArm: 1.05,
        slashAlpha: (1 - t) * 0.22,
      };
    } else {
      const t = easeOutCubic((p - 0.72) / 0.28);
      return {
        ...neutral,
        squatY: lerp(4.1, 0, t),
        torsoLean: lerp(0.30, 0, t),
        headTilt: lerp(0.18, 0, t),
        stanceSpread: lerp(3.05, 0, t),
        armForward: lerp(-0.84, 0, t),
        wristAngle: lerp(0.08, 0, t),
        frontArcArm: lerp(1.05, 0, t),
      };
    }
  }

  if (kind === 'AXE') {
    const heavy = 1.15;
    const strikeArm = -1.18;
    const strikeWrist = 0.14;
    const windupArm = -2.72;
    if (p < 0.28) {
      const t = easeOutCubic(p / 0.28);
      return {
        ...neutral,
        squatY: lerp(0, -1.6, t),
        torsoLean: lerp(0, -0.24 * heavy, t),
        headTilt: lerp(0, -0.10, t),
        stanceSpread: lerp(0, 2.3, t),
        armForward: lerp(-0.15, windupArm, t),
        wristAngle: lerp(0, -0.58, t),
        frontArcArm: lerp(0, -1.1, t),
      };
    } else if (p < 0.54) {
      const t = easeInOutCubic((p - 0.28) / 0.26);
      return {
        ...neutral,
        squatY: lerp(-1.6, 4.7 * heavy, t),
        torsoLean: lerp(-0.24 * heavy, 0.34 * heavy, t),
        headTilt: lerp(-0.10, 0.16, t),
        stanceSpread: 2.3 + t * 0.75,
        armForward: lerp(windupArm, strikeArm, t),
        wristAngle: lerp(-0.58, strikeWrist, t),
        frontArcArm: lerp(-1.1, 1.05, t),
        slashAlpha: Math.sin(t * Math.PI) * 0.95,
      };
    } else if (p < 0.72) {
      // Ground impact rebound bounce
      const t = (p - 0.54) / 0.18;
      const rebound = Math.sin(t * Math.PI) * 0.9;
      return {
        ...neutral,
        squatY: 4.7 * heavy - rebound,
        torsoLean: 0.34 * heavy - rebound * 0.04,
        headTilt: 0.16,
        stanceSpread: 3.05,
        armForward: strikeArm,
        wristAngle: strikeWrist - rebound * 0.06,
        frontArcArm: 1.05,
        slashAlpha: (1 - t) * 0.25,
      };
    } else {
      const t = easeOutCubic((p - 0.72) / 0.28);
      return {
        ...neutral,
        squatY: lerp(4.7 * heavy, 0, t),
        torsoLean: lerp(0.34 * heavy, 0, t),
        headTilt: lerp(0.16, 0, t),
        stanceSpread: lerp(3.05, 0, t),
        armForward: lerp(strikeArm, 0, t),
        wristAngle: lerp(strikeWrist, 0, t),
        frontArcArm: lerp(1.05, 0, t),
      };
    }
  }

  if (kind === 'STRIKE') {
    if (p < 0.24) {
      const t = easeOutCubic(p / 0.24);
      return {
        ...neutral,
        squatY: lerp(0, 1.6, t),
        torsoLean: lerp(0, -0.10, t),
        stanceSpread: lerp(0, 1.8, t),
        armForward: lerp(0, 0.45, t),
        wristAngle: lerp(0, -0.18, t),
      };
    } else if (p < 0.58) {
      const t = easeInOutCubic((p - 0.24) / 0.34);
      return {
        ...neutral,
        squatY: lerp(1.6, 3.0, t),
        torsoLean: lerp(-0.10, 0.24, t),
        headTilt: 0.08,
        stanceSpread: 2.2,
        armForward: lerp(0.45, -1.62, t),
        wristAngle: lerp(-0.18, 0.12, t),
        slashAlpha: Math.sin(t * Math.PI) * 0.72,
      };
    } else {
      const t = easeOutCubic((p - 0.58) / 0.42);
      return {
        ...neutral,
        squatY: lerp(3.0, 0, t),
        torsoLean: lerp(0.24, 0, t),
        headTilt: lerp(0.08, 0, t),
        stanceSpread: lerp(2.2, 0, t),
        armForward: lerp(-1.62, 0, t),
        wristAngle: lerp(0.12, 0, t),
      };
    }
  }

  if (kind === 'SCYTHE' || kind === 'SWORD') {
    const isSword = kind === 'SWORD';
    if (p < 0.25) {
      const t = easeOutCubic(p / 0.25);
      return {
        ...neutral,
        squatY: lerp(0, isSword ? 2.0 : 2.8, t),
        torsoLean: lerp(0, isSword ? -0.09 : 0.13, t),
        stanceSpread: lerp(0, 2.5, t),
        armForward: lerp(0, isSword ? -2.15 : 0.55, t),
        sweepSide: lerp(0, -1.0, t),
      };
    } else if (p < 0.62) {
      const t = easeInOutCubic((p - 0.25) / 0.37);
      return {
        ...neutral,
        squatY: lerp(isSword ? 2.0 : 2.8, isSword ? 3.0 : 3.8, t),
        torsoLean: lerp(isSword ? -0.09 : 0.13, 0.26, t),
        headTilt: 0.09,
        stanceSpread: 2.5,
        armForward: lerp(isSword ? -2.15 : 0.55, -1.55, t),
        wristAngle: lerp(-0.2, 0.42, t),
        sweepSide: lerp(-1.0, 1.0, t),
        slashAlpha: Math.sin(t * Math.PI),
      };
    } else {
      const t = easeOutCubic((p - 0.62) / 0.38);
      return {
        ...neutral,
        squatY: lerp(isSword ? 3.0 : 3.8, 0, t),
        torsoLean: lerp(0.26, 0, t),
        headTilt: lerp(0.09, 0, t),
        stanceSpread: lerp(2.5, 0, t),
        armForward: lerp(-1.55, 0, t),
        wristAngle: lerp(0.42, 0, t),
        sweepSide: lerp(1.0, 0, t),
      };
    }
  }

  if (kind === 'RIFLE') {
    if (p < 0.25) {
      const t = easeOutCubic(p / 0.25);
      return {
        ...neutral,
        squatY: lerp(0, 1.3, t),
        torsoLean: lerp(0, -0.05, t),
        stanceSpread: lerp(0, 2.0, t),
        armForward: lerp(0, -1.5, t),
      };
    } else if (p < 0.65) {
      const t = (p - 0.25) / 0.40;
      const recoil = Math.sin(t * Math.PI) * 0.22;
      return {
        ...neutral,
        squatY: 1.3,
        torsoLean: -0.07 - recoil * 0.35,
        headTilt: 0.04,
        stanceSpread: 2.0,
        armForward: -1.52 - recoil,
        wristAngle: -recoil * 0.35,
      };
    } else {
      const t = easeOutCubic((p - 0.65) / 0.35);
      return {
        ...neutral,
        squatY: lerp(1.3, 0, t),
        torsoLean: lerp(-0.07, 0, t),
        headTilt: lerp(0.04, 0, t),
        stanceSpread: lerp(2.0, 0, t),
        armForward: lerp(-1.52, 0, t),
      };
    }
  }

  if (kind === 'WATER') {
    if (p < 0.20) {
      const t = easeOutCubic(p / 0.20);
      return {
        ...neutral,
        squatY: lerp(0, 1.8, t),
        torsoLean: lerp(0, 0.15, t),
        headTilt: lerp(0, 0.11, t),
        stanceSpread: lerp(0, 1.8, t),
        armForward: lerp(0, -0.94, t),
        wristAngle: lerp(0, 0.24, t),
      };
    } else if (p < 0.80) {
      const t = (p - 0.20) / 0.60;
      const gentleOsc = Math.sin(t * Math.PI * 2.5) * 0.07;
      return {
        ...neutral,
        squatY: 1.8 + Math.sin(t * Math.PI) * 0.75,
        torsoLean: 0.17 + Math.sin(t * Math.PI * 2) * 0.025,
        headTilt: 0.13,
        stanceSpread: 1.8,
        armForward: -0.98 + gentleOsc * 0.65,
        wristAngle: 0.76 + gentleOsc,
        pourAlpha: Math.min(1, Math.sin(t * Math.PI) * 1.25),
      };
    } else {
      const t = easeOutCubic((p - 0.80) / 0.20);
      return {
        ...neutral,
        squatY: lerp(1.8, 0, t),
        torsoLean: lerp(0.17, 0, t),
        headTilt: lerp(0.13, 0, t),
        stanceSpread: lerp(1.8, 0, t),
        armForward: lerp(-0.98, 0, t),
        wristAngle: lerp(0.76, 0, t),
      };
    }
  }

  if (kind === 'PLANT') {
    if (p < 0.24) {
      const t = easeOutCubic(p / 0.24);
      return {
        ...neutral,
        squatY: lerp(0, 5.2, t),
        torsoLean: lerp(0, 0.32, t),
        headTilt: lerp(0, 0.19, t),
        stanceSpread: lerp(0, 2.4, t),
        armForward: lerp(0, -0.88, t),
        wristAngle: lerp(0, 0.16, t),
      };
    } else if (p < 0.64) {
      // Rhythmic seed / compost scattering motion
      const t = (p - 0.24) / 0.40;
      const sow = Math.sin(t * Math.PI * 3.5) * 0.28;
      return {
        ...neutral,
        squatY: 5.2 + Math.sin(t * Math.PI * 2) * 0.5,
        torsoLean: 0.32 + sow * 0.08,
        headTilt: 0.19,
        stanceSpread: 2.4,
        armForward: -0.72 + sow,
        wristAngle: 0.24 + sow * 0.5,
        seedAlpha: 1,
      };
    } else if (p < 0.80) {
      // Gentle soil pat to cover the planted seed
      const t = (p - 0.64) / 0.16;
      const pat = Math.sin(t * Math.PI);
      return {
        ...neutral,
        squatY: 5.2 + pat * 0.9,
        torsoLean: 0.32 + pat * 0.06,
        headTilt: 0.21,
        stanceSpread: 2.4,
        armForward: -0.58 + pat * 0.22,
        wristAngle: 0.34,
        seedAlpha: Math.max(0, 1 - t),
      };
    } else {
      const t = easeOutCubic((p - 0.80) / 0.20);
      return {
        ...neutral,
        squatY: lerp(5.2, 0, t),
        torsoLean: lerp(0.32, 0, t),
        headTilt: lerp(0.21, 0, t),
        stanceSpread: lerp(2.4, 0, t),
        armForward: lerp(-0.58, 0, t),
        wristAngle: lerp(0.34, 0, t),
      };
    }
  }

  if (kind === 'HARVEST') {
    if (p < 0.30) {
      const t = easeOutCubic(p / 0.30);
      return {
        ...neutral,
        squatY: lerp(0, 4.4, t),
        torsoLean: lerp(0, 0.29, t),
        headTilt: lerp(0, 0.16, t),
        stanceSpread: lerp(0, 2.2, t),
        armForward: lerp(0, -1.32, t),
        wristAngle: lerp(0, 0.25, t),
      };
    } else if (p < 0.64) {
      // Energetic pluck & cheerful pop upward
      const t = easeOutBack((p - 0.30) / 0.34);
      return {
        ...neutral,
        squatY: lerp(4.4, -1.1, Math.min(1.08, t)),
        torsoLean: lerp(0.29, -0.10, Math.min(1.05, t)),
        headTilt: lerp(0.16, -0.07, Math.min(1.05, t)),
        stanceSpread: 2.2,
        armForward: lerp(-1.32, -2.05, Math.min(1.05, t)),
        wristAngle: lerp(0.25, -0.22, Math.min(1, t)),
      };
    } else {
      const t = easeOutCubic((p - 0.64) / 0.36);
      return {
        ...neutral,
        squatY: lerp(-1.1, 0, t),
        torsoLean: lerp(-0.10, 0, t),
        headTilt: lerp(-0.07, 0, t),
        stanceSpread: lerp(2.2, 0, t),
        armForward: lerp(-2.05, 0, t),
        wristAngle: lerp(-0.22, 0, t),
      };
    }
  }

  // CONSUME: smooth, jitter-free choreography tailored to FOOD (2s), DRINK_OTHER (2s), COFFEE (5s), or CIGARETTE (5s)
  const profile = getConsumeProfile(selectedItemId);

  if (profile.variant === 'COFFEE') {
    // 5.0s spaced 2-sip café sequence: raise -> sip #1 -> chest rest pause -> raise -> sip #2 -> lower
    let hold = 0;
    let tilt = 0;
    let lean = 0;
    if (p < 0.10) {
      const t = easeInOutCubic(p / 0.10);
      hold = lerp(0, 1.0, t);
      lean = lerp(0, -0.04, t);
    } else if (p < 0.28) {
      const t = (p - 0.10) / 0.18;
      hold = 1.0;
      tilt = Math.sin(t * Math.PI);
      lean = -0.04 - tilt * 0.05;
    } else if (p < 0.40) {
      const t = easeInOutCubic((p - 0.28) / 0.12);
      hold = lerp(1.0, 0.38, t);
      lean = lerp(-0.04, 0, t);
    } else if (p < 0.54) {
      // Relaxed café pause at chest level while steam rises
      const t = (p - 0.40) / 0.14;
      hold = 0.38 + Math.sin(t * Math.PI) * 0.02;
      lean = 0.01;
    } else if (p < 0.64) {
      const t = easeInOutCubic((p - 0.54) / 0.10);
      hold = lerp(0.38, 1.0, t);
      lean = lerp(0.01, -0.04, t);
    } else if (p < 0.84) {
      const t = (p - 0.64) / 0.20;
      hold = 1.0;
      tilt = Math.sin(t * Math.PI);
      lean = -0.04 - tilt * 0.05;
    } else {
      const t = easeInOutCubic((p - 0.84) / 0.16);
      hold = lerp(1.0, 0, t);
      lean = lerp(-0.04, 0, t);
    }
    return {
      ...neutral,
      torsoLean: lean,
      headTilt: lean,
      consumeHold: hold,
      consumeActionTilt: tilt,
    };
  }

  if (profile.variant === 'CIGARETTE') {
    // 5.0s spaced 2-puff smoke sequence: raise -> puff #1 (bright ember) -> lower for exhale -> raise -> puff #2 -> lower
    let hold = 0;
    let tilt = 0;
    let lean = 0;
    let ember = 0.25;
    if (p < 0.10) {
      const t = easeInOutCubic(p / 0.10);
      hold = lerp(0, 1.0, t);
      ember = lerp(0.22, 0.35, t);
    } else if (p < 0.25) {
      const t = (p - 0.10) / 0.15;
      hold = 1.0;
      tilt = Math.sin(t * Math.PI) * 0.55;
      ember = 0.35 + Math.sin(t * Math.PI) * 0.65;
      lean = -0.03 * Math.sin(t * Math.PI);
    } else if (p < 0.37) {
      const t = easeInOutCubic((p - 0.25) / 0.12);
      hold = lerp(1.0, 0.32, t);
      ember = lerp(0.45, 0.24, t);
    } else if (p < 0.53) {
      // Relaxed hand hold at chest/waist while exhaled smoke puffs float upward
      const t = (p - 0.37) / 0.16;
      hold = 0.32 + Math.sin(t * Math.PI) * 0.02;
      ember = 0.22 + Math.sin(t * Math.PI * 2) * 0.05;
    } else if (p < 0.63) {
      const t = easeInOutCubic((p - 0.53) / 0.10);
      hold = lerp(0.32, 1.0, t);
      ember = lerp(0.22, 0.36, t);
    } else if (p < 0.78) {
      const t = (p - 0.63) / 0.15;
      hold = 1.0;
      tilt = Math.sin(t * Math.PI) * 0.55;
      ember = 0.36 + Math.sin(t * Math.PI) * 0.64;
      lean = -0.03 * Math.sin(t * Math.PI);
    } else if (p < 0.90) {
      const t = easeInOutCubic((p - 0.78) / 0.12);
      hold = lerp(1.0, 0.22, t);
      ember = lerp(0.42, 0.20, t);
    } else {
      const t = easeInOutCubic((p - 0.90) / 0.10);
      hold = lerp(0.22, 0, t);
      ember = lerp(0.20, 0, t);
    }
    return {
      ...neutral,
      torsoLean: lean,
      headTilt: lean,
      consumeHold: hold,
      consumeActionTilt: tilt,
      emberGlow: ember,
    };
  }

  if (profile.variant === 'DRINK_OTHER') {
    // 2.0s smooth drink sip: raise glass -> gentle upright sip tilt -> lower
    let hold = 0;
    let tilt = 0;
    let lean = 0;
    if (p < 0.22) {
      const t = easeInOutCubic(p / 0.22);
      hold = lerp(0, 1.0, t);
      lean = lerp(0, -0.03, t);
    } else if (p < 0.78) {
      const t = (p - 0.22) / 0.56;
      hold = 1.0;
      tilt = Math.sin(t * Math.PI);
      lean = -0.03 - tilt * 0.05;
    } else {
      const t = easeInOutCubic((p - 0.78) / 0.22);
      hold = lerp(1.0, 0, t);
      lean = lerp(-0.03, 0, t);
    }
    return {
      ...neutral,
      torsoLean: lean,
      headTilt: lean,
      consumeHold: hold,
      consumeActionTilt: tilt,
    };
  }

  // FOOD (2.0s natural lift -> 3 calm rhythmic bites -> lower, zero body/knee shaking)
  let hold = 0;
  let tilt = 0;
  let lean = 0;
  let remaining = 1;
  if (p < 0.18) {
    const t = easeInOutCubic(p / 0.18);
    hold = lerp(0, 1.0, t);
    lean = lerp(0, 0.03, t);
  } else if (p < 0.84) {
    const t = (p - 0.18) / 0.66;
    // 3 calm, rhythmic chewing/bite cycles without body bounce
    const bitePulse = Math.max(0, Math.sin(t * Math.PI * 3));
    hold = 0.94 + bitePulse * 0.06;
    tilt = bitePulse * 0.75;
    lean = 0.03 + bitePulse * 0.04;
    remaining = 1 - t * 0.62;
  } else {
    const t = easeInOutCubic((p - 0.84) / 0.16);
    hold = lerp(0.94, 0, t);
    lean = lerp(0.03, 0, t);
    remaining = 0.38;
  }
  return {
    ...neutral,
    torsoLean: lean,
    headTilt: lean,
    consumeHold: hold,
    consumeActionTilt: tilt,
    biteRemaining: remaining,
  };
}

// ============================================================================
// 2x DETAILED HELD TOOLS & WEAPONS
// ============================================================================
type HeldVisualKind = PlayerActionKind | 'HELD_ITEM';

function resolvePassiveHeldKind(selectedItemId: string): HeldVisualKind | null {
  const id = (selectedItemId || '').trim();
  if (!id) return null;
  const item = ITEMS[id];
  if (!item) return null;
  if (item.toolKind === 'HOE') return 'HOE';
  if (item.toolKind === 'AXE') return 'AXE';
  if (item.toolKind === 'SCYTHE') return 'SCYTHE';
  if (item.toolKind === 'WATERING_CAN') return 'WATER';
  if (item.weaponKind === 'SWORD') return 'SWORD';
  if (item.weaponKind === 'RIFLE') return 'RIFLE';
  if (item.category === 'SEED' || id === 'pupuk_kompos') return 'PLANT';
  return 'HELD_ITEM';
}

function drawHeldToolAtHand(
  ctx: CanvasRenderingContext2D,
  kind: HeldVisualKind,
  wristAngle: number,
  pose: ActionPose,
  params: FarmerDrawParams,
  parentArmRot = 0
) {
  if (kind === 'HARVEST' || kind === 'STRIKE') {
    const heldKind = resolvePassiveHeldKind(params.selectedItemId);
    if (!heldKind) return;
    const uprightKind =
      heldKind === 'WATER' || heldKind === 'PLANT' || heldKind === 'HELD_ITEM';
    drawHeldToolAtHand(
      ctx,
      heldKind,
      uprightKind ? 0.06 : wristAngle,
      pose,
      params,
      parentArmRot
    );
    return;
  }

  ctx.save();
  ctx.strokeStyle = EDGE_TOOL;
  ctx.lineWidth = 0.52;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (kind === 'HOE') {
    // Cangkul 1:1 with ItemIcon.tsx: warm amber-wood handle + brass collar + rivet + wide perpendicular forged digging blade facing soilward (-X)
    ctx.rotate(wristAngle);

    // Dark handle outline & warm wood shaft (#451A03 -> #D97706 -> #FBBF24)
    ctx.fillStyle = '#D97706';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 0.78;
    ctx.beginPath();
    ctx.roundRect(-1.65, -5.4, 3.3, 25.8, 1.35);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-0.45, -3.8);
    ctx.lineTo(-0.45, 17.8);
    ctx.stroke();

    // Grip cuff inside hand
    ctx.fillStyle = '#451A03';
    ctx.beginPath();
    ctx.roundRect(-1.75, -3.0, 3.5, 4.8, 0.75);
    ctx.fill();

    // Broad flat steel digging blade perpendicular to handle on -X (bites straight into earth on swing)
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(1.8, 16.4);
    ctx.lineTo(-11.2, 16.2);
    ctx.lineTo(-12.2, 23.8);
    ctx.lineTo(1.0, 21.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Beveled sharpened steel cutting edge (#F1F5F9)
    ctx.fillStyle = '#F1F5F9';
    ctx.beginPath();
    ctx.moveTo(-10.8, 16.7);
    ctx.lineTo(-11.7, 23.2);
    ctx.lineTo(-8.4, 22.7);
    ctx.lineTo(-7.8, 16.6);
    ctx.closePath();
    ctx.fill();

    // Brass collar & iron socket rivet
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.roundRect(-2.4, 15.6, 4.8, 2.7, 0.9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.arc(-0.4, 19.0, 0.85, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'AXE') {
    // Kapak 1:1 with ItemIcon.tsx: walnut handle + crimson leather pommel + dark hammer poll (+X) + flared wedge blade (-X) + orange collar
    ctx.rotate(wristAngle);

    // Slightly curved hickory shaft (#291509 outline + #92400E wood)
    ctx.strokeStyle = '#291509';
    ctx.lineWidth = 3.9;
    ctx.beginPath();
    ctx.moveTo(0, -5.0);
    ctx.quadraticCurveTo(0.8, 6.5, 0, 19.6);
    ctx.stroke();

    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -5.0);
    ctx.quadraticCurveTo(0.8, 6.5, 0, 19.6);
    ctx.stroke();

    // Crimson leather grip wrap at pommel (#7F1D1D + #DC2626)
    ctx.strokeStyle = '#7F1D1D';
    ctx.lineWidth = 3.9;
    ctx.beginPath();
    ctx.moveTo(0, -5.0);
    ctx.lineTo(0.25, 0.6);
    ctx.stroke();

    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(0, -4.9);
    ctx.lineTo(0.25, 0.5);
    ctx.stroke();

    // Dark forged hammer poll on back (+X)
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.moveTo(0.5, 13.7);
    ctx.lineTo(4.2, 13.4);
    ctx.lineTo(4.4, 17.5);
    ctx.lineTo(0.5, 17.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Heavy flared wedge axe blade on cutting side (-X: chops DOWN/FORWARD into timber!)
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 0.78;
    ctx.beginPath();
    ctx.moveTo(-0.4, 13.2);
    ctx.quadraticCurveTo(-5.8, 11.4, -10.0, 10.6);
    ctx.quadraticCurveTo(-11.8, 15.8, -9.8, 21.4);
    ctx.quadraticCurveTo(-5.6, 19.4, -0.4, 17.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gleaming curved cutting edge & orange forge collar accent
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-9.3, 11.5);
    ctx.quadraticCurveTo(-10.8, 15.8, -9.2, 20.5);
    ctx.stroke();

    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-1.3, 14.0);
    ctx.lineTo(-1.3, 17.0);
    ctx.stroke();
  } else if (kind === 'SCYTHE') {
    // Sabit 1:1 with ItemIcon.tsx: emerald wrapped handle + gold ferrule + sweeping C-hook crescent blade curving toward -X (target stalks)
    ctx.rotate(wristAngle);

    // Upright emerald grip handle (#052E16 outline + #16A34A green wrap)
    ctx.strokeStyle = '#052E16';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(0, -4.2);
    ctx.lineTo(0, 10.2);
    ctx.stroke();

    ctx.strokeStyle = '#16A34A';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(0, -4.1);
    ctx.lineTo(0, 10.1);
    ctx.stroke();

    ctx.strokeStyle = '#052E16';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(-1.2, -1.6);
    ctx.lineTo(1.2, -0.7);
    ctx.moveTo(-1.2, 3.0);
    ctx.lineTo(1.2, 3.9);
    ctx.stroke();

    // Sweeping crescent harvest blade (#E2E8F0) opening forward/downward (-X)
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 0.78;
    ctx.beginPath();
    ctx.moveTo(0.8, 10.4);
    ctx.bezierCurveTo(-5.8, 9.0, -11.4, 12.2, -10.8, 19.2);
    ctx.bezierCurveTo(-10.4, 24.4, -5.8, 27.0, -1.2, 25.0);
    ctx.bezierCurveTo(-5.4, 22.8, -6.6, 19.4, -5.0, 16.0);
    ctx.bezierCurveTo(-3.8, 13.6, -1.6, 13.0, 0.5, 13.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dark tempered outer spine ridge (#0F766E)
    ctx.strokeStyle = '#0F766E';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-1.2, 10.7);
    ctx.bezierCurveTo(-6.2, 9.8, -10.2, 13.0, -9.8, 19.0);
    ctx.quadraticCurveTo(-9.3, 22.6, -6.2, 24.4);
    ctx.stroke();

    // Gleaming inner cutting arc (#FFFFFF)
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-5.4, 17.0);
    ctx.quadraticCurveTo(-6.1, 20.6, -3.2, 23.6);
    ctx.stroke();

    // Gold brass ferrule collar (#F59E0B)
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.roundRect(-2.0, 9.4, 4.0, 2.3, 0.8);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'SWORD') {
    ctx.rotate(wristAngle);
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.roundRect(-1.55, -4.5, 3.1, 6.8, 1.0);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.roundRect(-4.6, 1.6, 9.2, 2.6, 0.9);
    ctx.fill();
    ctx.stroke();

    const bladeGrad = ctx.createLinearGradient(-2.1, 4.4, 2.1, 24.5);
    bladeGrad.addColorStop(0, '#0284C7');
    bladeGrad.addColorStop(0.45, '#38BDF8');
    bladeGrad.addColorStop(1, '#E0F2FE');
    ctx.fillStyle = bladeGrad;
    ctx.beginPath();
    ctx.moveTo(-2.0, 4.2);
    ctx.lineTo(2.0, 4.2);
    ctx.lineTo(1.6, 20.8);
    ctx.lineTo(0, 24.5);
    ctx.lineTo(-1.6, 20.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#F0F9FF';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(0, 5.8);
    ctx.lineTo(0, 20.8);
    ctx.stroke();
  } else if (kind === 'RIFLE') {
    ctx.rotate(wristAngle);
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.roundRect(-2.5, -2.5, 5.0, 7.8, 1.2);
    ctx.fill();
    ctx.stroke();

    const barrelGrad = ctx.createLinearGradient(-1.9, 4.5, 1.9, 19);
    barrelGrad.addColorStop(0, '#1E293B');
    barrelGrad.addColorStop(0.5, '#475569');
    barrelGrad.addColorStop(1, '#334155');
    ctx.fillStyle = barrelGrad;
    ctx.beginPath();
    ctx.roundRect(-1.9, 4.5, 3.8, 14.2, 0.9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.roundRect(-1.25, 7.0, 2.5, 4.6, 0.5);
    ctx.fill();

    if (params.actionProgress > 0.22 && params.actionProgress < 0.44) {
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(0, 20.5, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'WATER') {
    // Ember Siram (Gembor) 1:1 with ItemIcon.tsx, locked to world gravity!
    // Neutralize parent arm rotation so +Y is ALWAYS true world DOWN and +X is character-forward.
    ctx.rotate(-parentArmRot);

    // When facing DOWN, mirror horizontally from right hand so spout aims inward-front onto the plot in front of feet.
    if (params.facingDir === 'DOWN') {
      ctx.scale(-1, 1);
    }

    // Smooth gravity-consistent pouring tilt around top handle grip (0, 0)
    const canTilt = Math.max(0.04, pose.wristAngle);

    ctx.save();
    ctx.rotate(canTilt);

    // 1. Sweeping top-and-rear loop handle (#0C4A6E outer + #7DD3FC inner sheen) gripped at (0, 0)
    ctx.strokeStyle = '#0C4A6E';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-5.8, 11.8);
    ctx.bezierCurveTo(-9.3, 11.8, -9.3, 5.2, -5.8, 5.0);
    ctx.bezierCurveTo(-5.2, -0.2, 3.4, -0.4, 4.2, 4.4);
    ctx.stroke();

    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-5.8, 11.8);
    ctx.bezierCurveTo(-9.3, 11.8, -9.3, 5.2, -5.8, 5.0);
    ctx.bezierCurveTo(-5.2, -0.2, 3.4, -0.4, 4.2, 4.4);
    ctx.stroke();

    // 2. Tapered pouring spout (#38BDF8 fill + #0C4A6E outline) projecting forward & slightly up
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#0C4A6E';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(4.0, 12.2);
    ctx.lineTo(11.6, 6.7);
    ctx.lineTo(10.5, 5.0);
    ctx.lineTo(3.4, 9.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Main rounded azure barrel (#0284C7) with #0C4A6E border
    ctx.fillStyle = '#0284C7';
    ctx.strokeStyle = '#0C4A6E';
    ctx.lineWidth = 0.92;
    ctx.beginPath();
    ctx.roundRect(-5.8, 4.4, 10.8, 11.4, [1.2, 1.2, 2.6, 2.6]);
    ctx.fill();
    ctx.stroke();

    // 4. Water fill opening rim & vertical sheen strip (#075985 / #BAE6FD / #7DD3FC)
    ctx.fillStyle = '#075985';
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.ellipse(-0.4, 4.4, 4.4, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(125, 211, 252, 0.68)';
    ctx.beginPath();
    ctx.roundRect(-4.1, 6.8, 1.9, 6.8, 0.95);
    ctx.fill();

    // 5. Flared golden brass sprinkler rose head (#F59E0B fill + #78350F outline)
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 0.82;
    ctx.beginPath();
    ctx.moveTo(10.2, 4.8);
    ctx.lineTo(13.0, 3.1);
    ctx.lineTo(14.3, 7.0);
    ctx.lineTo(11.4, 7.9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp nozzle rim highlight
    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(13.0, 3.6);
    ctx.lineTo(14.0, 6.6);
    ctx.stroke();

    ctx.restore(); // exit canTilt -> now in pure world-vertical gravity space!

    // Transform brass rose nozzle center (13.6, 5.1) into upright world space
    if (pose.pourAlpha > 0.08) {
      const nozzleLocalX = 13.6;
      const nozzleLocalY = 5.1;
      const cosT = Math.cos(canTilt);
      const sinT = Math.sin(canTilt);
      const tipX = nozzleLocalX * cosT - nozzleLocalY * sinT;
      const tipY = nozzleLocalX * sinT + nozzleLocalY * cosT;

      ctx.save();
      ctx.globalAlpha = pose.pourAlpha;

      // Translucent parabolic water streams exiting directly from the brass rose face and curving down under gravity
      for (let s = 0; s < 3; s++) {
        const fan = (s - 1) * 1.1;
        const startX = tipX + fan * 0.35;
        const startY = tipY + fan * 0.5;
        const endX = startX + 6.8 + s * 1.9;
        const endY = startY + 18.5;
        ctx.strokeStyle = s === 1 ? 'rgba(224, 242, 254, 0.72)' : 'rgba(125, 211, 252, 0.62)';
        ctx.lineWidth = s === 1 ? 1.1 : 0.85;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(startX + 4.4 + s * 1.0, startY + 3.2, endX, endY);
        ctx.stroke();
      }

      // Crisp falling water droplets accelerating strictly downward (+Y) under gravity
      for (let i = 0; i < 9; i++) {
        const life = (params.elapsedTime * 4.8 + i * 0.111) % 1;
        const fan = ((i % 3) - 1) * 1.15;
        const vx = 5.4 + (i % 3) * 1.8;
        const vy0 = 3.2;
        const g = 29.5;
        const dx = tipX + fan * 0.35 + vx * life;
        const dy = tipY + fan * 0.5 + vy0 * life + 0.5 * g * life * life;
        const instVy = vy0 + g * life;
        const streakRot = Math.atan2(instVy, vx);

        ctx.fillStyle = i % 2 === 0 ? '#7DD3FC' : '#E0F2FE';
        ctx.beginPath();
        ctx.ellipse(dx, dy, 1.55, 0.78, streakRot, 0, Math.PI * 2);
        ctx.fill();

        if (life > 0.84) {
          const splashA = (1 - (life - 0.84) / 0.16) * 0.85;
          ctx.fillStyle = `rgba(186, 230, 253, ${splashA.toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(dx, dy + 0.9, 1.6, 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  } else if (kind === 'PLANT') {
    // Keep seed packet / compost sack upright in world gravity while gently tilting forward to scatter onto soil
    ctx.rotate(-parentArmRot);
    if (params.facingDir === 'DOWN') {
      ctx.scale(-1, 1);
    }
    const isCompost = params.selectedItemId === 'pupuk_kompos';
    const pouchTilt = pose.seedAlpha > 0 ? 0.35 : 0.12;

    ctx.save();
    ctx.rotate(pouchTilt);
    if (isCompost) {
      // 1:1 Compost sack (#78350F / #92400E with #A3E635 sprout)
      ctx.fillStyle = '#78350F';
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 0.72;
      ctx.beginPath();
      ctx.moveTo(-2.7, -1.0);
      ctx.lineTo(2.7, -1.0);
      ctx.lineTo(3.3, 4.6);
      ctx.lineTo(-3.3, 4.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#92400E';
      ctx.beginPath();
      ctx.roundRect(-2.1, -2.5, 4.2, 1.6, 0.5);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#A3E635';
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(0, 3.6);
      ctx.lineTo(0, 0.6);
      ctx.moveTo(-1.3, 1.4);
      ctx.quadraticCurveTo(0, 1.0, 1.3, 1.4);
      ctx.stroke();
    } else {
      // 1:1 Kraft seed packet with colors matching the selected crop
      const selectedDef = ITEMS[params.selectedItemId];
      const cropDef = selectedDef?.cropId ? CROPS[selectedDef.cropId] : undefined;
      const leafBorder = cropDef?.colors.leaf ?? '#22C55E';
      const fruitAccent = cropDef?.colors.fruit ?? '#16A34A';

      ctx.fillStyle = '#FEF3C7';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 0.72;
      ctx.beginPath();
      ctx.roundRect(-3.0, -2.6, 6.0, 7.0, 1.0);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(-2.7, -1.1);
      ctx.lineTo(2.7, -1.1);
      ctx.stroke();

      ctx.fillStyle = '#FFFBEB';
      ctx.strokeStyle = leafBorder;
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.roundRect(-2.0, -0.3, 4.0, 3.8, 0.6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = fruitAccent;
      ctx.beginPath();
      ctx.arc(0, 1.6, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (pose.seedAlpha > 0) {
      const selectedDef = ITEMS[params.selectedItemId];
      const cropDef = selectedDef?.cropId ? CROPS[selectedDef.cropId] : undefined;
      const seedColorA = isCompost ? '#A3E635' : cropDef?.colors.fruit ?? '#BEF264';
      const seedColorB = isCompost ? '#78350F' : cropDef?.colors.sprout ?? '#FDE047';
      ctx.save();
      ctx.globalAlpha = pose.seedAlpha;
      for (let i = 0; i < 6; i++) {
        const st = (params.elapsedTime * 5.0 + i * 0.167) % 1;
        const spread = (i - 2.5) * 1.4;
        const dx = 1.8 + spread * (0.4 + st * 0.8);
        const dy = 4.2 + st * 4.0 + 0.5 * 22.0 * st * st;
        ctx.fillStyle = i % 2 === 0 ? seedColorA : seedColorB;
        ctx.beginPath();
        ctx.ellipse(dx, dy, 0.95, 1.35, spread * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  } else if (kind === 'CONSUME') {
    // Keep cup, cigarette, and food upright in world gravity (+Y down, +X toward character front)
    ctx.rotate(-parentArmRot);
    if (params.facingDir === 'DOWN') {
      ctx.scale(-1, 1);
    }

    const id = (params.selectedItemId || '').toLowerCase();
    const profile = getConsumeProfile(id);

    if (profile.variant === 'CIGARETTE') {
      // Lit cigarette with glowing orange ember + tip ash & delicate smoke wisp
      const cigAngle = -0.22 + pose.consumeActionTilt * 0.16;
      const thickness = profile.isSlimCigarette ? 1.05 : 1.45;
      const length = profile.isSlimCigarette ? 9.4 : 8.6;
      const filterColor =
        id === 'rokok_mild_seven' || id === 'rokok_esse' ? '#CBD5E1' : '#D97706';

      ctx.save();
      ctx.rotate(cigAngle);

      // Paper body & crisp dark ink border
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.roundRect(-0.8, -thickness * 0.5, length, thickness, 0.45);
      ctx.fill();
      ctx.stroke();

      // Cork / silver filter at held end
      ctx.fillStyle = filterColor;
      ctx.beginPath();
      ctx.roundRect(-0.7, -thickness * 0.48, 2.5, thickness * 0.96, 0.35);
      ctx.fill();

      // Ash band near tip
      ctx.fillStyle = '#64748B';
      ctx.beginPath();
      ctx.roundRect(length - 2.1, -thickness * 0.46, 0.9, thickness * 0.92, 0.2);
      ctx.fill();

      // Glowing ember tip (brightens during inhales)
      const ember = Math.max(0.18, pose.emberGlow);
      if (ember > 0.25) {
        ctx.fillStyle = `rgba(249, 115, 22, ${(0.22 + ember * 0.35).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(length - 0.5, 0, thickness * (1.2 + ember * 0.8), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = ember > 0.65 ? '#FEF08A' : '#FB923C';
      ctx.beginPath();
      ctx.arc(length - 0.5, 0, thickness * 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Subtle rising curling wisp straight off lit cigarette tip
      const tipWorldX = Math.cos(cigAngle) * (length - 0.5);
      const tipWorldY = Math.sin(cigAngle) * (length - 0.5);
      ctx.save();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.52)';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      const sway = Math.sin(params.elapsedTime * 5.2) * 1.4;
      ctx.moveTo(tipWorldX, tipWorldY - 0.5);
      ctx.quadraticCurveTo(
        tipWorldX + sway,
        tipWorldY - 4.2,
        tipWorldX - sway * 0.7,
        tipWorldY - 8.2
      );
      ctx.stroke();
      ctx.restore();
    } else if (profile.variant === 'COFFEE') {
      // Tilts gently toward lips on sips without shrinking
      const sipTilt = -pose.consumeActionTilt * 0.38;
      ctx.save();
      ctx.rotate(sipTilt);

      if (!profile.isHotCoffee) {
        // Tall transparent Iced Americano cup with visible ice cubes & straw
        ctx.fillStyle = '#292524';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 0.72;
        ctx.beginPath();
        ctx.moveTo(-2.5, -3.0);
        ctx.lineTo(2.5, -3.0);
        ctx.lineTo(2.0, 3.6);
        ctx.lineTo(-2.0, 3.6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Ice cubes inside glass
        ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
        ctx.beginPath();
        ctx.roundRect(-1.5, -2.0, 1.4, 1.4, 0.3);
        ctx.roundRect(0.2, -1.4, 1.3, 1.3, 0.3);
        ctx.fill();

        // Clear cup lid rim & straw
        ctx.fillStyle = '#E2E8F0';
        ctx.beginPath();
        ctx.roundRect(-2.7, -3.5, 5.4, 1.0, 0.4);
        ctx.fill();
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(0.8, -3.5);
        ctx.lineTo(1.8, -5.8);
        ctx.stroke();
      } else {
        // Warm ceramic coffee mug with ear handle & crema surface
        const cupFill = id.includes('cappuccino')
          ? '#B45309'
          : id.includes('mocca')
          ? '#7C2D12'
          : '#F8FAFC';
        const coffeeRim = id.includes('cappuccino') ? '#FEF3C7' : '#451A03';

        // Ear handle on outer side (-X away from mouth)
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.arc(-2.5, 0.2, 1.55, Math.PI * 0.5, Math.PI * 1.5);
        ctx.stroke();
        ctx.strokeStyle = cupFill;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(-2.5, 0.2, 1.55, Math.PI * 0.5, Math.PI * 1.5);
        ctx.stroke();

        // Ceramic mug body
        ctx.fillStyle = cupFill;
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 0.72;
        ctx.beginPath();
        ctx.roundRect(-2.5, -2.6, 5.0, 5.4, [0.7, 0.7, 1.5, 1.5]);
        ctx.fill();
        ctx.stroke();

        // Top coffee surface / foam rim
        ctx.fillStyle = coffeeRim;
        ctx.beginPath();
        ctx.ellipse(0, -2.5, 2.2, 0.75, 0, 0, Math.PI * 2);
        ctx.fill();

        // Accent band on white mug
        if (cupFill === '#F8FAFC') {
          ctx.fillStyle = '#78350F';
          ctx.beginPath();
          ctx.roundRect(-2.2, -0.3, 4.4, 1.3, 0.3);
          ctx.fill();
        }
      }
      ctx.restore();

      // Delicate cream steam curl hovering above hot mug rim
      if (profile.isHotCoffee) {
        ctx.save();
        for (let s = 0; s < 2; s++) {
          const phase = (params.elapsedTime * 1.3 + s * 0.5) % 1;
          const sx = (s === 0 ? -0.9 : 0.9) + Math.sin(params.elapsedTime * 3.5 + s * 2) * 0.9;
          const sy = -3.6 - phase * 5.2;
          ctx.globalAlpha = (1 - phase) * 0.65;
          ctx.strokeStyle = '#FFFBEB';
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(sx + 0.9, sy - 1.5, sx - 0.5, sy - 3.0);
          ctx.stroke();
        }
        ctx.restore();
      }
    } else if (profile.variant === 'DRINK_OTHER') {
      const sipTilt = -pose.consumeActionTilt * 0.34;
      ctx.save();
      ctx.rotate(sipTilt);
      if (id.includes('kelapa')) {
        // Fresh green coconut + straw
        ctx.fillStyle = '#15803D';
        ctx.strokeStyle = '#052E16';
        ctx.lineWidth = 0.72;
        ctx.beginPath();
        ctx.arc(0, 0.5, 3.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.ellipse(0, -2.0, 2.1, 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(0.4, -2.0);
        ctx.lineTo(1.7, -4.7);
        ctx.stroke();
      } else {
        const fill = id.includes('matcha')
          ? '#16A34A'
          : id.includes('boba')
          ? '#78350F'
          : id.includes('milkshake')
          ? '#F472B6'
          : '#0284C7';
        ctx.fillStyle = fill;
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 0.72;
        ctx.beginPath();
        ctx.moveTo(-2.4, -2.6);
        ctx.lineTo(2.4, -2.6);
        ctx.lineTo(1.9, 3.4);
        ctx.lineTo(-1.9, 3.4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Boba pearls detail
        if (id.includes('boba')) {
          ctx.fillStyle = '#1E293B';
          ctx.beginPath();
          ctx.arc(-0.8, 2.4, 0.55, 0, Math.PI * 2);
          ctx.arc(0.4, 2.6, 0.55, 0, Math.PI * 2);
          ctx.arc(1.1, 2.1, 0.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Foam/lid & straw
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.roundRect(-2.6, -3.2, 5.2, 1.0, 0.45);
        ctx.fill();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(0.6, -3.2);
        ctx.lineTo(1.7, -5.4);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // FOOD: smooth bite reduction (100% -> ~55%) + gentle mouth tilt
      const biteScale = 0.55 + 0.45 * pose.biteRemaining;
      const foodTilt = -pose.consumeActionTilt * 0.22;
      ctx.save();
      ctx.rotate(foodTilt);
      ctx.scale(biteScale, biteScale);

      if (id.includes('hamburger')) {
        // Layered burger: bun + lettuce + patty + cheddar + top bun
        ctx.fillStyle = '#D97706';
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.roundRect(-3.0, 0.5, 6.0, 1.7, 0.7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#451A03';
        ctx.beginPath();
        ctx.roundRect(-3.1, -0.5, 6.2, 1.2, 0.4);
        ctx.fill();
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(-3.0, -1.0, 6.0, 0.7);
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.ellipse(0, -1.4, 3.0, 1.6, 0, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (id.includes('roti')) {
        // Bread slice
        ctx.fillStyle = '#FEF3C7';
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.roundRect(-2.8, -2.2, 5.6, 5.0, [1.5, 1.5, 0.6, 0.6]);
        ctx.fill();
        ctx.stroke();
      } else if (id.includes('kebab')) {
        // Folded golden kebab wrap
        ctx.fillStyle = '#FBBF24';
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 0.68;
        ctx.beginPath();
        ctx.roundRect(-1.8, -2.5, 3.6, 5.6, 1.1);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.arc(-0.5, -2.4, 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(0.6, -2.3, 0.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (id.includes('sushi')) {
        // Sushi roll slice
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.roundRect(-2.6, -2.0, 5.2, 4.2, 1.0);
        ctx.fill();
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.arc(0, 0, 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.arc(0, 0, 0.85, 0, Math.PI * 2);
        ctx.fill();
      } else if (id.includes('ramen')) {
        // Mini ramen bowl
        ctx.fillStyle = '#DC2626';
        ctx.strokeStyle = '#450A0A';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.arc(0, 0.2, 3.2, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.ellipse(0, 0.1, 3.0, 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (id.includes('ikan')) {
        const fishFill = id.includes('tomang')
          ? '#0D9488'
          : id.includes('lele')
          ? '#334155'
          : '#CBD5E1';
        const fishStroke = id.includes('tomang')
          ? '#042F2E'
          : id.includes('lele')
          ? '#0F172A'
          : '#334155';
        ctx.fillStyle = fishFill;
        ctx.strokeStyle = fishStroke;
        ctx.lineWidth = 0.68;
        ctx.beginPath();
        ctx.ellipse(-0.3, 0.3, 3.2, 1.65, 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(2.4, 0.5);
        ctx.lineTo(4.0, -1.0);
        ctx.lineTo(3.9, 2.0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (id.includes('jamur')) {
        ctx.fillStyle = '#FEF3C7';
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.roundRect(-1.1, 0.2, 2.2, 2.5, 0.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#D97706';
        ctx.beginPath();
        ctx.ellipse(0, 0.3, 2.8, 1.7, 0, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (id.includes('herbal') || id.includes('kangkung')) {
        ctx.fillStyle = '#10B981';
        ctx.strokeStyle = '#065F46';
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.ellipse(-1.1, 0, 1.5, 2.4, -0.35, 0, Math.PI * 2);
        ctx.ellipse(1.1, 0, 1.5, 2.4, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (id.includes('ginseng')) {
        ctx.fillStyle = '#FBBF24';
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.roundRect(-1.2, -1.8, 2.4, 4.4, 0.9);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(-0.5, -2.3, 0.65, 0, Math.PI * 2);
        ctx.arc(0.6, -2.3, 0.65, 0, Math.PI * 2);
        ctx.fill();
      } else if (id.includes('jagung')) {
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#854D0E';
        ctx.lineWidth = 0.68;
        ctx.beginPath();
        ctx.ellipse(0, 0, 1.6, 3.1, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.ellipse(-0.9, 1.2, 0.9, 1.8, -0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (id.includes('tomat') || id.includes('cabai')) {
        ctx.fillStyle = '#EF4444';
        ctx.strokeStyle = '#7F1D1D';
        ctx.lineWidth = 0.68;
        ctx.beginPath();
        if (id.includes('cabai')) {
          ctx.ellipse(0, 0.2, 1.35, 2.9, 0.25, 0, Math.PI * 2);
        } else {
          ctx.arc(0, 0.3, 2.5, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#16A34A';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(0, -2.1);
        ctx.lineTo(0, -3.1);
        ctx.stroke();
      } else if (id.includes('terong') || id.includes('talas') || id.includes('bawang_merah')) {
        const purp = id.includes('bawang_merah') ? '#A21CAF' : '#7E22CE';
        ctx.fillStyle = purp;
        ctx.strokeStyle = '#3B0764';
        ctx.lineWidth = 0.68;
        ctx.beginPath();
        ctx.ellipse(0, 0.2, id.includes('terong') ? 1.7 : 2.3, id.includes('terong') ? 3.1 : 2.1, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (id.includes('bawang_putih')) {
        ctx.fillStyle = '#F8FAFC';
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 0.68;
        ctx.beginPath();
        ctx.arc(0, 0.4, 2.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (id.includes('padi')) {
        ctx.fillStyle = '#EAB308';
        ctx.strokeStyle = '#854D0E';
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.roundRect(-1.5, -2.5, 3.0, 5.2, 1.1);
        ctx.fill();
        ctx.stroke();
      } else if (id.includes('singkong') || id.includes('kacang') || id.includes('kedelai')) {
        ctx.fillStyle = id.includes('kedelai') ? '#EAB308' : id.includes('kacang') ? '#D97706' : '#92400E';
        ctx.strokeStyle = '#451A03';
        ctx.lineWidth = 0.68;
        ctx.beginPath();
        ctx.ellipse(0, 0.2, 2.9, 1.5, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (id.includes('mangga') || id.includes('durian') || id.includes('kalabas')) {
        ctx.fillStyle = id.includes('durian') ? '#CA8A04' : id.includes('kalabas') ? '#65A30D' : '#F59E0B';
        ctx.strokeStyle = id.includes('kalabas') ? '#1A2E05' : '#713F12';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.ellipse(0, 0.3, 2.7, 2.3, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // Golden snack bun / fruit fallback
        ctx.fillStyle = '#FBBF24';
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.arc(0, 0.3, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.arc(-0.8, -0.5, 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  } else if (kind === 'HELD_ITEM') {
    // Passive or action hold for resources, fish, forage, crops, fruits, and consumables
    ctx.rotate(-parentArmRot);
    if (params.facingDir === 'DOWN') {
      ctx.scale(-1, 1);
    }
    const id = (params.selectedItemId || '').toLowerCase();
    const itemDef = ITEMS[params.selectedItemId];

    if (id === 'kayu_hutan') {
      ctx.save();
      ctx.rotate(-0.25);
      ctx.fillStyle = '#92400E';
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 0.72;
      ctx.beginPath();
      ctx.roundRect(-3.8, -1.6, 7.6, 3.2, 1.1);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.ellipse(3.3, 0, 0.9, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (id === 'batu_alam') {
      ctx.fillStyle = '#94A3B8';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-2.8, 1.6);
      ctx.lineTo(-1.8, -2.0);
      ctx.lineTo(1.6, -2.3);
      ctx.lineTo(3.1, 0.9);
      ctx.lineTo(1.2, 2.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(-0.6, -0.8, 0.9, 0, Math.PI * 2);
      ctx.fill();
    } else if (id.startsWith('rokok_')) {
      const packColor =
        id === 'rokok_camel'
          ? '#EAB308'
          : id === 'rokok_esse'
          ? '#0284C7'
          : id === 'rokok_mild_seven'
          ? '#1D4ED8'
          : '#DC2626';
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.roundRect(-2.2, -2.6, 4.4, 5.6, 0.8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = packColor;
      ctx.fillRect(-2.1, -2.5, 4.2, 2.0);
    } else if (itemDef?.category === 'CONSUMABLE' || itemDef?.category === 'CROP' || itemDef?.category === 'FORAGE' || itemDef?.category === 'FISH') {
      // Reuse crisp edible/consume rendering at neutral pose without cigarette ember or steam clutter
      const neutralPose: ActionPose = {
        ...pose,
        consumeHold: 0,
        consumeActionTilt: 0,
        emberGlow: 0,
        biteRemaining: 1,
      };
      const fakeConsumeParams: FarmerDrawParams = { ...params, facingDir: 'RIGHT' };
      drawHeldToolAtHand(ctx, 'CONSUME', 0, neutralPose, fakeConsumeParams, 0);
    } else {
      ctx.fillStyle = itemDef?.iconColor ?? '#94A3B8';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 0.72;
      ctx.beginPath();
      ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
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

// ============================================================================
// UPLOADED SIDE-PROFILE SPRITE RENDERER (LEFT & MIRRORED RIGHT)
// Exact 96px height (TILE_SIZE * 2), grounded soles, articulated arm/legs + held tools
// ============================================================================
function drawSideSpriteFarmer(
  ctx: CanvasRenderingContext2D,
  sideRig: FarmerSideRig,
  params: FarmerDrawParams,
  pose: ActionPose,
  phase: number,
  idleBreath: number,
  isBlinking: boolean
) {
  const { isMoving, actionKind, actionProgress } = params;
  const isActing = actionKind !== 'NONE' && actionProgress > 0;
  const dirSign = sideRig.isRight ? 1 : -1;

  const drawH = TILE_SIZE * 2;
  const drawW = drawH * (sideRig.width / Math.max(1, sideRig.height));

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const sidePassiveHeld = resolvePassiveHeldKind(params.selectedItemId);

  // Canonical +X-forward kinematics (positive rot swings head forward or leg backward; dirSign mirrors cleanly)
  let frontLegCanon = 0;
  let backLegCanon = 0;
  let frontLegLiftY = 0;
  let backLegLiftY = 0;
  let armCanon = -idleBreath * 0.018;
  let torsoLeanCanon = idleBreath * 0.012;
  let bodyDropY = isActing ? pose.squatY * 1.25 : 0;

  if (isActing) {
    const spread = pose.stanceSpread * 0.075;
    frontLegCanon = -spread;
    backLegCanon = spread;
    armCanon =
      actionKind === 'CONSUME'
        ? lerp(0, -1.84, pose.consumeHold) - pose.consumeActionTilt * 0.14
        : actionKind === 'HOE'
        ? pose.armForward * 0.68 - 0.12
        : pose.armForward * 0.65 - 0.16;
    torsoLeanCanon = pose.torsoLean * 0.48;
  } else if (isMoving) {
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    // Scissor stride (hipA < 0 steps leg forward)
    frontLegCanon = -s * 0.36;
    backLegCanon = s * 0.36;
    frontLegLiftY = -Math.max(0, c) * 2.2;
    backLegLiftY = -Math.max(0, -c) * 2.2;
    armCanon =
      sidePassiveHeld === 'RIFLE'
        ? -0.58
        : sidePassiveHeld === 'WATER' || sidePassiveHeld === 'PLANT' || sidePassiveHeld === 'HELD_ITEM'
        ? -0.18 + s * 0.16
        : s * 0.44;
    torsoLeanCanon = 0.055 + (1 - Math.abs(s)) * 0.018;
    bodyDropY = (1 - Math.abs(c)) * 1.25;
  } else if (sidePassiveHeld === 'RIFLE') {
    armCanon = -0.46;
  } else if (sidePassiveHeld === 'WATER' || sidePassiveHeld === 'PLANT' || sidePassiveHeld === 'HELD_ITEM') {
    armCanon = -0.16 - idleBreath * 0.015;
  }

  // Keep stance sole cleanly on y = 0 when legs spread
  const legLenPx = (1 - sideRig.hipY) * drawH;
  const maxLegCos = Math.max(Math.cos(frontLegCanon), Math.cos(backLegCanon));
  const groundLockY = legLenPx * (1 - maxLegCos);
  ctx.translate(0, groundLockY + bodyDropY);

  // 1. Back leg (slightly shaded for 2.5D depth)
  drawRigPart(
    ctx,
    sideRig.backLeg,
    drawW,
    drawH,
    sideRig.hipX,
    sideRig.hipY,
    dirSign * backLegCanon,
    0,
    backLegLiftY
  );

  // 2. Front leg
  drawRigPart(
    ctx,
    sideRig.frontLeg,
    drawW,
    drawH,
    sideRig.hipX,
    sideRig.hipY,
    dirSign * frontLegCanon,
    0,
    frontLegLiftY
  );

  // 3. Torso + Head + Blink + Articulated Arm + Held Tool pivoted from waist/hip
  const hipAnchorY = -drawH * (1 - sideRig.hipY);
  const torsoRot = dirSign * torsoLeanCanon;
  const breathY = !isMoving && !isActing ? -idleBreath * 0.35 : 0;

  ctx.save();
  ctx.translate(0, hipAnchorY + breathY);
  ctx.rotate(torsoRot);
  ctx.translate(0, -hipAnchorY);

  drawRigPart(ctx, sideRig.torsoHead, drawW, drawH, sideRig.hipX, sideRig.hipY, 0);

  if (isBlinking && !isActing) {
    const ex = -drawW * 0.5 + sideRig.eyeX * drawW;
    const ey = -drawH + sideRig.eyeY * drawH;
    ctx.save();
    ctx.fillStyle = '#D59666';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 2.2, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1E242E';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(ex - dirSign * 1.9, ey + 0.1);
    ctx.quadraticCurveTo(ex, ey + 0.9, ex + dirSign * 1.9, ey - 0.1);
    ctx.stroke();
    ctx.restore();
  }

  const armRot = dirSign * armCanon;
  drawRigPart(ctx, sideRig.arm, drawW, drawH, sideRig.shoulderX, sideRig.shoulderY, armRot);

  // Held tool/weapon/item at exact rotated hand anchor
  const activeOrPassiveKind: HeldVisualKind | null = isActing ? actionKind : sidePassiveHeld;
  if (activeOrPassiveKind) {
    const sx = -drawW * 0.5 + sideRig.shoulderX * drawW;
    const sy = -drawH + sideRig.shoulderY * drawH;
    const hx = -drawW * 0.5 + sideRig.handX * drawW;
    const hy = -drawH + sideRig.handY * drawH;
    const dx = hx - sx;
    const dy = hy - sy;
    const cosA = Math.cos(armRot);
    const sinA = Math.sin(armRot);
    const rotHx = sx + dx * cosA - dy * sinA;
    const rotHy = sy + dx * sinA + dy * cosA;

    const weaponWrist = isActing
      ? actionKind === 'WATER' || actionKind === 'PLANT' || actionKind === 'CONSUME'
        ? pose.wristAngle
        : armCanon + pose.wristAngle
      : activeOrPassiveKind === 'RIFLE'
      ? -0.35
      : activeOrPassiveKind === 'HOE'
      ? armCanon - 0.42
      : activeOrPassiveKind === 'AXE' || activeOrPassiveKind === 'SCYTHE'
      ? armCanon - 0.30
      : activeOrPassiveKind === 'WATER' || activeOrPassiveKind === 'PLANT' || activeOrPassiveKind === 'HELD_ITEM'
      ? 0.04
      : armCanon + 0.15;

    ctx.save();
    ctx.translate(rotHx, rotHy);
    if (!sideRig.isRight) {
      ctx.scale(-1, 1);
    }
    ctx.scale(1.42, 1.42);
    drawHeldToolAtHand(ctx, activeOrPassiveKind, weaponWrist, pose, params, torsoLeanCanon);
    ctx.restore();
  }

  if (
    isActing &&
    pose.slashAlpha > 0.05 &&
    (actionKind === 'HOE' ||
      actionKind === 'AXE' ||
      actionKind === 'SCYTHE' ||
      actionKind === 'SWORD' ||
      actionKind === 'STRIKE')
  ) {
    ctx.save();
    if (!sideRig.isRight) {
      ctx.scale(-1, 1);
    }
    ctx.globalAlpha = pose.slashAlpha * 0.72;
    ctx.strokeStyle =
      actionKind === 'SWORD'
        ? '#38BDF8'
        : actionKind === 'SCYTHE'
        ? '#F8FAFC'
        : actionKind === 'STRIKE'
        ? '#E2E8F0'
        : '#FDE047';
    ctx.lineWidth = actionKind === 'SWORD' ? 4.2 : actionKind === 'STRIKE' ? 2.6 : 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(
      actionKind === 'STRIKE' ? 14 : 10,
      -drawH * 0.44,
      actionKind === 'SWORD' ? 32 : actionKind === 'STRIKE' ? 19 : 27,
      -Math.PI * 0.48,
      Math.PI * 0.18
    );
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();
}

// ============================================================================
// FRONT & BACK UPLOADED SPRITE RENDERER (DOWN & UP)
// Exact 96px height, zero ankle gap/crash, accurate 3D UP/DOWN limb occlusion!
// ============================================================================
function drawFrontBackSpriteFarmer(
  ctx: CanvasRenderingContext2D,
  fbRig: FarmerFrontBackPartRig,
  isUp: boolean,
  params: FarmerDrawParams,
  pose: ActionPose,
  phase: number,
  idleBreath: number,
  isBlinking: boolean
) {
  const { isMoving, actionKind, actionProgress, isBathing, elapsedTime } = params;
  const isActing = actionKind !== 'NONE' && actionProgress > 0;

  // Exact height = 2 farm plot tiles (2 * 48 = 96px), width proportional
  const drawH = TILE_SIZE * 2;
  const drawW = drawH * (fbRig.width / Math.max(1, fbRig.height));

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (isBathing) {
    const floatBob = Math.sin(elapsedTime * 2.4) * 1.8;
    const waterY = -20;

    ctx.strokeStyle = 'rgba(224, 242, 254, 0.78)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, waterY, 22 + Math.sin(elapsedTime * 3) * 2.6, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.rect(-drawW, -drawH - 20, drawW * 2, drawH + 20 + waterY);
    ctx.clip();
    ctx.translate(0, 32 + floatBob);
    ctx.drawImage(fbRig.torsoHead, -drawW * 0.5, -drawH, drawW, drawH);
    ctx.restore();

    ctx.fillStyle = 'rgba(56, 189, 248, 0.54)';
    ctx.beginPath();
    ctx.ellipse(0, waterY, 19, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const squatPx = isActing ? pose.squatY * 1.35 : 0;

  // Gait parameters for DOWN / UP
  let leftLift = 0;
  let rightLift = 0;
  let leftFwd = 0;
  let rightFwd = 0;
  let leftArmFwd = 0;
  let rightArmFwd = 0;
  let weightShiftX = 0;
  let bodyDropY = squatPx;
  let torsoSway = idleBreath * 0.005;

  if (isActing) {
    torsoSway = pose.torsoLean * 0.22;
  } else if (isMoving) {
    const c = Math.cos(phase);
    const s = Math.sin(phase);
    // Swing lift cleanly alternates; opposite stance leg remains firmly grounded at y = 0
    leftLift = Math.pow(Math.max(0, c), 0.75);
    rightLift = Math.pow(Math.max(0, -c), 0.75);
    leftFwd = s;
    rightFwd = -s;
    // Arms swing opposite to legs
    leftArmFwd = -s;
    rightArmFwd = s;
    // Lateral CoM shifts slightly over stance foot + natural double-support pelvic dip
    weightShiftX = c * 1.15;
    bodyDropY = (1 - Math.abs(c)) * 1.35;
    torsoSway = s * 0.02;
  }

  const passiveHeld = resolvePassiveHeldKind(params.selectedItemId);

  const leftArmInFront = isActing ? !isUp : isUp ? leftArmFwd < 0 : leftArmFwd >= 0;
  const rightArmInFront = isActing
    ? !isUp
    : isUp
    ? rightArmFwd < 0
    : rightArmFwd >= 0 || Boolean(passiveHeld);

  const getArmTransform = (fwd: number, sideSign: number, isPrimaryActingArm: boolean) => {
    if (isActing && isPrimaryActingArm) {
      if (actionKind === 'HOE') {
        const p = actionProgress;
        if (!isUp) {
          // DOWN view: raise arm near shoulder/head then strike vertically downward onto front soil tile
          let rot = 0.24;
          let offY = 0;
          let scY = 0.94;
          if (p < 0.28) {
            const t = easeOutCubic(p / 0.28);
            rot = lerp(0.18, 0.56, t);
            offY = lerp(0, -6.2, t);
            scY = lerp(0.95, 0.74, t);
          } else if (p < 0.52) {
            const t = easeInOutCubic((p - 0.28) / 0.24);
            rot = lerp(0.56, 0.24, t);
            offY = lerp(-6.2, 1.4, t);
            scY = lerp(0.74, 1.0, t);
          } else if (p < 0.72) {
            const t = (p - 0.52) / 0.20;
            rot = lerp(0.24, 0.18, t);
            offY = lerp(1.4, 0.5, t);
          } else {
            const t = easeOutCubic((p - 0.72) / 0.28);
            rot = lerp(0.18, 0, t);
            offY = lerp(0.5, 0, t);
            scY = lerp(1.0, 1, t);
          }
          return {
            rot,
            offsetX: -1.8,
            offsetY: offY,
            scaleX: 1,
            scaleY: scY,
          };
        }
        // UP view: lift high above shoulder then reach forward/upward onto tile ahead
        let rot = -0.35;
        let offY = -1.5;
        if (p < 0.28) {
          const t = easeOutCubic(p / 0.28);
          rot = lerp(-0.2, -1.65, t);
          offY = lerp(0, -4.2, t);
        } else if (p < 0.52) {
          const t = easeInOutCubic((p - 0.28) / 0.24);
          rot = lerp(-1.65, -2.42, t);
          offY = lerp(-4.2, -2.8, t);
        } else if (p < 0.72) {
          const t = (p - 0.52) / 0.20;
          rot = lerp(-2.42, -2.05, t);
          offY = -2.8;
        } else {
          const t = easeOutCubic((p - 0.72) / 0.28);
          rot = lerp(-2.05, 0, t);
          offY = lerp(-2.8, 0, t);
        }
        return {
          rot,
          offsetX: 0.6,
          offsetY: offY,
          scaleX: 1,
          scaleY: 0.92,
        };
      }
      if (actionKind === 'WATER' || actionKind === 'PLANT') {
        if (!isUp) {
          return {
            rot: 0.16 + (actionKind === 'PLANT' ? pose.wristAngle * 0.25 : 0),
            offsetX: -1.4,
            offsetY: -0.5,
            scaleX: 1,
            scaleY: 0.90,
          };
        }
        return {
          rot: -0.44,
          offsetX: 0.5,
          offsetY: -1.2,
          scaleX: 1,
          scaleY: 0.88,
        };
      }
      if (actionKind === 'STRIKE') {
        const thrust = Math.max(0, -pose.armForward / 1.62);
        return isUp
          ? {
              rot: -0.35 - thrust * 0.45,
              offsetX: 0.4,
              offsetY: -thrust * 2.5,
              scaleX: 1,
              scaleY: 1 - thrust * 0.16,
            }
          : {
              rot: 0.22 * thrust,
              offsetX: -1.2 * thrust,
              offsetY: thrust * 1.4,
              scaleX: 1,
              scaleY: 1 - thrust * 0.12,
            };
      }
      if (actionKind === 'CONSUME') {
        const hold = pose.consumeHold;
        const tilt = pose.consumeActionTilt;
        if (!isUp) {
          // Smooth foreshortened arm curl from sleeve cuff up to chin/mouth (chest rest when hold ~ 0.35)
          return {
            rot: hold * 2.16 + tilt * 0.11,
            offsetX: -hold * 1.2,
            offsetY: -hold * 0.4,
            scaleX: lerp(1, 0.85, hold),
            scaleY: lerp(1, 0.72, hold),
          };
        }
        // Back-facing: gentle elbow angle behind torso/shoulder without clipping hat
        return {
          rot: -hold * 0.68 - tilt * 0.08,
          offsetX: -hold * 1.4,
          offsetY: -hold * 1.1,
          scaleX: 1,
          scaleY: lerp(1, 0.82, hold),
        };
      }
      return {
        rot: pose.armForward * 0.48 - 0.10,
        offsetX: 0,
        offsetY: 0,
        scaleX: 1,
        scaleY: 1,
      };
    }
    if (isActing) {
      return {
        rot: sideSign * (actionKind === 'CONSUME' ? 0.03 : 0.08),
        offsetX: 0,
        offsetY: 0,
        scaleX: 1,
        scaleY: 1,
      };
    }
    if (!isMoving) {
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
      rot: -sideSign * (f * 0.075 - b * 0.11),
      offsetX: -sideSign * (f * 0.45 + b * 0.75),
      offsetY: -f * 0.45,
      scaleX: 1 + f * 0.025 - b * 0.03,
      scaleY: 1 - f * 0.08 - b * 0.11,
    };
  };

  const lArmTx = getArmTransform(leftArmFwd, -1, false);
  const rArmTx = getArmTransform(rightArmFwd, 1, true);
  const activeOrPassiveKind: HeldVisualKind | null = isActing ? actionKind : passiveHeld;

  const drawFrontBackToolAtRightHand = () => {
    if (!activeOrPassiveKind) return;
    const sx = -drawW * 0.5 + fbRig.rightShoulderX * drawW + rArmTx.offsetX;
    const sy = -drawH + fbRig.shoulderY * drawH + rArmTx.offsetY;
    const hx = -drawW * 0.5 + fbRig.rightHandX * drawW + rArmTx.offsetX;
    const hy = -drawH + fbRig.handY * drawH + rArmTx.offsetY;
    const dx = (hx - sx) * rArmTx.scaleX;
    const dy = (hy - sy) * rArmTx.scaleY;
    const cosA = Math.cos(rArmTx.rot);
    const sinA = Math.sin(rArmTx.rot);
    const rotHx = sx + dx * cosA - dy * sinA;
    const rotHy = sy + dx * sinA + dy * cosA;

    let weaponWrist = 0.05;
    if (isActing) {
      if (actionKind === 'WATER' || actionKind === 'PLANT' || actionKind === 'CONSUME') {
        weaponWrist = pose.wristAngle;
      } else if (actionKind === 'HOE') {
        const p = actionProgress;
        if (!isUp) {
          // DOWN view: swing hoe blade from raised overhead down into the soil tile in front of player's feet
          if (p < 0.28) weaponWrist = lerp(0.32, 2.38, easeOutCubic(p / 0.28));
          else if (p < 0.52) weaponWrist = lerp(2.38, 0.34, easeInOutCubic((p - 0.28) / 0.24));
          else if (p < 0.72) weaponWrist = lerp(0.34, 0.22, (p - 0.52) / 0.20);
          else weaponWrist = lerp(0.22, 0.30, easeOutCubic((p - 0.72) / 0.28));
        } else {
          // UP view: cock back-right then sweep over-center into soil ahead of player
          if (p < 0.28) weaponWrist = lerp(-0.35, -1.9, easeOutCubic(p / 0.28));
          else if (p < 0.52) weaponWrist = lerp(-1.9, -3.55, easeInOutCubic((p - 0.28) / 0.24));
          else if (p < 0.72) weaponWrist = lerp(-3.55, -3.15, (p - 0.52) / 0.20);
          else weaponWrist = lerp(-3.15, -0.35, easeOutCubic((p - 0.72) / 0.28));
        }
      } else {
        weaponWrist = rArmTx.rot + pose.wristAngle;
      }
    } else if (activeOrPassiveKind === 'RIFLE') {
      weaponWrist = -0.35;
    } else if (activeOrPassiveKind === 'HOE') {
      weaponWrist = rArmTx.rot + (isUp ? -0.35 : 0.28);
    } else if (activeOrPassiveKind === 'AXE' || activeOrPassiveKind === 'SCYTHE') {
      weaponWrist = rArmTx.rot + (isUp ? -0.25 : 0.22);
    } else if (
      activeOrPassiveKind === 'WATER' ||
      activeOrPassiveKind === 'PLANT' ||
      activeOrPassiveKind === 'HELD_ITEM'
    ) {
      weaponWrist = 0.04;
    } else {
      weaponWrist = 0.1;
    }

    ctx.save();
    ctx.translate(rotHx, rotHy);
    ctx.scale(1.45, 1.45);
    drawHeldToolAtHand(ctx, activeOrPassiveKind, weaponWrist, pose, params, torsoSway);
    ctx.restore();
  };

  ctx.translate(weightShiftX, bodyDropY);

  const hipAnchorY = -drawH * (1 - fbRig.hipY);
  const legLenPx = (fbRig.ankleY - fbRig.hipY) * drawH;

  // 1. Far/occluded arms behind torso
  ctx.save();
  ctx.translate(0, hipAnchorY);
  ctx.rotate(torsoSway);
  ctx.translate(0, -hipAnchorY);
  if (!leftArmInFront) {
    drawRigPart(
      ctx,
      fbRig.leftArm,
      drawW,
      drawH,
      fbRig.leftShoulderX,
      fbRig.shoulderY,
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
      fbRig.rightArm,
      drawW,
      drawH,
      fbRig.rightShoulderX,
      fbRig.shoulderY,
      rArmTx.rot,
      rArmTx.offsetX,
      rArmTx.offsetY,
      rArmTx.scaleX,
      rArmTx.scaleY
    );
    if (isUp) {
      drawFrontBackToolAtRightHand();
    }
  }
  ctx.restore();

  // 2. Legs: Foot transforms track exact ankle position of scaled upperPart
  const drawFrontLeg = (
    upperPart: HTMLCanvasElement,
    footPart: HTMLCanvasElement,
    hipX: number,
    lift: number,
    fwd: number,
    sideSign: number
  ) => {
    const legCompress = 1 - lift * 0.13;
    const hipStepRot = sideSign * lift * 0.028;
    const pushDownY = Math.max(0, -fwd) * (1 - lift) * 0.55;
    const exactAnkleDeltaY = legLenPx * (legCompress - 1) + pushDownY;
    const exactAnkleShiftX = -Math.sin(hipStepRot) * legLenPx * legCompress;
    const footScale = 1 + fwd * 0.025;

    drawRigPart(ctx, upperPart, drawW, drawH, hipX, fbRig.hipY, hipStepRot, 0, pushDownY * 0.35, 1, legCompress);
    drawRigPart(
      ctx,
      footPart,
      drawW,
      drawH,
      hipX,
      fbRig.ankleY,
      hipStepRot * 0.4,
      exactAnkleShiftX,
      exactAnkleDeltaY,
      footScale,
      1
    );
  };

  const drawLeftFirst = isUp ? leftLift >= rightLift : leftLift <= rightLift;
  if (drawLeftFirst) {
    drawFrontLeg(fbRig.leftUpperLeg, fbRig.leftFoot, fbRig.leftHipX, leftLift, leftFwd, -1);
    drawFrontLeg(fbRig.rightUpperLeg, fbRig.rightFoot, fbRig.rightHipX, rightLift, rightFwd, 1);
  } else {
    drawFrontLeg(fbRig.rightUpperLeg, fbRig.rightFoot, fbRig.rightHipX, rightLift, rightFwd, 1);
    drawFrontLeg(fbRig.leftUpperLeg, fbRig.leftFoot, fbRig.leftHipX, leftLift, leftFwd, -1);
  }

  // 3. Intact Torso + Head + Sleeves + Eye Blink + Front Arms + Held Tool/Weapon
  ctx.save();
  ctx.translate(0, hipAnchorY);
  ctx.rotate(torsoSway);
  ctx.translate(0, -hipAnchorY);

  const idleTorsoY = !isMoving && !isActing ? -idleBreath * 0.35 : 0;
  drawRigPart(ctx, fbRig.torsoHead, drawW, drawH, 0.5, fbRig.hipY, 0, 0, idleTorsoY, 1, 1);

  if (!isUp && isBlinking && !isActing) {
    const ey = -drawH + fbRig.eyeCenterY * drawH + idleTorsoY;
    const lex = -drawW * 0.5 + fbRig.leftEyeX * drawW;
    const rex = -drawW * 0.5 + fbRig.rightEyeX * drawW;
    ctx.save();
    for (const ex of [lex, rex]) {
      ctx.fillStyle = '#D59666';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 2.3, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1E242E';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(ex - 2.0, ey);
      ctx.quadraticCurveTo(ex, ey + 0.9, ex + 2.0, ey);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (leftArmInFront) {
    drawRigPart(
      ctx,
      fbRig.leftArm,
      drawW,
      drawH,
      fbRig.leftShoulderX,
      fbRig.shoulderY,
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
      fbRig.rightArm,
      drawW,
      drawH,
      fbRig.rightShoulderX,
      fbRig.shoulderY,
      rArmTx.rot,
      rArmTx.offsetX,
      rArmTx.offsetY,
      rArmTx.scaleX,
      rArmTx.scaleY
    );
  }

  if (activeOrPassiveKind && (rightArmInFront || !isUp)) {
    drawFrontBackToolAtRightHand();
  }

  if (
    isActing &&
    pose.slashAlpha > 0.05 &&
    (actionKind === 'HOE' ||
      actionKind === 'AXE' ||
      actionKind === 'SCYTHE' ||
      actionKind === 'SWORD' ||
      actionKind === 'STRIKE')
  ) {
    ctx.save();
    ctx.globalAlpha = pose.slashAlpha * 0.78;
    ctx.strokeStyle =
      actionKind === 'SWORD'
        ? '#38BDF8'
        : actionKind === 'SCYTHE'
        ? '#F8FAFC'
        : actionKind === 'STRIKE'
        ? '#E2E8F0'
        : actionKind === 'HOE'
        ? '#FBBF24'
        : '#FDE047';
    ctx.lineWidth = actionKind === 'SWORD' ? 4.4 : actionKind === 'STRIKE' ? 2.8 : 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (isUp) {
      ctx.arc(0, -drawH * 0.56, actionKind === 'SWORD' ? 30 : actionKind === 'STRIKE' ? 18 : 25, Math.PI * 1.15, Math.PI * 1.85);
    } else {
      ctx.arc(2, -drawH * 0.32, actionKind === 'SWORD' ? 32 : actionKind === 'STRIKE' ? 20 : 27, Math.PI * 0.14, Math.PI * 0.86);
    }
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();
}

export function drawFarmerCharacter(ctx: CanvasRenderingContext2D, params: FarmerDrawParams) {
  const {
    x: playerScreenX,
    y: playerScreenY,
    facingDir,
    walkCycle,
    isMoving,
    actionKind,
    actionProgress,
    isBathing,
    elapsedTime,
  } = params;

  const isActing = actionKind !== 'NONE' && actionProgress > 0;
  const pose = computeActionPose(actionKind, actionProgress, params.selectedItemId);

  const phase = isMoving && !isActing ? walkCycle * 1.8375 : 0;
  const stride = isMoving && !isActing ? Math.sin(phase) : 0;
  const idleBreath = !isMoving && !isActing ? Math.sin(elapsedTime * 2.2) : 0;

  const blinkMod = elapsedTime % 3.85;
  const isBlinking = blinkMod > 3.71 && !isActing;

  const rig: FarmerSpriteRig | null = getCachedFarmerSpriteRig();
  const isSide = facingDir === 'LEFT' || facingDir === 'RIGHT';

  ctx.save();
  ctx.translate(playerScreenX, playerScreenY);

  // 1. Ground-locked contact shadow
  if (!isBathing) {
    const shadowY = params.isWading ? -2.0 : 1.2;
    const shadowShiftX = isMoving && !isActing && !isSide ? Math.cos(phase) * 1.25 : 0;
    const strideStretch = isMoving && !isActing ? Math.abs(stride) * (isSide ? 4.5 : 1.2) : 0;
    const shadowRx = (isSide ? 15.5 : 18.5) + strideStretch + pose.stanceSpread * 1.1;
    const shadowRy = 5.6 + pose.stanceSpread * 0.2;
    const shadowGrad = ctx.createRadialGradient(shadowShiftX, shadowY, 2.5, shadowShiftX, shadowY, shadowRx + 2);
    shadowGrad.addColorStop(0, params.isWading ? 'rgba(8, 47, 73, 0.36)' : 'rgba(0, 0, 0, 0.36)');
    shadowGrad.addColorStop(0.65, params.isWading ? 'rgba(8, 47, 73, 0.16)' : 'rgba(0, 0, 0, 0.16)');
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(shadowShiftX, shadowY, Math.max(8, shadowRx), shadowRy, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Render character at exact 96px height using uploaded DOWN / UP / LEFT / mirrored RIGHT rigs
  if (isSide && !isBathing && rig?.left && rig?.right) {
    const sideRig = facingDir === 'RIGHT' ? rig.right : rig.left;
    drawSideSpriteFarmer(ctx, sideRig, params, pose, phase, idleBreath, isBlinking);
  } else if (rig && rig.down && rig.up) {
    const isUp = facingDir === 'UP';
    const fbRig = isUp ? rig.up : rig.down;
    drawFrontBackSpriteFarmer(ctx, fbRig, isUp, params, pose, phase, idleBreath, isBlinking);
  } else {
    // Lightweight loading silhouette while character sprite decodes
    ctx.save();
    ctx.translate(0, pose.squatY);
    ctx.fillStyle = '#1E2430';
    ctx.beginPath();
    ctx.arc(0, -76, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F1F5F9';
    ctx.beginPath();
    ctx.roundRect(-12, -61, 24, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(-10, -36, 9, 34, 4);
    ctx.roundRect(1, -36, 9, 34, 4);
    ctx.fill();
    ctx.restore();
  }

  // 3. River wading waterline & animated ripples over submerged ankles
  if (params.isWading && !isBathing) {
    const pulse = Math.sin(elapsedTime * 4.5) * 2.2;
    const ripple2 = (elapsedTime * 0.75) % 1;

    const wadeGrad = ctx.createLinearGradient(0, -12, 0, 7);
    wadeGrad.addColorStop(0, 'rgba(56, 189, 248, 0.56)');
    wadeGrad.addColorStop(0.45, 'rgba(14, 165, 233, 0.78)');
    wadeGrad.addColorStop(1, 'rgba(2, 132, 199, 0.86)');
    ctx.fillStyle = wadeGrad;
    ctx.beginPath();
    ctx.ellipse(0, -2.5, 21.0 + pulse * 0.5, 9.0, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(224, 242, 254, 0.88)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0, -7.5, 18.0 + pulse * 0.55, 5.5, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();

    ctx.strokeStyle = `rgba(224, 242, 254, ${(1 - ripple2) * 0.72})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, -5.0, 20.0 + ripple2 * 11.0, 6.8 + ripple2 * 4.0, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}
