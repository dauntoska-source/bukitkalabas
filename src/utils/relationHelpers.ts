import type { NpcTalkId, Season } from '../types/game';

export interface RelationColorConfig {
  label: string;
  shortTitle: string;
  bg: string;
  text: string;
  border: string;
  bar: string;
  dot: string;
  glow: string;
}

export const RELATION_LEVEL_THRESHOLDS = [0, 60, 150, 280, 450] as const;
export const MAX_RELATION_LEVEL = 5;
export const MAX_RELATION_XP = RELATION_LEVEL_THRESHOLDS[RELATION_LEVEL_THRESHOLDS.length - 1];

export const RELATION_DAILY_CHAT_XP = 20;
export const RELATION_DAILY_TOPIC_XP = 10;
export const RELATION_DAILY_TRADE_XP = 15;

export const CANONICAL_NPC_IDS = [
  'vidia',
  'nidya',
  'bu_nurwati',
  'joni',
  'pak_wandi',
  'pak_seno',
  'pak_wahyu',
  'bang_dwi',
  'teteh_tina',
  'pak_harto',
  'bu_rini',
  'maharani_cs',
  'riana_gm',
] as const;

export function getRelationKeysForTalkId(talkId: NpcTalkId): string[] {
  if (talkId === 'harto_rini') return ['pak_harto', 'bu_rini'];
  return [talkId];
}

export function getPrimaryRelationKeyForTalkId(talkId: NpcTalkId): string {
  return talkId === 'harto_rini' ? 'pak_harto' : talkId;
}

export function formatRelationDayKey(year: number, season: Season, dayInSeason: number): string {
  return `Y${year}-${season}-D${dayInSeason}`;
}

export function getRelationLevelFromXp(xp: number): number {
  const safeXp = Number.isFinite(xp) ? Math.max(0, xp) : 0;
  for (let i = RELATION_LEVEL_THRESHOLDS.length - 1; i >= 0; i -= 1) {
    if (safeXp >= RELATION_LEVEL_THRESHOLDS[i]) {
      return i + 1;
    }
  }
  return 1;
}

export function getRelationMinXpForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_RELATION_LEVEL, Math.floor(level)));
  return RELATION_LEVEL_THRESHOLDS[clamped - 1];
}

export interface RelationProgressInfo {
  level: number;
  currentXp: number;
  currentLevelMinXp: number;
  nextLevelMinXp: number;
  xpIntoLevel: number;
  xpRequiredForNext: number;
  xpRemainingToNext: number;
  progressPct: number;
  isMax: boolean;
}

export function getRelationProgressInfo(xp: number): RelationProgressInfo {
  const safeXp = Number.isFinite(xp) ? Math.max(0, Math.floor(xp)) : 0;
  const level = getRelationLevelFromXp(safeXp);
  const currentLevelMinXp = RELATION_LEVEL_THRESHOLDS[level - 1];
  const isMax = level >= MAX_RELATION_LEVEL;
  const nextLevelMinXp = isMax
    ? MAX_RELATION_XP
    : RELATION_LEVEL_THRESHOLDS[level];
  const xpIntoLevel = isMax ? MAX_RELATION_XP : safeXp - currentLevelMinXp;
  const xpRequiredForNext = isMax ? 0 : nextLevelMinXp - currentLevelMinXp;
  const xpRemainingToNext = isMax ? 0 : Math.max(0, nextLevelMinXp - safeXp);
  const progressPct = isMax
    ? 100
    : Math.max(0, Math.min(100, Math.round((xpIntoLevel / Math.max(1, xpRequiredForNext)) * 100)));

  return {
    level,
    currentXp: safeXp,
    currentLevelMinXp,
    nextLevelMinXp,
    xpIntoLevel,
    xpRequiredForNext,
    xpRemainingToNext,
    progressPct,
    isMax,
  };
}

export function getRelationColorConfig(level: number): RelationColorConfig {
  const clamped = Math.max(1, Math.min(5, Math.floor(level)));
  switch (clamped) {
    case 1:
      return {
        label: 'Level 1 · Kenalan Baru',
        shortTitle: 'Kenalan Baru',
        bg: 'bg-amber-500/25',
        text: 'text-amber-300',
        border: 'border-amber-500/50',
        bar: 'bg-amber-400',
        dot: '#EAB308',
        glow: '',
      };
    case 2:
      return {
        label: 'Level 2 · Teman Baik',
        shortTitle: 'Teman Baik',
        bg: 'bg-emerald-500/25',
        text: 'text-emerald-300',
        border: 'border-emerald-500/50',
        bar: 'bg-emerald-400',
        dot: '#4ADE80',
        glow: '',
      };
    case 3:
      return {
        label: 'Level 3 · Sahabat Setia',
        shortTitle: 'Sahabat Setia',
        bg: 'bg-sky-500/25',
        text: 'text-sky-300',
        border: 'border-sky-500/50',
        bar: 'bg-sky-400',
        dot: '#38BDF8',
        glow: '',
      };
    case 4:
      return {
        label: 'Level 4 · Kerabat Dekat',
        shortTitle: 'Kerabat Dekat',
        bg: 'bg-purple-500/25',
        text: 'text-purple-300',
        border: 'border-purple-500/50',
        bar: 'bg-purple-400',
        dot: '#C084FC',
        glow: '',
      };
    case 5:
    default:
      return {
        label: 'Level 5 · Belahan Jiwa / Keluarga',
        shortTitle: 'Belahan Jiwa',
        bg: 'bg-pink-500/30',
        text: 'text-pink-200',
        border: 'border-pink-400',
        bar: 'bg-pink-400',
        dot: '#F472B6',
        glow: 'shadow-[0_0_12px_rgba(244,114,182,0.5)] animate-pulse',
      };
  }
}
