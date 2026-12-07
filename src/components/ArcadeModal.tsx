import React from 'react';
import {
  AlertCircle,
  Bot,
  Coins,
  ExternalLink,
  Flame,
  Home,
  Lock,
  LogIn,
  Minus,
  Plus,
  Shield,
  Sparkles,
  Sprout,
  Swords,
  Trophy,
  User,
  X,
} from 'lucide-react';
import {
  ARCADE_PARTNERS,
  ARCADE_PARTNER_LIST,
  ARCADE_STAKE_TIERS,
  ArcadeGameMode,
  ArcadeLobbyStatusPayload,
  ArcadeMatchFinishedPayload,
  ArcadePartnerId,
  ArcadeStakeTier,
} from '../types/arcade';
import { SoldAssetsState } from '../types/game';
import {
  ARCADE_HOUSE_PRICE,
  ARCADE_PLOT_PRICE,
  FARM_LAND_ZONES,
  FarmZoneAssetKey,
  getNormalizedSoldAssets,
} from '../engine/maps';
import { ArcadeProfileSummary } from '../utils/arcadeFirestore';
import { useAuth } from '../utils/AuthContext';

interface ArcadeModalUser {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

interface ArcadeModalProps {
  isOpen: boolean;
  user: ArcadeModalUser | null;
  playerName: string;
  farmName: string;
  level: number;
  gold: number;
  expandedFarmBuilt?: boolean;
  selectedGameMode?: ArcadeGameMode;
  onSelectGameMode?: (mode: ArcadeGameMode) => void;
  selectedStake: ArcadeStakeTier;
  onSelectStake: (tier: ArcadeStakeTier) => void;
  selectedPartner: ArcadePartnerId;
  onSelectPartner: (partnerId: ArcadePartnerId) => void;
  lobbyStatus: ArcadeLobbyStatusPayload | null;
  profileStats: ArcadeProfileSummary | null;
  errorMessage: string | null;
  matchResult: ArcadeMatchFinishedPayload | null;
  soldAssets?: SoldAssetsState;
  onSellHouse?: () => void;
  onBuyHouse?: () => void;
  onSellFarmPlots?: (zone: FarmZoneAssetKey, count: number) => void;
  onBuyFarmPlots?: (zone: FarmZoneAssetKey, count: number) => void;
  onLoginGoogle: () => Promise<void>;
  onJoinQueue: () => void;
  onCancelQueue: () => void;
  onRematch: () => void;
  onCloseResultAndExit: () => void;
  onClose: () => void;
}

const ROLE_LABELS: Record<string, string> = {
  MELEE: 'Jarak Dekat',
  RANGED: 'Jarak Jauh',
  SUPPORT: 'Dukungan + Heal',
};

function formatNumber(n: number): string {
  return Math.max(0, Math.floor(n)).toLocaleString('id-ID');
}

function getFinishReasonLabel(reason: ArcadeMatchFinishedPayload['reason']): string {
  switch (reason) {
    case 'KO':
      return 'Kemenangan KO · HP Lawan Habis';
    case 'TIMEOUT':
      return 'Waktu Habis · Unggul Sisa HP';
    case 'FORFEIT':
      return 'Lawan Memilih Menyerah';
    case 'DISCONNECT':
      return 'Lawan Terputus dari Arena';
    default:
      return 'Pertandingan Selesai';
  }
}

export const ArcadeModal: React.FC<ArcadeModalProps> = ({
  isOpen,
  user,
  playerName,
  farmName,
  level,
  gold,
  expandedFarmBuilt = false,
  selectedGameMode = 'PLANTING_RACE',
  onSelectGameMode,
  selectedStake,
  onSelectStake,
  selectedPartner,
  onSelectPartner,
  lobbyStatus,
  profileStats,
  errorMessage,
  matchResult,
  soldAssets,
  onSellHouse,
  onBuyHouse,
  onSellFarmPlots,
  onBuyFarmPlots,
  onLoginGoogle,
  onJoinQueue,
  onCancelQueue,
  onRematch,
  onCloseResultAndExit,
  onClose,
}) => {
  const { loading: authLoading, authError, clearAuthError } = useAuth();
  const [activeTab, setActiveTab] = React.useState<'DUEL' | 'SHOP'>('DUEL');
  const [zoneModes, setZoneModes] = React.useState<Record<FarmZoneAssetKey, 'SELL' | 'BUY'>>({
    north: 'SELL',
    central: 'SELL',
    south: 'SELL',
  });
  const [zoneQuantities, setZoneQuantities] = React.useState<Record<FarmZoneAssetKey, number>>({
    north: 1,
    central: 1,
    south: 1,
  });

  if (!isOpen) return null;

  const isQueued = Boolean(lobbyStatus?.queued);
  const insufficientGold = gold < selectedStake;
  const chosenPartnerSpec = ARCADE_PARTNERS[selectedPartner];
  const normalizedAssets = getNormalizedSoldAssets(soldAssets, expandedFarmBuilt);
  const ownedNorthPlots = FARM_LAND_ZONES.north.totalPlots - normalizedAssets.northSoldCount;
  const ownedCentralPlots = FARM_LAND_ZONES.central.totalPlots - normalizedAssets.centralSoldCount;
  const ownedSouthPlots = expandedFarmBuilt
    ? FARM_LAND_ZONES.south.totalPlots - normalizedAssets.southSoldCount
    : 0;
  const totalOwnedPropertyValue =
    (normalizedAssets.house ? 0 : ARCADE_HOUSE_PRICE) +
    (ownedNorthPlots + ownedCentralPlots + ownedSouthPlots) * ARCADE_PLOT_PRICE;

  // 1. Post-Match Settlement View
  if (matchResult) {
    const myUid = user?.uid ?? '';
    const didWin = matchResult.winnerUid === myUid;
    const f1 = matchResult.fighters[0];
    const f2 = matchResult.fighters[1];
    const p1 = matchResult.partners[0];
    const p2 = matchResult.partners[1];
    const isRaceMode = matchResult.gameMode === 'PLANTING_RACE';

    return (
      <div className="fixed inset-0 z-50 bg-stone-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
        <div className="w-full max-w-2xl bg-stone-900 border border-stone-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
          <div
            className={`px-5 py-4 border-b flex items-center justify-between gap-3 ${
              didWin
                ? 'bg-emerald-950/70 border-emerald-700/60'
                : 'bg-rose-950/70 border-rose-700/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
                  didWin
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                    : 'bg-rose-500/20 border-rose-400/50 text-rose-300'
                }`}
              >
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-stone-100">
                  {isRaceMode
                    ? didWin
                      ? 'Kemenangan Lomba Menanam Area 1D!'
                      : 'Kalah Lomba Menanam Area 1D'
                    : didWin
                    ? 'Kemenangan Duel Arcade!'
                    : 'Kalah di Dalam Ring'}
                </h2>
                <p className="text-xs sm:text-sm text-stone-300">
                  {isRaceMode
                    ? matchResult.reason === 'FORFEIT'
                      ? 'Lawan Memilih Menyerah'
                      : `Waktu Selesai (60s) · Skor ${matchResult.racers?.[0]?.score ?? 0} vs ${matchResult.racers?.[1]?.score ?? 0}`
                    : getFinishReasonLabel(matchResult.reason)}{' '}
                  · Taruhan{' '}
                  <span className="tabular-nums font-semibold text-amber-300">
                    {formatNumber(matchResult.stakeTier)} EG
                  </span>
                </p>
              </div>
            </div>
            <div
              className={`text-right font-bold tabular-nums text-lg sm:text-2xl whitespace-nowrap ${
                didWin ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {didWin ? `+${formatNumber(matchResult.stakeTier)}` : `-${formatNumber(matchResult.stakeTier)}`} EG
            </div>
          </div>

          <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  fighter: f1,
                  partner: p1,
                  racer: matchResult.racers?.[0],
                  accent: 'border-rose-500/40 bg-rose-950/25',
                },
                {
                  fighter: f2,
                  partner: p2,
                  racer: matchResult.racers?.[1],
                  accent: 'border-sky-500/40 bg-sky-950/25',
                },
              ].map(({ fighter, partner, racer, accent }) => {
                const isWinner = fighter.uid === matchResult.winnerUid;
                const isMe = fighter.uid === myUid;
                return (
                  <div
                    key={fighter.uid}
                    className={`rounded-xl border p-3.5 ${accent} ${
                      isWinner ? 'ring-1 ring-amber-400/60' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-stone-100 truncate">
                          {fighter.playerName} {isMe ? '(Kamu)' : ''}
                        </div>
                        <div className="text-xs text-stone-400 truncate">
                          {fighter.farmName} · Lv.{fighter.level}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold whitespace-nowrap ${
                          isWinner ? 'text-amber-300' : 'text-stone-400'
                        }`}
                      >
                        {isWinner ? 'Pemenang' : 'Kalah'}
                      </span>
                    </div>

                    {isRaceMode && racer ? (
                      <div className="space-y-1.5 text-xs text-stone-300 tabular-nums">
                        <div className="flex items-center justify-between">
                          <span>Total Skor Menanam</span>
                          <span className="font-bold text-emerald-300">{racer.score} Poin</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Jumlah Panen</span>
                          <span className="font-semibold text-amber-200">
                            {racer.harvestCount}x Panen
                          </span>
                        </div>
                        <div className="pt-1.5 border-t border-stone-800 flex items-center justify-between">
                          <span>Partner: {partner.name}</span>
                          <span className="font-semibold text-stone-200">Bantu Siram &amp; Pupuk</span>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1.5 text-xs text-stone-300 tabular-nums">
                        <div className="flex items-center justify-between">
                          <span>Sisa HP Pemain</span>
                          <span className="font-semibold">
                            {Math.max(0, Math.round(fighter.hp))} / {fighter.maxHp}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Damage Pemain</span>
                          <span className="font-semibold text-amber-200">
                            {Math.round(fighter.damageDealt)}
                          </span>
                        </div>
                        <div className="pt-1.5 border-t border-stone-800 flex items-center justify-between">
                          <span>Partner: {partner.name}</span>
                          <span className="font-semibold text-stone-200">
                            {Math.round(partner.damageDealt)} DMG
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-stone-950/80 border border-stone-800 px-4 py-3 flex items-center justify-between text-sm">
              <span className="text-stone-300">Saldo Kas Kebun Sekarang</span>
              <span className="font-bold text-amber-300 tabular-nums flex items-center gap-1.5">
                <Coins className="w-4 h-4" />
                {formatNumber(gold)} EG
              </span>
            </div>
          </div>

          <div className="px-5 py-3.5 bg-stone-950/90 border-t border-stone-800 flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onCloseResultAndExit}
              className="px-4 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Kembali ke Alun-Alun
            </button>
            <button
              type="button"
              onClick={onRematch}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-2"
            >
              <Swords className="w-4 h-4" />
              Tanding Lagi
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/82 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5"
      onClick={isQueued ? undefined : onClose}
    >
      <div
        className="w-full max-w-4xl bg-stone-900 border border-stone-700/90 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-stone-950/90 border-b border-stone-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Swords className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-stone-100 truncate">
                Arcade · AVG by TMD
              </h2>
              <p className="text-xs text-stone-400 truncate">
                Duel PvP Antar Akun · Arena Ring Area 2B
                {profileStats
                  ? ` · Rekor ${profileStats.wins}M - ${profileStats.losses}K`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <div className="text-[11px] text-stone-400">Kas Kebun</div>
              <div className="text-sm font-bold text-amber-300 tabular-nums flex items-center justify-end gap-1">
                <Coins className="w-3.5 h-3.5" />
                {formatNumber(gold)} EG
              </div>
            </div>
            {!isQueued && (
              <button
                type="button"
                onClick={onClose}
                title="Tutup Arcade"
                className="w-8 h-8 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Tab Bar */}
        {!isQueued && (
          <div className="px-4 sm:px-5 py-2 bg-stone-950 border-b border-stone-800 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('DUEL')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                activeTab === 'DUEL'
                  ? 'bg-amber-500 text-stone-950'
                  : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              <span>Duel PvP Arena</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('SHOP')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                activeTab === 'SHOP'
                  ? 'bg-amber-500 text-stone-950'
                  : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              <span>Toko Aset</span>
            </button>
          </div>
        )}

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-5">
          {activeTab === 'SHOP' ? (
            <div className="space-y-4">
              {/* Top Portfolio Summary */}
              <div className="rounded-xl bg-stone-950/90 border border-stone-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-bold text-stone-100">
                    Toko Jual & Beli Properti Kebun
                  </h3>
                  <p className="text-xs text-stone-400">
                    Jual Rumah atau petak lahan untuk cairkan modal EG · Properti yang terjual terkunci di peta hingga dibeli kembali.
                  </p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <div className="text-[11px] text-stone-400">Nilai Aset Dimiliki</div>
                  <div className="text-base font-bold text-amber-300 tabular-nums">
                    {formatNumber(totalOwnedPropertyValue)} EG
                  </div>
                </div>
              </div>

              {/* House Asset Card */}
              <div className="rounded-xl bg-stone-950/80 border border-stone-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-stone-900 border border-stone-700 flex items-center justify-center text-amber-300 shrink-0">
                    <Home className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <h4 className="text-sm font-bold text-stone-100">Rumah Kebun Kita</h4>
                      <span className="text-xs text-stone-500">·</span>
                      <span
                        className={`text-xs font-semibold ${
                          normalizedAssets.house ? 'text-rose-300' : 'text-emerald-400'
                        }`}
                      >
                        {normalizedAssets.house
                          ? 'Terjual · Akses rumah terkunci'
                          : 'Dimiliki · Rumah aktif'}
                      </span>
                    </div>
                    <p className="text-xs text-stone-400 tabular-nums">
                      Harga properti: {formatNumber(ARCADE_HOUSE_PRICE)} EG · Beli kembali dengan harga sama kapan saja.
                    </p>
                  </div>
                </div>

                <div className="shrink-0 flex items-center justify-end">
                  {normalizedAssets.house ? (
                    <button
                      type="button"
                      disabled={!onBuyHouse || gold < ARCADE_HOUSE_PRICE}
                      onClick={() => onBuyHouse?.()}
                      className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                        !onBuyHouse || gold < ARCADE_HOUSE_PRICE
                          ? 'bg-stone-800 text-stone-500 cursor-not-allowed'
                          : 'bg-emerald-500 hover:bg-emerald-400 text-stone-950 cursor-pointer'
                      }`}
                    >
                      {gold < ARCADE_HOUSE_PRICE
                        ? `Butuh ${formatNumber(ARCADE_HOUSE_PRICE)} EG`
                        : `Beli Kembali (${formatNumber(ARCADE_HOUSE_PRICE)} EG)`}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!onSellHouse}
                      onClick={() => onSellHouse?.()}
                      className="px-4 py-2 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-stone-950 transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums disabled:opacity-50"
                    >
                      Jual Rumah ({formatNumber(ARCADE_HOUSE_PRICE)} EG)
                    </button>
                  )}
                </div>
              </div>

              {/* Farm Land Zones (North, Central, South) */}
              <div className="grid grid-cols-1 gap-3">
                {(['north', 'central', 'south'] as FarmZoneAssetKey[]).map((zoneKey) => {
                  const zone = FARM_LAND_ZONES[zoneKey];
                  const isLockedByRobot = Boolean(zone.requiresRobotBuild && !expandedFarmBuilt);
                  const soldCount =
                    zoneKey === 'north'
                      ? normalizedAssets.northSoldCount
                      : zoneKey === 'central'
                      ? normalizedAssets.centralSoldCount
                      : normalizedAssets.southSoldCount;
                  const ownedCount = isLockedByRobot ? 0 : zone.totalPlots - soldCount;
                  const preferredMode = zoneModes[zoneKey];
                  const effectiveMode: 'SELL' | 'BUY' =
                    ownedCount === 0 && soldCount > 0
                      ? 'BUY'
                      : soldCount === 0
                      ? 'SELL'
                      : preferredMode;
                  const maxAvailableForMode =
                    effectiveMode === 'SELL' ? ownedCount : soldCount;
                  const currentQty = Math.max(
                    1,
                    Math.min(Math.max(1, maxAvailableForMode), zoneQuantities[zoneKey] || 1)
                  );
                  const totalTxGold = currentQty * ARCADE_PLOT_PRICE;
                  const cannotAffordBuy = effectiveMode === 'BUY' && gold < totalTxGold;

                  const updateQty = (next: number) => {
                    const clamped = Math.max(1, Math.min(Math.max(1, maxAvailableForMode), next));
                    setZoneQuantities((prev) => ({ ...prev, [zoneKey]: clamped }));
                  };

                  return (
                    <div
                      key={zone.key}
                      className={`rounded-xl border p-4 space-y-3 ${
                        isLockedByRobot
                          ? 'bg-stone-950/50 border-stone-800/70'
                          : 'bg-stone-950/80 border-stone-800'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-stone-900 border border-stone-700 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
                            {isLockedByRobot ? (
                              <Lock className="w-4 h-4 text-stone-500" />
                            ) : (
                              <Sprout className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <h4 className="text-sm font-bold text-stone-100">{zone.name}</h4>
                              <span className="text-xs text-stone-500">·</span>
                              <span className="text-xs text-amber-300 font-semibold tabular-nums">
                                {formatNumber(ARCADE_PLOT_PRICE)} EG / petak
                              </span>
                            </div>
                            <p className="text-xs text-stone-400 tabular-nums">
                              {isLockedByRobot
                                ? 'Terkunci · Bangun Lahan Selatan via Robot Mecha di Lab terlebih dahulu'
                                : `${zone.desc} · Dimiliki ${ownedCount} / ${zone.totalPlots} petak · Terjual ${soldCount} petak`}
                            </p>
                          </div>
                        </div>

                        {!isLockedByRobot && (
                          <div className="flex items-center gap-1 p-1 bg-stone-900 border border-stone-800 rounded-lg self-start sm:self-center shrink-0">
                            <button
                              type="button"
                              disabled={ownedCount === 0}
                              onClick={() => {
                                setZoneModes((p) => ({ ...p, [zoneKey]: 'SELL' }));
                                setZoneQuantities((p) => ({
                                  ...p,
                                  [zoneKey]: Math.min(Math.max(1, ownedCount), p[zoneKey] || 1),
                                }));
                              }}
                              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                effectiveMode === 'SELL'
                                  ? 'bg-amber-500 text-stone-950'
                                  : ownedCount === 0
                                  ? 'text-stone-600 cursor-not-allowed'
                                  : 'text-stone-300 hover:text-white cursor-pointer'
                              }`}
                            >
                              Jual
                            </button>
                            <button
                              type="button"
                              disabled={soldCount === 0}
                              onClick={() => {
                                setZoneModes((p) => ({ ...p, [zoneKey]: 'BUY' }));
                                setZoneQuantities((p) => ({
                                  ...p,
                                  [zoneKey]: Math.min(Math.max(1, soldCount), p[zoneKey] || 1),
                                }));
                              }}
                              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                effectiveMode === 'BUY'
                                  ? 'bg-emerald-500 text-stone-950'
                                  : soldCount === 0
                                  ? 'text-stone-600 cursor-not-allowed'
                                  : 'text-stone-300 hover:text-white cursor-pointer'
                              }`}
                            >
                              Beli Kembali
                            </button>
                          </div>
                        )}
                      </div>

                      {!isLockedByRobot && (
                        <div className="pt-2.5 border-t border-stone-800/80 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={maxAvailableForMode === 0 || currentQty <= 1}
                              onClick={() => updateQty(currentQty - 1)}
                              aria-label="Kurangi jumlah petak"
                              className="w-8 h-8 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 flex items-center justify-center disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="min-w-[4.5rem] text-center text-xs font-bold text-stone-100 tabular-nums px-2">
                              {maxAvailableForMode === 0 ? 0 : currentQty} petak
                            </span>
                            <button
                              type="button"
                              disabled={
                                maxAvailableForMode === 0 || currentQty >= maxAvailableForMode
                              }
                              onClick={() => updateQty(currentQty + 1)}
                              aria-label="Tambah jumlah petak"
                              className="w-8 h-8 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 flex items-center justify-center disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={maxAvailableForMode === 0}
                              onClick={() => updateQty(currentQty + 5)}
                              className="px-2.5 h-8 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-800 text-xs font-semibold text-stone-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                            >
                              +5
                            </button>
                            <button
                              type="button"
                              disabled={maxAvailableForMode === 0}
                              onClick={() => updateQty(currentQty + 10)}
                              className="px-2.5 h-8 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-800 text-xs font-semibold text-stone-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                            >
                              +10
                            </button>
                            <button
                              type="button"
                              disabled={maxAvailableForMode === 0}
                              onClick={() => updateQty(maxAvailableForMode)}
                              className="px-2.5 h-8 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-xs font-semibold text-amber-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                            >
                              Semua ({maxAvailableForMode})
                            </button>
                          </div>

                          <button
                            type="button"
                            disabled={
                              maxAvailableForMode === 0 ||
                              cannotAffordBuy ||
                              (effectiveMode === 'SELL' ? !onSellFarmPlots : !onBuyFarmPlots)
                            }
                            onClick={() => {
                              if (effectiveMode === 'SELL') {
                                onSellFarmPlots?.(zoneKey, currentQty);
                              } else {
                                onBuyFarmPlots?.(zoneKey, currentQty);
                              }
                            }}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                              maxAvailableForMode === 0 || cannotAffordBuy
                                ? 'bg-stone-800 text-stone-500 cursor-not-allowed'
                                : effectiveMode === 'SELL'
                                ? 'bg-amber-500 hover:bg-amber-400 text-stone-950 cursor-pointer'
                                : 'bg-emerald-500 hover:bg-emerald-400 text-stone-950 cursor-pointer'
                            }`}
                          >
                            {effectiveMode === 'SELL'
                              ? `Jual ${currentQty} Petak (${formatNumber(totalTxGold)} EG)`
                              : cannotAffordBuy
                              ? `Butuh ${formatNumber(totalTxGold)} EG`
                              : `Beli ${currentQty} Petak (${formatNumber(totalTxGold)} EG)`}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : isQueued ? (
            <div className="rounded-2xl bg-stone-950/85 border border-amber-500/40 p-6 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center text-amber-300">
                {selectedGameMode === 'PLANTING_RACE' ? (
                  <Sprout className="w-7 h-7 animate-bounce text-emerald-400" />
                ) : (
                  <Swords className="w-7 h-7 animate-bounce text-amber-300" />
                )}
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-stone-100">
                  {selectedGameMode === 'PLANTING_RACE'
                    ? `Mencari Lawan Lomba Menanam Area 1D (Taruhan ${formatNumber(lobbyStatus?.queuedTier ?? selectedStake)} EG)...`
                    : `Mencari Lawan PvP 2vs2 (Taruhan ${formatNumber(lobbyStatus?.queuedTier ?? selectedStake)} EG)...`}
                </h3>
                <p className="text-sm text-stone-300">
                  Pemain: <strong className="text-stone-100">{playerName}</strong> · Partner:{' '}
                  <strong className="text-amber-300">{chosenPartnerSpec.name}</strong>
                </p>
                <p className="text-xs text-stone-400">
                  {lobbyStatus?.statusText ||
                    (selectedGameMode === 'PLANTING_RACE'
                      ? 'Menunggu lawan lomba menanam atau otomatis match bot rival dalam 3.8 detik...'
                      : 'Menunggu pemain dari akun lain memilih taruhan yang sama...')}
                </p>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onCancelQueue}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Batalkan Antrean
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {errorMessage && (
                <div className="rounded-xl bg-rose-950/70 border border-rose-700/70 px-4 py-3 text-sm text-rose-200 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {!user && (
                <div className="rounded-xl bg-indigo-950/60 border border-indigo-700/60 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-indigo-100">
                        Masuk dengan Akun Google untuk Duel Online
                      </h3>
                      <p className="text-xs text-indigo-200/80 mt-0.5">
                        Pertandingan antar akun menggunakan identitas akun Google dan otomatis menyinkronkan kemenangan EG ke simpananmu.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onLoginGoogle()}
                      disabled={authLoading}
                      className="px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>{authLoading ? 'Menghubungkan...' : 'Masuk Google'}</span>
                    </button>
                  </div>
                  {authError && (
                    <div className="rounded-lg bg-rose-950/70 border border-rose-500/40 p-2.5 text-xs text-rose-100 flex flex-wrap items-center justify-between gap-2">
                      <span className="flex-1 min-w-[200px] text-rose-200">{authError.message}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        {authError.needsNewTab && typeof window !== 'undefined' && (
                          <a
                            href={window.location.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-600 text-amber-300 font-semibold inline-flex items-center gap-1"
                          >
                            <span>Buka di Tab Baru</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={clearAuthError}
                          className="text-stone-400 hover:text-white cursor-pointer"
                          aria-label="Tutup pesan"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Step 0: Pilih Jenis Permainan Arcade */}
              <section className="space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-bold text-stone-100 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-amber-500 text-stone-950 text-xs font-black inline-flex items-center justify-center">
                      ★
                    </span>
                    Pilih Jenis Permainan
                  </h3>
                  <span className="text-xs text-stone-400">
                    Pilih mode balapan bertani atau tempur 2vs2
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Mode 1: Lomba Menanam */}
                  <button
                    type="button"
                    onClick={() => onSelectGameMode?.('PLANTING_RACE')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                      selectedGameMode === 'PLANTING_RACE'
                        ? 'bg-gradient-to-br from-emerald-950/80 to-stone-950 border-emerald-400 ring-2 ring-emerald-400/40 shadow-lg'
                        : 'bg-stone-950/80 border-stone-800 hover:border-stone-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 font-bold">
                          <Sprout className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-stone-100 flex items-center gap-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/30 text-emerald-300 text-[11px] font-black">
                              1
                            </span>
                            Lomba Menanam
                          </div>
                          <div className="text-[11px] text-emerald-400/90 font-medium">
                            Arena Lahan Area 1D · 60 Detik
                          </div>
                        </div>
                      </div>
                      {selectedGameMode === 'PLANTING_RACE' && (
                        <span className="text-[11px] font-bold text-emerald-300 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30">
                          Dipilih
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-300/90 mt-2.5 leading-relaxed">
                      Balapan menanam tercepat! Cangkul, bibit, siram, pupuk &amp; panen di petak tanah vulkanik Area 1D. Skor tertinggi membawa pulang taruhan EG!
                    </p>
                    <div className="mt-2 pt-2 border-t border-emerald-800/30 flex items-center justify-between text-[11px] text-stone-400">
                      <span>Partner: Otomatis Bantu Siram &amp; Pupuk</span>
                      <span className="text-amber-300 font-semibold tabular-nums">
                        {lobbyStatus?.waitingByMode?.PLANTING_RACE ?? 0} menunggu
                      </span>
                    </div>
                  </button>

                  {/* Mode 2: PvP 2vs2 */}
                  <button
                    type="button"
                    onClick={() => onSelectGameMode?.('BATTLE_2V2')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                      selectedGameMode === 'BATTLE_2V2'
                        ? 'bg-gradient-to-br from-rose-950/80 to-stone-950 border-rose-400 ring-2 ring-rose-400/40 shadow-lg'
                        : 'bg-stone-950/80 border-stone-800 hover:border-stone-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-rose-300 font-bold">
                          <Swords className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-stone-100 flex items-center gap-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-rose-500/30 text-rose-300 text-[11px] font-black">
                              2
                            </span>
                            PvP 2vs2
                          </div>
                          <div className="text-[11px] text-rose-400/90 font-medium">
                            Ring Tempur Area 2B · Adu HP
                          </div>
                        </div>
                      </div>
                      {selectedGameMode === 'BATTLE_2V2' && (
                        <span className="text-[11px] font-bold text-rose-300 px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/30">
                          Dipilih
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-300/90 mt-2.5 leading-relaxed">
                      Duel 2 lawan 2 di Ring Area 2B! Gunakan senjata alat pertanian, lempar kalabas, dan skill tempur partner untuk mengalahkan lawan.
                    </p>
                    <div className="mt-2 pt-2 border-t border-rose-800/30 flex items-center justify-between text-[11px] text-stone-400">
                      <span>Partner: Tempur Mandiri &amp; Support</span>
                      <span className="text-amber-300 font-semibold tabular-nums">
                        {lobbyStatus?.waitingByMode?.BATTLE_2V2 ?? 0} menunggu
                      </span>
                    </div>
                  </button>
                </div>
              </section>

              {/* Step 1: Stake Agreement */}
              <section className="space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-bold text-stone-100">
                    Taruhan Biaya Pertandingan
                  </h3>
                  <span className="text-xs text-stone-400">
                    Pemenang membawa pulang seluruh taruhan yang disepakati.
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {ARCADE_STAKE_TIERS.map((tier) => {
                    const active = selectedStake === tier;
                    const canAfford = gold >= tier;
                    const waiting = lobbyStatus?.waitingByTier?.[tier] ?? 0;

                    return (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => onSelectStake(tier)}
                        className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 shadow-lg shadow-amber-950/30'
                            : canAfford
                            ? 'bg-stone-950/70 border-stone-800 hover:border-stone-600'
                            : 'bg-stone-950/40 border-stone-800/60 opacity-60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-base font-bold text-amber-300 tabular-nums">
                            {formatNumber(tier)} EG
                          </span>
                          <span className="text-[11px] font-semibold text-stone-400 tabular-nums">
                            {waiting} menunggu
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-stone-300">
                          {!canAfford
                            ? 'Saldo kas belum mencukupi'
                            : tier === 1000
                            ? 'Taruhan santai pemula'
                            : tier === 10000
                            ? 'Taruhan menengah populer'
                            : 'Taruhan sultan bergengsi!'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Step 2: Autonomous Partner Selection */}
              <section className="space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-bold text-stone-100">
                    Pilih Partner Pendamping
                  </h3>
                  <span className="text-xs text-stone-400">
                    {selectedGameMode === 'PLANTING_RACE'
                      ? 'Partner otomatis membantu menyiram & memupuk tanamanmu'
                      : '2 Robot atau NPC Desa Bukit Kalabas bertarung mandiri'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {ARCADE_PARTNER_LIST.map((partner) => {
                    const selected = selectedPartner === partner.id;
                    const isRobot =
                      partner.id === 'robot_tanah' || partner.id === 'robot_api';

                    return (
                      <button
                        key={partner.id}
                        type="button"
                        onClick={() => onSelectPartner(partner.id)}
                        className={`rounded-xl border p-3 text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                          selected
                            ? 'bg-emerald-950/50 border-emerald-400 shadow-md shadow-emerald-950/30'
                            : 'bg-stone-950/70 border-stone-800 hover:border-stone-600'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              {partner.id === 'robot_api' ? (
                                <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                              ) : isRobot ? (
                                <Bot className="w-4 h-4 text-amber-400 shrink-0" />
                              ) : (
                                <User className="w-4 h-4 text-emerald-400 shrink-0" />
                              )}
                              <span className="text-sm font-bold text-stone-100 truncate">
                                {partner.name}
                              </span>
                            </div>
                            <span className="text-[11px] font-semibold text-stone-400 whitespace-nowrap">
                              {ROLE_LABELS[partner.role]}
                            </span>
                          </div>
                          <p className="text-xs text-stone-400 mt-1 line-clamp-2">
                            {partner.description}
                          </p>
                        </div>

                        <div className="pt-1.5 border-t border-stone-800/80 flex items-center justify-between text-[11px] text-stone-300 tabular-nums">
                          <span>HP {partner.maxHp}</span>
                          <span>DMG {partner.attackDamage}</span>
                          <span>SPD {partner.speed}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Rules & Summary menyesuaikan Mode */}
              {selectedGameMode === 'PLANTING_RACE' ? (
                <section className="rounded-xl bg-stone-950/80 border border-emerald-800/50 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-stone-300">
                  <div className="flex items-start gap-2.5">
                    <Sprout className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-stone-100">
                        1. Lomba Menanam Area 1D (60 Detik)
                      </div>
                      <p className="text-stone-400 mt-0.5">
                        Tap petak tanah timmu untuk Cangkul ➜ Tanam ➜ Siram ➜ Pupuk ➜ Panen. Setiap panen memberikan skor!
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-stone-100">
                        Bantuan Cerdas Partner
                      </div>
                      <p className="text-stone-400 mt-0.5">
                        Partner timmu bergerak mandiri menyiram dan memupuk petak tanah agar tanaman cepat siap dipanen.
                      </p>
                    </div>
                  </div>
                </section>
              ) : (
                <section className="rounded-xl bg-stone-950/80 border border-stone-800 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-stone-300">
                  <div className="flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-stone-100">
                        Senjata Arena (Tap &amp; Action)
                      </div>
                      <p className="text-stone-400 mt-0.5">
                        Pilih Buah Kalabas Lempar, Cangkul, Ember Siram, Kapak, atau Sabit lalu tekan tombol Serang di layar.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Shield className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-stone-100">
                        Arena Ring Area 2B
                      </div>
                      <p className="text-stone-400 mt-0.5">
                        Tap lantai ring untuk berjalan ke titik tujuan (tanpa keyboard). Partner bertarung mandiri menyerang lawan &amp; partnernya.
                      </p>
                    </div>
                  </div>
                </section>
              )}
            </div>
          )}
        </div>

        {/* Footer CTA */}
        {!isQueued && (
          <div className="px-4 sm:px-5 py-3.5 bg-stone-950/90 border-t border-stone-800 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-stone-400">
              {activeTab === 'SHOP' ? (
                <span>
                  {playerName} ({farmName} · Lv.{level}) · Kas:{' '}
                  <strong className="text-amber-300 tabular-nums">{formatNumber(gold)} EG</strong>
                </span>
              ) : (
                <span>
                  {playerName} ({farmName} · Lv.{level}) · Mode:{' '}
                  <strong className="text-amber-300">
                    {selectedGameMode === 'PLANTING_RACE' ? '1. Lomba Menanam' : '2. PvP 2vs2'}
                  </strong>{' '}
                  · Partner:{' '}
                  <strong className="text-stone-200">{chosenPartnerSpec.name}</strong>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Tutup
              </button>
              {activeTab === 'DUEL' && (
                <button
                  type="button"
                  disabled={!user || insufficientGold}
                  onClick={onJoinQueue}
                  className={`px-5 py-2 rounded-xl text-sm font-bold transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                    !user || insufficientGold
                      ? 'bg-stone-700 text-stone-400 cursor-not-allowed'
                      : selectedGameMode === 'PLANTING_RACE'
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-stone-950 cursor-pointer'
                      : 'bg-amber-500 hover:bg-amber-400 text-stone-950 cursor-pointer'
                  }`}
                >
                  {selectedGameMode === 'PLANTING_RACE' ? (
                    <Sprout className="w-4 h-4" />
                  ) : (
                    <Swords className="w-4 h-4" />
                  )}
                  {insufficientGold
                    ? `Butuh ${formatNumber(selectedStake)} EG`
                    : selectedGameMode === 'PLANTING_RACE'
                    ? `Mulai Lomba (${formatNumber(selectedStake)} EG)`
                    : `Cari Lawan (${formatNumber(selectedStake)} EG)`}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
