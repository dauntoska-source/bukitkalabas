import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  HeartHandshake,
  Lock,
  MapPin,
  MessageCircle,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CONVERSATION_TOPICS,
  ConversationTopicKey,
  NPC_DIALOGUE_PROFILES,
  resolveNpcDialogueText,
} from '../data/npcDialogues';
import type { NpcTalkId } from '../types/game';
import {
  getRelationColorConfig,
  getRelationMinXpForLevel,
  getRelationProgressInfo,
  RELATION_DAILY_TOPIC_XP,
} from '../utils/relationHelpers';
import {
  getCachedPakWandiPortraitUrl,
  preloadPakWandiAssets,
} from '../engine/pakWandiRenderer';
import {
  getCachedMaharaniPortraitUrl,
  getCachedRianaPortraitUrl,
  preloadMaharaniRianaAssets,
} from '../engine/maharaniRianaRenderer';
import { NpcRelationBadge } from './NpcRelationBadge';

interface NpcConversationSceneProps {
  talkId: NpcTalkId;
  playerName: string;
  farmName: string;
  locationLabel: string;
  liveGreeting?: string;
  relationXp: number;
  dailyChatClaimed: boolean;
  dailyTopicClaimed: boolean;
  onSelectTopic: (topic: ConversationTopicKey) => void;
  onOpenService: () => void;
  onClose: () => void;
}

export const NpcConversationScene: React.FC<NpcConversationSceneProps> = ({
  talkId,
  playerName,
  farmName,
  locationLabel,
  liveGreeting,
  relationXp,
  dailyChatClaimed,
  dailyTopicClaimed,
  onSelectTopic,
  onOpenService,
  onClose,
}) => {
  const profile = NPC_DIALOGUE_PROFILES[talkId];
  const progress = getRelationProgressInfo(relationXp);
  const relCfg = getRelationColorConfig(progress.level);

  const [selectedTopic, setSelectedTopic] = useState<ConversationTopicKey>('GREETING');
  const [lockedNoticeLevel, setLockedNoticeLevel] = useState<number | null>(null);
  const [pakWandiPortrait, setPakWandiPortrait] = useState<string | null>(() =>
    getCachedPakWandiPortraitUrl()
  );
  const [maharaniPortrait, setMaharaniPortrait] = useState<string | null>(() =>
    getCachedMaharaniPortraitUrl()
  );
  const [rianaPortrait, setRianaPortrait] = useState<string | null>(() =>
    getCachedRianaPortraitUrl()
  );

  useEffect(() => {
    setSelectedTopic('GREETING');
    setLockedNoticeLevel(null);
    if (talkId === 'pak_wandi' && !getCachedPakWandiPortraitUrl()) {
      void preloadPakWandiAssets().then(() => {
        const url = getCachedPakWandiPortraitUrl();
        if (url) setPakWandiPortrait(url);
      });
    }
    if (
      (talkId === 'maharani_cs' || talkId === 'riana_gm') &&
      (!getCachedMaharaniPortraitUrl() || !getCachedRianaPortraitUrl())
    ) {
      void preloadMaharaniRianaAssets().then(() => {
        const mUrl = getCachedMaharaniPortraitUrl();
        const rUrl = getCachedRianaPortraitUrl();
        if (mUrl) setMaharaniPortrait(mUrl);
        if (rUrl) setRianaPortrait(rUrl);
      });
    }
  }, [talkId]);

  const effectivePortraitUrl =
    talkId === 'pak_wandi' && pakWandiPortrait
      ? pakWandiPortrait
      : talkId === 'maharani_cs' && maharaniPortrait
        ? maharaniPortrait
        : talkId === 'riana_gm' && rianaPortrait
          ? rianaPortrait
          : profile.portraitUrl;

  const handleTopicClick = (topicKey: ConversationTopicKey, minLevel: number) => {
    if (progress.level < minLevel) {
      setLockedNoticeLevel(minLevel);
      return;
    }
    setLockedNoticeLevel(null);
    setSelectedTopic(topicKey);
    onSelectTopic(topicKey);
  };

  const resolvedDialogue = resolveNpcDialogueText(
    talkId,
    selectedTopic,
    progress.level,
    playerName,
    farmName,
    liveGreeting
  );

  const requiredXpForLocked = lockedNoticeLevel
    ? Math.max(0, getRelationMinXpForLevel(lockedNoticeLevel) - progress.currentXp)
    : 0;

  const isIntimateView =
    lockedNoticeLevel === null &&
    (selectedTopic === 'PRIVATE_TALK' || progress.level >= 4);

  const topicIcon = (key: ConversationTopicKey, unlocked: boolean) => {
    if (!unlocked) return <Lock className="w-3.5 h-3.5 shrink-0" />;
    if (key === 'PRIVATE_TALK') return <HeartHandshake className="w-3.5 h-3.5 shrink-0" />;
    if (key === 'DAILY_STORY') return <Sparkles className="w-3.5 h-3.5 shrink-0" />;
    return <MessageCircle className="w-3.5 h-3.5 shrink-0" />;
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-stone-950/70 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Percakapan dengan ${profile.name}`}
    >
      {/* Centered 1/2-screen Conversation Frame */}
      <div
        className={`animate-modal-pop w-[94vw] sm:w-[78vw] md:w-[64vw] lg:w-[50vw] max-w-4xl min-w-[320px] h-[78vh] md:h-[50vh] min-h-[380px] max-h-[560px] bg-stone-900 border ${profile.accentRing} rounded-2xl shadow-2xl flex flex-col md:flex-row overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Side: Character Portrait Showcase */}
        <div
          className={`relative w-full h-44 md:h-full md:w-[40%] shrink-0 bg-gradient-to-b ${profile.accentGradient} border-b md:border-b-0 md:border-r border-stone-800 flex items-end justify-center overflow-hidden select-none`}
        >
          {/* Ambient radial glow matching relation level */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 opacity-25"
            style={{
              background: `radial-gradient(circle at 50% 65%, ${relCfg.dot}, transparent 70%)`,
            }}
          />

          {profile.secondaryPortraitUrl ? (
            <div className={`relative z-10 w-full h-full flex items-end justify-center gap-1 px-3 pt-4 pb-14 ${talkId === 'nidya' ? 'animate-npc-bob' : ''}`}>
              <img
                src={profile.portraitUrl}
                alt={profile.name}
                className="h-full max-h-[86%] w-1/2 object-contain object-bottom drop-shadow-[0_8px_18px_rgba(0,0,0,0.65)]"
              />
              <img
                src={profile.secondaryPortraitUrl}
                alt={profile.name}
                className="h-full max-h-[84%] w-1/2 object-contain object-bottom drop-shadow-[0_8px_18px_rgba(0,0,0,0.65)]"
              />
            </div>
          ) : (
            <div className={`relative z-10 w-full h-full flex items-end justify-center px-3 pt-3 pb-12 md:pb-14 ${talkId === 'nidya' ? 'animate-npc-bob' : ''}`}>
              {talkId === 'nidya' && (
                <div className="absolute inset-x-6 bottom-16 h-28 bg-cyan-500/20 blur-xl rounded-full animate-glow-pulse pointer-events-none" />
              )}
              <img
                src={effectivePortraitUrl}
                alt={profile.name}
                className="h-full w-full object-contain object-bottom drop-shadow-[0_10px_22px_rgba(0,0,0,0.7)]"
              />
            </div>
          )}

          {/* Bottom Portrait Scrim: Identity + Relation Circle */}
          <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-stone-950 via-stone-950/90 to-transparent px-3.5 pt-8 pb-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-base sm:text-lg font-bold text-stone-100 leading-tight truncate">
                    {profile.name}
                  </h2>
                  <div className="flex items-end gap-0.5 h-4 px-1" title="Sedang Berbicara">
                    <div className="w-1 bg-cyan-400 rounded-full audio-bar-1" />
                    <div className="w-1 bg-cyan-400 rounded-full audio-bar-2" />
                    <div className="w-1 bg-cyan-400 rounded-full audio-bar-3" />
                    <div className="w-1 bg-cyan-400 rounded-full audio-bar-4" />
                  </div>
                </div>
                <p className="text-[11px] text-stone-400 truncate mt-0.5">{profile.role}</p>
              </div>
              <NpcRelationBadge level={progress.level} size="md" />
            </div>
          </div>
        </div>

        {/* Right Side: Relationship Progress + Topic Tabs + Speech Bubble */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col justify-between p-3.5 sm:p-4 gap-2.5 bg-stone-900">
          {/* Top Header & XP Bar */}
          <div className="space-y-2 shrink-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5 text-xs text-stone-300 min-w-0">
                  <MapPin className={`w-3.5 h-3.5 shrink-0 ${profile.accentText}`} />
                  <span className="truncate">{locationLabel}</span>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className={`font-semibold ${relCfg.text}`}>{relCfg.label}</span>
                  {dailyChatClaimed && (
                    <span className="text-emerald-400/90 font-medium">· Sapaan hari ini tercatat</span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                aria-label="Tutup Percakapan"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* XP Progress Track */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-stone-400 tabular-nums">
                <span>
                  {progress.isMax
                    ? 'Kedekatan Maksimal Tercapai'
                    : `Menuju Level ${progress.level + 1} (${progress.xpRemainingToNext} XP lagi)`}
                </span>
                <span className="font-mono font-semibold text-stone-200">
                  {progress.isMax
                    ? `${progress.currentXp} XP · MAX`
                    : `${progress.currentXp} / ${progress.nextLevelMinXp} XP`}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-stone-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${relCfg.bar}`}
                  style={{ width: `${progress.progressPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Conversation Topic Selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 shrink-0">
            {CONVERSATION_TOPICS.map((topic) => {
              const unlocked = progress.level >= topic.minLevel;
              const isSelected = lockedNoticeLevel === null && selectedTopic === topic.key;
              return (
                <button
                  key={topic.key}
                  type="button"
                  onClick={() => handleTopicClick(topic.key, topic.minLevel)}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                    isSelected
                      ? topic.key === 'PRIVATE_TALK'
                        ? 'bg-pink-500/20 border-pink-400/70 text-pink-100'
                        : 'bg-amber-500/20 border-amber-400/70 text-amber-100'
                      : unlocked
                      ? 'bg-stone-950/75 border-stone-800 text-stone-300 hover:bg-stone-800 hover:text-stone-100'
                      : 'bg-stone-950/40 border-stone-800/70 text-stone-500 hover:border-stone-700 hover:text-stone-400'
                  }`}
                >
                  {topicIcon(topic.key, unlocked)}
                  <span>{topic.label}</span>
                  {!unlocked && (
                    <span className="text-[10px] font-mono text-stone-500">Lv {topic.minLevel}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Speech Bubble Area */}
          <div className="relative flex-1 min-h-0 flex flex-col">
            {/* Directional Bubble Tail pointing to left portrait on desktop */}
            <div
              className={`hidden md:block absolute -left-[7px] top-6 w-3.5 h-3.5 rotate-45 bg-stone-950 border-l border-b ${
                isIntimateView ? 'border-pink-500/50' : 'border-stone-700/80'
              }`}
              aria-hidden="true"
            />

            <div
              className={`relative z-10 flex-1 min-h-0 rounded-2xl bg-stone-950/95 border ${
                isIntimateView ? 'border-pink-500/45' : 'border-stone-700/80'
              } p-3.5 sm:p-4 flex flex-col justify-between overflow-hidden`}
            >
              {lockedNoticeLevel !== null ? (
                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>Topik Terbuka di Relasi Level {lockedNoticeLevel}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                    {lockedNoticeLevel >= 4
                      ? `Obrolan Pribadi & Intim bersama ${profile.name} terbuka mulai Relasi Level 4. Ajak mengobrol dan tukar cerita setiap hari untuk mempererat kedekatan kalian.`
                      : `Topik Cerita & Hobi bersama ${profile.name} terbuka mulai Relasi Level ${lockedNoticeLevel}. Sapa secara rutin setiap hari untuk meningkatkan relasi.`}
                  </p>
                  <p className="text-xs text-stone-400 tabular-nums">
                    Butuh <span className="text-amber-300 font-semibold">{requiredXpForLocked} XP</span> lagi untuk mencapai Level {lockedNoticeLevel}.
                  </p>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold ${
                        selectedTopic === 'PRIVATE_TALK' ? 'text-pink-300' : profile.accentText
                      }`}
                    >
                      {resolvedDialogue.headline}
                    </span>
                    {selectedTopic === 'PRIVATE_TALK' && (
                      <span className="text-[11px] font-medium text-pink-300/90 flex items-center gap-1 shrink-0">
                        <HeartHandshake className="w-3 h-3" />
                        Privasi
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-stone-100 leading-relaxed">
                    “{resolvedDialogue.body}”
                  </p>
                </div>
              )}

              <div className="pt-2 mt-2 border-t border-stone-800/80 flex items-center justify-between gap-2 text-[11px] text-stone-400 shrink-0">
                <span>
                  {dailyTopicClaimed
                    ? 'Bonus XP obrolan harian sudah diterima'
                    : `Pilih Cerita/Topik untuk +${RELATION_DAILY_TOPIC_XP} XP hari ini`}
                </span>
                {progress.level < 4 && (
                  <span className="text-purple-300/80 whitespace-nowrap">
                    Lv 4+: Privasi
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Footer Action Row */}
          <div className="flex items-center justify-between gap-2 pt-0.5 shrink-0">
            <button
              type="button"
              onClick={onOpenService}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-xs sm:text-sm whitespace-nowrap flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Briefcase className="w-4 h-4 shrink-0" />
              <span>{profile.serviceButtonLabel}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-medium text-xs sm:text-sm whitespace-nowrap transition-colors cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
