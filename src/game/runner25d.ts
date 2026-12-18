import { RetroAudio } from './audio';
import { drawAdditiveGlow, setGlowEnabled } from './sprites';
import {
  RUNNER_SKINS,
  type GameState,
  type GraphicsSettings,
  type RunnerSkin,
  type SkinId,
} from './types';

export interface Hud25DSnapshot {
  state: GameState;
  score: number;
  highScore: number;
  distance: number;
  relics: number;
  hearts: number;
  maxHearts: number;
  combo: number;
  dashCharge: number;
  isDashing: boolean;
  zoneName: string;
  isNewRecord: boolean;
  deathReason: string;
}

type Obs25DKind = 'cactus' | 'crate' | 'boulder' | 'beam' | 'rock';

interface Obs25D {
  id: number;
  kind: Obs25DKind;
  lane: -1 | 0 | 1;
  z: number; // 0 (camera/player) .. 24 (far horizon)
  speedMul: number; // >1 for boulders racing toward player
  smashed?: boolean;
  hit?: boolean;
  phase: number;
}

interface Relic25D {
  id: number;
  lane: -1 | 0 | 1;
  z: number;
  phase: number;
}

interface Particle25D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  glow?: boolean;
}

interface Prop25D {
  side: -1 | 1;
  z: number;
  kind: 'pillar' | 'brazier' | 'banner';
  h: number;
}

interface ZonePalette {
  name: string;
  isNight: boolean;
  skyTop: string;
  skyMid: string;
  skyLow: string;
  sun: string;
  sunRgb: [number, number, number];
  roadA: string;
  roadB: string;
  roadEdge: string;
  laneLine: string;
  wallMain: string;
  wallTop: string;
  wallShade: string;
  wallRim: string;
  mesaFar: string;
  torchRgb: [number, number, number];
  fog: string;
}

const ZONES_25D: ZonePalette[] = [
  {
    name: 'Dunes',
    isNight: false,
    skyTop: '#24588a',
    skyMid: '#5c93b8',
    skyLow: '#f0b878',
    sun: '#fff6c2',
    sunRgb: [255, 214, 118],
    roadA: '#c97e42',
    roadB: '#b06934',
    roadEdge: '#ffd28a',
    laneLine: 'rgba(255, 224, 148, 0.48)',
    wallMain: '#8a4c28',
    wallTop: '#d98f4a',
    wallShade: '#542a1c',
    wallRim: '#ffeaa8',
    mesaFar: '#b8825a',
    torchRgb: [255, 174, 66],
    fog: 'rgba(247, 200, 134, 0.34)',
  },
  {
    name: 'Mesa',
    isNight: false,
    skyTop: '#163554',
    skyMid: '#3d617a',
    skyLow: '#d47c50',
    sun: '#ffe89c',
    sunRgb: [255, 178, 88],
    roadA: '#a6502d',
    roadB: '#8f4124',
    roadEdge: '#f2a463',
    laneLine: 'rgba(255, 204, 128, 0.44)',
    wallMain: '#6b2f24',
    wallTop: '#b85c34',
    wallShade: '#3d1919',
    wallRim: '#ffd485',
    mesaFar: '#6e3d42',
    torchRgb: [255, 146, 48],
    fog: 'rgba(235, 148, 96, 0.3)',
  },
  {
    name: 'Canyon Wall',
    isNight: false,
    skyTop: '#1f132e',
    skyMid: '#612238',
    skyLow: '#cc583d',
    sun: '#ffcc66',
    sunRgb: [255, 118, 56],
    roadA: '#853c2a',
    roadB: '#6e2f23',
    roadEdge: '#e88b58',
    laneLine: 'rgba(255, 181, 112, 0.42)',
    wallMain: '#521f2d',
    wallTop: '#9c482d',
    wallShade: '#2b121b',
    wallRim: '#ffb570',
    mesaFar: '#47223b',
    torchRgb: [255, 116, 36],
    fog: 'rgba(235, 104, 62, 0.28)',
  },
  {
    name: 'Cliff Top',
    isNight: true,
    skyTop: '#07101f',
    skyMid: '#11253d',
    skyLow: '#23435c',
    sun: '#e6f9ff',
    sunRgb: [130, 224, 248],
    roadA: '#3e5263',
    roadB: '#30404f',
    roadEdge: '#9af0ff',
    laneLine: 'rgba(130, 226, 250, 0.42)',
    wallMain: '#252f3d',
    wallTop: '#455966',
    wallShade: '#151b26',
    wallRim: '#9af0ff',
    mesaFar: '#16293d',
    torchRgb: [72, 232, 214],
    fog: 'rgba(92, 178, 204, 0.22)',
  },
];

const BEST_KEY = 'canyon_dash_25d_best_v1';
const MAX_Z = 22;
const PLAYER_Z = 2.6;
const GRAVITY = 12.5;
const JUMP_VY = 4.9;
const DASH_TIME = 0.45;

export class Canyon25DEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private audio: RetroAudio;
  private skin: RunnerSkin;
  private graphics: GraphicsSettings;
  private onHud: (snap: Hud25DSnapshot) => void;

  private rafId: number | null = null;
  private lastTs = 0;
  private emitAccum = 0;
  private time = 0;

  private width = 420;
  private height = 250;
  private horizonY = 88;
  private fov = 260;

  private state: GameState = 'PLAYING';
  private score = 0;
  private highScore = 0;
  private distance = 0;
  private relics = 0;
  private hearts = 3;
  private maxHearts = 3;
  private combo = 1;
  private comboTimer = 0;
  private dashCharge = 100;
  private dashTimer = 0;
  private invulnTimer = 0;
  private hitstop = 0;
  private shakeTimer = 0;
  private shakeAmt = 0;
  private flashAlpha = 0;
  private isNewRecord = false;
  private deathReason = '';

  // Runner 2.5D state
  private targetLane: -1 | 0 | 1 = 0;
  private laneX = 0; // smoothed -1 .. +1
  private bankAngle = 0;
  private playerY = 0; // height above road
  private playerVy = 0;
  private slideTimer = 0;
  private runTime = 0;
  private worldZ = 0;
  private speed = 8.4;

  // Entities
  private nextId = 1;
  private obstacles: Obs25D[] = [];
  private relicItems: Relic25D[] = [];
  private particles: Particle25D[] = [];
  private sideProps: Prop25D[] = [];
  private spawnTimer = 0;

  constructor(
    canvas: HTMLCanvasElement,
    skinId: SkinId,
    muted: boolean,
    musicEnabled: boolean,
    graphics: GraphicsSettings,
    onHud: (snap: Hud25DSnapshot) => void
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;
    this.audio = new RetroAudio();
    this.audio.setMuted(muted);
    this.audio.setMusicEnabled(musicEnabled);
    this.skin = RUNNER_SKINS.find((s) => s.id === skinId) || RUNNER_SKINS[0];
    this.graphics = graphics;
    this.onHud = onHud;
    setGlowEnabled(graphics.lighting && graphics.quality !== 'low');

    try {
      const saved = localStorage.getItem(BEST_KEY);
      if (saved) this.highScore = Math.max(0, parseInt(saved, 10) || 0);
    } catch {
      this.highScore = 0;
    }

    this.resize();
    this.initProps();
    this.restart();
  }

  public setMuted(muted: boolean): void {
    this.audio.setMuted(muted);
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    const vw = parent ? parent.clientWidth : window.innerWidth;
    const vh = parent ? parent.clientHeight : window.innerHeight;
    if (vw <= 0 || vh <= 0) return;

    const aspect = vw / vh;
    if (aspect < 0.85) {
      this.width = 276;
      this.height = Math.max(380, Math.round(this.width / aspect));
      this.horizonY = Math.round(this.height * 0.34);
      this.fov = 215;
    } else if (aspect < 1.35) {
      this.width = 360;
      this.height = Math.round(this.width / aspect);
      this.horizonY = Math.round(this.height * 0.34);
      this.fov = 250;
    } else {
      this.height = 252;
      this.width = Math.max(420, Math.round(this.height * aspect));
      this.horizonY = Math.round(this.height * 0.34);
      this.fov = 265;
    }

    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.ctx.imageSmoothingEnabled = false;
  }

  private initProps(): void {
    this.sideProps = [];
    for (let z = 1; z < MAX_Z; z += 2.6) {
      const kind: Prop25D['kind'] =
        Math.floor(z) % 3 === 0 ? 'brazier' : Math.floor(z) % 2 === 0 ? 'banner' : 'pillar';
      this.sideProps.push({ side: -1, z, kind, h: 2.2 + (Math.sin(z * 3) + 1) * 0.6 });
      this.sideProps.push({ side: 1, z: z + 1.1, kind, h: 2.2 + (Math.cos(z * 2) + 1) * 0.6 });
    }
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    this.audio.unlock();
    this.audio.setMusicActive(true);
    const loop = (now: number) => {
      const rawDt = (now - this.lastTs) / 1000;
      this.lastTs = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      this.update(dt);
      this.render();
      this.rafId = window.requestAnimationFrame(loop);
    };
    this.rafId = window.requestAnimationFrame(loop);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.audio.stopMusic();
  }

  public restart(): void {
    this.state = 'PLAYING';
    this.score = 0;
    this.distance = 0;
    this.relics = 0;
    this.hearts = 3;
    this.combo = 1;
    this.comboTimer = 0;
    this.dashCharge = 100;
    this.dashTimer = 0;
    this.invulnTimer = 0;
    this.hitstop = 0;
    this.shakeTimer = 0;
    this.flashAlpha = 0;
    this.isNewRecord = false;
    this.deathReason = '';

    this.targetLane = 0;
    this.laneX = 0;
    this.bankAngle = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.slideTimer = 0;
    this.speed = 8.4;
    this.obstacles = [];
    this.relicItems = [];
    this.particles = [];
    this.spawnTimer = 0.6;

    // Leading relic trail straight down the center lane
    for (let i = 0; i < 4; i++) {
      this.relicItems.push({
        id: this.nextId++,
        lane: 0,
        z: 10 + i * 2.2,
        phase: i * 0.5,
      });
    }
    this.audio.setMusicActive(true);
    this.emitHud();
  }

  public togglePause(): void {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.audio.setMusicActive(false);
      this.audio.playButton();
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.lastTs = performance.now();
      this.audio.setMusicActive(true);
      this.audio.playButton();
    }
    this.emitHud();
  }

  public moveLane(dir: -1 | 1): void {
    if (this.state !== 'PLAYING') return;
    this.audio.unlock();
    const next = Math.max(-1, Math.min(1, this.targetLane + dir)) as -1 | 0 | 1;
    if (next !== this.targetLane) {
      this.targetLane = next;
      this.bankAngle = dir * 0.36;
      this.audio.playButton();
    }
  }

  public jump(): void {
    if (this.state !== 'PLAYING') return;
    this.audio.unlock();
    if (this.playerY <= 0.05) {
      this.playerVy = JUMP_VY;
      this.slideTimer = 0;
      this.audio.playJump();
      this.spawnBurst(this.laneX, 0.1, PLAYER_Z, '#f2d3a8', 6, false);
    }
  }

  public slide(): void {
    if (this.state !== 'PLAYING') return;
    this.audio.unlock();
    this.slideTimer = 0.55;
    if (this.playerY > 0.1) {
      this.playerVy = -8.5; // fast drop into slide!
    }
    this.audio.playSlide();
    this.spawnBurst(this.laneX, 0.1, PLAYER_Z, '#e8bd8e', 5, false);
  }

  public dash(): void {
    if (this.state !== 'PLAYING') return;
    if (this.dashCharge < 100 || this.dashTimer > 0) return;
    this.audio.unlock();
    this.dashCharge = 0;
    this.dashTimer = DASH_TIME;
    this.invulnTimer = Math.max(this.invulnTimer, DASH_TIME + 0.12);
    this.flashAlpha = 0.16;
    this.triggerShake(0.16, 3.2);
    this.audio.playDash();
    this.spawnBurst(this.laneX, this.playerY + 0.5, PLAYER_Z, '#ffe066', 12, true);
    this.emitHud();
  }

  private getZone(): ZonePalette {
    const idx = Math.floor(this.distance / 180) % ZONES_25D.length;
    return ZONES_25D[idx];
  }

  private project(wx: number, wy: number, z: number): { sx: number; sy: number; scale: number } {
    const safeZ = Math.max(0.25, z);
    const scale = this.fov / (safeZ * 1.15 + 1.2);
    const cx = this.width * 0.5;
    const laneSpacing = 1.05;
    const camH = 1.95;
    return {
      sx: cx + wx * laneSpacing * scale,
      sy: this.horizonY + (camH - wy) * scale,
      scale,
    };
  }

  private triggerShake(dur: number, amt: number): void {
    if (!this.graphics.screenShake) return;
    this.shakeTimer = Math.max(this.shakeTimer, dur);
    this.shakeAmt = Math.max(this.shakeAmt, amt);
  }

  private spawnBurst(
    wx: number,
    wy: number,
    wz: number,
    color: string,
    count: number,
    glow: boolean
  ): void {
    if (this.graphics.particles === 'off') return;
    const n = this.graphics.particles === 'reduced' ? Math.ceil(count * 0.5) : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 2.2;
      this.particles.push({
        x: wx,
        y: wy,
        z: wz,
        vx: Math.cos(a) * spd,
        vy: 1 + Math.random() * 2.5,
        vz: (Math.random() - 0.5) * 2.2,
        size: Math.random() > 0.5 ? 3 : 2,
        color,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        glow,
      });
    }
  }

  private update(dt: number): void {
    this.time += dt;
    if (this.state !== 'PLAYING') return;

    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);
    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      return;
    }

    const baseSpd = Math.min(16.5, 8.4 + this.distance * 0.012);
    this.speed = this.dashTimer > 0 ? baseSpd * 1.55 : baseSpd;
    const dz = this.speed * dt;
    this.worldZ += dz;
    this.distance += dz * 2.1;
    this.score += dz * 12 * (1 + (this.combo - 1) * 0.25);
    this.runTime += dt * (this.speed / 8.4);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
    } else {
      this.dashCharge = Math.min(100, this.dashCharge + dt * 14);
    }
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.slideTimer > 0) this.slideTimer = Math.max(0, this.slideTimer - dt);

    // Spring-smoothed 2.5D lane dodging + banking lean
    const laneDiff = this.targetLane - this.laneX;
    this.laneX += laneDiff * Math.min(1, dt * 16);
    this.bankAngle += (laneDiff * 0.38 - this.bankAngle) * Math.min(1, dt * 14);

    // Vertical jump arc
    if (this.playerY > 0 || this.playerVy > 0) {
      this.playerVy -= GRAVITY * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.playerVy = 0;
        this.audio.playLand();
        this.spawnBurst(this.laneX, 0.05, PLAYER_Z, '#e8bd8e', 5, false);
      }
    }

    // Recycle canyon wall props
    for (const p of this.sideProps) {
      p.z -= dz;
      if (p.z < 0.8) {
        p.z += MAX_Z;
      }
    }

    // Spawn new 2.5D waves
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnWave();
      this.spawnTimer = Math.max(0.55, 1.25 - this.distance * 0.0005);
    }

    // Update obstacles & 3D lane collision
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      o.z -= dz * o.speedMul;
      if (o.z < 0.4) {
        this.obstacles.splice(i, 1);
        continue;
      }

      if (!o.smashed && !o.hit && Math.abs(o.z - PLAYER_Z) < 0.56) {
        if (Math.abs(o.lane - this.laneX) < 0.54) {
          if (this.dashTimer > 0) {
            o.smashed = true;
            this.score += 75 * this.combo;
            this.hitstop = 0.03;
            this.triggerShake(0.14, 3);
            this.audio.playSmash();
            this.spawnBurst(o.lane, 0.6, o.z, '#ffe066', 12, true);
          } else if (o.kind === 'beam' && this.slideTimer > 0) {
            // Slid cleanly underneath the overhead beam!
          } else if (o.kind !== 'beam' && this.playerY > 0.72) {
            // Jumped cleanly over the obstacle!
          } else if (this.invulnTimer <= 0) {
            o.hit = true;
            this.takeDamage(
              o.kind === 'cactus'
                ? 'Impaled on a 2.5D saguaro'
                : o.kind === 'boulder'
                  ? 'Flattened by a rolling boulder'
                  : o.kind === 'beam'
                    ? 'Clipped an overhead beam'
                    : o.kind === 'rock'
                      ? 'Crashed into a crystal rock'
                      : 'Smashed into a canyon crate'
            );
          }
        }
      }
    }

    // Update relics
    for (let i = this.relicItems.length - 1; i >= 0; i--) {
      const r = this.relicItems[i];
      r.z -= dz;
      if (r.z < 0.4) {
        this.relicItems.splice(i, 1);
        continue;
      }
      if (Math.abs(r.z - PLAYER_Z) < 0.72 && Math.abs(r.lane - this.laneX) < 0.58) {
        this.relics += 1;
        this.combo = this.comboTimer > 0 ? Math.min(5, this.combo + 1) : 1;
        this.comboTimer = 2.6;
        this.score += 20 * this.combo;
        this.dashCharge = Math.min(100, this.dashCharge + 8);
        this.audio.playRelic(this.combo);
        this.spawnBurst(r.lane, 0.55, r.z, '#ffe066', 6, true);
        this.relicItems.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 9 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
    }

    this.emitAccum += dt;
    if (this.emitAccum >= 0.06) {
      this.emitAccum = 0;
      this.emitHud();
    }
  }

  private spawnWave(): void {
    const lanes: (-1 | 0 | 1)[] = [-1, 0, 1];
    // Shuffle lanes cleanly
    for (let i = lanes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
    }

    const blockCount = this.distance > 120 && Math.random() < 0.55 ? 2 : 1;
    const kinds: Obs25DKind[] = ['cactus', 'crate', 'boulder', 'beam', 'rock'];
    for (let i = 0; i < blockCount; i++) {
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      this.obstacles.push({
        id: this.nextId++,
        kind,
        lane: lanes[i],
        z: MAX_Z,
        speedMul: kind === 'boulder' ? 1.32 : 1,
        phase: Math.random() * 6,
      });
    }

    // Always place a rewarding relic ribbon in the open safe lane!
    const safeLane = lanes[blockCount];
    if (safeLane !== undefined && Math.random() < 0.8) {
      const count = 3 + (Math.random() > 0.5 ? 1 : 0);
      for (let k = 0; k < count; k++) {
        this.relicItems.push({
          id: this.nextId++,
          lane: safeLane,
          z: MAX_Z - 1.5 + k * 1.4,
          phase: k * 0.6,
        });
      }
    }
  }

  private takeDamage(reason: string): void {
    this.hearts -= 1;
    this.combo = 1;
    this.comboTimer = 0;
    this.hitstop = 0.065;
    this.flashAlpha = 0.28;
    this.triggerShake(0.28, 4.5);
    this.spawnBurst(this.laneX, this.playerY + 0.6, PLAYER_Z, '#ff5c5c', 14, true);

    if (this.hearts <= 0) {
      this.hearts = 0;
      this.state = 'GAME_OVER';
      this.deathReason = reason;
      this.audio.setMusicActive(false);
      this.audio.playGameOver();
      const finalScore = Math.floor(this.score);
      if (finalScore > this.highScore) {
        this.highScore = finalScore;
        this.isNewRecord = true;
        try {
          localStorage.setItem(BEST_KEY, String(finalScore));
        } catch {
          // ignore storage quota errors
        }
      }
    } else {
      this.invulnTimer = 1.2;
      this.audio.playHit();
    }
    this.emitHud();
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const hy = this.horizonY;
    const zone = this.getZone();

    ctx.save();
    if (this.shakeTimer > 0) {
      ctx.translate(
        Math.round((Math.random() - 0.5) * 2 * this.shakeAmt),
        Math.round((Math.random() - 0.5) * 2 * this.shakeAmt)
      );
    }

    // 1. Sky gradient & glowing sun/moon at vanishing point
    const sky = ctx.createLinearGradient(0, 0, 0, hy);
    sky.addColorStop(0, zone.skyTop);
    sky.addColorStop(0.55, zone.skyMid);
    sky.addColorStop(1, zone.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, hy + 2);

    const sunX = Math.round(w * 0.5);
    const sunY = Math.round(hy * 0.84);
    const sunR = Math.min(28, Math.round(hy * 0.34));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawAdditiveGlow(ctx, sunX, sunY, sunR * 3.8, zone.sunRgb[0], zone.sunRgb[1], zone.sunRgb[2], 0.32);
    ctx.restore();
    ctx.fillStyle = zone.sun;
    for (let dy = -sunR; dy <= sunR; dy += 2) {
      const span = Math.floor(Math.sqrt(sunR * sunR - dy * dy));
      ctx.fillRect(sunX - span, sunY + dy, span * 2, 2);
    }

    // 2. Distant mesa horizon silhouettes
    ctx.fillStyle = zone.mesaFar;
    for (let i = -3; i <= 3; i++) {
      const mx = Math.round(w * 0.5 + i * 68);
      const mh = 18 + Math.abs(Math.sin(i * 2.1)) * 22;
      ctx.fillRect(mx - 28, hy - mh, 56, mh + 2);
      ctx.fillRect(mx - 18, hy - mh - 6, 36, 8);
    }

    // 3. Abyss backdrop below horizon
    ctx.fillStyle = zone.wallShade;
    ctx.fillRect(0, hy, w, h - hy);

    // 4. Perspective 3-Lane Canyon Road (alternating depth bands!)
    const segCount = 16;
    const zOffset = this.worldZ % 1.4;
    for (let i = segCount; i >= 0; i--) {
      const zFar = i * 1.4 + (1.4 - zOffset) + 0.5;
      const zNear = Math.max(0.4, zFar - 1.4);
      const pFL = this.project(-1.62, 0, zFar);
      const pFR = this.project(1.62, 0, zFar);
      const pNL = this.project(-1.62, 0, zNear);
      const pNR = this.project(1.62, 0, zNear);
      const bandIdx = Math.floor((this.worldZ + zFar) / 1.4);

      ctx.fillStyle = bandIdx % 2 === 0 ? zone.roadA : zone.roadB;
      ctx.beginPath();
      ctx.moveTo(pFL.sx, pFL.sy);
      ctx.lineTo(pFR.sx, pFR.sy);
      ctx.lineTo(pNR.sx, pNR.sy);
      ctx.lineTo(pNL.sx, pNL.sy);
      ctx.closePath();
      ctx.fill();

      // Side curb glow lip
      ctx.fillStyle = zone.roadEdge;
      ctx.beginPath();
      ctx.moveTo(pFL.sx, pFL.sy);
      ctx.lineTo(pFL.sx + (pFR.sx - pFL.sx) * 0.035, pFL.sy);
      ctx.lineTo(pNL.sx + (pNR.sx - pNL.sx) * 0.035, pNL.sy);
      ctx.lineTo(pNL.sx, pNL.sy);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(pFR.sx, pFR.sy);
      ctx.lineTo(pFR.sx - (pFR.sx - pFL.sx) * 0.035, pFR.sy);
      ctx.lineTo(pNR.sx - (pNR.sx - pNL.sx) * 0.035, pNR.sy);
      ctx.lineTo(pNR.sx, pNR.sy);
      ctx.closePath();
      ctx.fill();

      // Two lane divider stripes
      if (bandIdx % 2 === 0) {
        ctx.fillStyle = zone.laneLine;
        for (const lx of [-0.52, 0.52]) {
          const dFL = this.project(lx - 0.03, 0, zFar);
          const dFR = this.project(lx + 0.03, 0, zFar);
          const dNL = this.project(lx - 0.03, 0, zNear);
          const dNR = this.project(lx + 0.03, 0, zNear);
          ctx.beginPath();
          ctx.moveTo(dFL.sx, dFL.sy);
          ctx.lineTo(dFR.sx, dFR.sy);
          ctx.lineTo(dNR.sx, dNR.sy);
          ctx.lineTo(dNL.sx, dNL.sy);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // 5. Flanking 2.5D Canyon Side Walls (sorted far-to-near)
    const wallProps = [...this.sideProps].sort((a, b) => b.z - a.z);
    for (const wp of wallProps) {
      this.drawWallProp(ctx, wp, zone);
    }

    // 6. Soft horizon atmospheric fog separating far vista from track
    const fogGrad = ctx.createLinearGradient(0, hy - 14, 0, hy + 46);
    fogGrad.addColorStop(0, zone.fog);
    fogGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fogGrad;
    ctx.fillRect(0, hy - 14, w, 60);

    // 7. Depth-sorted 2.5D Entities (far -> near) + Runner at PLAYER_Z!
    type DrawItem = { z: number; fn: () => void };
    const queue: DrawItem[] = [];

    for (const r of this.relicItems) {
      queue.push({ z: r.z, fn: () => this.drawRelic25D(ctx, r) });
    }
    for (const o of this.obstacles) {
      if (o.smashed) continue;
      queue.push({ z: o.z, fn: () => this.drawObstacle25D(ctx, o) });
    }
    queue.push({ z: PLAYER_Z, fn: () => this.drawRunner25D(ctx, zone) });
    for (const p of this.particles) {
      queue.push({
        z: p.z,
        fn: () => {
          const pt = this.project(p.x, p.y, p.z);
          const a = Math.min(1, p.life / p.maxLife);
          ctx.globalAlpha = a;
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(pt.sx), Math.round(pt.sy), p.size, p.size);
          ctx.globalAlpha = 1;
        },
      });
    }

    queue.sort((a, b) => b.z - a.z);
    for (const item of queue) item.fn();

    // 8. Dash perspective warp lines!
    if (this.dashTimer > 0) {
      ctx.strokeStyle = 'rgba(255, 244, 184, 0.55)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8 + this.time * 4;
        const r0 = 36 + ((this.time * 180 + i * 23) % 70);
        const r1 = r0 + 26;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + Math.cos(ang) * r0, hy + Math.sin(ang) * r0 * 0.65);
        ctx.lineTo(w * 0.5 + Math.cos(ang) * r1, hy + Math.sin(ang) * r1 * 0.65);
        ctx.stroke();
      }
    }

    if (this.flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 240, 200, ${this.flashAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  private drawWallProp(ctx: CanvasRenderingContext2D, wp: Prop25D, zone: ZonePalette): void {
    const base = this.project(wp.side * 2.18, 0, wp.z);
    const pw = Math.max(6, Math.round(base.scale * 0.92));
    const ph = Math.max(10, Math.round(base.scale * wp.h));
    const x = Math.round(wp.side === -1 ? base.sx - pw : base.sx);
    const y = Math.round(base.sy - ph);

    // 2.5D sandstone canyon pillar block (front + top + lit inner edge)
    ctx.fillStyle = zone.wallShade;
    ctx.fillRect(x, y, pw, ph);
    ctx.fillStyle = zone.wallMain;
    ctx.fillRect(x + (wp.side === -1 ? 0 : 2), y, Math.max(2, pw - 2), ph);
    ctx.fillStyle = zone.wallTop;
    ctx.fillRect(x - 1, y, pw + 2, Math.max(2, Math.round(ph * 0.14)));
    ctx.fillStyle = zone.wallRim;
    ctx.fillRect(wp.side === -1 ? x + pw - 2 : x, y, 2, ph);

    if (wp.kind === 'brazier' && wp.z < 16) {
      const bx = wp.side === -1 ? x + pw + 2 : x - 2;
      const by = y + Math.round(ph * 0.42);
      const flick = Math.sin(this.time * 14 + wp.z);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawAdditiveGlow(
        ctx,
        bx,
        by,
        Math.max(8, base.scale * 0.72),
        zone.torchRgb[0],
        zone.torchRgb[1],
        zone.torchRgb[2],
        0.34
      );
      ctx.restore();
      ctx.fillStyle = `rgb(${zone.torchRgb[0]},${zone.torchRgb[1]},${zone.torchRgb[2]})`;
      ctx.fillRect(Math.round(bx - 2), Math.round(by - 4 - (flick > 0 ? 1 : 0)), 4, 5);
    } else if (wp.kind === 'banner' && wp.z < 15) {
      const wave = Math.round(Math.sin(this.time * 8 + wp.z) * 2);
      ctx.fillStyle = zone.isNight ? '#237994' : '#d9482e';
      ctx.fillRect(
        wp.side === -1 ? x + pw - 1 : x - 4,
        y + Math.round(ph * 0.25) + wave,
        5,
        Math.max(6, Math.round(ph * 0.35))
      );
    }
  }

  private drawRelic25D(ctx: CanvasRenderingContext2D, r: Relic25D): void {
    const bob = Math.sin(this.time * 6 + r.phase) * 0.12;
    const gnd = this.project(r.lane, 0, r.z);
    const pt = this.project(r.lane, 0.58 + bob, r.z);
    const sz = Math.max(4, Math.round(pt.scale * 0.32));

    // Soft glowing shadow pool on lane floor
    ctx.fillStyle = 'rgba(255, 224, 102, 0.28)';
    ctx.fillRect(Math.round(gnd.sx - sz * 0.7), Math.round(gnd.sy - 1), Math.round(sz * 1.4), 3);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawAdditiveGlow(ctx, pt.sx, pt.sy, sz * 1.8, 255, 210, 72, 0.38);
    ctx.restore();

    const ox = Math.round(pt.sx);
    const oy = Math.round(pt.sy);
    ctx.fillStyle = '#140c14';
    ctx.fillRect(ox - sz, oy - sz, sz * 2, sz * 2);
    ctx.fillStyle = '#ffaa1d';
    ctx.fillRect(ox - sz + 1, oy - sz + 1, sz * 2 - 2, sz * 2 - 2);
    ctx.fillStyle = '#fffce6';
    ctx.fillRect(ox - Math.max(1, Math.floor(sz * 0.4)), oy - Math.max(1, Math.floor(sz * 0.4)), Math.max(2, Math.floor(sz * 0.8)), Math.max(2, Math.floor(sz * 0.8)));
  }

  private drawObstacle25D(ctx: CanvasRenderingContext2D, o: Obs25D): void {
    const gnd = this.project(o.lane, 0, o.z);
    const s = gnd.scale;
    const cx = Math.round(gnd.sx);
    const gy = Math.round(gnd.sy);

    // Contact shadow
    ctx.fillStyle = 'rgba(12, 6, 14, 0.48)';
    ctx.fillRect(cx - Math.round(s * 0.42), gy - 1, Math.round(s * 0.84), Math.max(2, Math.round(s * 0.14)));

    if (o.kind === 'cactus') {
      const cw = Math.max(6, Math.round(s * 0.4));
      const ch = Math.max(12, Math.round(s * 1.05));
      const top = gy - ch;
      // Bright readability outline
      ctx.fillStyle = '#ccf7c6';
      ctx.fillRect(cx - Math.round(cw * 0.5) - 1, top - 1, cw + 2, ch + 2);
      ctx.fillRect(cx - Math.round(cw * 0.95) - 1, top + Math.round(ch * 0.25) - 1, Math.round(cw * 0.5) + 2, Math.round(ch * 0.35) + 2);
      ctx.fillRect(cx + Math.round(cw * 0.45) - 1, top + Math.round(ch * 0.38) - 1, Math.round(cw * 0.5) + 2, Math.round(ch * 0.3) + 2);
      // Extruded 2.5D cactus body
      ctx.fillStyle = '#140c14';
      ctx.fillRect(cx - Math.round(cw * 0.5), top, cw, ch);
      ctx.fillStyle = '#2e7849';
      ctx.fillRect(cx - Math.round(cw * 0.4), top + 1, Math.round(cw * 0.8), ch - 2);
      ctx.fillStyle = '#62c77c';
      ctx.fillRect(cx - Math.round(cw * 0.4), top + 1, Math.max(2, Math.round(cw * 0.35)), ch - 2);
      ctx.fillStyle = '#62c77c';
      ctx.fillRect(cx - Math.round(cw * 0.9), top + Math.round(ch * 0.26), Math.round(cw * 0.45), Math.round(ch * 0.32));
      ctx.fillRect(cx + Math.round(cw * 0.45), top + Math.round(ch * 0.4), Math.round(cw * 0.45), Math.round(ch * 0.26));
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(cx - 2, top - 2, 4, 3);
      return;
    }

    if (o.kind === 'crate') {
      const bw = Math.max(10, Math.round(s * 0.82));
      const bh = Math.max(9, Math.round(s * 0.7));
      const depth = Math.max(3, Math.round(bh * 0.32));
      const left = cx - Math.round(bw * 0.5);
      const top = gy - bh;
      // Top extruded plank face (gives strong 2.5D depth!)
      ctx.fillStyle = '#cc7b47';
      ctx.beginPath();
      ctx.moveTo(left + 3, top - depth);
      ctx.lineTo(left + bw - 3, top - depth);
      ctx.lineTo(left + bw, top);
      ctx.lineTo(left, top);
      ctx.closePath();
      ctx.fill();
      // Front face
      ctx.fillStyle = '#140c14';
      ctx.fillRect(left, top, bw, bh);
      ctx.fillStyle = '#8f4b2c';
      ctx.fillRect(left + 2, top + 2, bw - 4, bh - 4);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(cx - 1, top + 3, 2, bh - 6);
      ctx.fillRect(left + 3, top + Math.round(bh * 0.5), bw - 6, 2);
      return;
    }

    if (o.kind === 'rock') {
      const rw = Math.max(10, Math.round(s * 0.74));
      const rh = Math.max(10, Math.round(s * 0.82));
      const top = gy - rh;
      // Bright light outline so rock pops cleanly against dark road/walls
      ctx.fillStyle = '#c9f2ff';
      ctx.fillRect(cx - Math.round(rw * 0.5) - 1, top + Math.round(rh * 0.25) - 1, rw + 2, Math.round(rh * 0.75) + 2);
      ctx.fillRect(cx - Math.round(rw * 0.3) - 1, top - 1, Math.round(rw * 0.6) + 2, Math.round(rh * 0.5) + 2);
      ctx.fillStyle = '#140c14';
      ctx.fillRect(cx - Math.round(rw * 0.5), top + Math.round(rh * 0.26), rw, Math.round(rh * 0.74));
      ctx.fillStyle = '#6e5c7a';
      ctx.fillRect(cx - Math.round(rw * 0.42), top + Math.round(rh * 0.32), Math.round(rw * 0.84), Math.round(rh * 0.62));
      ctx.fillStyle = '#a995ba';
      ctx.fillRect(cx - Math.round(rw * 0.3), top + 2, Math.round(rw * 0.35), Math.round(rh * 0.5));
      ctx.fillStyle = '#72eaff';
      ctx.fillRect(cx - 1, top + 2, Math.max(2, Math.round(rw * 0.2)), Math.max(3, Math.round(rh * 0.35)));
      return;
    }

    if (o.kind === 'boulder') {
      const bounce = Math.abs(Math.sin(this.time * 7 + o.phase)) * s * 0.14;
      const r = Math.max(6, Math.round(s * 0.4));
      const by = Math.round(gy - r - bounce);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawAdditiveGlow(ctx, cx, by, r * 1.9, 255, 118, 36, 0.34);
      ctx.restore();
      ctx.fillStyle = '#f5dec9';
      ctx.fillRect(cx - r - 1, by - r + 1, r * 2 + 2, r * 2 - 2);
      ctx.fillStyle = '#140c14';
      ctx.fillRect(cx - r, by - r + 2, r * 2, r * 2 - 4);
      ctx.fillStyle = '#5e4e58';
      ctx.fillRect(cx - r + 2, by - r + 3, r * 2 - 4, r * 2 - 6);
      ctx.fillStyle = '#ff9924';
      ctx.fillRect(cx - Math.round(r * 0.4), by - Math.round(r * 0.2), Math.round(r * 0.8), Math.max(2, Math.round(r * 0.35)));
      return;
    }

    // Overhead beam (slide underneath!)
    const bw = Math.max(14, Math.round(s * 0.96));
    const postH = Math.max(14, Math.round(s * 1.15));
    const beamH = Math.max(6, Math.round(s * 0.34));
    const left = cx - Math.round(bw * 0.5);
    const beamTop = gy - postH;
    // Support posts
    ctx.fillStyle = '#361e1a';
    ctx.fillRect(left, beamTop, Math.max(2, Math.round(bw * 0.12)), postH);
    ctx.fillRect(left + bw - Math.max(2, Math.round(bw * 0.12)), beamTop, Math.max(2, Math.round(bw * 0.12)), postH);
    // Bright striped slide-under beam
    ctx.fillStyle = '#140c14';
    ctx.fillRect(left - 2, beamTop, bw + 4, beamH);
    ctx.fillStyle = '#e85d2e';
    ctx.fillRect(left, beamTop + 2, bw, Math.max(2, beamH - 4));
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(left + 2, beamTop + 2, Math.round(bw * 0.25), Math.max(2, beamH - 4));
    ctx.fillRect(left + Math.round(bw * 0.6), beamTop + 2, Math.round(bw * 0.25), Math.max(2, beamH - 4));
  }

  private drawRunner25D(ctx: CanvasRenderingContext2D, zone: ZonePalette): void {
    const gnd = this.project(this.laneX, 0, PLAYER_Z);
    const body = this.project(this.laneX, this.playerY, PLAYER_Z);
    const s = gnd.scale;
    const isSliding = this.slideTimer > 0 && this.playerY <= 0.1;

    // Grounded 2.5D contact shadow that shrinks as you jump higher!
    const shScale = Math.max(0.45, 1 - this.playerY * 0.35);
    ctx.fillStyle = 'rgba(10, 5, 12, 0.58)';
    ctx.fillRect(
      Math.round(gnd.sx - s * 0.3 * shScale),
      Math.round(gnd.sy - 2),
      Math.round(s * 0.6 * shScale),
      5
    );

    if (this.invulnTimer > 0 && Math.floor(this.time * 16) % 2 === 0) return;

    const skin = this.skin;
    const ox = Math.round(body.sx);
    const oy = Math.round(body.sy);
    const h = isSliding ? Math.round(s * 0.44) : Math.round(s * 0.86);
    const w = Math.round(s * 0.46);
    const bob = isSliding ? 0 : Math.round(Math.abs(Math.sin(this.runTime * 14)) * 3);
    const stride = isSliding ? 0 : Math.round(Math.sin(this.runTime * 14) * 4);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(this.bankAngle);

    if (this.dashTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawAdditiveGlow(ctx, 0, -h * 0.5, w * 1.4, 255, 220, 110, 0.42);
      ctx.restore();
    }

    // Boots & animated striding legs viewed from behind!
    ctx.fillStyle = skin.boots;
    ctx.fillRect(-Math.round(w * 0.34), -8 + Math.max(0, stride), Math.round(w * 0.28), 8);
    ctx.fillRect(Math.round(w * 0.08), -8 + Math.max(0, -stride), Math.round(w * 0.28), 8);

    // Armored poncho / cloak back (extruded depth + golden hem trim!)
    ctx.fillStyle = '#140c14';
    ctx.fillRect(-Math.round(w * 0.54), -h + bob, Math.round(w * 1.08), Math.round(h * 0.78));
    ctx.fillStyle = skin.cloakDark;
    ctx.fillRect(-Math.round(w * 0.46), -h + 2 + bob, Math.round(w * 0.92), Math.round(h * 0.7));
    ctx.fillStyle = skin.cloakMain;
    ctx.fillRect(-Math.round(w * 0.42), -h + 2 + bob, Math.round(w * 0.84), Math.round(h * 0.52));
    // Sunlit shoulder rim
    ctx.fillStyle = zone.wallRim;
    ctx.fillRect(-Math.round(w * 0.42), -h + 2 + bob, Math.round(w * 0.84), 2);
    // Golden trim hem
    ctx.fillStyle = skin.cloakTrim;
    ctx.fillRect(-Math.round(w * 0.44), -Math.round(h * 0.34) + bob, Math.round(w * 0.88), 2);

    // Hooded head viewed from behind
    const hw = Math.round(w * 0.64);
    const hh = Math.round(h * 0.34);
    ctx.fillStyle = '#140c14';
    ctx.fillRect(-Math.round(hw * 0.5) - 1, -h - Math.round(hh * 0.6) + bob - 1, hw + 2, hh + 2);
    ctx.fillStyle = skin.cloakMain;
    ctx.fillRect(-Math.round(hw * 0.5), -h - Math.round(hh * 0.6) + bob, hw, hh);
    ctx.fillStyle = skin.cloakLight;
    ctx.fillRect(-Math.round(hw * 0.4), -h - Math.round(hh * 0.6) + bob, Math.round(hw * 0.8), 3);

    // Flowing twin scarf ribbons streaming straight back toward the camera!
    const wave = Math.round(Math.sin(this.time * 16) * 4);
    ctx.fillStyle = '#140c14';
    ctx.fillRect(-4 + wave, -h + 2 + bob, 8, 12);
    ctx.fillStyle = skin.scarfMain;
    ctx.fillRect(-3 + wave, -h + 3 + bob, 6, 10);
    ctx.fillStyle = skin.scarfDark;
    ctx.fillRect(-2 + wave + Math.round(wave * 0.5), -h + 9 + bob, 5, 7);

    ctx.restore();
  }

  private emitHud(): void {
    this.onHud({
      state: this.state,
      score: Math.floor(this.score),
      highScore: this.highScore,
      distance: Math.floor(this.distance),
      relics: this.relics,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      combo: this.combo,
      dashCharge: Math.floor(this.dashCharge),
      isDashing: this.dashTimer > 0,
      zoneName: this.getZone().name,
      isNewRecord: this.isNewRecord,
      deathReason: this.deathReason,
    });
  }
}
