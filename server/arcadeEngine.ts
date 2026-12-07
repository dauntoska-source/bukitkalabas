import { ITEMS } from '../src/data/cropsAndItems.ts';
import { randomUUID } from 'node:crypto';
import type { WebSocket } from 'ws';
import {
  ARCADE_ARENA_BOUNDS,
  ARCADE_PARTNERS,
  ARCADE_STAKE_TIERS,
  ARCADE_WEAPONS,
  PLANTING_RACE_BOUNDS,
  PLANTING_RACE_PLOT_SIZE,
  PLANTING_RACE_PLOTS_DEF,
} from '../src/types/arcade.ts';
import type {
  ArcadeClientMessage,
  ArcadeFloatingText,
  ArcadeFighterSnapshot,
  ArcadeGameMode,
  ArcadeLobbyStatusPayload,
  ArcadeMatchFinishedPayload,
  ArcadeMatchSnapshot,
  ArcadePartnerId,
  ArcadePartnerSnapshot,
  ArcadeProjectileSnapshot,
  ArcadeServerMessage,
  ArcadeSlashSnapshot,
  ArcadeStakeTier,
  ArcadeWeaponId,
  RacePlotActionType,
  RacePlotSnapshot,
  RacePlotStage,
  RaceRacerSnapshot,
} from '../src/types/arcade.ts';

interface QueuedClient {
  ws: WebSocket;
  uid: string;
  displayName: string;
  playerName: string;
  farmName: string;
  photoURL: string;
  level: number;
  speedStat: number;
  gold: number;
  stakeTier: ArcadeStakeTier;
  partnerId: ArcadePartnerId;
  inventory: Array<{ itemId: string; quantity: number }>;
  gameMode: ArcadeGameMode;
  joinedAt: number;
  matchTimer?: ReturnType<typeof setTimeout>;
}

interface InternalInputState {
  dx: number;
  dy: number;
  aimX: number;
  aimY: number;
  activeWeapon: ArcadeWeaponId;
  attackPressed: boolean;
}

interface InternalFighter extends ArcadeFighterSnapshot {
  speedStat: number;
  vx: number;
  vy: number;
  inventory: Array<{ itemId: string; quantity: number }>;
  input: InternalInputState;
}

interface InternalPartner extends ArcadePartnerSnapshot {
  strafeSign: number;
  attackCooldown: number;
  healTimer: number;
  vx: number;
  vy: number;
}

interface InternalProjectile extends ArcadeProjectileSnapshot {
  life: number;
  damage: number;
  slowSec: number;
  fromPartner: boolean;
}

interface ActiveRoom {
  matchId: string;
  stakeTier: ArcadeStakeTier;
  gameMode: ArcadeGameMode;
  status: 'COUNTDOWN' | 'FIGHTING' | 'FINISHED';
  countdownTimer: number;
  timeRemainingMs: number;
  elapsed: number;
  sockets: Map<string, WebSocket>;
  fighters: [InternalFighter, InternalFighter];
  partners: [InternalPartner, InternalPartner];
  projectiles: InternalProjectile[];
  slashes: ArcadeSlashSnapshot[];
  floatingTexts: ArcadeFloatingText[];
  racePlots?: RacePlotSnapshot[];
  racers?: [RaceRacerSnapshot, RaceRacerSnapshot];
  raceInputs?: [{ dx: number; dy: number }, { dx: number; dy: number }];
  raceBotTargetPlotId?: number | null;
  racePartnerTargets?: [number | null, number | null];
  racePartnerCooldowns?: [number, number];
  botNextActionTime?: number;
  partnerHelperTime?: number;
  intervalId: ReturnType<typeof setInterval>;
}

const WEAPON_BY_ID = new Map(ARCADE_WEAPONS.map((w) => [w.id, w]));
const TICK_MS = 50; // 20 Hz server simulation
const TICK_DT = TICK_MS / 1000;
const ROUND_DURATION_MS = 90_000;
const RACE_DURATION_MS = 90_000;

function createRacePlots(): RacePlotSnapshot[] {
  return PLANTING_RACE_PLOTS_DEF.map((p, idx) => ({
    id: p.id,
    team: p.team,
    tx: p.tx,
    ty: p.ty,
    stage: (idx % 4 === 0 ? 'TILLED' : 'EMPTY') as RacePlotStage,
    cropId: 'jagung_manis',
    growProgress: 0,
    watered: false,
    fertilized: false,
  }));
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function dirFromVec(dx: number, dy: number, fallback: 'DOWN' | 'UP' | 'LEFT' | 'RIGHT'): 'DOWN' | 'UP' | 'LEFT' | 'RIGHT' {
  if (Math.hypot(dx, dy) < 0.05) return fallback;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? 'RIGHT' : 'LEFT';
  }
  return dy >= 0 ? 'DOWN' : 'UP';
}

function angleFromFacing(facing: 'DOWN' | 'UP' | 'LEFT' | 'RIGHT'): number {
  switch (facing) {
    case 'RIGHT':
      return 0;
    case 'LEFT':
      return Math.PI;
    case 'UP':
      return -Math.PI / 2;
    case 'DOWN':
    default:
      return Math.PI / 2;
  }
}

function getPartnerProjectileKind(partnerId: ArcadePartnerId): ArcadeProjectileSnapshot['kind'] {
  switch (partnerId) {
    case 'robot_api':
      return 'FIRE';
    case 'robot_tanah':
      return 'STONE';
    case 'nidya':
      return 'LASER';
    case 'wahyu':
      return 'WATER';
    case 'teteh_tina':
      return 'CHILI';
    case 'vidia':
      return 'COIN';
    default:
      return 'KALABAS';
  }
}

export class ArcadeBattleHub {
  private clients = new Set<WebSocket>();
  private queue = new Map<string, QueuedClient>();
  private socketToUid = new Map<WebSocket, string>();
  private rooms = new Map<string, ActiveRoom>();
  private uidToRoomId = new Map<string, string>();

  public registerSocket(ws: WebSocket): void {
    this.clients.add(ws);
    this.sendLobbyStatusTo(ws);
  }

  public unregisterSocket(ws: WebSocket): void {
    this.clients.delete(ws);
    const uid = this.socketToUid.get(ws);
    this.socketToUid.delete(ws);

    if (uid) {
      const queued = this.queue.get(uid);
      if (queued && queued.ws === ws) {
        if (queued.matchTimer) clearTimeout(queued.matchTimer);
        this.queue.delete(uid);
      }
      const roomId = this.uidToRoomId.get(uid);
      if (roomId) {
        const room = this.rooms.get(roomId);
        if (room && room.sockets.get(uid) === ws && room.status !== 'FINISHED') {
          const winner = room.fighters.find((f) => f.uid !== uid) ?? room.fighters[0];
          const loser = room.fighters.find((f) => f.uid === uid) ?? room.fighters[1];
          this.finishRoom(room, winner.uid, loser.uid, 'DISCONNECT');
        }
      }
    }
    this.broadcastLobbyStatus();
  }

  public handleMessage(ws: WebSocket, rawText: string): void {
    let msg: ArcadeClientMessage;
    try {
      msg = JSON.parse(rawText) as ArcadeClientMessage;
    } catch {
      this.send(ws, { type: 'error', message: 'Format pesan Arcade tidak valid.' });
      return;
    }

    switch (msg.type) {
      case 'lobby:watch': {
        this.sendLobbyStatusTo(ws);
        break;
      }
      case 'lobby:leave': {
        const uid = this.socketToUid.get(ws);
        if (uid) {
          const queued = this.queue.get(uid);
          if (queued?.matchTimer) clearTimeout(queued.matchTimer);
          this.queue.delete(uid);
        }
        this.broadcastLobbyStatus();
        break;
      }
      case 'lobby:join': {
        this.handleLobbyJoin(ws, msg);
        break;
      }
      case 'arena:input': {
        const uid = this.socketToUid.get(ws);
        if (!uid) return;
        const room = this.rooms.get(msg.matchId);
        if (!room || room.status === 'FINISHED') return;
        const fighter = room.fighters.find((f) => f.uid === uid);
        if (!fighter) return;
        const len = Math.hypot(msg.dx, msg.dy);
        fighter.input.dx = len > 1 ? msg.dx / len : msg.dx;
        fighter.input.dy = len > 1 ? msg.dy / len : msg.dy;
        fighter.input.aimX = Number.isFinite(msg.aimX) ? msg.aimX : fighter.x;
        fighter.input.aimY = Number.isFinite(msg.aimY) ? msg.aimY : fighter.y;
        if (WEAPON_BY_ID.has(msg.activeWeapon)) {
          fighter.input.activeWeapon = msg.activeWeapon;
          fighter.activeWeapon = msg.activeWeapon;
        }
        if (msg.attackPressed) {
          fighter.input.attackPressed = true;
        }
        break;
      }
      case 'arena:item': {
        const uid = this.socketToUid.get(ws);
        if (!uid) return;
        const room = this.rooms.get(msg.matchId);
        if (!room || room.status !== 'FIGHTING') return;
        const fighterIdx = room.fighters.findIndex((f) => f.uid === uid);
        if (fighterIdx < 0) return;
        const fighter = room.fighters[fighterIdx];
        const partner = room.partners[fighterIdx];
        if (fighter.hp <= 0 || fighter.itemCooldown > 0) return;

        const invSlot = fighter.inventory.find(
          (s) => s.itemId === msg.itemId && s.quantity > 0
        );
        if (!invSlot) return;

        const def = ITEMS[msg.itemId];
        const healVal = Math.max(15, def?.restoreHealth ?? def?.restoreMood ?? 35);

        invSlot.quantity -= 1;
        if (invSlot.quantity <= 0) {
          fighter.inventory = fighter.inventory.filter((s) => s.itemId !== msg.itemId);
        }

        fighter.itemCooldown = 3.0;

        const oldF = fighter.hp;
        fighter.hp = Math.min(fighter.maxHp, fighter.hp + healVal);
        const actualFHeal = Math.round(fighter.hp - oldF);

        let actualPHeal = 0;
        if (partner.hp > 0) {
          const oldP = partner.hp;
          partner.hp = Math.min(partner.maxHp, partner.hp + healVal);
          actualPHeal = Math.round(partner.hp - oldP);
        }

        if (actualFHeal > 0) {
          room.floatingTexts.push({
            id: `ft_${randomUUID().slice(0, 8)}`,
            text: `+${actualFHeal} HP`,
            x: fighter.x,
            y: fighter.y - 1.2,
            color: '#4ADE80',
            life: 1.1,
            maxLife: 1.1,
          });
        }
        if (actualPHeal > 0) {
          room.floatingTexts.push({
            id: `ft_${randomUUID().slice(0, 8)}`,
            text: `+${actualPHeal} HP`,
            x: partner.x,
            y: partner.y - 1.2,
            color: '#4ADE80',
            life: 1.1,
            maxLife: 1.1,
          });
        }
        break;
      }
      case 'arena:forfeit': {
        const uid = this.socketToUid.get(ws);
        if (!uid) return;
        const room = this.rooms.get(msg.matchId);
        if (!room || room.status === 'FINISHED') return;
        const winner = room.fighters.find((f) => f.uid !== uid);
        const loser = room.fighters.find((f) => f.uid === uid);
        if (winner && loser) {
          this.finishRoom(room, winner.uid, loser.uid, 'FORFEIT');
        }
        break;
      }
      case 'race:action': {
        const uid = this.socketToUid.get(ws);
        if (!uid) return;
        const room = this.rooms.get(msg.matchId);
        if (!room || room.status !== 'FIGHTING' || !room.racePlots || !room.racers) return;
        const racerIdx = room.racers.findIndex((r) => r.uid === uid);
        if (racerIdx < 0) return;
        const racer = room.racers[racerIdx];
        const targetPlot = room.racePlots.find((p) => p.id === msg.plotId);
        if (!targetPlot || targetPlot.team !== racer.team) return;

        this.performRacePlotAction(room, racer, targetPlot, msg.actionKind);
        break;
      }
      case 'race:move': {
        const uid = this.socketToUid.get(ws);
        if (!uid) return;
        const room = this.rooms.get(msg.matchId);
        if (!room || !room.racers || !room.raceInputs) return;
        const racerIdx = room.racers.findIndex((r) => r.uid === uid);
        if (racerIdx < 0) return;
        const len = Math.hypot(msg.dx, msg.dy);
        if (len > 0.05) {
          const norm = len > 1 ? 1 / len : 1;
          room.raceInputs[racerIdx] = {
            dx: msg.dx * norm,
            dy: msg.dy * norm,
          };
        } else {
          room.raceInputs[racerIdx] = { dx: 0, dy: 0 };
          room.racers[racerIdx].isMoving = false;
        }
        break;
      }
    }
  }

  private handleLobbyJoin(
    ws: WebSocket,
    msg: Extract<ArcadeClientMessage, { type: 'lobby:join' }>
  ): void {
    const uid = String(msg.uid || '').trim();
    if (!uid || uid.length > 128) {
      this.send(ws, { type: 'error', message: 'Silakan login Google terlebih dahulu.' });
      return;
    }
    if (!ARCADE_STAKE_TIERS.includes(msg.stakeTier)) {
      this.send(ws, { type: 'error', message: 'Nominal taruhan tidak valid.' });
      return;
    }
    if (!Object.prototype.hasOwnProperty.call(ARCADE_PARTNERS, msg.partnerId)) {
      this.send(ws, { type: 'error', message: 'Pilihan partner tidak valid.' });
      return;
    }
    if (!Number.isFinite(msg.gold) || msg.gold < msg.stakeTier) {
      this.send(ws, {
        type: 'error',
        message: `Saldo EG Anda (${Math.max(0, Math.floor(msg.gold || 0)).toLocaleString('id-ID')} EG) belum cukup untuk taruhan ${msg.stakeTier.toLocaleString('id-ID')} EG.`,
      });
      return;
    }

    const existingRoomId = this.uidToRoomId.get(uid);
    if (existingRoomId && this.rooms.has(existingRoomId)) {
      this.send(ws, { type: 'error', message: 'Akun ini sedang berada dalam pertandingan aktif.' });
      return;
    }

    this.socketToUid.set(ws, uid);
    const gameMode: ArcadeGameMode = msg.gameMode === 'PLANTING_RACE' ? 'PLANTING_RACE' : 'BATTLE_2V2';
    const entrant: QueuedClient = {
      ws,
      uid,
      displayName: String(msg.displayName || msg.playerName || 'Petani').slice(0, 80),
      playerName: String(msg.playerName || 'Petani').slice(0, 32),
      farmName: String(msg.farmName || 'Kebun Ku').slice(0, 32),
      photoURL: String(msg.photoURL || '').slice(0, 500),
      level: clamp(Math.floor(msg.level || 1), 1, 9),
      speedStat: clamp(Math.floor(msg.speedStat || 100), 20, 400),
      gold: Math.max(0, Math.floor(msg.gold)),
      stakeTier: msg.stakeTier,
      partnerId: msg.partnerId,
      gameMode,
      inventory: Array.isArray(msg.inventory)
        ? msg.inventory.map((s) => ({
            itemId: String(s.itemId || ''),
            quantity: Math.max(0, Math.floor(s.quantity || 0)),
          }))
        : [],
      joinedAt: Date.now(),
    };

    // Look for an opponent in queue with the exact same agreed stake tier & game mode
    let matchedOpponent: QueuedClient | null = null;
    for (const candidate of this.queue.values()) {
      if (
        candidate.uid !== uid &&
        candidate.stakeTier === entrant.stakeTier &&
        candidate.gameMode === entrant.gameMode
      ) {
        matchedOpponent = candidate;
        break;
      }
    }

    if (matchedOpponent) {
      if (matchedOpponent.matchTimer) clearTimeout(matchedOpponent.matchTimer);
      this.queue.delete(matchedOpponent.uid);
      this.queue.delete(entrant.uid);
      this.startRoom(matchedOpponent, entrant);
      this.broadcastLobbyStatus();
      return;
    }

    // Auto-match against a competitive village rival after 3.8s if no human opponent joins
    entrant.matchTimer = setTimeout(() => {
      const q = this.queue.get(entrant.uid);
      if (q && q === entrant) {
        this.queue.delete(entrant.uid);
        const botRival = this.createBotRival(entrant.stakeTier, entrant.gameMode);
        this.startRoom(entrant, botRival);
        this.broadcastLobbyStatus();
      }
    }, 3800);

    this.queue.set(uid, entrant);
    this.broadcastLobbyStatus();
  }

  private createBotRival(stakeTier: ArcadeStakeTier, gameMode: ArcadeGameMode): QueuedClient {
    const isRace = gameMode === 'PLANTING_RACE';
    const rivals: Array<{ name: string; partner: ArcadePartnerId }> = [
      { name: 'Pak Seno (Peternak Desa)', partner: 'seno' },
      { name: 'Vidia (Ahli Panen Desa)', partner: 'vidia' },
      { name: 'Wahyu (Penjaga Tambak)', partner: 'wahyu' },
      { name: 'Teteh Tina (Petani Cabai)', partner: 'teteh_tina' },
      { name: 'Robot Mandor (Otomatis TMD)', partner: 'robot_tanah' },
    ];
    const pick = rivals[Math.floor(Math.random() * rivals.length)];
    return {
      ws: null as unknown as WebSocket,
      uid: `bot_${randomUUID().slice(0, 8)}`,
      displayName: pick.name,
      playerName: pick.name.split(' ')[0],
      farmName: isRace ? 'Kebun Percontohan TMD' : 'Arena Petarung Desa',
      photoURL: '',
      level: 3,
      speedStat: 110,
      gold: stakeTier * 5,
      stakeTier,
      partnerId: pick.partner,
      inventory: [{ itemId: 'roti_tawar', quantity: 2 }],
      gameMode,
      joinedAt: Date.now(),
    };
  }

  private startRoom(p1: QueuedClient, p2: QueuedClient): void {
    const matchId = `arc_${randomUUID().replace(/-/g, '').slice(0, 20)}`;
    const stakeTier = p1.stakeTier;
    const gameMode: ArcadeGameMode = p1.gameMode || 'BATTLE_2V2';

    const createFighter = (q: QueuedClient, team: 1 | 2): InternalFighter => {
      const maxHp = 120 + (q.level - 1) * 15;
      return {
        uid: q.uid,
        team,
        displayName: q.displayName,
        playerName: q.playerName,
        farmName: q.farmName,
        level: q.level,
        speedStat: q.speedStat,
        x: team === 1 ? 8.5 : 33.5,
        y: 21.0,
        vx: 0,
        vy: 0,
        facingDir: team === 1 ? 'RIGHT' : 'LEFT',
        isMoving: false,
        walkCycle: 0,
        hp: maxHp,
        maxHp,
        activeWeapon: 'buah_kalabas',
        attackKind: null,
        attackAnim: 0,
        hitFlash: 0,
        slowTimer: 0,
        itemCooldown: 0,
        inventory: q.inventory.map((s) => ({ ...s })),
        cooldowns: {
          buah_kalabas: 0,
          tool_hoe: 0,
          tool_watering_can: 0,
          tool_axe: 0,
          tool_scythe: 0,
        },
        damageDealt: 0,
        input: {
          dx: 0,
          dy: 0,
          aimX: team === 1 ? 33.5 : 8.5,
          aimY: 21.0,
          activeWeapon: 'buah_kalabas',
          attackPressed: false,
        },
      };
    };

    const createPartner = (q: QueuedClient, team: 1 | 2): InternalPartner => {
      const spec = ARCADE_PARTNERS[q.partnerId];
      const isRace = gameMode === 'PLANTING_RACE';
      return {
        ownerUid: q.uid,
        team,
        partnerId: q.partnerId,
        name: spec.name,
        x: isRace ? (team === 1 ? 11.5 : 39.5) : team === 1 ? 6.6 : 35.4,
        y: isRace ? 24.5 : team === 1 ? 18.0 : 24.0,
        vx: 0,
        vy: 0,
        facingDir: team === 1 ? 'RIGHT' : 'LEFT',
        isMoving: false,
        walkCycle: 0,
        hp: spec.maxHp,
        maxHp: spec.maxHp,
        koRespawnTimer: 0,
        attackAnim: 0,
        hitFlash: 0,
        damageDealt: 0,
        strafeSign: team === 1 ? 1 : -1,
        attackCooldown: 0.5,
        healTimer: 4.0,
      };
    };

    const sockets = new Map<string, WebSocket>();
    if (p1.ws) sockets.set(p1.uid, p1.ws);
    if (p2.ws) sockets.set(p2.uid, p2.ws);

    const room: ActiveRoom = {
      matchId,
      stakeTier,
      gameMode,
      status: 'COUNTDOWN',
      countdownTimer: 3.0,
      timeRemainingMs: gameMode === 'PLANTING_RACE' ? RACE_DURATION_MS : ROUND_DURATION_MS,
      elapsed: 0,
      sockets,
      fighters: [createFighter(p1, 1), createFighter(p2, 2)],
      partners: [createPartner(p1, 1), createPartner(p2, 2)],
      projectiles: [],
      slashes: [],
      floatingTexts: [],
      racePlots: gameMode === 'PLANTING_RACE' ? createRacePlots() : undefined,
      racers:
        gameMode === 'PLANTING_RACE'
          ? [
              {
                uid: p1.uid,
                team: 1,
                displayName: p1.displayName,
                playerName: p1.playerName,
                farmName: p1.farmName,
                x: 13.5,
                y: 26.5,
                facingDir: 'RIGHT',
                isMoving: false,
                walkCycle: 0,
                score: 0,
                harvestCount: 0,
                currentAction: null,
                actionTimer: 0,
              },
              {
                uid: p2.uid,
                team: 2,
                displayName: p2.displayName,
                playerName: p2.playerName,
                farmName: p2.farmName,
                x: 37.5,
                y: 26.5,
                facingDir: 'LEFT',
                isMoving: false,
                walkCycle: 0,
                score: 0,
                harvestCount: 0,
                currentAction: null,
                actionTimer: 0,
              },
            ]
          : undefined,
      raceInputs:
        gameMode === 'PLANTING_RACE'
          ? [
              { dx: 0, dy: 0 },
              { dx: 0, dy: 0 },
            ]
          : undefined,
      raceBotTargetPlotId: null,
      racePartnerTargets: [null, null],
      racePartnerCooldowns: [1.0, 1.0],
      intervalId: setInterval(() => this.tickRoom(room), TICK_MS),
    };

    this.rooms.set(matchId, room);
    this.uidToRoomId.set(p1.uid, matchId);
    this.uidToRoomId.set(p2.uid, matchId);

    const snapshot = this.serializeRoom(room);
    this.sendToRoom(room, {
      type: 'match:found',
      payload: { matchId, stakeTier, gameMode, snapshot },
    });
  }

  private performRacePlotAction(
    room: ActiveRoom,
    racer: RaceRacerSnapshot,
    plot: RacePlotSnapshot,
    actionKind?: RacePlotActionType
  ): void {
    const plotHalf = PLANTING_RACE_PLOT_SIZE * 0.5;
    const dxToPlot = plot.tx + plotHalf - racer.x;
    const dyToPlot = plot.ty + plotHalf - racer.y;
    racer.facingDir = dirFromVec(dxToPlot, dyToPlot, racer.facingDir);

    let effectiveAction = actionKind;
    if (!effectiveAction) {
      if (plot.stage === 'READY') effectiveAction = 'HARVEST';
      else if (plot.stage === 'EMPTY') effectiveAction = 'TILL';
      else if (plot.stage === 'TILLED') effectiveAction = 'PLANT';
      else if (plot.stage === 'PLANTED' && !plot.watered) effectiveAction = 'WATER';
      else if (plot.stage === 'GROWING' && !plot.fertilized) effectiveAction = 'FERTILIZE';
      else if (plot.stage === 'GROWING') effectiveAction = 'WATER';
      else effectiveAction = 'TILL';
    }

    if (effectiveAction === 'TILL' && plot.stage === 'EMPTY') {
      plot.stage = 'TILLED';
      racer.score += 10;
      racer.currentAction = 'TILL';
      racer.actionTimer = 0.32;
      room.floatingTexts.push({
        id: `ft_${randomUUID().slice(0, 8)}`,
        text: '+10 Cangkul',
        x: plot.tx + plotHalf,
        y: plot.ty - 0.5,
        color: '#FBBF24',
        life: 0.9,
        maxLife: 0.9,
      });
    } else if (effectiveAction === 'PLANT' && plot.stage === 'TILLED') {
      plot.stage = 'PLANTED';
      plot.cropId = 'jagung_manis';
      plot.growProgress = 0.12;
      racer.score += 15;
      racer.currentAction = 'PLANT';
      racer.actionTimer = 0.32;
      room.floatingTexts.push({
        id: `ft_${randomUUID().slice(0, 8)}`,
        text: '+15 Tanam',
        x: plot.tx + plotHalf,
        y: plot.ty - 0.5,
        color: '#A3E635',
        life: 0.9,
        maxLife: 0.9,
      });
    } else if (
      effectiveAction === 'WATER' &&
      (plot.stage === 'PLANTED' || plot.stage === 'GROWING' || plot.stage === 'TILLED')
    ) {
      plot.watered = true;
      if (plot.stage === 'PLANTED') {
        plot.stage = 'GROWING';
        plot.growProgress = Math.max(0.28, plot.growProgress);
      }
      racer.score += 20;
      racer.currentAction = 'WATER';
      racer.actionTimer = 0.32;
      room.floatingTexts.push({
        id: `ft_${randomUUID().slice(0, 8)}`,
        text: '+20 Siram Air',
        x: plot.tx + plotHalf,
        y: plot.ty - 0.5,
        color: '#38BDF8',
        life: 0.9,
        maxLife: 0.9,
      });
    } else if (
      effectiveAction === 'FERTILIZE' &&
      (plot.stage === 'GROWING' || plot.stage === 'PLANTED')
    ) {
      plot.fertilized = true;
      plot.growProgress = Math.min(1.0, plot.growProgress + 0.55);
      if (plot.growProgress >= 1.0) {
        plot.stage = 'READY';
      }
      racer.score += 25;
      racer.currentAction = 'FERTILIZE';
      racer.actionTimer = 0.32;
      room.floatingTexts.push({
        id: `ft_${randomUUID().slice(0, 8)}`,
        text: '+25 Pupuk Kilat',
        x: plot.tx + plotHalf,
        y: plot.ty - 0.5,
        color: '#F59E0B',
        life: 0.9,
        maxLife: 0.9,
      });
    } else if (effectiveAction === 'HARVEST' && plot.stage === 'READY') {
      plot.stage = 'EMPTY';
      plot.cropId = 'jagung_manis';
      plot.growProgress = 0;
      plot.watered = false;
      plot.fertilized = false;
      racer.score += 50;
      racer.harvestCount += 1;
      racer.currentAction = 'HARVEST';
      racer.actionTimer = 0.38;
      room.floatingTexts.push({
        id: `ft_${randomUUID().slice(0, 8)}`,
        text: '+50 Panen!',
        x: plot.tx + plotHalf,
        y: plot.ty - 0.7,
        color: '#22C55E',
        life: 1.1,
        maxLife: 1.1,
      });
    }
  }

  private tickPlantingRace(room: ActiveRoom): void {
    if (room.status === 'FINISHED') return;
    room.elapsed += TICK_DT;
    room.timeRemainingMs = Math.max(0, room.timeRemainingMs - TICK_MS);

    // 1. Decay floating texts
    room.floatingTexts = room.floatingTexts
      .map((ft) => ({ ...ft, life: ft.life - TICK_DT, y: ft.y - TICK_DT * 0.8 }))
      .filter((ft) => ft.life > 0);

    if (!room.racers || !room.racePlots) return;

    const plotHalf = PLANTING_RACE_PLOT_SIZE * 0.5;

    // 2. Smooth 20Hz Racer Movement + Action Animation Decay
    const raceSpeed = 8.8;
    for (let i = 0; i < room.racers.length; i++) {
      const racer = room.racers[i];
      if (racer.actionTimer > 0) {
        racer.actionTimer = Math.max(0, racer.actionTimer - TICK_DT);
        if (racer.actionTimer === 0) {
          racer.currentAction = null;
        }
      }
      if (room.sockets.has(racer.uid) && room.raceInputs) {
        const inp = room.raceInputs[i];
        const mag = Math.hypot(inp.dx, inp.dy);
        if (mag > 0.05) {
          const step = raceSpeed * TICK_DT;
          const vx = (inp.dx / Math.max(1, mag)) * step;
          const vy = (inp.dy / Math.max(1, mag)) * step;
          racer.x = clamp(racer.x + vx, PLANTING_RACE_BOUNDS.minX, PLANTING_RACE_BOUNDS.maxX);
          racer.y = clamp(racer.y + vy, PLANTING_RACE_BOUNDS.minY, PLANTING_RACE_BOUNDS.maxY);
          racer.isMoving = true;
          racer.walkCycle += TICK_DT * 8.5;
          racer.facingDir = dirFromVec(inp.dx, inp.dy, racer.facingDir);
        } else {
          racer.isMoving = false;
        }
      }
    }

    // 3. Crop growth simulation on plots
    for (const plot of room.racePlots) {
      if (plot.stage === 'GROWING') {
        const growRate = plot.fertilized ? 0.38 : 0.2;
        plot.growProgress = Math.min(1.0, plot.growProgress + TICK_DT * growRate);
        if (plot.growProgress >= 1.0) {
          plot.stage = 'READY';
          room.floatingTexts.push({
            id: `ft_${randomUUID().slice(0, 8)}`,
            text: 'Siap Panen!',
            x: plot.tx + plotHalf,
            y: plot.ty - 0.6,
            color: '#FACC15',
            life: 1.0,
            maxLife: 1.0,
          });
        }
      }
    }

    // 4. Partner Autonomous Assist (smooth walking toward nearest needing-help plot, zero teleport)
    if (!room.racePartnerCooldowns) room.racePartnerCooldowns = [1.0, 1.0];
    if (!room.racePartnerTargets) room.racePartnerTargets = [null, null];

    for (let tIdx = 0; tIdx < 2; tIdx++) {
      const teamId = (tIdx + 1) as 1 | 2;
      const racer = room.racers[tIdx];
      const partner = room.partners[tIdx];

      if (partner.attackAnim > 0) {
        partner.attackAnim = Math.max(0, partner.attackAnim - TICK_DT);
      }

      room.racePartnerCooldowns[tIdx] = Math.max(0, room.racePartnerCooldowns[tIdx] - TICK_DT);
      const teamPlots = room.racePlots.filter((p) => p.team === teamId);

      const isActionableForPartner = (p: RacePlotSnapshot) =>
        (p.stage === 'PLANTED' && !p.watered) ||
        (p.stage === 'GROWING' && !p.fertilized) ||
        p.stage === 'EMPTY';

      let target =
        room.racePartnerTargets[tIdx] !== null
          ? teamPlots.find(
              (p) => p.id === room.racePartnerTargets![tIdx] && isActionableForPartner(p)
            )
          : undefined;

      if (!target) {
        let bestScore = Infinity;
        for (const p of teamPlots) {
          if (!isActionableForPartner(p)) continue;
          const d = Math.hypot(p.tx + plotHalf - partner.x, p.ty + plotHalf - partner.y);
          const priorityBias =
            p.stage === 'PLANTED' && !p.watered
              ? -4.0
              : p.stage === 'GROWING' && !p.fertilized
              ? -2.0
              : 0;
          if (d + priorityBias < bestScore) {
            bestScore = d + priorityBias;
            target = p;
          }
        }
        room.racePartnerTargets[tIdx] = target ? target.id : null;
      }

      if (target) {
        const destX = target.tx + plotHalf;
        const destY = target.ty + PLANTING_RACE_PLOT_SIZE + 0.15;
        const dx = destX - partner.x;
        const dy = destY - partner.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 0.45) {
          const pStep = 5.8 * TICK_DT;
          const moveRatio = Math.min(1, pStep / dist);
          partner.x = clamp(
            partner.x + dx * moveRatio,
            PLANTING_RACE_BOUNDS.minX,
            PLANTING_RACE_BOUNDS.maxX
          );
          partner.y = clamp(
            partner.y + dy * moveRatio,
            PLANTING_RACE_BOUNDS.minY,
            PLANTING_RACE_BOUNDS.maxY
          );
          partner.isMoving = true;
          partner.walkCycle += TICK_DT * 7.2;
          partner.facingDir = dirFromVec(dx, dy, partner.facingDir);
        } else {
          partner.isMoving = false;
          partner.facingDir = 'UP';
          if (room.racePartnerCooldowns[tIdx] <= 0) {
            room.racePartnerCooldowns[tIdx] = 2.4;
            partner.attackAnim = 0.35;
            if (target.stage === 'PLANTED' && !target.watered) {
              target.watered = true;
              target.stage = 'GROWING';
              target.growProgress = Math.max(0.28, target.growProgress);
              racer.score += 15;
              room.floatingTexts.push({
                id: `ft_${randomUUID().slice(0, 8)}`,
                text: '+15 Partner Siram',
                x: target.tx + plotHalf,
                y: target.ty - 0.6,
                color: '#38BDF8',
                life: 1.0,
                maxLife: 1.0,
              });
            } else if (target.stage === 'GROWING' && !target.fertilized) {
              target.fertilized = true;
              target.growProgress = Math.min(1.0, target.growProgress + 0.45);
              if (target.growProgress >= 1.0) target.stage = 'READY';
              racer.score += 15;
              room.floatingTexts.push({
                id: `ft_${randomUUID().slice(0, 8)}`,
                text: '+15 Partner Pupuk',
                x: target.tx + plotHalf,
                y: target.ty - 0.6,
                color: '#F59E0B',
                life: 1.0,
                maxLife: 1.0,
              });
            } else if (target.stage === 'EMPTY') {
              target.stage = 'TILLED';
              racer.score += 10;
              room.floatingTexts.push({
                id: `ft_${randomUUID().slice(0, 8)}`,
                text: '+10 Partner Cangkul',
                x: target.tx + plotHalf,
                y: target.ty - 0.6,
                color: '#A3E635',
                life: 1.0,
                maxLife: 1.0,
              });
            }
            room.racePartnerTargets[tIdx] = null;
          }
        }
      } else {
        partner.isMoving = false;
      }
    }

    // 5. Bot Rival AI (smooth walking toward nearest priority plot on Team 2)
    const isRacer2Bot = !room.sockets.has(room.racers[1].uid);
    if (isRacer2Bot) {
      const botRacer = room.racers[1];
      const botPlots = room.racePlots.filter((p) => p.team === 2);
      room.botNextActionTime = Math.max(0, (room.botNextActionTime || 0) - TICK_DT);

      const isBotWorkable = (p: RacePlotSnapshot) =>
        p.stage === 'READY' ||
        (p.stage === 'PLANTED' && !p.watered) ||
        p.stage === 'TILLED' ||
        p.stage === 'EMPTY' ||
        (p.stage === 'GROWING' && !p.fertilized);

      let chosen =
        room.raceBotTargetPlotId !== null && room.raceBotTargetPlotId !== undefined
          ? botPlots.find((p) => p.id === room.raceBotTargetPlotId && isBotWorkable(p))
          : undefined;

      if (!chosen) {
        let bestScore = Infinity;
        for (const p of botPlots) {
          if (!isBotWorkable(p)) continue;
          const d = Math.hypot(p.tx + plotHalf - botRacer.x, p.ty + plotHalf - botRacer.y);
          const priorityBias =
            p.stage === 'READY'
              ? -8.0
              : p.stage === 'PLANTED' && !p.watered
              ? -5.0
              : p.stage === 'TILLED'
              ? -3.0
              : p.stage === 'EMPTY'
              ? -1.0
              : 1.0;
          if (d + priorityBias < bestScore) {
            bestScore = d + priorityBias;
            chosen = p;
          }
        }
        room.raceBotTargetPlotId = chosen ? chosen.id : null;
      }

      if (chosen) {
        const destX = chosen.tx + plotHalf;
        const destY = chosen.ty + PLANTING_RACE_PLOT_SIZE + 0.15;
        const dx = destX - botRacer.x;
        const dy = destY - botRacer.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 0.48) {
          const step = 7.4 * TICK_DT;
          const ratio = Math.min(1, step / dist);
          botRacer.x = clamp(
            botRacer.x + dx * ratio,
            PLANTING_RACE_BOUNDS.minX,
            PLANTING_RACE_BOUNDS.maxX
          );
          botRacer.y = clamp(
            botRacer.y + dy * ratio,
            PLANTING_RACE_BOUNDS.minY,
            PLANTING_RACE_BOUNDS.maxY
          );
          botRacer.isMoving = true;
          botRacer.walkCycle += TICK_DT * 8.0;
          botRacer.facingDir = dirFromVec(dx, dy, botRacer.facingDir);
        } else {
          botRacer.isMoving = false;
          if (room.botNextActionTime <= 0) {
            room.botNextActionTime = 0.42 + Math.random() * 0.22;
            this.performRacePlotAction(room, botRacer, chosen);
            room.raceBotTargetPlotId = null;
          }
        }
      } else {
        botRacer.isMoving = false;
      }
    }

    // 6. Check Match Completion (Time Out)
    if (room.timeRemainingMs <= 0) {
      const r1 = room.racers[0];
      const r2 = room.racers[1];
      const winner = r1.score >= r2.score ? r1 : r2;
      const loser = winner.uid === r1.uid ? r2 : r1;
      this.finishRoom(room, winner.uid, loser.uid, 'TIMEOUT');
      return;
    }

    this.sendToRoom(room, {
      type: 'match:snapshot',
      payload: this.serializeRoom(room),
    });
  }

  private tickRoom(room: ActiveRoom): void {
    if (room.status === 'FINISHED') return;
    room.elapsed += TICK_DT;

    if (room.status === 'COUNTDOWN') {
      room.countdownTimer -= TICK_DT;
      if (room.countdownTimer <= 0) {
        room.countdownTimer = 0;
        room.status = 'FIGHTING';
      }
      this.sendToRoom(room, {
        type: 'match:snapshot',
        payload: this.serializeRoom(room),
      });
      return;
    }

    if (room.gameMode === 'PLANTING_RACE') {
      this.tickPlantingRace(room);
      return;
    }

    room.timeRemainingMs = Math.max(0, room.timeRemainingMs - TICK_MS);

    room.floatingTexts = room.floatingTexts
      .map((ft) => ({ ...ft, life: ft.life - TICK_DT, y: ft.y - TICK_DT * 0.8 }))
      .filter((ft) => ft.life > 0);

    // 1. Update Fighters
    for (const fighter of room.fighters) {
      fighter.hitFlash = Math.max(0, fighter.hitFlash - TICK_DT * 4.5);
      fighter.slowTimer = Math.max(0, fighter.slowTimer - TICK_DT);
      if (fighter.itemCooldown > 0) {
        fighter.itemCooldown = Math.max(0, fighter.itemCooldown - TICK_DT);
      }
      if (fighter.attackAnim > 0) {
        fighter.attackAnim = Math.max(0, fighter.attackAnim - TICK_DT * 3.8);
        if (fighter.attackAnim === 0) fighter.attackKind = null;
      }
      for (const wId of Object.keys(fighter.cooldowns) as ArcadeWeaponId[]) {
        fighter.cooldowns[wId] = Math.max(0, fighter.cooldowns[wId] - TICK_DT);
      }

      const speedTiles =
        (6.4 + Math.min(2.6, (fighter.level - 1) * 0.28) + Math.max(0, (fighter.speedStat - 100) * 0.008)) *
        (fighter.slowTimer > 0 ? 0.58 : 1);

      const moveDx = fighter.input.dx;
      const moveDy = fighter.input.dy;
      const moving = Math.hypot(moveDx, moveDy) > 0.05;
      fighter.isMoving = moving;
      if (moving) {
        fighter.vx = moveDx * speedTiles;
        fighter.vy = moveDy * speedTiles;
        fighter.x = clamp(
          fighter.x + fighter.vx * TICK_DT,
          ARCADE_ARENA_BOUNDS.ringMinX + 0.55,
          ARCADE_ARENA_BOUNDS.ringMaxX - 0.55
        );
        fighter.y = clamp(
          fighter.y + fighter.vy * TICK_DT,
          ARCADE_ARENA_BOUNDS.ringMinY + 0.65,
          ARCADE_ARENA_BOUNDS.ringMaxY - 0.65
        );
        fighter.walkCycle += TICK_DT * speedTiles * 1.45;
        fighter.facingDir = dirFromVec(moveDx, moveDy, fighter.facingDir);
      } else {
        fighter.vx = 0;
        fighter.vy = 0;
      }

      if (fighter.input.attackPressed) {
        fighter.input.attackPressed = false;
        this.performFighterAttack(room, fighter);
      }
    }

    // 2. Update Autonomous Partners
    for (let i = 0; i < room.partners.length; i++) {
      const partner = room.partners[i];
      const owner = room.fighters[i];
      const enemyFighter = room.fighters[i === 0 ? 1 : 0];
      const enemyPartner = room.partners[i === 0 ? 1 : 0];
      this.stepPartnerAI(room, partner, owner, enemyFighter, enemyPartner);
    }

    // 3. Update Projectiles & Collisions
    const nextProjectiles: InternalProjectile[] = [];
    for (const proj of room.projectiles) {
      proj.x += proj.vx * TICK_DT;
      proj.y += proj.vy * TICK_DT;
      proj.life -= TICK_DT;

      if (
        proj.life <= 0 ||
        proj.x < ARCADE_ARENA_BOUNDS.ringMinX ||
        proj.x > ARCADE_ARENA_BOUNDS.ringMaxX ||
        proj.y < ARCADE_ARENA_BOUNDS.ringMinY ||
        proj.y > ARCADE_ARENA_BOUNDS.ringMaxY
      ) {
        continue;
      }

      const enemyIdx = proj.team === 1 ? 1 : 0;
      const targetFighter = room.fighters[enemyIdx];
      const targetPartner = room.partners[enemyIdx];
      const attackerFighter = room.fighters[proj.team === 1 ? 0 : 1];
      const attackerPartner = room.partners[proj.team === 1 ? 0 : 1];

      let hit = false;
      if (Math.hypot(proj.x - targetFighter.x, proj.y - (targetFighter.y - 0.3)) <= proj.radius + 0.52) {
        targetFighter.hp = Math.max(0, targetFighter.hp - proj.damage);
        targetFighter.hitFlash = 1.0;
        if (proj.slowSec > 0) {
          targetFighter.slowTimer = Math.max(targetFighter.slowTimer, proj.slowSec);
        }
        if (proj.fromPartner) {
          attackerPartner.damageDealt += proj.damage;
        } else {
          attackerFighter.damageDealt += proj.damage;
        }
        room.floatingTexts.push({
          id: `ft_${randomUUID().slice(0, 8)}`,
          text: `-${proj.damage}`,
          x: targetFighter.x,
          y: targetFighter.y - 1.2,
          color: '#EF4444',
          life: 1.0,
          maxLife: 1.0,
        });
        hit = true;
      } else if (
        targetPartner.hp > 0 &&
        Math.hypot(proj.x - targetPartner.x, proj.y - (targetPartner.y - 0.35)) <=
          proj.radius + (targetPartner.partnerId.startsWith('robot') ? 0.85 : 0.5)
      ) {
        targetPartner.hp = Math.max(0, targetPartner.hp - proj.damage);
        targetPartner.hitFlash = 1.0;
        if (targetPartner.hp <= 0) {
          targetPartner.koRespawnTimer = 10.0;
        }
        if (proj.fromPartner) {
          attackerPartner.damageDealt += proj.damage;
        } else {
          attackerFighter.damageDealt += proj.damage;
        }
        room.floatingTexts.push({
          id: `ft_${randomUUID().slice(0, 8)}`,
          text: `-${proj.damage}`,
          x: targetPartner.x,
          y: targetPartner.y - 1.2,
          color: '#EF4444',
          life: 1.0,
          maxLife: 1.0,
        });
        hit = true;
      }

      if (!hit) {
        nextProjectiles.push(proj);
      }
    }
    room.projectiles = nextProjectiles;

    // 4. Decay Slash Arcs
    room.slashes = room.slashes
      .map((s) => ({ ...s, life: s.life - TICK_DT }))
      .filter((s) => s.life > 0);

    // 5. Check End Conditions
    const f1 = room.fighters[0];
    const f2 = room.fighters[1];
    if (f1.hp <= 0 || f2.hp <= 0) {
      const winner = f1.hp > f2.hp ? f1 : f2;
      const loser = winner.uid === f1.uid ? f2 : f1;
      this.finishRoom(room, winner.uid, loser.uid, 'KO');
      return;
    }

    if (room.timeRemainingMs <= 0) {
      const pct1 = f1.hp / Math.max(1, f1.maxHp);
      const pct2 = f2.hp / Math.max(1, f2.maxHp);
      const winner =
        pct1 > pct2 || (pct1 === pct2 && f1.damageDealt >= f2.damageDealt) ? f1 : f2;
      const loser = winner.uid === f1.uid ? f2 : f1;
      this.finishRoom(room, winner.uid, loser.uid, 'TIMEOUT');
      return;
    }

    this.sendToRoom(room, {
      type: 'match:snapshot',
      payload: this.serializeRoom(room),
    });
  }

  private performFighterAttack(room: ActiveRoom, fighter: InternalFighter): void {
    const weapon = WEAPON_BY_ID.get(fighter.activeWeapon) ?? ARCADE_WEAPONS[0];
    if (fighter.cooldowns[weapon.id] > 0) return;

    fighter.cooldowns[weapon.id] = weapon.cooldown;
    fighter.attackKind = weapon.id;
    fighter.attackAnim = 1.0;

    const aimDx = fighter.input.aimX - fighter.x;
    const aimDy = fighter.input.aimY - fighter.y;
    const angle =
      Math.hypot(aimDx, aimDy) > 0.12
        ? Math.atan2(aimDy, aimDx)
        : angleFromFacing(fighter.facingDir);
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    fighter.facingDir = dirFromVec(dirX, dirY, fighter.facingDir);

    const levelScale = 1 + (fighter.level - 1) * 0.04;
    const finalDamage = Math.round(weapon.damage * levelScale);

    if (weapon.kind === 'RANGED' || weapon.kind === 'WATER_JET') {
      const speed = weapon.projectileSpeed ?? 14;
      const life = weapon.range / speed;
      room.projectiles.push({
        id: `p_${randomUUID().slice(0, 8)}`,
        ownerUid: fighter.uid,
        team: fighter.team,
        kind: weapon.kind === 'WATER_JET' ? 'WATER' : 'KALABAS',
        x: fighter.x + dirX * 0.65,
        y: fighter.y - 0.3 + dirY * 0.65,
        vx: dirX * speed,
        vy: dirY * speed,
        color: weapon.color,
        radius: weapon.kind === 'WATER_JET' ? 0.68 : 0.58,
        life,
        damage: finalDamage,
        slowSec: weapon.kind === 'WATER_JET' ? 1.3 : 0,
        fromPartner: false,
      });
      return;
    }

    // Melee / Dash Melee (Cangkul, Kapak, Sabit)
    if (weapon.kind === 'DASH_MELEE') {
      fighter.x = clamp(
        fighter.x + dirX * 2.0,
        ARCADE_ARENA_BOUNDS.ringMinX + 0.55,
        ARCADE_ARENA_BOUNDS.ringMaxX - 0.55
      );
      fighter.y = clamp(
        fighter.y + dirY * 2.0,
        ARCADE_ARENA_BOUNDS.ringMinY + 0.65,
        ARCADE_ARENA_BOUNDS.ringMaxY - 0.65
      );
    }

    room.slashes.push({
      id: `s_${randomUUID().slice(0, 8)}`,
      x: fighter.x + dirX * 0.85,
      y: fighter.y - 0.25 + dirY * 0.85,
      angle,
      radius: weapon.range,
      color: weapon.color,
      life: 0.24,
      maxLife: 0.24,
    });

    const enemyIdx = fighter.team === 1 ? 1 : 0;
    const targetFighter = room.fighters[enemyIdx];
    const targetPartner = room.partners[enemyIdx];
    const minDot = weapon.id === 'tool_axe' ? 0.0 : -0.35;

    const tryMeleeHit = (tx: number, ty: number, hitPad: number): boolean => {
      const rx = tx - fighter.x;
      const ry = ty - fighter.y;
      const d = Math.hypot(rx, ry);
      if (d > weapon.range + hitPad) return false;
      if (d < 0.7) return true;
      const dot = (rx / d) * dirX + (ry / d) * dirY;
      return dot >= minDot;
    };

    if (tryMeleeHit(targetFighter.x, targetFighter.y, 0.45)) {
      targetFighter.hp = Math.max(0, targetFighter.hp - finalDamage);
      targetFighter.hitFlash = 1.0;
      fighter.damageDealt += finalDamage;
    }
    if (targetPartner.hp > 0 && tryMeleeHit(targetPartner.x, targetPartner.y, 0.7)) {
      targetPartner.hp = Math.max(0, targetPartner.hp - finalDamage);
      targetPartner.hitFlash = 1.0;
      if (targetPartner.hp <= 0) {
        targetPartner.koRespawnTimer = 10.0;
      }
      fighter.damageDealt += finalDamage;
    }
  }

  private stepPartnerAI(
    room: ActiveRoom,
    partner: InternalPartner,
    owner: InternalFighter,
    enemyFighter: InternalFighter,
    enemyPartner: InternalPartner
  ): void {
    partner.hitFlash = Math.max(0, partner.hitFlash - TICK_DT * 4.5);
    partner.attackAnim = Math.max(0, partner.attackAnim - TICK_DT * 3.2);
    partner.attackCooldown = Math.max(0, partner.attackCooldown - TICK_DT);

    if (partner.hp <= 0) {
      partner.isMoving = false;
      partner.koRespawnTimer = Math.max(0, partner.koRespawnTimer - TICK_DT);
      if (partner.koRespawnTimer <= 0) {
        partner.hp = Math.round(partner.maxHp * 0.55);
        partner.x = clamp(
          owner.x + (partner.team === 1 ? -1.4 : 1.4),
          ARCADE_ARENA_BOUNDS.ringMinX + 0.6,
          ARCADE_ARENA_BOUNDS.ringMaxX - 0.6
        );
        partner.y = clamp(
          owner.y + 1.0,
          ARCADE_ARENA_BOUNDS.ringMinY + 0.7,
          ARCADE_ARENA_BOUNDS.ringMaxY - 0.7
        );
      }
      return;
    }

    const spec = ARCADE_PARTNERS[partner.partnerId];

    // Teteh Tina support heal aura
    if (spec.role === 'SUPPORT') {
      partner.healTimer -= TICK_DT;
      if (partner.healTimer <= 0) {
        partner.healTimer = 4.5;
        if (owner.hp > 0 && owner.hp < owner.maxHp) {
          owner.hp = Math.min(owner.maxHp, owner.hp + 6);
        }
      }
    }

    // Choose nearest enemy target (slight bias toward opposing Fighter)
    const distFighter = Math.hypot(enemyFighter.x - partner.x, enemyFighter.y - partner.y);
    const distPartner =
      enemyPartner.hp > 0
        ? Math.hypot(enemyPartner.x - partner.x, enemyPartner.y - partner.y)
        : Number.POSITIVE_INFINITY;

    const targetIsFighter = distFighter <= distPartner + 1.8;
    const tx = targetIsFighter ? enemyFighter.x : enemyPartner.x;
    const ty = targetIsFighter ? enemyFighter.y : enemyPartner.y;
    const tvx = targetIsFighter ? enemyFighter.vx : enemyPartner.vx;
    const tvy = targetIsFighter ? enemyFighter.vy : enemyPartner.vy;
    const dx = tx - partner.x;
    const dy = ty - partner.y;
    const dist = Math.max(0.01, Math.hypot(dx, dy));
    const ux = dx / dist;
    const uy = dy / dist;

    // Movement intent: approach or kite around preferredRange + projectile dodge
    let moveX = 0;
    let moveY = 0;
    if (dist > spec.preferredRange + 0.8) {
      moveX += ux;
      moveY += uy;
    } else if (dist < spec.preferredRange - 1.2 && spec.role !== 'MELEE') {
      moveX -= ux * 0.9;
      moveY -= uy * 0.9;
    }

    // Lateral strafing to feel lively and evade shots
    if (Math.floor(room.elapsed * 0.5) % 4 === 0 && partner.strafeSign === 1) {
      partner.strafeSign = -1;
    } else if (Math.floor(room.elapsed * 0.5) % 4 === 2 && partner.strafeSign === -1) {
      partner.strafeSign = 1;
    }
    const strafeWeight = spec.role === 'MELEE' ? 0.35 : 0.65;
    moveX += -uy * partner.strafeSign * strafeWeight;
    moveY += ux * partner.strafeSign * strafeWeight;

    // Dodge incoming enemy projectiles
    for (const proj of room.projectiles) {
      if (proj.team === partner.team) continue;
      const pdx = partner.x - proj.x;
      const pdy = partner.y - proj.y;
      const pDist = Math.hypot(pdx, pdy);
      if (pDist < 3.4) {
        const pLen = Math.max(0.1, Math.hypot(proj.vx, proj.vy));
        const perpX = -proj.vy / pLen;
        const perpY = proj.vx / pLen;
        const side = pdx * perpX + pdy * perpY >= 0 ? 1 : -1;
        moveX += perpX * side * 1.4;
        moveY += perpY * side * 1.4;
        break;
      }
    }

    const mLen = Math.hypot(moveX, moveY);
    if (mLen > 0.15) {
      const speed = spec.speed;
      partner.vx = (moveX / mLen) * speed;
      partner.vy = (moveY / mLen) * speed;
      partner.x = clamp(
        partner.x + partner.vx * TICK_DT,
        ARCADE_ARENA_BOUNDS.ringMinX + 0.65,
        ARCADE_ARENA_BOUNDS.ringMaxX - 0.65
      );
      partner.y = clamp(
        partner.y + partner.vy * TICK_DT,
        ARCADE_ARENA_BOUNDS.ringMinY + 0.75,
        ARCADE_ARENA_BOUNDS.ringMaxY - 0.75
      );
      partner.isMoving = true;
      partner.walkCycle += TICK_DT * speed * 1.4;
      partner.facingDir = dirFromVec(ux, uy, partner.facingDir);
    } else {
      partner.vx = 0;
      partner.vy = 0;
      partner.isMoving = false;
      partner.facingDir = dirFromVec(ux, uy, partner.facingDir);
    }

    // Partner Auto-Attack
    if (partner.attackCooldown <= 0) {
      if (spec.role === 'MELEE' && dist <= spec.attackRange) {
        partner.attackCooldown = spec.attackCooldown;
        partner.attackAnim = 1.0;
        const angle = Math.atan2(dy, dx);
        room.slashes.push({
          id: `ps_${randomUUID().slice(0, 8)}`,
          x: partner.x + ux * 0.9,
          y: partner.y - 0.3 + uy * 0.9,
          angle,
          radius: spec.attackRange,
          color: spec.projectileColor,
          life: 0.25,
          maxLife: 0.25,
        });
        if (targetIsFighter) {
          enemyFighter.hp = Math.max(0, enemyFighter.hp - spec.attackDamage);
          enemyFighter.hitFlash = 1.0;
          partner.damageDealt += spec.attackDamage;
        } else if (enemyPartner.hp > 0) {
          enemyPartner.hp = Math.max(0, enemyPartner.hp - spec.attackDamage);
          enemyPartner.hitFlash = 1.0;
          partner.damageDealt += spec.attackDamage;
          if (enemyPartner.hp <= 0) enemyPartner.koRespawnTimer = 10.0;
        }
      } else if (
        (spec.role !== 'MELEE' && dist <= spec.attackRange) ||
        (partner.partnerId === 'robot_tanah' && dist > 3.6 && dist <= 9.0)
      ) {
        partner.attackCooldown = partner.partnerId === 'robot_tanah' ? 1.6 : spec.attackCooldown;
        partner.attackAnim = 1.0;
        const projSpeed = partner.partnerId === 'robot_tanah' ? 10.5 : 12.8;
        const leadT = Math.min(0.45, dist / projSpeed);
        const aimX = tx + tvx * leadT - partner.x;
        const aimY = ty + tvy * leadT - partner.y;
        const aLen = Math.max(0.01, Math.hypot(aimX, aimY));
        const pDmg =
          partner.partnerId === 'robot_tanah'
            ? Math.round(spec.attackDamage * 0.75)
            : spec.attackDamage;
        room.projectiles.push({
          id: `pp_${randomUUID().slice(0, 8)}`,
          ownerUid: partner.ownerUid,
          team: partner.team,
          kind: getPartnerProjectileKind(partner.partnerId),
          x: partner.x + (aimX / aLen) * 0.7,
          y: partner.y - 0.35 + (aimY / aLen) * 0.7,
          vx: (aimX / aLen) * projSpeed,
          vy: (aimY / aLen) * projSpeed,
          color: spec.projectileColor,
          radius: partner.partnerId === 'robot_api' || partner.partnerId === 'robot_tanah' ? 0.65 : 0.5,
          life: spec.attackRange / projSpeed + 0.15,
          damage: pDmg,
          slowSec: partner.partnerId === 'wahyu' ? 0.8 : 0,
          fromPartner: true,
        });
      }
    }
  }

  private finishRoom(
    room: ActiveRoom,
    winnerUid: string,
    loserUid: string,
    reason: ArcadeMatchFinishedPayload['reason']
  ): void {
    if (room.status === 'FINISHED') return;
    room.status = 'FINISHED';
    clearInterval(room.intervalId);

    const winner = room.fighters.find((f) => f.uid === winnerUid) ?? room.fighters[0];
    const loser = room.fighters.find((f) => f.uid === loserUid) ?? room.fighters[1];

    let winnerName = `${winner.playerName} (${winner.displayName})`;
    let loserName = `${loser.playerName} (${loser.displayName})`;

    if (room.gameMode === 'PLANTING_RACE' && room.racers) {
      const wRacer = room.racers.find((r) => r.uid === winnerUid) ?? room.racers[0];
      const lRacer = room.racers.find((r) => r.uid === loserUid) ?? room.racers[1];
      winnerName = `${wRacer.playerName} (Skor: ${wRacer.score} · Panen: ${wRacer.harvestCount})`;
      loserName = `${lRacer.playerName} (Skor: ${lRacer.score} · Panen: ${lRacer.harvestCount})`;
    }

    const payload: ArcadeMatchFinishedPayload = {
      matchId: room.matchId,
      stakeTier: room.stakeTier,
      gameMode: room.gameMode,
      winnerUid: winner.uid,
      loserUid: loser.uid,
      winnerName,
      loserName,
      reason,
      fighters: [
        { ...room.fighters[0] },
        { ...room.fighters[1] },
      ],
      partners: [
        { ...room.partners[0] },
        { ...room.partners[1] },
      ],
      racers: room.racers ? [{ ...room.racers[0] }, { ...room.racers[1] }] : undefined,
    };

    this.sendToRoom(room, { type: 'match:finished', payload });
    for (const f of room.fighters) {
      this.uidToRoomId.delete(f.uid);
    }
    this.rooms.delete(room.matchId);
  }

  private serializeRoom(room: ActiveRoom): ArcadeMatchSnapshot {
    return {
      matchId: room.matchId,
      stakeTier: room.stakeTier,
      gameMode: room.gameMode,
      status: room.status,
      countdownSec: Math.ceil(room.countdownTimer),
      timeRemainingMs: room.timeRemainingMs,
      fighters: [
        {
          uid: room.fighters[0].uid,
          team: room.fighters[0].team,
          displayName: room.fighters[0].displayName,
          playerName: room.fighters[0].playerName,
          farmName: room.fighters[0].farmName,
          level: room.fighters[0].level,
          x: room.fighters[0].x,
          y: room.fighters[0].y,
          facingDir: room.fighters[0].facingDir,
          isMoving: room.fighters[0].isMoving,
          walkCycle: room.fighters[0].walkCycle,
          hp: room.fighters[0].hp,
          maxHp: room.fighters[0].maxHp,
          activeWeapon: room.fighters[0].activeWeapon,
          attackKind: room.fighters[0].attackKind,
          attackAnim: room.fighters[0].attackAnim,
          hitFlash: room.fighters[0].hitFlash,
          slowTimer: room.fighters[0].slowTimer,
          itemCooldown: room.fighters[0].itemCooldown,
          cooldowns: { ...room.fighters[0].cooldowns },
          damageDealt: room.fighters[0].damageDealt,
          inventory: room.fighters[0].inventory.map((s) => ({ ...s })),
        },
        {
          uid: room.fighters[1].uid,
          team: room.fighters[1].team,
          displayName: room.fighters[1].displayName,
          playerName: room.fighters[1].playerName,
          farmName: room.fighters[1].farmName,
          level: room.fighters[1].level,
          x: room.fighters[1].x,
          y: room.fighters[1].y,
          facingDir: room.fighters[1].facingDir,
          isMoving: room.fighters[1].isMoving,
          walkCycle: room.fighters[1].walkCycle,
          hp: room.fighters[1].hp,
          maxHp: room.fighters[1].maxHp,
          activeWeapon: room.fighters[1].activeWeapon,
          attackKind: room.fighters[1].attackKind,
          attackAnim: room.fighters[1].attackAnim,
          hitFlash: room.fighters[1].hitFlash,
          slowTimer: room.fighters[1].slowTimer,
          itemCooldown: room.fighters[1].itemCooldown,
          cooldowns: { ...room.fighters[1].cooldowns },
          damageDealt: room.fighters[1].damageDealt,
          inventory: room.fighters[1].inventory.map((s) => ({ ...s })),
        },
      ],
      partners: [
        {
          ownerUid: room.partners[0].ownerUid,
          team: room.partners[0].team,
          partnerId: room.partners[0].partnerId,
          name: room.partners[0].name,
          x: room.partners[0].x,
          y: room.partners[0].y,
          facingDir: room.partners[0].facingDir,
          isMoving: room.partners[0].isMoving,
          walkCycle: room.partners[0].walkCycle,
          hp: room.partners[0].hp,
          maxHp: room.partners[0].maxHp,
          koRespawnTimer: room.partners[0].koRespawnTimer,
          attackAnim: room.partners[0].attackAnim,
          hitFlash: room.partners[0].hitFlash,
          damageDealt: room.partners[0].damageDealt,
        },
        {
          ownerUid: room.partners[1].ownerUid,
          team: room.partners[1].team,
          partnerId: room.partners[1].partnerId,
          name: room.partners[1].name,
          x: room.partners[1].x,
          y: room.partners[1].y,
          facingDir: room.partners[1].facingDir,
          isMoving: room.partners[1].isMoving,
          walkCycle: room.partners[1].walkCycle,
          hp: room.partners[1].hp,
          maxHp: room.partners[1].maxHp,
          koRespawnTimer: room.partners[1].koRespawnTimer,
          attackAnim: room.partners[1].attackAnim,
          hitFlash: room.partners[1].hitFlash,
          damageDealt: room.partners[1].damageDealt,
        },
      ],
      projectiles: room.projectiles.map((p) => ({
        id: p.id,
        ownerUid: p.ownerUid,
        team: p.team,
        kind: p.kind,
        x: p.x,
        y: p.y,
        vx: p.vx,
        vy: p.vy,
        color: p.color,
        radius: p.radius,
      })),
      slashes: room.slashes.map((s) => ({ ...s })),
      floatingTexts: room.floatingTexts.map((ft) => ({ ...ft })),
      racePlots: room.racePlots ? room.racePlots.map((p) => ({ ...p })) : undefined,
      racers: room.racers ? [{ ...room.racers[0] }, { ...room.racers[1] }] : undefined,
    };
  }

  private getWaitingByTier(): Record<ArcadeStakeTier, number> {
    const counts: Record<ArcadeStakeTier, number> = { 1000: 0, 10000: 0, 100000: 0 };
    for (const q of this.queue.values()) {
      counts[q.stakeTier] = (counts[q.stakeTier] || 0) + 1;
    }
    return counts;
  }

  private getWaitingByMode(): Record<ArcadeGameMode, number> {
    const counts: Record<ArcadeGameMode, number> = { PLANTING_RACE: 0, BATTLE_2V2: 0 };
    for (const q of this.queue.values()) {
      const mode = q.gameMode || 'BATTLE_2V2';
      counts[mode] = (counts[mode] || 0) + 1;
    }
    return counts;
  }

  private sendLobbyStatusTo(ws: WebSocket): void {
    const uid = this.socketToUid.get(ws);
    const queued = uid ? this.queue.get(uid) : undefined;
    const waitingByTier = this.getWaitingByTier();
    const waitingByMode = this.getWaitingByMode();
    const totalWaiting = waitingByTier[1000] + waitingByTier[10000] + waitingByTier[100000];
    const payload: ArcadeLobbyStatusPayload = {
      onlineCount: this.clients.size,
      waitingByTier,
      waitingByMode,
      queued: Boolean(queued),
      queuedTier: queued ? queued.stakeTier : null,
      queuedMode: queued ? queued.gameMode : null,
      statusText: queued
        ? `Mencari lawan ${queued.gameMode === 'PLANTING_RACE' ? '1. Lomba Menanam' : '2. PvP 2vs2'} taruhan ${queued.stakeTier.toLocaleString('id-ID')} EG...`
        : totalWaiting > 0
        ? `${totalWaiting} pemain sedang menunggu lawan di Arcade.`
        : 'Pilih jenis permainan (1. Lomba Menanam / 2. PvP 2vs2), taruhan & partner.',
    };
    this.send(ws, { type: 'lobby:status', payload });
  }

  private broadcastLobbyStatus(): void {
    for (const ws of this.clients) {
      if (ws.readyState === ws.OPEN) {
        this.sendLobbyStatusTo(ws);
      }
    }
  }

  private sendToRoom(room: ActiveRoom, msg: ArcadeServerMessage): void {
    const raw = JSON.stringify(msg);
    for (const ws of room.sockets.values()) {
      if (ws.readyState === ws.OPEN) {
        ws.send(raw);
      }
    }
  }

  private send(ws: WebSocket, msg: ArcadeServerMessage): void {
    if (ws.readyState === ws.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }
}
