import { ITEMS } from '../src/data/cropsAndItems.ts';
import { randomUUID } from 'node:crypto';
import type { WebSocket } from 'ws';
import {
  ARCADE_ARENA_BOUNDS,
  ARCADE_PARTNERS,
  ARCADE_WEAPONS,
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
  botNextActionTime?: number;
  partnerHelperTime?: number;
  intervalId: ReturnType<typeof setInterval>;
}

const WEAPON_BY_ID = new Map(ARCADE_WEAPONS.map((w) => [w.id, w]));
const TICK_MS = 50; // 20 Hz server simulation
const TICK_DT = TICK_MS / 1000;
const ROUND_DURATION_MS = 90_000;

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
    }
  }

  private handleLobbyJoin(
    ws: WebSocket,
    msg: Extract<ArcadeClientMessage, { type: 'lobby:join' }>
  ): void {
    const uid = msg.uid;
    if (!uid) return;

    // Leave previous queue if any
    const existing = this.queue.get(uid);
    if (existing?.matchTimer) clearTimeout(existing.matchTimer);
    this.queue.delete(uid);

    this.socketToUid.set(ws, uid);
    const gameMode: ArcadeGameMode = 'BATTLE_2V2';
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
      farmName: 'Arena Petarung Desa',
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
    const gameMode: ArcadeGameMode = 'BATTLE_2V2';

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
      return {
        ownerUid: q.uid,
        team,
        partnerId: q.partnerId,
        name: spec.name,
        x: team === 1 ? 6.6 : 35.4,
        y: team === 1 ? 18.0 : 24.0,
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
      timeRemainingMs: ROUND_DURATION_MS,
      elapsed: 0,
      sockets,
      fighters: [createFighter(p1, 1), createFighter(p2, 2)],
      partners: [createPartner(p1, 1), createPartner(p2, 2)],
      projectiles: [],
      slashes: [],
      floatingTexts: [],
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

    room.timeRemainingMs = Math.max(0, room.timeRemainingMs - TICK_MS);

    room.floatingTexts = room.floatingTexts
      .map((ft) => ({ ...ft, life: ft.life - TICK_DT, y: ft.y - TICK_DT * 0.8 }))
      .filter((ft) => ft.life > 0);

    const ringMinX = ARCADE_ARENA_BOUNDS.ringMinX + 0.55;
    const ringMaxX = ARCADE_ARENA_BOUNDS.ringMaxX - 0.55;
    const ringMinY = ARCADE_ARENA_BOUNDS.ringMinY + 0.65;
    const ringMaxY = ARCADE_ARENA_BOUNDS.ringMaxY - 0.65;

    // 1. Update Fighters
    for (let i = 0; i < room.fighters.length; i++) {
      const f = room.fighters[i];
      if (f.hp <= 0) {
        f.vx = 0;
        f.vy = 0;
        f.isMoving = false;
        continue;
      }
      if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - TICK_DT);
      if (f.slowTimer > 0) f.slowTimer = Math.max(0, f.slowTimer - TICK_DT);
      if (f.itemCooldown > 0) f.itemCooldown = Math.max(0, f.itemCooldown - TICK_DT);

      for (const [wId, cd] of Object.entries(f.cooldowns)) {
        if (cd > 0) {
          f.cooldowns[wId as ArcadeWeaponId] = Math.max(0, cd - TICK_DT);
        }
      }

      if (f.attackAnim > 0) {
        f.attackAnim = Math.max(0, f.attackAnim - TICK_DT);
        if (f.attackAnim === 0) f.attackKind = null;
      }

      const inp = f.input;
      const baseSpd = 5.6 + (f.speedStat - 100) * 0.008;
      const spd = f.slowTimer > 0 ? baseSpd * 0.55 : baseSpd;
      const mag = Math.hypot(inp.dx, inp.dy);

      if (mag > 0.05) {
        const targetVx = (inp.dx / Math.max(1, mag)) * spd;
        const targetVy = (inp.dy / Math.max(1, mag)) * spd;
        f.vx += (targetVx - f.vx) * Math.min(1, TICK_DT * 12);
        f.vy += (targetVy - f.vy) * Math.min(1, TICK_DT * 12);
        f.isMoving = true;
        f.walkCycle += TICK_DT * 9.0;
        f.facingDir = dirFromVec(inp.dx, inp.dy, f.facingDir);
      } else {
        f.vx *= Math.pow(0.02, TICK_DT);
        f.vy *= Math.pow(0.02, TICK_DT);
        if (Math.hypot(f.vx, f.vy) < 0.1) {
          f.vx = 0;
          f.vy = 0;
          f.isMoving = false;
        }
      }

      f.x = clamp(f.x + f.vx * TICK_DT, ringMinX, ringMaxX);
      f.y = clamp(f.y + f.vy * TICK_DT, ringMinY, ringMaxY);

      if (inp.attackPressed) {
        inp.attackPressed = false;
        const wId = f.activeWeapon;
        const wSpec = WEAPON_BY_ID.get(wId);
        if (wSpec && f.cooldowns[wId] <= 0) {
          f.cooldowns[wId] = wSpec.cooldown;
          f.attackKind = wId;
          f.attackAnim = 0.32;
          const aimDx = inp.aimX - f.x;
          const aimDy = inp.aimY - f.y;
          const aimAngle = Math.atan2(aimDy, aimDx);
          f.facingDir = dirFromVec(Math.cos(aimAngle), Math.sin(aimAngle), f.facingDir);

          if (wSpec.kind === 'RANGED' || wSpec.kind === 'WATER_JET') {
            const pSpeed = wSpec.projectileSpeed ?? 15.0;
            const pCol = wId === 'tool_watering_can' ? '#38BDF8' : wId === 'tool_hoe' ? '#D97706' : '#FBBF24';
            room.projectiles.push({
              id: `proj_${randomUUID().slice(0, 8)}`,
              ownerUid: f.uid,
              team: f.team,
              kind: wId === 'tool_watering_can' ? 'WATER' : wId === 'tool_hoe' ? 'STONE' : 'KALABAS',
              x: f.x + Math.cos(aimAngle) * 0.6,
              y: f.y - 1.0 + Math.sin(aimAngle) * 0.6,
              vx: Math.cos(aimAngle) * pSpeed,
              vy: Math.sin(aimAngle) * pSpeed,
              color: pCol,
              radius: 0.38,
              life: 1.5,
              damage: wSpec.damage,
              slowSec: wId === 'tool_watering_can' ? 1.2 : 0,
              fromPartner: false,
            });
          } else {
            // Melee slash
            const sDist = wSpec.range;
            const sx = f.x + Math.cos(aimAngle) * sDist * 0.7;
            const sy = (f.y - 1.0) + Math.sin(aimAngle) * sDist * 0.7;
            room.slashes.push({
              id: `slash_${randomUUID().slice(0, 8)}`,
              x: sx,
              y: sy,
              angle: aimAngle,
              radius: sDist,
              color: wSpec.color,
              life: 0.22,
              maxLife: 0.22,
            });

            // Check melee hit on enemy fighters & partners
            const oppFighter = room.fighters.find((other) => other.team !== f.team);
            if (oppFighter && oppFighter.hp > 0) {
              const d = Math.hypot(oppFighter.x - sx, (oppFighter.y - 1.0) - sy);
              if (d <= sDist + 0.5) {
                const dmg = wSpec.damage;
                oppFighter.hp = Math.max(0, oppFighter.hp - dmg);
                oppFighter.hitFlash = 0.25;
                f.damageDealt += dmg;
                room.floatingTexts.push({
                  id: `ft_${randomUUID().slice(0, 8)}`,
                  text: `-${Math.round(dmg)}`,
                  x: oppFighter.x,
                  y: oppFighter.y - 1.4,
                  color: '#EF4444',
                  life: 0.9,
                  maxLife: 0.9,
                });
              }
            }
          }
        }
      }
    }

    // 2. Update Partners
    for (let i = 0; i < room.partners.length; i++) {
      const p = room.partners[i];
      const owner = room.fighters.find((f) => f.team === p.team);
      const enemy = room.fighters.find((f) => f.team !== p.team);
      if (!owner || owner.hp <= 0) continue;

      if (p.hp <= 0) {
        p.koRespawnTimer -= TICK_DT;
        if (p.koRespawnTimer <= 0) {
          p.hp = p.maxHp;
          p.x = owner.x + (p.team === 1 ? -2.2 : 2.2);
          p.y = owner.y;
          room.floatingTexts.push({
            id: `ft_${randomUUID().slice(0, 8)}`,
            text: `${p.name} Bangkit!`,
            x: p.x,
            y: p.y - 1.4,
            color: '#38BDF8',
            life: 1.1,
            maxLife: 1.1,
          });
        }
        continue;
      }

      if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - TICK_DT);
      if (p.attackAnim > 0) p.attackAnim = Math.max(0, p.attackAnim - TICK_DT);

      const spec = ARCADE_PARTNERS[p.partnerId];
      const targetX = enemy && enemy.hp > 0 ? enemy.x + p.strafeSign * 3.5 : owner.x + (p.team === 1 ? -2.5 : 2.5);
      const targetY = enemy && enemy.hp > 0 ? enemy.y : owner.y;

      const pdx = targetX - p.x;
      const pdy = targetY - p.y;
      const pDist = Math.hypot(pdx, pdy);

      if (pDist > 0.6) {
        const step = spec.speed * TICK_DT;
        const ratio = Math.min(1, step / pDist);
        p.x = clamp(p.x + pdx * ratio, ringMinX, ringMaxX);
        p.y = clamp(p.y + pdy * ratio, ringMinY, ringMaxY);
        p.isMoving = true;
        p.walkCycle += TICK_DT * 8.0;
        p.facingDir = dirFromVec(pdx, pdy, p.facingDir);
      } else {
        p.isMoving = false;
      }

      p.attackCooldown -= TICK_DT;
      if (p.attackCooldown <= 0 && enemy && enemy.hp > 0) {
        const dToEnemy = Math.hypot(enemy.x - p.x, enemy.y - p.y);
        if (dToEnemy <= spec.attackRange + 1.5) {
          p.attackCooldown = spec.attackCooldown;
          p.attackAnim = 0.35;
          const aAngle = Math.atan2((enemy.y - 1.0) - (p.y - 1.0), enemy.x - p.x);
          p.facingDir = dirFromVec(Math.cos(aAngle), Math.sin(aAngle), p.facingDir);

          if (spec.role === 'MELEE') {
            const dmg = spec.attackDamage;
            enemy.hp = Math.max(0, enemy.hp - dmg);
            enemy.hitFlash = 0.25;
            p.damageDealt += dmg;
            room.floatingTexts.push({
              id: `ft_${randomUUID().slice(0, 8)}`,
              text: `-${Math.round(dmg)}`,
              x: enemy.x,
              y: enemy.y - 1.4,
              color: '#F97316',
              life: 0.9,
              maxLife: 0.9,
            });
          } else {
            const pKind = getPartnerProjectileKind(spec.id);
            room.projectiles.push({
              id: `proj_${randomUUID().slice(0, 8)}`,
              ownerUid: owner.uid,
              team: p.team,
              kind: pKind,
              x: p.x + Math.cos(aAngle) * 0.6,
              y: p.y - 1.0 + Math.sin(aAngle) * 0.6,
              vx: Math.cos(aAngle) * 14.0,
              vy: Math.sin(aAngle) * 14.0,
              color: spec.projectileColor,
              radius: 0.35,
              life: 1.4,
              damage: spec.attackDamage,
              slowSec: 0,
              fromPartner: true,
            });
          }
        }
      }
    }

    // 3. Update Projectiles
    for (let i = room.projectiles.length - 1; i >= 0; i--) {
      const pr = room.projectiles[i];
      pr.life -= TICK_DT;
      pr.x += pr.vx * TICK_DT;
      pr.y += pr.vy * TICK_DT;

      if (pr.life <= 0 || pr.x < ringMinX - 1 || pr.x > ringMaxX + 1 || pr.y < ringMinY - 1 || pr.y > ringMaxY + 1) {
        room.projectiles.splice(i, 1);
        continue;
      }

      // Check collision with enemy fighters
      const hitFighter = room.fighters.find((f) => f.team !== pr.team && f.hp > 0);
      if (hitFighter) {
        const d = Math.hypot(hitFighter.x - pr.x, (hitFighter.y - 1.0) - pr.y);
        if (d <= pr.radius + 0.5) {
          const dmg = pr.damage;
          hitFighter.hp = Math.max(0, hitFighter.hp - dmg);
          hitFighter.hitFlash = 0.25;
          if (pr.slowSec > 0) hitFighter.slowTimer = pr.slowSec;

          const ownerF = room.fighters.find((f) => f.uid === pr.ownerUid);
          if (ownerF) ownerF.damageDealt += dmg;

          room.floatingTexts.push({
            id: `ft_${randomUUID().slice(0, 8)}`,
            text: `-${Math.round(dmg)}`,
            x: hitFighter.x,
            y: hitFighter.y - 1.4,
            color: '#EF4444',
            life: 0.9,
            maxLife: 0.9,
          });

          room.projectiles.splice(i, 1);
          continue;
        }
      }
    }

    // 4. Update Slashes
    for (let i = room.slashes.length - 1; i >= 0; i--) {
      const sl = room.slashes[i];
      sl.life -= TICK_DT;
      if (sl.life <= 0) {
        room.slashes.splice(i, 1);
      }
    }

    // 5. Check KO / Win Condition
    const f1 = room.fighters[0];
    const f2 = room.fighters[1];
    if (f1.hp <= 0 || f2.hp <= 0 || room.timeRemainingMs <= 0) {
      let winnerId = f1.uid;
      let loserId = f2.uid;
      let reason: ArcadeMatchFinishedPayload['reason'] = 'KO';

      if (f1.hp <= 0 && f2.hp <= 0) {
        winnerId = f1.damageDealt >= f2.damageDealt ? f1.uid : f2.uid;
        loserId = winnerId === f1.uid ? f2.uid : f1.uid;
        reason = 'TIMEOUT';
      } else if (f1.hp <= 0) {
        winnerId = f2.uid;
        loserId = f1.uid;
      } else if (f2.hp <= 0) {
        winnerId = f1.uid;
        loserId = f2.uid;
      } else if (room.timeRemainingMs <= 0) {
        if (Math.abs(f1.hp - f2.hp) < 0.1) {
          winnerId = f1.damageDealt >= f2.damageDealt ? f1.uid : f2.uid;
        } else {
          winnerId = f1.hp > f2.hp ? f1.uid : f2.uid;
        }
        loserId = winnerId === f1.uid ? f2.uid : f1.uid;
        reason = 'TIMEOUT';
      }

      this.finishRoom(room, winnerId, loserId, reason);
      return;
    }

    this.sendToRoom(room, {
      type: 'match:snapshot',
      payload: this.serializeRoom(room),
    });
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

    const winnerName = `${winner.playerName} (${winner.displayName})`;
    const loserName = `${loser.playerName} (${loser.displayName})`;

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
    return { BATTLE_2V2: this.queue.size };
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
        ? `Mencari lawan PvP 2vs2 taruhan ${queued.stakeTier.toLocaleString('id-ID')} EG...`
        : totalWaiting > 0
        ? `${totalWaiting} pemain sedang menunggu lawan di Arena PvP.`
        : 'Pilih taruhan taruhan & partner tempur untuk memulai.',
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
