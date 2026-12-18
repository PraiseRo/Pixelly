import { RetroAudio } from './audio';
import {
  drawAdditiveGlow,
  drawCollectible,
  drawObstacle,
  drawRunner,
  drawScarfTrail,
  drawWarningSign,
  setGlowEnabled,
} from './sprites';
import { loadSaveData, persistSaveData } from './storage';
import {
  RUNNER_SKINS,
  type Afterimage,
  type AmbientMote,
  type Collectible,
  type FloatingText,
  type GameMode,
  type GameState,
  type Gap,
  type GraphicsSettings,
  type HudSnapshot,
  type Obstacle,
  type Particle,
  type Platform,
  type PlatformStyle,
  type PowerUpId,
  type RunnerSkin,
  type SaveData,
  type Shockwave,
  type SkinId,
} from './types';

interface Cloud {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
}

interface Star {
  x: number;
  y: number;
  size: number;
  twinkle: number;
}

interface GroundProp {
  x: number;
  kind: 'slab' | 'tuft' | 'crack' | 'moss' | 'rubble';
  w: number;
}

interface ForegroundSilhouette {
  x: number;
  w: number;
  h: number;
  kind: 'rock' | 'grass' | 'pillar';
}

type LandmarkId = 'dunes' | 'mesa' | 'canyon' | 'cliff';

interface Palette {
  name: string;
  landmarkId: LandmarkId;
  isNight: boolean;
  platformStyle: PlatformStyle;
  skyTop: string;
  skyMid: string;
  skyLow: string;
  fog: string;
  sun: string;
  sunGlowRgb: [number, number, number];
  rayColor: string;
  rimColor: string;
  starAlpha: number;
  cloud: string;
  cloudRim: string;
  cloudShade: string;
  mesaFar: string;
  mesaMid: string;
  mesaNear: string;
  bannerColor: string;
  bannerTrim: string;
  torchRgb: [number, number, number];
  moteRgb: [number, number, number];
  groundHighlight: string;
  groundTop: string;
  groundMid: string;
  groundDeep: string;
  groundCliff: string;
  gapDark: string;
  moss: string;
}

const LANDMARK_LEN = 220;

const ZONES: Palette[] = [
  {
    name: 'Dunes',
    landmarkId: 'dunes',
    isNight: false,
    platformStyle: 'roof',
    skyTop: '#24588a',
    skyMid: '#5c93b8',
    skyLow: '#f0b878',
    fog: 'rgba(247, 200, 134, 0.24)',
    sun: '#fff6c2',
    sunGlowRgb: [255, 214, 118],
    rayColor: 'rgba(255, 232, 168, 0.085)',
    rimColor: '#ffeaa8',
    starAlpha: 0.0,
    cloud: '#fae4c8',
    cloudRim: '#fff9eb',
    cloudShade: '#c49b76',
    mesaFar: '#b8825a',
    mesaMid: '#945d3c',
    mesaNear: '#693c28',
    bannerColor: '#c94c2c',
    bannerTrim: '#ffe082',
    torchRgb: [255, 174, 66],
    moteRgb: [255, 228, 150],
    groundHighlight: '#ffd28a',
    groundTop: '#d98f4a',
    groundMid: '#8a4c28',
    groundDeep: '#47251b',
    groundCliff: '#261414',
    gapDark: '#120a0d',
    moss: '#5c9452',
  },
  {
    name: 'Mesa',
    landmarkId: 'mesa',
    isNight: false,
    platformStyle: 'mesa',
    skyTop: '#163554',
    skyMid: '#3d617a',
    skyLow: '#d47c50',
    fog: 'rgba(235, 148, 96, 0.24)',
    sun: '#ffe89c',
    sunGlowRgb: [255, 178, 88],
    rayColor: 'rgba(255, 208, 130, 0.09)',
    rimColor: '#ffd485',
    starAlpha: 0.14,
    cloud: '#edc2a2',
    cloudRim: '#ffecd1',
    cloudShade: '#7d5048',
    mesaFar: '#6e3d42',
    mesaMid: '#7a3b2e',
    mesaNear: '#47201e',
    bannerColor: '#d9482e',
    bannerTrim: '#ffd966',
    torchRgb: [255, 146, 48],
    moteRgb: [255, 202, 118],
    groundHighlight: '#f2a463',
    groundTop: '#b85c34',
    groundMid: '#6b2f24',
    groundDeep: '#361817',
    groundCliff: '#1e0e12',
    gapDark: '#0f070c',
    moss: '#467a4e',
  },
  {
    name: 'Canyon Wall',
    landmarkId: 'canyon',
    isNight: false,
    platformStyle: 'ledge',
    skyTop: '#1f132e',
    skyMid: '#612238',
    skyLow: '#cc583d',
    fog: 'rgba(235, 104, 62, 0.24)',
    sun: '#ffcc66',
    sunGlowRgb: [255, 118, 56],
    rayColor: 'rgba(255, 142, 74, 0.09)',
    rimColor: '#ffb570',
    starAlpha: 0.42,
    cloud: '#cf7461',
    cloudRim: '#ffbe8a',
    cloudShade: '#4a2333',
    mesaFar: '#47223b',
    mesaMid: '#521f2d',
    mesaNear: '#2b121b',
    bannerColor: '#e85d2e',
    bannerTrim: '#ffe082',
    torchRgb: [255, 116, 36],
    moteRgb: [255, 148, 66],
    groundHighlight: '#e88b58',
    groundTop: '#9c482d',
    groundMid: '#522422',
    groundDeep: '#2b1217',
    groundCliff: '#170a10',
    gapDark: '#0c050a',
    moss: '#4c5e3a',
  },
  {
    name: 'Cliff Top',
    landmarkId: 'cliff',
    isNight: true,
    platformStyle: 'ledge',
    skyTop: '#07101f',
    skyMid: '#11253d',
    skyLow: '#23435c',
    fog: 'rgba(92, 178, 204, 0.16)',
    sun: '#e6f9ff',
    sunGlowRgb: [130, 224, 248],
    rayColor: 'rgba(130, 226, 250, 0.075)',
    rimColor: '#9af0ff',
    starAlpha: 0.98,
    cloud: '#33536b',
    cloudRim: '#7bc3d6',
    cloudShade: '#152536',
    mesaFar: '#16293d',
    mesaMid: '#192438',
    mesaNear: '#0f1624',
    bannerColor: '#237994',
    bannerTrim: '#9ef6ff',
    torchRgb: [72, 232, 214],
    moteRgb: [128, 248, 232],
    groundHighlight: '#86b5c2',
    groundTop: '#455966',
    groundMid: '#252f3d',
    groundDeep: '#151b26',
    groundCliff: '#0c1018',
    gapDark: '#05070c',
    moss: '#2c7d78',
  },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return `rgb(${Math.round(r1 + (r2 - r1) * t)},${Math.round(
    g1 + (g2 - g1) * t
  )},${Math.round(b1 + (b2 - b1) * t)})`;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    Math.round(lerpNum(a[0], b[0], t)),
    Math.round(lerpNum(a[1], b[1], t)),
    Math.round(lerpNum(a[2], b[2], t)),
  ];
}

const GRAVITY = 860;
const JUMP_VELOCITY = -318;
const DOUBLE_JUMP_VELOCITY = -278;
const FAST_FALL_VELOCITY = 425;
const COYOTE_TIME = 0.105;
const JUMP_BUFFER_TIME = 0.125;
const DASH_DURATION = 0.34;
const BASE_SPEED = 165;
const MAX_SPEED = 325;
const PIXELS_PER_METER = 18;

export class CanyonRunnerEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private audio: RetroAudio;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private hudEmitAccum = 0;
  private time = 0;

  // Adaptive pixel resolution
  private width = 480;
  private height = 286;
  private groundY = 194;
  private tunnelRoofY = 206;
  private tunnelFloorY = 258;
  private playerX = 76;

  private save: SaveData;

  private state: GameState = 'TITLE';
  private score = 0;
  private distance = 0;
  private relicsRun = 0;
  private hearts = 3;
  private maxHearts = 3;
  private combo = 1;
  private comboTimer = 0;
  private bestComboRun = 1;
  private dashCharge = 45;
  private dashTimer = 0;
  private holdDashing = false;
  private invulnTimer = 0;
  private hasShield = false;
  private sandShieldActive = false;
  private powerUpSlots: (PowerUpId | null)[] = [null, null];
  private slotOrder: [number, number] = [0, 0];
  private slotSeq = 0;
  private magnetTimer = 0;
  private isNewRecord = false;
  private deathReason = '';

  // Burrow (two-layer surface / underground)
  private underground = false;
  private air = 100; // 0..100
  private burrowBoostTimer = 0;
  private burrowPendingDive = false;
  private lowAirWarned = false;

  // Landmark section banner
  private lastZoneIndex = -1;
  private landmarkBanner = '';
  private landmarkBannerTimer = 0;

  // Feel & squash-stretch
  private hitstopTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private flashAlpha = 0;
  private speed = BASE_SPEED;
  private worldX = 0;

  // Player physics
  private playerY = 194;
  private prevPlayerY = 194;
  private playerVy = 0;
  private grounded = true;
  private onPlatform = false;
  private jumpsUsed = 0;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private vaultGraceTimer = 0;
  private sliding = false;
  private slideHeld = false;
  private jumpHeld = false;
  private runTime = 0;
  private scaleX = 1;
  private scaleY = 1;
  private scarf: { x: number; y: number }[] = [];
  private scarfSub: { x: number; y: number }[] = [];

  // Entities & atmosphere
  private nextId = 1;
  private obstacles: Obstacle[] = [];
  private gaps: Gap[] = [];
  private platforms: Platform[] = [];
  private collectibles: Collectible[] = [];
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private afterimages: Afterimage[] = [];
  private popups: FloatingText[] = [];
  private clouds: Cloud[] = [];
  private stars: Star[] = [];
  private motes: AmbientMote[] = [];
  private groundProps: GroundProp[] = [];
  private fgSilhouettes: ForegroundSilhouette[] = [];
  private spawnCooldown = 120;
  private ugSpawnCooldown = 110;
  private patternsCount = 0;

  // Performance caches & automatic low-end FPS guard
  private vignetteCanvas: HTMLCanvasElement | null = null;
  private cachedSkyGrad: CanvasGradient | null = null;
  private cachedSkyKey = '';
  private cachedFogGrad: CanvasGradient | null = null;
  private cachedFogColor = '';
  private lowQuality = false;
  private slowFrameAccum = 0;
  private fastFrameAccum = 0;
  private detectedHz = 60;
  private hzSamples: number[] = [];
  private hzLocked = false;
  private lastRenderTime = 0;
  private fpsFrames = 0;
  private fpsTimer = 0;
  private currentFps = 60;
  private desktopMode = false;
  private shootingStars: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    len: number;
  }[] = [];
  private nextShootingStar = 2.8;

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snapshot: HudSnapshot) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;
    this.ctx.imageSmoothingEnabled = false;
    this.audio = new RetroAudio();
    this.save = loadSaveData();
    this.audio.setMuted(this.save.muted);
    this.audio.setMusicEnabled(this.save.musicEnabled);
    this.applyGlowState();
    this.onHudUpdate = onHudUpdate;

    this.resize();
    this.initBackdrop();
    this.resetWorldEntities(true);
    this.emitHud();
  }

  private getEffectiveQuality(): 'low' | 'medium' | 'high' {
    const q = this.save.graphics.quality;
    if (q !== 'auto') return q;
    return this.lowQuality ? 'low' : 'high';
  }

  private isPcHigh(): boolean {
    return (
      this.desktopMode &&
      this.save.graphics.lighting &&
      this.getEffectiveQuality() === 'high'
    );
  }

  private applyGlowState(): void {
    const eff = this.getEffectiveQuality();
    setGlowEnabled(this.save.graphics.lighting && eff !== 'low');
  }

  public getSave(): SaveData {
    return {
      ...this.save,
      graphics: { ...this.save.graphics },
    };
  }

  public updateGraphics(partial: Partial<GraphicsSettings>): void {
    this.save.graphics = { ...this.save.graphics, ...partial };
    if (partial.quality === 'auto') {
      this.lowQuality = false;
      this.slowFrameAccum = 0;
      this.fastFrameAccum = 0;
    }
    this.applyGlowState();
    persistSaveData(this.save);
    this.emitHud();
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    this.lastRenderTime = this.lastTimestamp;
    const tick = (now: number) => {
      // Detect native display refresh rate once (e.g., 60Hz, 90Hz, 120Hz)
      const vsyncDt = now - this.lastTimestamp;
      this.lastTimestamp = now;
      if (!this.hzLocked && vsyncDt > 4 && vsyncDt < 35) {
        this.hzSamples.push(vsyncDt);
        if (this.hzSamples.length >= 24) {
          const sorted = [...this.hzSamples].sort((a, b) => a - b);
          const medianMs = sorted[Math.floor(sorted.length / 2)];
          const rawHz = 1000 / medianMs;
          if (rawHz >= 112) this.detectedHz = 120;
          else if (rawHz >= 82) this.detectedHz = 90;
          else if (rawHz >= 70) this.detectedHz = 75;
          else this.detectedHz = 60;
          this.hzLocked = true;
          this.emitHud();
        }
      }

      // Frame rate pacing (supports 30, 60, 90, and Auto capped at 90Hz)
      const capSetting = this.save.graphics.fpsCap;
      const targetFps =
        capSetting === 'auto' ? Math.min(90, this.detectedHz) : capSetting;
      const minIntervalMs = 1000 / targetFps - 1.5; // slight tolerance for vsync alignment
      const elapsedSinceRender = now - this.lastRenderTime;
      if (elapsedSinceRender < minIntervalMs) {
        this.rafId = window.requestAnimationFrame(tick);
        return;
      }

      const rawDt = elapsedSinceRender / 1000;
      this.lastRenderTime = now;

      // Measure actual delivered FPS every 0.5s
      this.fpsFrames += 1;
      this.fpsTimer += rawDt;
      if (this.fpsTimer >= 0.5) {
        this.currentFps = Math.min(999, Math.round(this.fpsFrames / this.fpsTimer));
        this.fpsFrames = 0;
        this.fpsTimer = 0;
      }

      // Auto-guard: drop secondary effects only when Quality === 'auto' and FPS sags
      if (this.save.graphics.quality === 'auto' && this.state === 'PLAYING' && rawDt < 0.2) {
        if (rawDt > 0.024) {
          this.slowFrameAccum += rawDt;
          this.fastFrameAccum = 0;
          if (!this.lowQuality && this.slowFrameAccum > 1.4) {
            this.lowQuality = true;
            this.applyGlowState();
          }
        } else {
          this.fastFrameAccum += rawDt;
          this.slowFrameAccum = Math.max(0, this.slowFrameAccum - rawDt * 0.5);
          if (this.lowQuality && this.fastFrameAccum > 5) {
            this.lowQuality = false;
            this.applyGlowState();
          }
        }
      }

      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      this.update(dt);
      this.render();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.audio.stopMusic();
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    const vw = parent ? parent.clientWidth : window.innerWidth;
    const vh = parent ? parent.clientHeight : window.innerHeight;
    if (vw <= 0 || vh <= 0) return;

    const aspect = vw / vh;
    if (aspect < 0.85) {
      this.width = 248;
      this.height = Math.max(320, Math.round(this.width / aspect));
      this.groundY = Math.round(this.height * 0.62);
      this.tunnelRoofY = this.groundY + 10;
      this.tunnelFloorY = this.tunnelRoofY + 52;
      this.playerX = 58;
    } else if (aspect < 1.35) {
      this.width = 336;
      this.height = Math.round(this.width / aspect);
      this.groundY = this.height - 76;
      this.tunnelRoofY = this.groundY + 10;
      this.tunnelFloorY = this.tunnelRoofY + 48;
      this.playerX = 68;
    } else {
      this.height = 236;
      this.width = Math.max(400, Math.round(this.height * aspect));
      this.groundY = this.height - 72;
      this.tunnelRoofY = this.groundY + 10;
      this.tunnelFloorY = this.tunnelRoofY + 48;
      this.playerX = Math.max(70, Math.round(this.width * 0.17));
    }

    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.ctx.imageSmoothingEnabled = false;

    this.desktopMode =
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: fine)').matches &&
      vw >= 860;

    if (this.underground) {
      this.playerY = this.tunnelFloorY;
    } else if (this.grounded) {
      this.playerY = this.groundY;
    } else {
      this.playerY = Math.min(this.playerY, this.groundY);
    }
    this.prevPlayerY = this.playerY;

    this.cachedSkyGrad = null;
    this.cachedSkyKey = '';
    this.cachedFogGrad = null;
    this.cachedFogColor = '';
    this.rebuildVignetteCanvas();
    this.initBackdrop();
    this.resetScarf();
  }

  private rebuildVignetteCanvas(): void {
    const c = document.createElement('canvas');
    c.width = this.width;
    c.height = this.height;
    const vctx = c.getContext('2d');
    if (vctx) {
      const vig = vctx.createRadialGradient(
        this.width * 0.5,
        this.groundY * 0.55,
        this.width * 0.25,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.72
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(10,5,14,0.42)');
      vctx.fillStyle = vig;
      vctx.fillRect(0, 0, this.width, this.height);
    }
    this.vignetteCanvas = c;
  }

  private initBackdrop(): void {
    this.clouds = [];
    const cloudCount = Math.max(7, Math.ceil(this.width / 72));
    for (let i = 0; i < cloudCount; i++) {
      this.clouds.push({
        x: Math.random() * (this.width + 90),
        y: 12 + Math.random() * Math.max(44, this.groundY * 0.44),
        w: 28 + Math.floor(Math.random() * 34),
        h: 8 + Math.floor(Math.random() * 6),
        speed: 5 + Math.random() * 11,
      });
    }

    this.stars = [];
    const starCount = Math.max(32, Math.floor((this.width * this.groundY) / 1800));
    for (let i = 0; i < starCount; i++) {
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * (this.groundY * 0.62),
        size: Math.random() > 0.88 ? 2 : 1,
        twinkle: Math.random() * Math.PI * 2,
      });
    }

    this.motes = [];
    const moteCount = Math.max(22, Math.floor(this.width / 16));
    for (let i = 0; i < moteCount; i++) {
      this.motes.push({
        x: Math.random() * this.width,
        y: Math.random() * (this.groundY + 18),
        vx: -10 - Math.random() * 22,
        vy: -6 - Math.random() * 14,
        size: Math.random() > 0.72 ? 2 : 1,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.35 + Math.random() * 0.55,
      });
    }

    this.groundProps = [];
    for (let x = 0; x < this.width + 120; x += 18) {
      const r = Math.random();
      this.groundProps.push({
        x: x + Math.random() * 8,
        kind:
          r < 0.35
            ? 'slab'
            : r < 0.6
              ? 'tuft'
              : r < 0.78
                ? 'moss'
                : r < 0.92
                  ? 'crack'
                  : 'rubble',
        w: 4 + Math.floor(Math.random() * 6),
      });
    }

    this.fgSilhouettes = [];
    for (let x = 0; x < this.width + 260; x += 110) {
      const r = Math.random();
      this.fgSilhouettes.push({
        x: x + Math.random() * 55,
        w: r < 0.5 ? 16 + Math.floor(Math.random() * 18) : 6 + Math.floor(Math.random() * 8),
        h: 12 + Math.floor(Math.random() * 16),
        kind: r < 0.5 ? 'rock' : r < 0.8 ? 'grass' : 'pillar',
      });
    }
  }

  private resetScarf(): void {
    this.scarf = [];
    this.scarfSub = [];
    for (let i = 0; i < 8; i++) {
      this.scarf.push({ x: this.playerX - i * 4, y: this.playerY - 19 });
    }
    for (let i = 0; i < 6; i++) {
      this.scarfSub.push({ x: this.playerX - i * 3.5, y: this.playerY - 16 });
    }
  }

  private resetWorldEntities(attractMode: boolean): void {
    this.obstacles = [];
    this.gaps = [];
    this.platforms = [];
    this.collectibles = [];
    this.particles = [];
    this.shockwaves = [];
    this.afterimages = [];
    this.popups = [];
    this.worldX = 0;
    this.speed = attractMode ? 132 : BASE_SPEED;
    this.playerY = this.groundY;
    this.prevPlayerY = this.groundY;
    this.playerVy = 0;
    this.grounded = true;
    this.onPlatform = false;
    this.jumpsUsed = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.vaultGraceTimer = 0;
    this.sliding = false;
    this.slideHeld = false;
    this.jumpHeld = false;
    this.scaleX = 1;
    this.scaleY = 1;
    this.dashTimer = 0;
    this.holdDashing = false;
    this.invulnTimer = 0;
    this.hasShield = false;
    this.sandShieldActive = false;
    this.powerUpSlots = [null, null];
    this.slotOrder = [0, 0];
    this.slotSeq = 0;
    this.magnetTimer = 0;
    this.hitstopTimer = 0;
    this.shakeTimer = 0;
    this.flashAlpha = 0;
    this.underground = false;
    this.air = 100;
    this.burrowBoostTimer = 0;
    this.burrowPendingDive = false;
    this.lowAirWarned = false;
    this.patternsCount = 0;
    this.spawnCooldown = attractMode ? 140 : 185;
    this.ugSpawnCooldown = attractMode ? 90 : 110;
    this.resetScarf();
    // Seed a couple underground relics & an air bubble right away so the tunnel beckons!
    this.spawnInitialUndergroundPreview();
  }

  private spawnInitialUndergroundPreview(): void {
    const floorY = this.tunnelFloorY;
    for (let i = 0; i < 3; i++) {
      this.collectibles.push({
        id: this.nextId++,
        kind: 'relic',
        x: this.width * 0.52 + i * 18,
        y: floorY - 14,
        baseY: floorY - 14,
        phase: i * 0.5,
        layer: 'underground',
      });
    }
    this.obstacles.push({
      id: this.nextId++,
      kind: 'rock_ug',
      x: this.width * 0.88,
      y: floorY - 20,
      w: 18,
      h: 20,
      phase: Math.random() * 6,
      layer: 'underground',
    });
  }

  public startGame(mode?: GameMode): void {
    this.audio.unlock();
    this.audio.playButton();
    if (mode) {
      this.save.mode = mode;
      persistSaveData(this.save);
    }

    this.state = 'PLAYING';
    this.score = 0;
    this.distance = 0;
    this.relicsRun = 0;
    this.maxHearts = this.save.mode === 'sudden' ? 1 : 3;
    this.hearts = this.maxHearts;
    this.combo = 1;
    this.comboTimer = 0;
    this.bestComboRun = 1;
    this.dashCharge = 50;
    this.isNewRecord = false;
    this.deathReason = '';

    this.resetWorldEntities(false);
    this.lastZoneIndex = 0;
    this.landmarkBanner = ZONES[0].name;
    this.landmarkBannerTimer = 2.6;
    this.spawnRelicArc(this.width * 0.68, this.groundY - 26, 4, 18, 12);
    this.audio.setMusicActive(true);
    this.emitHud();
  }

  public togglePause(): void {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.audio.setMusicActive(false);
      this.audio.playButton();
      this.emitHud();
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.lastTimestamp = performance.now();
      this.audio.setMusicActive(true);
      this.audio.playButton();
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.state = 'TITLE';
    this.audio.setMusicActive(false);
    this.audio.playButton();
    this.lastZoneIndex = -1;
    this.landmarkBanner = '';
    this.landmarkBannerTimer = 0;
    this.resetWorldEntities(true);
    this.emitHud();
  }

  public setMode(mode: GameMode): void {
    this.save.mode = mode;
    persistSaveData(this.save);
    this.audio.unlock();
    this.audio.playButton();
    this.emitHud();
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.save.muted = !this.save.muted;
    this.audio.setMuted(this.save.muted);
    if (!this.save.muted) this.audio.playButton();
    persistSaveData(this.save);
    this.emitHud();
  }

  public toggleMusic(): void {
    this.audio.unlock();
    this.save.musicEnabled = !this.save.musicEnabled;
    this.audio.setMusicEnabled(this.save.musicEnabled);
    this.audio.playButton();
    persistSaveData(this.save);
    this.emitHud();
  }

  public toggleTouchControls(): void {
    this.save.showTouchControls = !this.save.showTouchControls;
    this.audio.unlock();
    this.audio.playButton();
    persistSaveData(this.save);
    this.emitHud();
  }

  public selectOrUnlockSkin(skinId: SkinId): { ok: boolean; reason?: string } {
    this.audio.unlock();
    const skin = RUNNER_SKINS.find((s) => s.id === skinId);
    if (!skin) return { ok: false };

    if (this.save.unlockedSkins.includes(skinId)) {
      this.save.selectedSkin = skinId;
      persistSaveData(this.save);
      this.audio.playButton();
      this.emitHud();
      return { ok: true };
    }

    if (this.save.totalRelics >= skin.cost) {
      this.save.totalRelics -= skin.cost;
      this.save.unlockedSkins.push(skinId);
      this.save.selectedSkin = skinId;
      persistSaveData(this.save);
      this.audio.playPowerUp();
      this.emitHud();
      return { ok: true };
    }

    return { ok: false, reason: 'Need more relics' };
  }

  public isUnderground(): boolean {
    return this.underground;
  }

  public pressJump(): void {
    if (this.state !== 'PLAYING') return;
    this.audio.unlock();
    if (this.underground) {
      this.eruptFromBurrow(false);
      return;
    }
    this.jumpHeld = true;
    this.jumpBufferTimer = JUMP_BUFFER_TIME;
    this.sliding = false;
    this.burrowPendingDive = false;
  }

  public releaseJump(): void {
    this.jumpHeld = false;
    if (this.playerVy < -115 && this.dashTimer <= 0 && this.burrowBoostTimer <= 0.15) {
      this.playerVy *= 0.56;
    }
  }

  public enterBurrow(): void {
    if (this.state !== 'PLAYING' || this.underground) return;
    this.audio.unlock();
    const overGap = this.gaps.some(
      (g) => this.playerX - 5 > g.x + 2 && this.playerX + 5 < g.x + g.w - 2
    );
    if (!this.grounded && !overGap) {
      this.burrowPendingDive = true;
      if (this.dashTimer <= 0) {
        this.playerVy = Math.max(this.playerVy, FAST_FALL_VELOCITY);
      }
      this.sliding = true;
      this.scaleX = 0.76;
      this.scaleY = 1.3;
      return;
    }
    this.performBurrowDive();
  }

  private performBurrowDive(): void {
    this.underground = true;
    this.burrowPendingDive = false;
    this.sliding = false;
    this.grounded = false;
    this.onPlatform = false;
    this.dashTimer = 0;
    this.burrowBoostTimer = 0;
    this.jumpsUsed = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.playerY = this.tunnelRoofY + 26;
    this.prevPlayerY = this.playerY;
    this.playerVy = 210;
    this.scaleX = 0.78;
    this.scaleY = 1.28;
    this.audio.playBurrowDive();
    this.triggerShake(0.11, 2.2);
    this.spawnDust(this.playerX, this.groundY, 10);
    this.spawnShockwave(this.playerX, this.groundY + 1, 22, 6, '#e8bd8e');
    this.spawnBurst(this.playerX, this.groundY + 2, '#b57b52', 10, 95, false);
    this.emitHud();
  }

  public eruptFromBurrow(forced = false): void {
    if (this.state !== 'PLAYING' || !this.underground) return;
    this.underground = false;
    this.burrowPendingDive = false;
    this.sliding = false;
    this.grounded = false;
    this.onPlatform = false;
    this.jumpsUsed = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.playerY = this.groundY - 4;
    this.prevPlayerY = this.playerY;

    if (forced) {
      this.playerVy = JUMP_VELOCITY * 0.78;
      this.combo = 1;
      this.comboTimer = 0;
      this.invulnTimer = Math.max(this.invulnTimer, 0.75);
      this.scaleX = 1.25;
      this.scaleY = 0.82;
      this.audio.playOutOfAir();
      this.triggerShake(0.18, 3.2);
      this.spawnDust(this.playerX, this.groundY, 12);
      this.spawnShockwave(this.playerX, this.groundY, 24, 7, '#5de6ff');
      this.addPopup(this.playerX, this.groundY - 26, 'NO AIR!', '#ff8773');
    } else {
      // Boosted erupt launch!
      this.playerVy = JUMP_VELOCITY * 1.18;
      this.burrowBoostTimer = 0.45;
      this.invulnTimer = Math.max(this.invulnTimer, 0.48);
      this.dashCharge = Math.min(100, this.dashCharge + 14);
      this.bumpCombo();
      const pts = 45 * this.combo;
      this.score += pts;
      this.scaleX = 0.72;
      this.scaleY = 1.38;
      this.flashAlpha = 0.14;
      this.audio.playBurrowErupt();
      this.triggerShake(0.16, 3);
      this.spawnShockwave(this.playerX, this.groundY, 32, 8, '#72e8ff');
      this.spawnShockwave(this.playerX, this.groundY, 24, 6, '#ffe066');
      this.spawnBurst(this.playerX, this.groundY - 2, '#e8bd8e', 12, 130, false);
      this.spawnBurst(this.playerX, this.groundY - 4, '#9bf2ff', 8, 120, true);

      // Clear any surface obstacle caught directly in the eruption blast!
      for (const o of this.obstacles) {
        if ((o.layer ?? 'surface') !== 'surface' || o.smashed) continue;
        if (Math.abs(o.x + o.w / 2 - this.playerX) < 36) {
          o.smashed = true;
          this.score += 55 * this.combo;
          this.spawnBurst(o.x + o.w / 2, o.y + o.h / 2, '#ffe066', 10, 120, true);
        }
      }
      this.addPopup(this.playerX + 4, this.groundY - 28, `ERUPT +${pts}`, '#72e8ff');
    }
    this.emitHud();
  }

  public setSlide(held: boolean): void {
    if (this.state !== 'PLAYING') return;
    if (held && !this.slideHeld) {
      this.audio.unlock();
      if (!this.underground) {
        this.enterBurrow();
      } else {
        // Low sand-crawl while underground
        this.sliding = true;
        this.scaleX = 1.2;
        this.scaleY = 0.8;
        this.audio.playSlide();
        this.spawnDust(this.playerX, this.playerY, 5);
      }
    }
    this.slideHeld = held;
    if (!held) {
      this.sliding = false;
      this.burrowPendingDive = false;
    }
  }

  public triggerDash(): void {
    if (this.state !== 'PLAYING') return;
    if (this.dashCharge < 100 || this.dashTimer > 0) return;
    this.audio.unlock();
    this.dashCharge = 0;
    this.dashTimer = DASH_DURATION;
    this.invulnTimer = Math.max(this.invulnTimer, DASH_DURATION + 0.14);
    this.playerVy = 0;
    this.sliding = false;
    this.scaleX = 1.38;
    this.scaleY = 0.76;
    this.flashAlpha = 0.18;
    this.audio.playDash();
    this.triggerShake(0.16, 3);
    this.spawnShockwave(this.playerX, this.playerY - 12, 26, 26, '#fff2b2');
    this.spawnBurst(this.playerX + 4, this.playerY - 14, '#ffe066', 14, 150, true);
    this.emitHud();
  }

  public startHoldDash(): void {
    if (this.state !== 'PLAYING') return;
    this.holdDashing = true;
    if (this.dashCharge >= 100 && this.dashTimer <= 0) {
      this.triggerDash();
    }
  }

  public stopHoldDash(): void {
    if (this.holdDashing && this.dashTimer > 0) {
      this.dashTimer = 0;
      this.emitHud();
    }
    this.holdDashing = false;
  }

  public activatePowerUpSlot(index: 0 | 1): void {
    if (this.state !== 'PLAYING') return;
    const item = this.powerUpSlots[index];
    if (!item) return;

    this.audio.unlock();
    this.powerUpSlots[index] = null;
    this.slotOrder[index] = 0;

    if (item === 'sand_shield') {
      this.sandShieldActive = true;
      this.audio.playSandShield();
      this.spawnShockwave(this.playerX, this.playerY - 14, 28, 28, '#ffe29a');
      this.spawnBurst(this.playerX, this.playerY - 14, '#5de6ff', 10, 95, true);
      this.spawnBurst(this.playerX, this.playerY - 14, '#ffe29a', 8, 85, true);
      this.addPopup(
        this.playerX,
        this.playerY - 30,
        this.underground ? 'SAND SHIELD!' : 'SHIELD ARMED',
        '#ffe29a'
      );
      this.emitHud();
      return;
    }

    // Dust Devil: instantly clears all cacti and rocks on screen, draining the air meter
    let cleared = 0;
    for (const o of this.obstacles) {
      if (o.smashed) continue;
      if (o.x + o.w < 0 || o.x > this.width) continue;
      if (o.kind === 'cactus_small' || o.kind === 'cactus_tall' || o.kind === 'rock_ug') {
        o.smashed = true;
        cleared += 1;
        this.spawnShockwave(o.x + o.w / 2, o.y + o.h / 2, 24, 20, '#ffe6a3');
        this.spawnBurst(o.x + o.w / 2, o.y + o.h / 2, '#d9944e', 12, 130, false);
        this.spawnBurst(o.x + o.w / 2, o.y + o.h / 2, '#fff3cc', 6, 105, true);
      }
    }
    const bonus = cleared * 40 * this.combo;
    if (bonus > 0) this.score += bonus;

    this.air = Math.max(0, this.air - 45);
    this.audio.playDustDevil();
    this.flashAlpha = 0.16;
    this.triggerShake(0.24, 4.2);
    this.spawnShockwave(this.playerX, this.playerY - 14, 46, 20, '#ffe6a3');
    this.spawnBurst(this.playerX + 14, this.playerY - 12, '#e8bd8e', 18, 165, false);
    this.addPopup(
      this.playerX + 6,
      this.playerY - 32,
      cleared > 0 ? `DUST DEVIL x${cleared}` : 'DUST DEVIL!',
      '#ffe6a3'
    );
    if (this.underground && this.air <= 0) {
      this.lowAirWarned = true;
      this.eruptFromBurrow(true);
      return;
    }
    this.emitHud();
  }

  private storePowerUp(id: PowerUpId): boolean {
    if (this.powerUpSlots[0] === null) {
      this.powerUpSlots[0] = id;
      this.slotOrder[0] = ++this.slotSeq;
      return false;
    }
    if (this.powerUpSlots[1] === null) {
      this.powerUpSlots[1] = id;
      this.slotOrder[1] = ++this.slotSeq;
      return false;
    }
    // Both slots full: replace the oldest pickup
    const oldestIdx: 0 | 1 = this.slotOrder[0] <= this.slotOrder[1] ? 0 : 1;
    this.powerUpSlots[oldestIdx] = id;
    this.slotOrder[oldestIdx] = ++this.slotSeq;
    return true;
  }

  private getCurrentSkin(): RunnerSkin {
    return RUNNER_SKINS.find((s) => s.id === this.save.selectedSkin) || RUNNER_SKINS[0];
  }

  private getBlendedPalette(): {
    palette: Palette;
    zoneName: string;
    zoneIndex: number;
    nextIndex: number;
    blend: number;
  } {
    const cycleTotal = LANDMARK_LEN * ZONES.length;
    const cycleDist =
      this.state === 'TITLE' ? (this.time * 14) % cycleTotal : this.distance % cycleTotal;
    const idx = Math.floor(cycleDist / LANDMARK_LEN) % ZONES.length;
    const nextIdx = (idx + 1) % ZONES.length;
    const localT = (cycleDist % LANDMARK_LEN) / LANDMARK_LEN;
    const blend = localT < 0.8 ? 0 : (localT - 0.8) / 0.2;

    const a = ZONES[idx];
    const b = ZONES[nextIdx];
    const active = blend > 0.5 ? b : a;
    return {
      zoneIndex: idx,
      nextIndex: nextIdx,
      blend,
      zoneName: active.name,
      palette: {
        name: active.name,
        landmarkId: active.landmarkId,
        isNight: active.isNight,
        platformStyle: active.platformStyle,
        skyTop: lerpColor(a.skyTop, b.skyTop, blend),
        skyMid: lerpColor(a.skyMid, b.skyMid, blend),
        skyLow: lerpColor(a.skyLow, b.skyLow, blend),
        fog: blend < 0.5 ? a.fog : b.fog,
        sun: lerpColor(a.sun, b.sun, blend),
        sunGlowRgb: lerpRgb(a.sunGlowRgb, b.sunGlowRgb, blend),
        rayColor: blend < 0.5 ? a.rayColor : b.rayColor,
        rimColor: lerpColor(a.rimColor, b.rimColor, blend),
        starAlpha: lerpNum(a.starAlpha, b.starAlpha, blend),
        cloud: lerpColor(a.cloud, b.cloud, blend),
        cloudRim: lerpColor(a.cloudRim, b.cloudRim, blend),
        cloudShade: lerpColor(a.cloudShade, b.cloudShade, blend),
        mesaFar: lerpColor(a.mesaFar, b.mesaFar, blend),
        mesaMid: lerpColor(a.mesaMid, b.mesaMid, blend),
        mesaNear: lerpColor(a.mesaNear, b.mesaNear, blend),
        bannerColor: lerpColor(a.bannerColor, b.bannerColor, blend),
        bannerTrim: lerpColor(a.bannerTrim, b.bannerTrim, blend),
        torchRgb: lerpRgb(a.torchRgb, b.torchRgb, blend),
        moteRgb: lerpRgb(a.moteRgb, b.moteRgb, blend),
        groundHighlight: lerpColor(a.groundHighlight, b.groundHighlight, blend),
        groundTop: lerpColor(a.groundTop, b.groundTop, blend),
        groundMid: lerpColor(a.groundMid, b.groundMid, blend),
        groundDeep: lerpColor(a.groundDeep, b.groundDeep, blend),
        groundCliff: lerpColor(a.groundCliff, b.groundCliff, blend),
        gapDark: lerpColor(a.gapDark, b.gapDark, blend),
        moss: lerpColor(a.moss, b.moss, blend),
      },
    };
  }

  private update(dt: number): void {
    this.time += dt;

    if (this.state === 'PAUSED') return;

    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    // Relax squash/stretch back toward 1.0
    this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 14);
    this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 14);

    // Clouds & ambient motes stay alive even on Game Over
    const ambientMul = this.state === 'GAME_OVER' ? 0.25 : 1;
    for (const c of this.clouds) {
      c.x -= c.speed * ambientMul * dt;
      if (c.x + c.w < -24) {
        c.x = this.width + 24 + Math.random() * 48;
        c.y = 12 + Math.random() * Math.max(44, this.groundY * 0.44);
      }
    }

    for (const m of this.motes) {
      m.x += m.vx * ambientMul * dt;
      m.y += (m.vy + Math.sin(this.time * 2.5 + m.phase) * 8) * dt;
      if (m.x < -8) m.x = this.width + 8;
      if (m.y < -8) m.y = this.groundY + 14;
      if (m.y > this.groundY + 26) m.y = 8;
    }

    this.updateParticles(dt);
    this.updateShockwaves(dt);

    // PC high-tier drifting shooting stars in dusk & night skies
    if (this.isPcHigh()) {
      const { palette } = this.getBlendedPalette();
      if (palette.starAlpha > 0.3) {
        this.nextShootingStar -= dt;
        if (this.nextShootingStar <= 0 && this.shootingStars.length < 3) {
          this.nextShootingStar = 2.6 + Math.random() * 4.2;
          const speed = 155 + Math.random() * 85;
          this.shootingStars.push({
            x: this.width * (0.28 + Math.random() * 0.72),
            y: 6 + Math.random() * Math.max(24, this.groundY * 0.28),
            vx: -speed,
            vy: speed * (0.28 + Math.random() * 0.16),
            life: 0.65 + Math.random() * 0.35,
            maxLife: 1.0,
            len: 20 + Math.random() * 18,
          });
        }
      }
      for (let i = this.shootingStars.length - 1; i >= 0; i--) {
        const s = this.shootingStars[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt;
        if (s.life <= 0) this.shootingStars.splice(i, 1);
      }
    } else if (this.shootingStars.length > 0) {
      this.shootingStars.length = 0;
    }

    if (this.state === 'GAME_OVER') {
      this.updatePopups(dt);
      return;
    }

    if (this.state === 'PLAYING') {
      const targetSpeed = Math.min(MAX_SPEED, BASE_SPEED + this.distance * 0.118);
      if (this.dashTimer > 0) {
        this.speed = Math.min(MAX_SPEED + 145, targetSpeed * 1.56);
      } else if (this.burrowBoostTimer > 0) {
        this.speed = Math.min(MAX_SPEED + 88, targetSpeed * 1.28);
      } else {
        this.speed = targetSpeed;
      }
    } else {
      this.speed = 132;
    }

    const dx = this.speed * dt;
    this.worldX += dx;
    this.runTime += dt * (this.speed / BASE_SPEED);

    if (this.state === 'PLAYING') {
      this.distance += dx / PIXELS_PER_METER;
      this.score += (dx / PIXELS_PER_METER) * (1 + (this.combo - 1) * 0.25);

      // Brief Landmark section entry banner when entering a new named section
      const curZoneIdx = Math.floor((this.distance % (LANDMARK_LEN * ZONES.length)) / LANDMARK_LEN) % ZONES.length;
      if (curZoneIdx !== this.lastZoneIndex) {
        this.lastZoneIndex = curZoneIdx;
        this.landmarkBanner = ZONES[curZoneIdx].name;
        this.landmarkBannerTimer = 2.6;
        this.emitHud();
      }
      if (this.landmarkBannerTimer > 0) {
        this.landmarkBannerTimer = Math.max(0, this.landmarkBannerTimer - dt);
        if (this.landmarkBannerTimer === 0 && this.landmarkBanner) {
          this.landmarkBanner = '';
          this.emitHud();
        }
      }

      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.combo = 1;
      }

      if (this.dashTimer > 0) {
        this.dashTimer -= dt;
        if (Math.random() < 0.85) {
          this.afterimages.push({
            x: this.playerX,
            y: this.playerY,
            life: 0.18,
            maxLife: 0.18,
            sliding: this.sliding,
            color: this.getCurrentSkin().cloakLight,
            scaleX: this.scaleX,
            scaleY: this.scaleY,
          });
        }
        // Trailing golden sparks off dash
        if (Math.random() < 0.65) {
          this.particles.push({
            x: this.playerX - 8,
            y: this.playerY - 6 - Math.random() * 18,
            vx: -80 - Math.random() * 60,
            vy: (Math.random() - 0.5) * 35,
            size: Math.random() > 0.5 ? 2 : 1,
            color: Math.random() > 0.4 ? '#fff3a8' : '#ff9924',
            life: 0.22 + Math.random() * 0.12,
            maxLife: 0.34,
            gravity: 0,
            glow: true,
          });
        }
      } else {
        this.dashCharge = Math.min(100, this.dashCharge + dt * 6.8);
      }

      if (this.invulnTimer > 0) this.invulnTimer -= dt;
      if (this.vaultGraceTimer > 0) this.vaultGraceTimer = Math.max(0, this.vaultGraceTimer - dt);
      if (this.magnetTimer > 0) this.magnetTimer -= dt;

      if (this.burrowBoostTimer > 0) {
        this.burrowBoostTimer -= dt;
        if (Math.random() < 0.55) {
          this.afterimages.push({
            x: this.playerX,
            y: this.playerY,
            life: 0.14,
            maxLife: 0.14,
            sliding: this.sliding,
            color: '#5de6ff',
            scaleX: this.scaleX,
            scaleY: this.scaleY,
          });
        }
      }

      // Air meter drains underground and refills quickly on surface
      if (this.underground) {
        this.air = Math.max(0, this.air - dt * 17.5);
        if (Math.random() < 0.18 && this.air < 50) {
          this.particles.push({
            x: this.playerX + 4,
            y: this.playerY - 22,
            vx: -18 + (Math.random() - 0.5) * 14,
            vy: -26 - Math.random() * 16,
            size: 2,
            color: '#72e8ff',
            life: 0.32,
            maxLife: 0.32,
            gravity: -12,
            glow: true,
          });
        }
        if (this.air <= 25 && !this.lowAirWarned) {
          this.lowAirWarned = true;
          this.addPopup(this.playerX + 4, this.playerY - 30, 'LOW AIR!', '#ff9924');
        }
        if (this.air <= 0) {
          this.eruptFromBurrow(true);
        }
      } else {
        this.air = Math.min(100, this.air + dt * 56);
        if (this.air > 45) this.lowAirWarned = false;
      }
    } else if (this.state === 'TITLE') {
      this.runAttractAI();
    }

    for (const prop of this.groundProps) {
      prop.x -= dx;
      if (prop.x < -20) {
        prop.x += this.width + 120 + Math.random() * 20;
      }
    }

    for (const fg of this.fgSilhouettes) {
      fg.x -= dx * 1.45;
      if (fg.x + fg.w < -40) {
        fg.x += this.width + 260 + Math.random() * 90;
      }
    }

    this.updatePlayerPhysics(dt);
    this.updateEntities(dt, dx);
    this.updateScarf(dt, dx);

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].x -= dx * 0.35;
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }
    this.updatePopups(dt);

    // Ground running grit & dust
    if (this.grounded && Math.random() < (this.sliding ? 0.72 : 0.28)) {
      this.particles.push({
        x: this.playerX - 5 + Math.random() * 6,
        y: this.playerY - 1,
        vx: -32 - Math.random() * 28,
        vy: -10 - Math.random() * 20,
        size: this.sliding ? 2 : 1 + (Math.random() > 0.6 ? 1 : 0),
        color: this.sliding && Math.random() > 0.65 ? '#ffca6b' : '#c98a5b',
        life: 0.22 + Math.random() * 0.16,
        maxLife: 0.38,
        gravity: 36,
        glow: this.sliding && Math.random() > 0.7,
      });
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.06) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private runAttractAI(): void {
    const imminentObs = this.obstacles.find(
      (o) =>
        (o.layer ?? 'surface') === 'surface' &&
        !o.smashed &&
        o.x > this.playerX - 4 &&
        o.x < this.playerX + 58
    );
    const imminentGap = this.gaps.find(
      (g) => g.x > this.playerX && g.x < this.playerX + 36
    );
    if ((imminentGap || (imminentObs && imminentObs.kind !== 'hawk_high')) && this.grounded) {
      this.jumpBufferTimer = JUMP_BUFFER_TIME;
    }
  }

  private updatePlayerPhysics(dt: number): void {
    this.prevPlayerY = this.playerY;

    if (this.underground) {
      // Smoothly drop onto and cruise along the underground cavern floor
      if (this.dashTimer > 0) {
        this.playerVy = 0;
      } else {
        this.playerVy += GRAVITY * 1.15 * dt;
        this.playerY += this.playerVy * dt;
      }
      // Keep vaulted runner cleanly inside the cavern ceiling
      const minUgY = this.tunnelRoofY + 20;
      if (this.playerY < minUgY) {
        this.playerY = minUgY;
        if (this.playerVy < 0) this.playerVy = 0;
      }
      if (this.playerY >= this.tunnelFloorY) {
        const wasAir = !this.grounded;
        this.playerY = this.tunnelFloorY;
        this.playerVy = 0;
        this.grounded = true;
        this.onPlatform = false;
        if (wasAir) {
          this.scaleX = 1.24;
          this.scaleY = 0.78;
          this.spawnDust(this.playerX, this.tunnelFloorY, 6);
        }
      }
      return;
    }

    if (this.grounded) {
      this.coyoteTimer = COYOTE_TIME;
      this.jumpsUsed = 0;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      if (this.coyoteTimer > 0) {
        this.performJump(false);
      } else if (this.jumpsUsed < 2 && this.dashTimer <= 0) {
        this.performJump(true);
      }
    }

    const prevY = this.playerY;
    const prevVy = this.playerVy;

    if (this.dashTimer > 0) {
      this.playerVy = 0;
    } else {
      const gravScale = this.jumpHeld && Math.abs(this.playerVy) < 42 ? 0.72 : 1;
      this.playerVy += GRAVITY * gravScale * dt;
      this.playerY += this.playerVy * dt;
    }

    const footLeft = this.playerX - 5;
    const footRight = this.playerX + 5;
    const overGap = this.gaps.some((g) => footLeft > g.x + 2 && footRight < g.x + g.w - 2);

    let landedOnPlatform = false;
    if (this.playerVy >= 0) {
      for (const plat of this.platforms) {
        if (
          footRight >= plat.x + 2 &&
          footLeft <= plat.x + plat.w - 2 &&
          prevY <= plat.y + 4 &&
          this.playerY >= plat.y
        ) {
          if (this.burrowPendingDive) continue; // fast-fall straight through platforms into sand!
          const wasAirborne = !this.grounded;
          this.playerY = plat.y;
          this.playerVy = 0;
          this.grounded = true;
          this.onPlatform = true;
          landedOnPlatform = true;
          if (wasAirborne) this.onLandImpact(prevVy);
          break;
        }
      }
    }

    if (!landedOnPlatform) {
      if (!overGap && this.playerY >= this.groundY && prevY <= this.groundY + 14) {
        if (this.burrowPendingDive) {
          this.performBurrowDive();
          return;
        }
        const wasAirborne = !this.grounded;
        this.playerY = this.groundY;
        this.playerVy = 0;
        this.grounded = true;
        this.onPlatform = false;
        if (wasAirborne) this.onLandImpact(prevVy);
        if (this.slideHeld) this.sliding = true;
      } else {
        this.grounded = false;
        this.onPlatform = false;
      }
    }

    if (this.playerY > this.groundY + 52) {
      if (this.state === 'TITLE') {
        this.playerY = this.groundY;
        this.playerVy = 0;
        this.grounded = true;
      } else if (this.state === 'PLAYING') {
        this.handlePitFall();
      }
    }
  }

  private onLandImpact(impactVy: number): void {
    const hard = impactVy > 340;
    this.scaleX = hard ? 1.32 : 1.18;
    this.scaleY = hard ? 0.72 : 0.84;
    if (this.state === 'PLAYING') {
      this.audio.playLand();
      this.spawnDust(this.playerX, this.playerY, hard ? 10 : 6);
      this.spawnShockwave(this.playerX, this.playerY, hard ? 24 : 15, hard ? 6 : 4, '#f2d3a8');
      if (hard) this.triggerShake(0.11, 2.2);
    } else {
      this.spawnDust(this.playerX, this.playerY, 4);
    }
  }

  private performJump(isDouble: boolean): void {
    this.playerVy = isDouble ? DOUBLE_JUMP_VELOCITY : JUMP_VELOCITY;
    this.grounded = false;
    this.onPlatform = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.sliding = false;
    this.jumpsUsed = isDouble ? 2 : 1;
    this.scaleX = 0.78;
    this.scaleY = 1.28;

    if (this.state === 'PLAYING') {
      if (isDouble) {
        this.audio.playDoubleJump();
        this.spawnShockwave(this.playerX, this.playerY - 2, 20, 5, '#ffe899');
        this.spawnBurst(this.playerX, this.playerY - 4, '#fff3b8', 10, 85, true);
      } else {
        this.audio.playJump();
        this.spawnShockwave(this.playerX, this.playerY, 16, 4, '#f2c88d');
        this.spawnDust(this.playerX, this.playerY, 6);
      }
    } else {
      this.spawnDust(this.playerX, this.playerY, 4);
    }
  }

  private updateScarf(dt: number, dx: number): void {
    const updateRibbon = (
      pts: { x: number; y: number }[],
      ax: number,
      ay: number,
      segLen: number,
      phaseOff: number
    ) => {
      if (pts.length === 0) return;
      pts[0].x = ax;
      pts[0].y = ay;
      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1];
        const curr = pts[i];
        curr.x -= dx * 0.25;
        const flutter = Math.sin(this.time * 18 + i * 0.95 + phaseOff);
        curr.y += flutter * (this.dashTimer > 0 ? 58 : 34) * dt;
        const tx = prev.x - segLen;
        const ty = prev.y + this.playerVy * -0.005 + flutter * 1.1;
        curr.x += (tx - curr.x) * Math.min(1, dt * 26);
        curr.y += (ty - curr.y) * Math.min(1, dt * 20);
      }
    };

    const ax = this.playerX - (this.sliding ? 5 : 2);
    const ay = this.playerY - (this.sliding ? 11 : 19);
    updateRibbon(this.scarf, ax, ay, 4.1, 0);
    updateRibbon(this.scarfSub, ax - 1, ay + 2, 3.3, 1.8);
  }

  private updateEntities(dt: number, dx: number): void {
    for (let i = this.gaps.length - 1; i >= 0; i--) {
      this.gaps[i].x -= dx;
      if (this.gaps[i].x + this.gaps[i].w < -40) this.gaps.splice(i, 1);
    }

    for (let i = this.platforms.length - 1; i >= 0; i--) {
      this.platforms[i].x -= dx;
      if (this.platforms[i].x + this.platforms[i].w < -40) this.platforms.splice(i, 1);
    }

    const pLeft = this.playerX - 5;
    const pRight = this.playerX + 6;
    const pBottom = this.playerY - 1;
    const pTop = this.sliding ? this.playerY - 12 : this.playerY - 22;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      o.x -= dx + (o.vx || 0) * dt;

      if (o.kind === 'boulder') {
        const bounce = Math.abs(Math.sin(this.time * 6.5 + o.phase));
        o.y = this.groundY - o.h - bounce * 5;
        if (Math.random() < 0.25) {
          this.particles.push({
            x: o.x + o.w - 2,
            y: o.y + o.h - 2,
            vx: -25 - Math.random() * 20,
            vy: -12 - Math.random() * 22,
            size: 1,
            color: '#ff9924',
            life: 0.26,
            maxLife: 0.26,
            gravity: 30,
            glow: true,
          });
        }
      } else if (o.kind === 'totem') {
        if (Math.random() < 0.28) {
          this.particles.push({
            x: o.x + 4 + Math.random() * 6,
            y: o.y - 4,
            vx: -18 + (Math.random() - 0.5) * 14,
            vy: -24 - Math.random() * 22,
            size: 1,
            color: Math.random() > 0.4 ? '#ffd43b' : '#ff6b1f',
            life: 0.35 + Math.random() * 0.2,
            maxLife: 0.55,
            gravity: -15,
            glow: true,
          });
        }
      } else if (o.kind === 'crate' && Math.random() < 0.14) {
        this.particles.push({
          x: o.x + 8 + Math.random() * 6,
          y: o.y + 4 + Math.random() * 10,
          vx: -14,
          vy: -18 - Math.random() * 14,
          size: 1,
          color: '#ffbe4d',
          life: 0.3,
          maxLife: 0.3,
          gravity: -8,
          glow: true,
        });
      } else if (o.kind === 'hawk_low' || o.kind === 'hawk_high') {
        o.y = (o.baseY ?? o.y) + Math.sin(this.time * 4.5 + o.phase) * 4;
      }

      if (o.x + o.w < -40) {
        this.obstacles.splice(i, 1);
        continue;
      }

      if (this.state === 'PLAYING' && !o.smashed) {
        const obsLayer = o.layer ?? 'surface';
        const playerLayer = this.underground ? 'underground' : 'surface';
        if (obsLayer !== playerLayer) continue;

        const hit =
          pRight > o.x + 2 &&
          pLeft < o.x + o.w - 2 &&
          pBottom > o.y + 2 &&
          pTop < o.y + o.h - 1;

        if (hit) {
          const prevBottom = this.prevPlayerY - 1;
          const descendingOrGrazing = this.playerVy >= -55;
          const isTopLanding =
            !this.grounded &&
            descendingOrGrazing &&
            (prevBottom <= o.y + 10 || pBottom <= o.y + Math.max(14, o.h * 0.62));

          if (this.dashTimer > 0 && o.kind === 'crate') {
            o.smashed = true;
            this.score += 65 * this.combo;
            this.dashCharge = Math.min(100, this.dashCharge + 20);
            this.bumpCombo();
            this.hitstopTimer = 0.042;
            this.flashAlpha = 0.2;
            this.triggerShake(0.2, 4);
            this.audio.playSmash();
            this.spawnShockwave(o.x + o.w / 2, o.y + o.h / 2, 28, 28, '#ffe066');
            this.spawnCrateDebris(o.x + o.w / 2, o.y + o.h / 2);
            this.addPopup(o.x + 8, o.y - 8, `SMASH +${65 * this.combo}`, '#ffe066');
            this.emitHud();
          } else if (this.dashTimer > 0) {
            o.smashed = true;
            this.hitstopTimer = 0.025;
            this.triggerShake(0.14, 3);
            this.spawnShockwave(o.x + o.w / 2, o.y + o.h / 2, 20, 20, '#ffd480');
            this.spawnBurst(o.x + o.w / 2, o.y + o.h / 2, '#ffbe6b', 12, 130, true);
            this.audio.playSmash();
          } else if (isTopLanding && !o.passed) {
            // Stomp-Vault / Pogo-Bounce off top of ANY obstacle without taking damage!
            const superBoost =
              this.jumpHeld || this.jumpBufferTimer > 0 || this.slideHeld;
            const bounceMult = superBoost ? 1.24 : 1.12;
            this.playerY = o.y - 1;
            this.prevPlayerY = this.playerY;
            this.playerVy = this.underground
              ? Math.max(-215, JUMP_VELOCITY * 0.72)
              : JUMP_VELOCITY * bounceMult;
            this.grounded = false;
            this.onPlatform = false;
            this.sliding = false;
            this.jumpsUsed = 0; // Fresh double jump ready!
            this.coyoteTimer = 0;
            this.jumpBufferTimer = 0;
            this.vaultGraceTimer = 0.22; // Silent post-vault protection (no hurt flash)
            this.scaleX = 0.7;
            this.scaleY = 1.38;
            this.bumpCombo();

            if (o.kind === 'crate') {
              o.smashed = true;
              const pts = (superBoost ? 95 : 80) * this.combo;
              this.score += pts;
              this.dashCharge = Math.min(100, this.dashCharge + 22);
              this.hitstopTimer = 0.036;
              this.flashAlpha = 0.14;
              this.triggerShake(0.16, 3.2);
              this.spawnCrateDebris(o.x + o.w / 2, o.y + o.h / 2);
              this.spawnShockwave(o.x + o.w / 2, o.y, 26, 7, '#ffe066');
              this.addPopup(
                o.x + o.w / 2,
                o.y - 8,
                superBoost ? `SUPER CRUSH +${pts}` : `CRUSH +${pts}`,
                '#ffe066'
              );
              this.audio.playSmash();
              this.audio.playVault(superBoost, this.combo);
            } else if (o.kind === 'hawk_low' || o.kind === 'hawk_high') {
              o.smashed = true;
              const pts = (superBoost ? 110 : 90) * this.combo;
              this.score += pts;
              this.dashCharge = Math.min(100, this.dashCharge + 20);
              this.hitstopTimer = 0.034;
              this.triggerShake(0.14, 2.8);
              this.spawnBurst(o.x + o.w / 2, o.y + o.h / 2, '#d9483b', 14, 120, true);
              this.spawnShockwave(o.x + o.w / 2, o.y, 24, 7, '#fff2b2');
              this.addPopup(
                o.x + o.w / 2,
                o.y - 8,
                superBoost ? `SKY STOMP +${pts}` : `STOMP +${pts}`,
                '#fff2b2'
              );
              this.audio.playVault(superBoost, this.combo);
            } else if (o.kind === 'boulder') {
              o.smashed = true;
              const pts = (superBoost ? 95 : 75) * this.combo;
              this.score += pts;
              this.dashCharge = Math.min(100, this.dashCharge + 18);
              this.hitstopTimer = 0.032;
              this.triggerShake(0.15, 3);
              this.spawnBurst(o.x + o.w / 2, o.y + o.h / 2, '#ff9924', 14, 125, true);
              this.spawnShockwave(o.x + o.w / 2, o.y, 26, 7, '#ffbe4d');
              this.addPopup(
                o.x + o.w / 2,
                o.y - 8,
                superBoost ? `SUPER VAULT +${pts}` : `VAULT +${pts}`,
                '#ffbe4d'
              );
              this.audio.playVault(superBoost, this.combo);
            } else {
              // Cactus, totem, crystal rock, or scorpion: crisp parkour tip-vault without damage!
              o.passed = true;
              const pts = (superBoost ? 60 : 45) * this.combo;
              this.score += pts;
              this.dashCharge = Math.min(100, this.dashCharge + 12);
              this.hitstopTimer = 0.022;
              this.triggerShake(0.08, 1.8);
              this.spawnBurst(this.playerX, o.y, '#ffe899', 8, 90, true);
              this.spawnShockwave(this.playerX, o.y, 20, 5, '#ffe899');
              this.addPopup(
                o.x + o.w / 2,
                o.y - 8,
                superBoost ? `HIGH VAULT +${pts}` : `VAULT +${pts}`,
                '#ffe899'
              );
              this.audio.playVault(superBoost, this.combo);
            }
            this.emitHud();
          } else if (!o.passed && this.invulnTimer <= 0 && this.vaultGraceTimer <= 0) {
            this.takeDamage(
              o.kind === 'scorpion'
                ? 'Stung by a cavern scorpion'
                : o.kind === 'rock_ug'
                  ? 'Struck a buried crystal rock'
                  : o.kind === 'hawk_low' || o.kind === 'hawk_high'
                    ? 'Struck by a canyon hawk'
                    : o.kind === 'boulder'
                      ? 'Crushed by a magma boulder'
                      : o.kind === 'crate'
                        ? 'Clipped a reliquary crate'
                        : o.kind === 'totem'
                          ? 'Burned by a brazier totem'
                          : 'Impaled by a canyon saguaro'
            );
          }
        }
      }
    }

    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const c = this.collectibles[i];
      c.x -= dx;
      c.y = c.baseY + Math.sin(this.time * 5 + c.phase) * 2.5;
      const cLayer = c.layer ?? 'surface';
      const playerLayer = this.underground ? 'underground' : 'surface';

      if (
        this.state === 'PLAYING' &&
        this.magnetTimer > 0 &&
        c.kind === 'relic' &&
        cLayer === playerLayer
      ) {
        const tx = this.playerX;
        const ty = this.playerY - 13;
        const dist = Math.hypot(tx - c.x, ty - c.y);
        if (dist < 110 && dist > 1) {
          c.x += ((tx - c.x) / dist) * 270 * dt;
          c.baseY += ((ty - c.y) / dist) * 270 * dt;
          c.y = c.baseY;
        }
      }

      if (c.x < -30) {
        this.collectibles.splice(i, 1);
        continue;
      }

      if (this.state === 'PLAYING' && cLayer === playerLayer) {
        const hit =
          pRight + 4 > c.x &&
          pLeft - 4 < c.x + 11 &&
          pBottom + 2 > c.y &&
          pTop - 2 < c.y + 11;

        if (hit) {
          this.collectItem(c);
          this.collectibles.splice(i, 1);
        }
      }
    }

    this.spawnCooldown -= dx;
    if (this.spawnCooldown <= 0) this.spawnNextPattern();

    this.ugSpawnCooldown -= dx;
    if (this.ugSpawnCooldown <= 0) this.spawnNextUndergroundPattern();
  }

  private collectItem(c: Collectible): void {
    if (c.kind === 'relic') {
      this.relicsRun += 1;
      this.bumpCombo();
      const gain = 15 * this.combo;
      this.score += gain;
      this.dashCharge = Math.min(100, this.dashCharge + 6.5);
      this.audio.playRelic(this.combo);
      this.spawnBurst(c.x + 5, c.y + 5, '#ffe066', 6, 70, true);
      if (this.combo >= 3) {
        this.addPopup(c.x, c.y - 6, `+${gain}`, '#fff0a8');
      }
    } else if (c.kind === 'shield') {
      this.hasShield = true;
      this.score += 50;
      this.audio.playPowerUp();
      this.spawnShockwave(c.x + 6, c.y + 6, 22, 22, '#ffe066');
      this.spawnBurst(c.x + 6, c.y + 6, '#ffe066', 12, 95, true);
      this.addPopup(c.x - 4, c.y - 8, 'SHIELD', '#ffe066');
    } else if (c.kind === 'magnet') {
      this.magnetTimer = 8.0;
      this.score += 50;
      this.audio.playPowerUp();
      this.spawnShockwave(c.x + 6, c.y + 6, 22, 22, '#ff8787');
      this.spawnBurst(c.x + 6, c.y + 6, '#ff8787', 12, 95, true);
      this.addPopup(c.x - 4, c.y - 8, 'MAGNET', '#ff8787');
    } else if (c.kind === 'air') {
      this.air = Math.min(100, this.air + 42);
      this.lowAirWarned = false;
      this.score += 35 * this.combo;
      this.audio.playAirPickup();
      this.spawnShockwave(c.x + 6, c.y + 6, 20, 20, '#5de6ff');
      this.spawnBurst(c.x + 6, c.y + 6, '#9bf2ff', 10, 85, true);
      this.addPopup(c.x, c.y - 8, '+AIR', '#72e8ff');
    } else if (c.kind === 'sand_shield' || c.kind === 'dust_devil') {
      const replaced = this.storePowerUp(c.kind);
      this.score += 40;
      this.audio.playPowerUp();
      const label = c.kind === 'sand_shield' ? 'SAND SHIELD' : 'DUST DEVIL';
      this.spawnShockwave(c.x + 6, c.y + 6, 22, 22, '#ffe29a');
      this.spawnBurst(c.x + 6, c.y + 6, '#ffe29a', 12, 95, true);
      this.addPopup(
        c.x - 4,
        c.y - 8,
        replaced ? `REPLACED: ${label}` : `+${label}`,
        '#ffe29a'
      );
    } else if (c.kind === 'heart') {
      if (this.hearts < this.maxHearts) {
        this.hearts += 1;
        this.addPopup(c.x - 4, c.y - 8, '+1 HEART', '#ff6b7b');
      } else {
        this.score += 120;
        this.addPopup(c.x - 4, c.y - 8, '+120', '#ff6b7b');
      }
      this.audio.playPowerUp();
      this.spawnShockwave(c.x + 6, c.y + 6, 22, 22, '#ff5c72');
      this.spawnBurst(c.x + 6, c.y + 6, '#ff5c72', 12, 90, true);
    }
    this.emitHud();
  }

  private bumpCombo(): void {
    this.combo = this.comboTimer > 0 ? Math.min(5, this.combo + 1) : 1;
    this.comboTimer = 2.6;
    if (this.combo > this.bestComboRun) this.bestComboRun = this.combo;
  }

  private takeDamage(reason: string): void {
    if (this.sandShieldActive && this.underground) {
      this.sandShieldActive = false;
      this.invulnTimer = 1.15;
      this.hitstopTimer = 0.05;
      this.flashAlpha = 0.2;
      this.triggerShake(0.22, 3.8);
      this.audio.playShieldBreak();
      this.spawnShockwave(this.playerX, this.playerY - 14, 34, 34, '#ffe29a');
      this.spawnBurst(this.playerX, this.playerY - 14, '#ffe29a', 14, 130, true);
      this.spawnBurst(this.playerX, this.playerY - 14, '#5de6ff', 8, 110, true);
      this.addPopup(this.playerX - 10, this.playerY - 30, 'SAND BLOCK!', '#ffe29a');
      this.emitHud();
      return;
    }

    if (this.hasShield) {
      this.hasShield = false;
      this.invulnTimer = 1.15;
      this.hitstopTimer = 0.055;
      this.flashAlpha = 0.22;
      this.triggerShake(0.24, 4);
      this.audio.playShieldBreak();
      this.spawnShockwave(this.playerX, this.playerY - 14, 34, 34, '#ffe066');
      this.spawnBurst(this.playerX, this.playerY - 14, '#ffe066', 16, 140, true);
      this.addPopup(this.playerX - 10, this.playerY - 30, 'PARRIED!', '#ffe066');
      this.emitHud();
      return;
    }

    this.hearts -= 1;
    this.combo = 1;
    this.comboTimer = 0;
    this.hitstopTimer = 0.07;
    this.flashAlpha = 0.28;
    this.triggerShake(0.3, 5);
    this.spawnBurst(this.playerX, this.playerY - 14, '#f04438', 16, 130, true);

    if (this.hearts <= 0) {
      this.triggerGameOver(reason);
    } else {
      this.invulnTimer = 1.35;
      this.audio.playHit();
      this.addPopup(this.playerX - 8, this.playerY - 30, '-1 HEART', '#ff6b6b');
      this.emitHud();
    }
  }

  private handlePitFall(): void {
    if (this.save.mode === 'sudden' || this.hearts <= 1) {
      this.hearts = 0;
      this.triggerGameOver('Fell into the abyss');
      return;
    }
    this.hearts -= 1;
    this.combo = 1;
    this.playerY = this.groundY - 62;
    this.prevPlayerY = this.playerY;
    this.playerVy = -205;
    this.invulnTimer = 1.5;
    this.flashAlpha = 0.2;
    this.audio.playHit();
    this.triggerShake(0.24, 4);
    this.spawnShockwave(this.playerX, this.groundY - 10, 24, 8, '#ffd43b');
    this.addPopup(this.playerX - 8, this.groundY - 42, 'RESCUED!', '#ffd43b');
    this.emitHud();
  }

  private triggerGameOver(reason: string): void {
    this.state = 'GAME_OVER';
    this.deathReason = reason;
    this.audio.setMusicActive(false);
    this.audio.playGameOver();

    const finalScore = Math.floor(this.score);
    const finalDist = Math.floor(this.distance);
    const prevHigh =
      this.save.mode === 'sudden' ? this.save.highScoreSudden : this.save.highScore;

    this.isNewRecord = finalScore > prevHigh && finalScore > 0;
    if (this.save.mode === 'sudden') {
      if (finalScore > this.save.highScoreSudden) this.save.highScoreSudden = finalScore;
    } else {
      if (finalScore > this.save.highScore) this.save.highScore = finalScore;
    }
    if (finalDist > this.save.bestDistance) this.save.bestDistance = finalDist;
    if (this.bestComboRun > this.save.bestCombo) this.save.bestCombo = this.bestComboRun;
    this.save.totalRelics += this.relicsRun;
    persistSaveData(this.save);
    this.emitHud();
  }

  private spawnNextPattern(): void {
    const startX = this.width + 26;
    const diff = this.state === 'TITLE' ? 0 : Math.min(1, this.distance / 900);
    const spacingScale = 1 + (this.speed - BASE_SPEED) * 0.0028;
    this.patternsCount += 1;

    if (this.state === 'TITLE') {
      const r = Math.random();
      if (r < 0.52) {
        this.obstacles.push({
          id: this.nextId++,
          kind: 'cactus_small',
          x: startX,
          y: this.groundY - 22,
          w: 12,
          h: 22,
          phase: Math.random() * 6,
        });
        this.spawnRelicArc(startX - 18, this.groundY - 44, 3, 14, 8);
      } else if (r < 0.8) {
        this.obstacles.push({
          id: this.nextId++,
          kind: 'totem',
          x: startX,
          y: this.groundY - 36,
          w: 14,
          h: 36,
          phase: Math.random() * 6,
        });
      } else {
        this.obstacles.push({
          id: this.nextId++,
          kind: 'crate',
          x: startX,
          y: this.groundY - 20,
          w: 20,
          h: 20,
          phase: Math.random() * 6,
        });
      }
      this.spawnCooldown = 148 + Math.random() * 55;
      return;
    }

    const r = Math.random();
    const canGap = this.distance > 90 && this.patternsCount % 3 !== 0;

    if (canGap && r < 0.14 + diff * 0.08) {
      const gapW = Math.round(44 + Math.random() * (22 + diff * 20));
      this.gaps.push({ id: this.nextId++, x: startX, w: gapW });
      this.spawnRelicArc(startX + 4, this.groundY - 40, 4, (gapW - 8) / 3, 14);
      this.spawnCooldown = (gapW + 135 + Math.random() * 45) * spacingScale;
    } else if (r < 0.28) {
      const tall = diff > 0.15 && Math.random() > 0.48;
      const h = tall ? 32 : 22;
      const w = tall ? 18 : 12;
      this.obstacles.push({
        id: this.nextId++,
        kind: tall ? 'cactus_tall' : 'cactus_small',
        x: startX,
        y: this.groundY - h,
        w,
        h,
        phase: Math.random() * 6,
      });
      this.spawnRelicArc(startX - 16, this.groundY - (tall ? 56 : 44), 3, 16, 10);
      this.spawnCooldown = (135 + Math.random() * 55) * spacingScale;
    } else if (r < 0.44) {
      const doubleCrate = diff > 0.25 && Math.random() > 0.55;
      this.obstacles.push({
        id: this.nextId++,
        kind: 'crate',
        x: startX,
        y: this.groundY - 20,
        w: 20,
        h: 20,
        phase: Math.random() * 6,
      });
      if (doubleCrate) {
        this.obstacles.push({
          id: this.nextId++,
          kind: 'crate',
          x: startX + 20,
          y: this.groundY - 20,
          w: 20,
          h: 20,
          phase: Math.random() * 6,
        });
      }
      this.spawnRelicArc(startX - 8, this.groundY - 42, doubleCrate ? 4 : 3, 14, 10);
      this.spawnCooldown = (145 + Math.random() * 50) * spacingScale;
    } else if (r < 0.59) {
      this.obstacles.push({
        id: this.nextId++,
        kind: 'boulder',
        x: startX + 24,
        y: this.groundY - 18,
        w: 18,
        h: 18,
        vx: 36 + diff * 42,
        phase: Math.random() * 6,
      });
      this.spawnCooldown = (155 + Math.random() * 55) * spacingScale;
    } else if (r < 0.75) {
      const low = Math.random() > 0.38;
      const baseY = low ? this.groundY - 27 : this.groundY - 50;
      this.obstacles.push({
        id: this.nextId++,
        kind: low ? 'hawk_low' : 'hawk_high',
        x: startX + 20,
        y: baseY,
        baseY,
        w: 24,
        h: 12,
        vx: 28 + diff * 48,
        phase: Math.random() * 6,
      });
      if (low) {
        for (let i = 0; i < 3; i++) {
          this.collectibles.push({
            id: this.nextId++,
            kind: 'relic',
            x: startX + i * 16,
            y: this.groundY - 12,
            baseY: this.groundY - 12,
            phase: i * 0.6,
          });
        }
      }
      this.spawnCooldown = (145 + Math.random() * 55) * spacingScale;
    } else if (r < 0.9) {
      // High/Low Route choice matched to the current landmark (roof / mesa top / ledge)!
      const { palette } = this.getBlendedPalette();
      const style: PlatformStyle = palette.platformStyle;
      const twoTier = Math.random() > 0.42;
      const platW = twoTier ? 66 : 92;
      const platY = this.groundY - 40;
      this.platforms.push({ id: this.nextId++, x: startX, y: platY, w: platW, h: 9, style });

      // Ground hazard on the low road so climbing vs dodging/burrowing is a real choice
      this.obstacles.push({
        id: this.nextId++,
        kind: Math.random() > 0.45 ? 'crate' : 'cactus_small',
        x: startX + Math.round(platW * 0.44),
        y: this.groundY - (20),
        w: 18,
        h: 20,
        phase: Math.random() * 4,
      });

      const relicCount = twoTier ? 3 : 4;
      for (let i = 0; i < relicCount; i++) {
        this.collectibles.push({
          id: this.nextId++,
          kind: 'relic',
          x: startX + 10 + i * 17,
          y: platY - 16,
          baseY: platY - 16,
          phase: i * 0.5,
        });
      }

      if (twoTier) {
        const highX = startX + platW + 18;
        const highW = 84;
        const highY = this.groundY - 68;
        const highStyle: PlatformStyle = style === 'roof' ? 'mesa' : style;
        this.platforms.push({
          id: this.nextId++,
          x: highX,
          y: highY,
          w: highW,
          h: 9,
          style: highStyle,
        });
        // Ground hazard on the lower lane underneath the upper tier too
        this.obstacles.push({
          id: this.nextId++,
          kind: Math.random() > 0.5 ? 'cactus_tall' : 'totem',
          x: highX + 34,
          y: this.groundY - 32,
          w: 14,
          h: 32,
          phase: Math.random() * 5,
        });
        for (let i = 0; i < 4; i++) {
          this.collectibles.push({
            id: this.nextId++,
            kind: 'relic',
            x: highX + 10 + i * 18,
            y: highY - 16,
            baseY: highY - 16,
            phase: i * 0.45,
          });
        }
        if (Math.random() < 0.72) {
          this.spawnSlotPowerUp(highX + highW - 16, highY - 18, 'surface');
        } else {
          this.spawnRandomPowerUp(highX + highW - 14, highY - 18);
        }
        this.spawnCooldown = (platW + highW + 145 + Math.random() * 45) * spacingScale;
      } else {
        if (Math.random() < 0.52) {
          this.spawnSlotPowerUp(startX + platW - 18, platY - 18, 'surface');
        } else if (Math.random() < 0.42) {
          this.spawnRandomPowerUp(startX + platW + 18, platY - 12);
        }
        this.spawnCooldown = (platW + 132 + Math.random() * 45) * spacingScale;
      }
    } else {
      this.obstacles.push({
        id: this.nextId++,
        kind: 'totem',
        x: startX,
        y: this.groundY - 36,
        w: 14,
        h: 36,
        phase: Math.random() * 6,
      });
      if (Math.random() < 0.45) this.spawnRandomPowerUp(startX + 48, this.groundY - 24);
      this.spawnCooldown = (155 + Math.random() * 60) * spacingScale;
    }
  }

  private spawnNextUndergroundPattern(): void {
    const startX = this.width + 26;
    const floorY = this.tunnelFloorY;
    const diff = this.state === 'TITLE' ? 0 : Math.min(1, this.distance / 900);
    const { palette } = this.getBlendedPalette();
    // Single day-night rule: AT NIGHT, the underground layer becomes the dangerous one!
    const nightDanger = palette.isNight;
    const spacingScale =
      (1 + (this.speed - BASE_SPEED) * 0.0024) * (nightDanger ? 0.62 : 1);
    const r = Math.random();

    if (nightDanger && r < 0.85) {
      // Dense night-time underground threats: faster scorpions & paired crystal spikes
      if (r < 0.45) {
        this.obstacles.push({
          id: this.nextId++,
          kind: 'scorpion',
          x: startX + 8,
          y: floorY - 15,
          w: 20,
          h: 15,
          vx: 50 + diff * 42,
          phase: Math.random() * 6,
          layer: 'underground',
        });
        this.ugSpawnCooldown = (128 + Math.random() * 42) * spacingScale;
      } else {
        this.obstacles.push({
          id: this.nextId++,
          kind: 'rock_ug',
          x: startX,
          y: floorY - 20,
          w: 18,
          h: 20,
          phase: Math.random() * 6,
          layer: 'underground',
        });
        if (Math.random() < 0.55) {
          this.obstacles.push({
            id: this.nextId++,
            kind: 'scorpion',
            x: startX + 52,
            y: floorY - 15,
            w: 20,
            h: 15,
            vx: 44 + diff * 36,
            phase: Math.random() * 6,
            layer: 'underground',
          });
        }
        this.ugSpawnCooldown = (138 + Math.random() * 44) * spacingScale;
      }
      return;
    }

    if (r < 0.34) {
      // Crystal rock spike cluster (swipe UP to erupt out or dash smash!)
      this.obstacles.push({
        id: this.nextId++,
        kind: 'rock_ug',
        x: startX,
        y: floorY - 20,
        w: 18,
        h: 20,
        phase: Math.random() * 6,
        layer: 'underground',
      });
      if (Math.random() < 0.55) {
        this.collectibles.push({
          id: this.nextId++,
          kind: 'air',
          x: startX - 28,
          y: floorY - 22,
          baseY: floorY - 22,
          phase: Math.random() * 4,
          layer: 'underground',
        });
      }
      this.ugSpawnCooldown = (150 + Math.random() * 55) * spacingScale;
    } else if (r < 0.66) {
      // Scuttling armored sand scorpion marching toward the runner!
      this.obstacles.push({
        id: this.nextId++,
        kind: 'scorpion',
        x: startX + 12,
        y: floorY - 15,
        w: 20,
        h: 15,
        vx: 22 + diff * 34,
        phase: Math.random() * 6,
        layer: 'underground',
      });
      // Bait a buried relic vein right behind the scorpion
      for (let i = 0; i < 2; i++) {
        this.collectibles.push({
          id: this.nextId++,
          kind: 'relic',
          x: startX + 38 + i * 16,
          y: floorY - 14,
          baseY: floorY - 14,
          phase: i * 0.5,
          layer: 'underground',
        });
      }
      this.ugSpawnCooldown = (165 + Math.random() * 55) * spacingScale;
    } else if (r < 0.86) {
      // Rewarding buried relic vein + air bubble
      const count = 3 + (Math.random() > 0.55 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        this.collectibles.push({
          id: this.nextId++,
          kind: 'relic',
          x: startX + i * 16,
          y: floorY - 14,
          baseY: floorY - 14,
          phase: i * 0.45,
          layer: 'underground',
        });
      }
      this.collectibles.push({
        id: this.nextId++,
        kind: 'air',
        x: startX + count * 16 + 10,
        y: floorY - 20,
        baseY: floorY - 20,
        phase: Math.random() * 4,
        layer: 'underground',
      });
      if (Math.random() < 0.55) {
        this.spawnSlotPowerUp(startX + Math.round(count * 8), floorY - 30, 'underground');
      }
      this.ugSpawnCooldown = (128 + Math.random() * 45) * spacingScale;
    } else {
      // Breathable air spore pocket with occasional buried slot power-up
      this.collectibles.push({
        id: this.nextId++,
        kind: 'air',
        x: startX,
        y: floorY - 20,
        baseY: floorY - 20,
        phase: Math.random() * 4,
        layer: 'underground',
      });
      if (Math.random() < 0.5) {
        this.spawnSlotPowerUp(startX + 24, floorY - 22, 'underground');
      }
      this.ugSpawnCooldown = (118 + Math.random() * 40) * spacingScale;
    }
  }

  private spawnRelicArc(
    startX: number,
    peakY: number,
    count: number,
    stepX: number,
    arcDrop: number
  ): void {
    const mid = (count - 1) / 2;
    for (let i = 0; i < count; i++) {
      const norm = mid > 0 ? (i - mid) / mid : 0;
      const y = peakY + norm * norm * arcDrop;
      this.collectibles.push({
        id: this.nextId++,
        kind: 'relic',
        x: startX + i * stepX,
        y,
        baseY: y,
        phase: i * 0.45,
      });
    }
  }

  private spawnRandomPowerUp(x: number, y: number): void {
    const r = Math.random();
    const kind =
      this.hearts < this.maxHearts && r < 0.32 ? 'heart' : r < 0.66 ? 'shield' : 'magnet';
    this.collectibles.push({ id: this.nextId++, kind, x, y, baseY: y, phase: Math.random() * 4 });
  }

  private spawnSlotPowerUp(x: number, y: number, layer: 'surface' | 'underground'): void {
    const kind: PowerUpId = Math.random() < 0.52 ? 'sand_shield' : 'dust_devil';
    this.collectibles.push({
      id: this.nextId++,
      kind,
      x,
      y,
      baseY: y,
      phase: Math.random() * 4,
      layer,
    });
  }

  private spawnDust(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 12,
        y: y - 2,
        vx: (Math.random() - 0.65) * 58,
        vy: -16 - Math.random() * 34,
        size: 2 + (Math.random() > 0.6 ? 1 : 0),
        color: Math.random() > 0.45 ? '#e8bd8e' : '#b57b52',
        life: 0.25 + Math.random() * 0.2,
        maxLife: 0.45,
        gravity: 48,
      });
    }
  }

  private spawnCrateDebris(x: number, y: number): void {
    // Rotating wood splinters + iron shards + bright ember sparks
    const colors = ['#8f4b2c', '#cc7b47', '#362d38', '#ffe066', '#ff9924'];
    for (let i = 0; i < 18; i++) {
      const angle = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.4;
      const spd = 65 + Math.random() * 145;
      const isEmber = i % 3 === 0;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd + 45,
        vy: Math.sin(angle) * spd - 45,
        size: isEmber ? 2 : 3 + (Math.random() > 0.5 ? 2 : 0),
        color: isEmber ? (Math.random() > 0.4 ? '#fff3a8' : '#ff9924') : colors[i % 3],
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        gravity: isEmber ? 70 : 320,
        glow: isEmber,
        rot: Math.random() * 6,
        vrot: (Math.random() - 0.5) * 14,
      });
    }
  }

  private spawnBurst(
    x: number,
    y: number,
    color: string,
    count: number,
    speed: number,
    glow = false
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 20,
        size: Math.random() > 0.5 ? 3 : 2,
        color,
        life: 0.28 + Math.random() * 0.24,
        maxLife: 0.52,
        gravity: 170,
        glow,
      });
    }
  }

  private spawnShockwave(x: number, y: number, maxRx: number, maxRy: number, color: string): void {
    this.shockwaves.push({
      x,
      y,
      rx: 2,
      ry: 1,
      maxRx,
      maxRy,
      color,
      life: 0.26,
      maxLife: 0.26,
    });
  }

  private addPopup(x: number, y: number, text: string, color: string): void {
    this.popups.push({ x, y, vy: -28, text, color, life: 0.78, maxLife: 0.78 });
  }

  private triggerShake(duration: number, intensity: number): void {
    if (!this.save.graphics.screenShake) return;
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private updateParticles(dt: number): void {
    const pLevel = this.save.graphics.particles;
    if (pLevel === 'off') {
      this.particles.length = 0;
      return;
    }
    const eff = this.getEffectiveQuality();
    const maxParticles =
      pLevel === 'reduced' || eff === 'medium'
        ? 44
        : eff === 'low'
          ? 28
          : this.desktopMode
            ? 160
            : 90;
    if (this.particles.length > maxParticles) {
      this.particles.splice(0, this.particles.length - maxParticles);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.rot !== undefined && p.vrot !== undefined) p.rot += p.vrot * dt;
    }
  }

  private updateShockwaves(dt: number): void {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const p = 1 - s.life / s.maxLife;
      const ease = 1 - Math.pow(1 - p, 2);
      s.rx = 2 + (s.maxRx - 2) * ease;
      s.ry = 1 + (s.maxRy - 1) * ease;
    }
  }

  private updatePopups(dt: number): void {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const f = this.popups[i];
      f.life -= dt;
      if (f.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      f.y += f.vy * dt;
    }
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const gy = this.groundY;
    const { palette } = this.getBlendedPalette();

    ctx.save();
    if (this.shakeTimer > 0) {
      const sx = Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity);
      const sy = Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity);
      ctx.translate(sx, sy);
    }

    // 1. Rich Atmospheric Sky Gradient (cached until palette shifts)
    const skyKey = `${palette.skyTop}|${palette.skyMid}|${palette.skyLow}`;
    if (!this.cachedSkyGrad || this.cachedSkyKey !== skyKey) {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, gy);
      skyGrad.addColorStop(0, palette.skyTop);
      skyGrad.addColorStop(0.54, palette.skyMid);
      skyGrad.addColorStop(1, palette.skyLow);
      this.cachedSkyGrad = skyGrad;
      this.cachedSkyKey = skyKey;
    }
    ctx.fillStyle = this.cachedSkyGrad;
    ctx.fillRect(0, 0, w, gy + 2);

    const pcHigh = this.isPcHigh();

    // 2. Twinkling Starfield + PC Shooting Stars
    if (palette.starAlpha > 0.04) {
      for (const s of this.stars) {
        const twinkle = 0.5 + 0.5 * Math.sin(this.time * 2.6 + s.twinkle);
        ctx.fillStyle = `rgba(240, 248, 255, ${(palette.starAlpha * twinkle).toFixed(2)})`;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
      }
      if (pcHigh && this.shootingStars.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const st of this.shootingStars) {
          const a = Math.min(1, st.life / st.maxLife) * palette.starAlpha;
          ctx.strokeStyle = `rgba(220, 246, 255, ${(a * 0.85).toFixed(2)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(st.x, st.y);
          ctx.lineTo(st.x + st.len, st.y - st.len * (st.vy / Math.abs(st.vx)));
          ctx.stroke();
          ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(2)})`;
          ctx.fillRect(Math.round(st.x) - 1, Math.round(st.y) - 1, 2, 2);
        }
        ctx.restore();
      }
    }

    // 3. Dramatic Sun / Moon with Layered Additive Halo (+ PC horizon atmospheric bloom)
    const sunX = Math.round(w * 0.67);
    const sunY = Math.round(gy * 0.48);
    const sunR = Math.min(34, Math.max(22, Math.round(gy * 0.16)));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (pcHigh) {
      drawAdditiveGlow(
        ctx,
        sunX,
        gy - 12,
        w * 0.42,
        palette.sunGlowRgb[0],
        palette.sunGlowRgb[1],
        palette.sunGlowRgb[2],
        0.16
      );
      drawAdditiveGlow(
        ctx,
        sunX,
        sunY,
        sunR * 4.5,
        palette.sunGlowRgb[0],
        palette.sunGlowRgb[1],
        palette.sunGlowRgb[2],
        0.18
      );
    }
    drawAdditiveGlow(
      ctx,
      sunX,
      sunY,
      sunR * 3.2,
      palette.sunGlowRgb[0],
      palette.sunGlowRgb[1],
      palette.sunGlowRgb[2],
      0.32
    );
    drawAdditiveGlow(
      ctx,
      sunX,
      sunY,
      sunR * 1.65,
      palette.sunGlowRgb[0],
      palette.sunGlowRgb[1],
      palette.sunGlowRgb[2],
      0.42
    );
    ctx.restore();
    // Crisp stepped pixel celestial disc
    ctx.fillStyle = palette.sun;
    for (let dy = -sunR; dy <= sunR; dy += 2) {
      const span = Math.floor(Math.sqrt(sunR * sunR - dy * dy));
      ctx.fillRect(sunX - span, sunY + dy, span * 2, 2);
    }
    // Subtle moon crater relief & luminous rim ring on PC at night
    if (pcHigh && palette.isNight) {
      ctx.fillStyle = 'rgba(130, 178, 206, 0.28)';
      ctx.fillRect(sunX - 10, sunY - 6, 8, 6);
      ctx.fillRect(sunX + 4, sunY + 4, 10, 6);
      ctx.fillRect(sunX - 4, sunY + 10, 6, 4);
      ctx.fillRect(sunX + 6, sunY - 12, 5, 4);
    }

    // 4. Layered Clouds with Warm Sunlit Rims & Cool Undersides (+ PC directional bounce light)
    for (const c of this.clouds) {
      const cx = Math.round(c.x);
      const cy = Math.round(c.y);
      ctx.fillStyle = palette.cloudShade;
      ctx.fillRect(cx + 2, cy + c.h - 2, c.w - 4, 3);
      ctx.fillStyle = palette.cloud;
      ctx.fillRect(cx, cy + 2, c.w, c.h - 2);
      ctx.fillRect(cx + 6, cy, c.w - 12, 3);
      ctx.fillRect(cx + Math.floor(c.w * 0.25), cy - 2, Math.floor(c.w * 0.34), 3);
      // Sunlit rim highlights
      ctx.fillStyle = palette.cloudRim;
      ctx.fillRect(cx + 6, cy, c.w - 12, 1);
      ctx.fillRect(cx + Math.floor(c.w * 0.25), cy - 2, Math.floor(c.w * 0.34), 1);
      if (pcHigh) {
        const distToSun = Math.abs(cx + c.w * 0.5 - sunX);
        if (distToSun < w * 0.36) {
          const strength = 1 - distToSun / (w * 0.36);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = strength * 0.28;
          ctx.fillStyle = palette.rimColor;
          ctx.fillRect(cx + 2, cy + c.h - 3, c.w - 4, 2);
          ctx.restore();
        }
      }
    }

    // 5. Landmark-Specific Parallax Horizon & Midground Architecture
    this.drawLandmarkBackground(ctx, palette, gy);

    // 6. Volumetric Diagonal God-Rays slicing across the ruins! (7 layered beams on PC-high)
    if (this.save.graphics.lighting && this.getEffectiveQuality() === 'high') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const rayCount = pcHigh ? 7 : 4;
      const raySpacing = pcHigh ? 105 : 140;
      const raySpan = w + 180;
      for (let i = 0; i < rayCount; i++) {
        ctx.fillStyle = palette.rayColor;
        ctx.globalAlpha = pcHigh ? (i % 2 === 0 ? 1 : 0.6) : 1;
        const rayX =
          ((i * raySpacing + 40 - this.worldX * 0.04) % raySpan + raySpan) % raySpan - 90;
        const rw = pcHigh ? 18 + (i % 3) * 14 : 26 + (i % 2) * 18;
        ctx.beginPath();
        ctx.moveTo(rayX, 0);
        ctx.lineTo(rayX + rw, 0);
        ctx.lineTo(rayX + rw - 88, gy);
        ctx.lineTo(rayX - 88, gy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Soft atmospheric fog separating far & mid planes (cached)
    if (!this.cachedFogGrad || this.cachedFogColor !== palette.fog) {
      const fogGrad = ctx.createLinearGradient(0, gy - 90, 0, gy);
      fogGrad.addColorStop(0, 'rgba(0,0,0,0)');
      fogGrad.addColorStop(1, palette.fog);
      this.cachedFogGrad = fogGrad;
      this.cachedFogColor = palette.fog;
    }
    ctx.fillStyle = this.cachedFogGrad;
    ctx.fillRect(0, gy - 90, w, 90);

    // 7. Landmark-Specific Midground Silhouettes & Details
    this.drawLandmarkMidground(ctx, palette, gy);

    // 8. Near Ruined Pillars with Fluttering Banners & Flickering Iron Braziers!
    this.drawNearRuinsAndTorches(ctx, palette, this.worldX * 0.34, gy);

    // 9. Ground Track (Carved Sandstone Masonry + Chasm Chains!)
    this.drawGround(ctx, palette, w, h, gy);

    // 9b. PC Drifting low mist / desert heat-haze wisps hugging the ground surface
    if (pcHigh) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const mw = 68 + (i % 3) * 26;
        const span = w + mw * 2;
        const mx = (((i * 145 - this.worldX * (0.55 + (i % 2) * 0.12)) % span) + span) % span - mw;
        const my = gy - 7 - (i % 3) * 4;
        const pulse = 0.045 + 0.025 * Math.sin(this.time * 1.4 + i * 1.7);
        ctx.fillStyle = `rgba(${palette.sunGlowRgb[0]},${palette.sunGlowRgb[1]},${palette.sunGlowRgb[2]},${pulse.toFixed(3)})`;
        ctx.fillRect(Math.round(mx), my, mw, 4);
        ctx.fillRect(Math.round(mx + 10), my - 2, mw - 20, 2);
      }
      ctx.restore();
    }

    // 10. Gap Warning Signs
    for (const g of this.gaps) {
      drawWarningSign(ctx, g.x - 16, gy, this.time);
    }

    // 11. Climbable High/Low Route Platforms (Roofs, Mesa Tops, Ledges — readable at speed!)
    for (const plat of this.platforms) {
      this.drawPlatform(ctx, plat, palette, gy);
    }

    // 12. Luminous Sun Soul Collectibles & Power-ups (surface first)
    for (const item of this.collectibles) {
      if ((item.layer ?? 'surface') === 'surface') {
        drawCollectible(ctx, item, this.time);
      }
    }

    // 13. Surface Contact Shadows & Visceral Obstacles
    for (const obs of this.obstacles) {
      if (obs.smashed || (obs.layer ?? 'surface') !== 'surface') continue;
      if (obs.kind !== 'hawk_low' && obs.kind !== 'hawk_high') {
        const overGap = this.gaps.some(
          (g) => obs.x + obs.w / 2 > g.x && obs.x + obs.w / 2 < g.x + g.w
        );
        if (!overGap) {
          ctx.fillStyle = 'rgba(14, 6, 12, 0.45)';
          ctx.fillRect(Math.round(obs.x), gy - 1, obs.w, 3);
        }
      }
      drawObstacle(ctx, obs, this.time);
    }

    // 13b. Underground Cavern Collectibles & Hazards (clipped inside tunnel!)
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, this.tunnelRoofY, w, this.tunnelFloorY - this.tunnelRoofY + 2);
    ctx.clip();
    for (const item of this.collectibles) {
      if (item.layer === 'underground') {
        drawCollectible(ctx, item, this.time);
      }
    }
    for (const obs of this.obstacles) {
      if (obs.smashed || obs.layer !== 'underground') continue;
      ctx.fillStyle = 'rgba(6, 3, 12, 0.55)';
      ctx.fillRect(Math.round(obs.x), this.tunnelFloorY - 1, obs.w, 2);
      drawObstacle(ctx, obs, this.time);
    }
    ctx.restore();

    // 14. Player Contact Shadow (+ PC additive dynamic ground glow pools)
    if (this.underground) {
      ctx.fillStyle = 'rgba(4, 2, 10, 0.58)';
      ctx.fillRect(Math.round(this.playerX - 9), Math.round(this.tunnelFloorY - 1), 18, 2);
      if (pcHigh) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawAdditiveGlow(ctx, this.playerX, this.tunnelFloorY - 2, 26, 114, 232, 255, 0.22);
        ctx.restore();
      }
    } else {
      const overPlayerGap = this.gaps.some(
        (g) => this.playerX > g.x + 2 && this.playerX < g.x + g.w - 2
      );
      if (!overPlayerGap && this.playerY <= gy + 2) {
        const shadowGroundY = this.onPlatform ? this.playerY : gy;
        const dist = Math.max(0, shadowGroundY - this.playerY);
        const sw = Math.max(6, Math.round(18 - dist * 0.16));
        ctx.fillStyle = 'rgba(14, 6, 12, 0.48)';
        ctx.fillRect(Math.round(this.playerX - sw / 2), Math.round(shadowGroundY - 1), sw, 3);
        if (pcHigh && (this.dashTimer > 0 || this.burrowBoostTimer > 0 || this.hasShield)) {
          const [gr, gg, gb] = this.burrowBoostTimer > 0
            ? [114, 232, 255]
            : [255, 212, 102];
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          drawAdditiveGlow(ctx, this.playerX, shadowGroundY, 28, gr, gg, gb, 0.22);
          ctx.restore();
        }
      }
    }

    if (pcHigh) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const obs of this.obstacles) {
        if (obs.smashed) continue;
        if (obs.kind === 'totem') {
          drawAdditiveGlow(ctx, obs.x + obs.w / 2, gy - 1, 24, 255, 136, 48, 0.2);
        } else if (obs.kind === 'boulder') {
          drawAdditiveGlow(ctx, obs.x + obs.w / 2, gy - 1, 20, 255, 120, 32, 0.2);
        } else if (obs.kind === 'rock_ug') {
          drawAdditiveGlow(ctx, obs.x + obs.w / 2, this.tunnelFloorY - 4, 20, 110, 224, 255, 0.16);
        }
      }
      for (const item of this.collectibles) {
        const iy = (item.layer ?? 'surface') === 'underground' ? this.tunnelFloorY - 2 : gy - 1;
        if (Math.abs(item.y - iy) > 26 && item.layer !== 'underground') continue;
        const isAir = item.kind === 'air';
        drawAdditiveGlow(
          ctx,
          item.x + 6,
          iy,
          isAir ? 18 : 14,
          isAir ? 93 : 255,
          isAir ? 230 : 210,
          isAir ? 255 : 96,
          0.14
        );
      }
      ctx.restore();
    }

    // 15. Shockwave Rings
    for (const s of this.shockwaves) {
      const a = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = a > 0.5 ? 2 : 1;
      ctx.beginPath();
      ctx.ellipse(Math.round(s.x), Math.round(s.y), s.rx, s.ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 16. Dash / Erupt Afterimages
    const skin = this.getCurrentSkin();
    for (const ai of this.afterimages) {
      ctx.save();
      ctx.globalAlpha = (ai.life / ai.maxLife) * 0.5;
      ctx.fillStyle = ai.color;
      const ah = ai.sliding ? 12 : 24;
      ctx.fillRect(Math.round(ai.x - 6), Math.round(ai.y - ah), 14, ah);
      ctx.restore();
    }

    // 17. Flowing Twin Scarf Ribbons & Articulated Runner (clipped inside tunnel when burrowed)
    if (this.underground) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, this.tunnelRoofY - 1, w, this.tunnelFloorY - this.tunnelRoofY + 3);
      ctx.clip();
    }
    drawScarfTrail(
      ctx,
      this.scarf,
      this.scarfSub,
      skin,
      this.dashTimer > 0 || this.burrowBoostTimer > 0
    );
    drawRunner(
      ctx,
      {
        x: this.playerX,
        y: this.playerY,
        vy: this.playerVy,
        grounded: this.grounded,
        sliding: this.sliding,
        dashing: this.dashTimer > 0 || this.burrowBoostTimer > 0.12,
        runTime: this.runTime,
        doubleJumping: this.jumpsUsed >= 2,
        hurtFlash: this.invulnTimer > 0,
        hasShield: this.hasShield,
        magnetActive: this.magnetTimer > 0,
        scaleX: this.scaleX,
        scaleY: this.scaleY,
        time: this.time,
        rimColor: this.underground ? '#72e8ff' : palette.rimColor,
        burrowed: this.underground,
        sandShieldActive: this.sandShieldActive,
      },
      skin
    );
    if (this.underground) {
      ctx.restore();
    }

    // 18. Batched Particle Passes (zero per-particle save/restore!)
    const pLevel = this.save.graphics.particles;
    const effQuality = this.getEffectiveQuality();
    if (pLevel !== 'off') {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        if (p.glow) continue;
        ctx.globalAlpha = Math.min(1, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        if (p.rot !== undefined) {
          ctx.save();
          ctx.translate(Math.round(p.x), Math.round(p.y));
          ctx.rotate(p.rot);
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, Math.max(1, p.size * 0.6));
          ctx.restore();
        } else {
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        }
      }

      // Glowing embers + Ambient motes batched in ONE additive pass
      ctx.save();
      if (this.save.graphics.lighting && effQuality !== 'low') {
        ctx.globalCompositeOperation = 'lighter';
      }
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        if (!p.glow) continue;
        ctx.globalAlpha = Math.min(1, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }

      const moteStep = pLevel === 'reduced' || effQuality !== 'high' ? 2 : 1;
      const moteColor = `rgb(${palette.moteRgb[0]},${palette.moteRgb[1]},${palette.moteRgb[2]})`;
      ctx.fillStyle = moteColor;
      for (let i = 0; i < this.motes.length; i += moteStep) {
        const m = this.motes[i];
        const pulse = 0.55 + 0.45 * Math.sin(this.time * 4 + m.phase);
        ctx.globalAlpha = m.alpha * pulse;
        ctx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
        if (pcHigh && m.size >= 2) {
          drawAdditiveGlow(
            ctx,
            m.x + 1,
            m.y + 1,
            8,
            palette.moteRgb[0],
            palette.moteRgb[1],
            palette.moteRgb[2],
            0.55
          );
        }
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    // 20. Fast Foreground Wind & Dash Streaks
    if (this.dashTimer > 0) {
      ctx.fillStyle = 'rgba(255, 245, 196, 0.48)';
      for (let i = 0; i < 8; i++) {
        const ly = 20 + ((i * 31 + Math.floor(this.time * 220)) % (gy - 28));
        const lx = (((i * 97 - this.time * 960) % w) + w) % w;
        ctx.fillRect(Math.round(lx), Math.round(ly), 22, 1);
      }
    } else {
      ctx.fillStyle = 'rgba(255, 240, 210, 0.1)';
      for (let i = 0; i < 3; i++) {
        const ly = 36 + ((i * 67) % Math.max(40, gy - 44));
        const lx = (((i * 173 - this.worldX * 1.4) % (w + 60)) + (w + 60)) % (w + 60) - 30;
        ctx.fillRect(Math.round(lx), Math.round(ly), 16, 1);
      }
    }

    // 21. Subtle Foreground Silhouettes along bottom bedrock lip (never obstruct tunnel!)
    ctx.fillStyle = '#09050b';
    for (const fg of this.fgSilhouettes) {
      const fx = Math.round(fg.x);
      const fh = Math.min(fg.h, Math.max(8, h - this.tunnelFloorY - 2));
      if (fg.kind === 'rock') {
        ctx.fillRect(fx, h - fh + 3, fg.w, fh);
        ctx.fillRect(fx + 3, h - fh, fg.w - 6, 4);
      } else if (fg.kind === 'grass') {
        ctx.fillRect(fx, h - fh, 2, fh);
        ctx.fillRect(fx + 4, h - fh + 3, 2, fh);
      } else {
        ctx.fillRect(fx, h - fh - 2, fg.w, fh + 2);
      }
    }

    // 22. Floating Score / Combat Popups
    ctx.font = 'bold 7px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    for (const f of this.popups) {
      const alpha = Math.min(1, (f.life / f.maxLife) * 1.5);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#140c14';
      ctx.fillText(f.text, Math.round(f.x) + 1, Math.round(f.y) + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
    }
    ctx.globalAlpha = 1;

    // 23. Subtle PC Cohesive Atmospheric Color-Grade Wash, Vignette Blit & Impact Flash
    if (pcHigh) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(${palette.sunGlowRgb[0]},${palette.sunGlowRgb[1]},${palette.sunGlowRgb[2]},0.032)`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    if (this.save.graphics.vignette && this.vignetteCanvas) {
      ctx.drawImage(this.vignetteCanvas, 0, 0);
    }

    if (this.save.graphics.vignette && this.flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 240, 200, ${this.flashAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  private drawPlatform(
    ctx: CanvasRenderingContext2D,
    plat: Platform,
    palette: Palette,
    gy: number
  ): void {
    const px = Math.round(plat.x);
    const py = Math.round(plat.y);
    const style = plat.style ?? palette.platformStyle;

    if (style === 'roof') {
      // Sun-shade adobe roof awning with timber posts & high-visibility sunlit ridge
      ctx.fillStyle = '#241412';
      ctx.fillRect(px + 6, py + plat.h, 3, gy - (py + plat.h));
      ctx.fillRect(px + plat.w - 9, py + plat.h, 3, gy - (py + plat.h));
      ctx.fillStyle = '#5c3322';
      ctx.fillRect(px + 7, py + plat.h, 1, gy - (py + plat.h));
      ctx.fillRect(px + plat.w - 8, py + plat.h, 1, gy - (py + plat.h));

      // Overhanging tile roof body
      ctx.fillStyle = '#140c14';
      ctx.fillRect(px - 2, py, plat.w + 4, plat.h);
      ctx.fillStyle = '#b54931';
      ctx.fillRect(px - 1, py + 1, plat.w + 2, plat.h - 2);
      // Alternating tile ribs
      ctx.fillStyle = '#8c3123';
      for (let tx = px + 4; tx < px + plat.w - 2; tx += 8) {
        ctx.fillRect(tx, py + 2, 2, plat.h - 3);
      }
      // Crisp bright landing lip readable at speed
      ctx.fillStyle = '#fff0c2';
      ctx.fillRect(px - 1, py, plat.w + 2, 2);
      // Scalloped fabric fringe beneath eaves
      ctx.fillStyle = '#e8ba68';
      for (let sx = px; sx < px + plat.w; sx += 6) {
        ctx.fillRect(sx, py + plat.h, 3, 2);
      }
      return;
    }

    if (style === 'mesa') {
      // Stepped flat-topped sandstone mesa plateau with sedimentary strata bands
      const depth = Math.min(26, gy - (py + plat.h));
      ctx.fillStyle = '#140c14';
      ctx.fillRect(px, py, plat.w, plat.h + 1);
      ctx.fillStyle = palette.groundMid;
      ctx.fillRect(px + 4, py + plat.h, plat.w - 8, depth);
      ctx.fillStyle = palette.groundDeep;
      ctx.fillRect(px + 8, py + plat.h + 8, Math.max(0, plat.w - 16), Math.max(0, depth - 8));
      // Subtle strata stripe
      ctx.fillStyle = palette.groundTop;
      ctx.fillRect(px + 4, py + plat.h + 4, plat.w - 8, 2);
      // Flat sunlit top cap
      ctx.fillStyle = palette.groundTop;
      ctx.fillRect(px + 1, py + 1, plat.w - 2, plat.h - 2);
      ctx.fillStyle = palette.groundHighlight;
      ctx.fillRect(px, py, plat.w, 2);
      ctx.fillStyle = '#fff2cc';
      ctx.fillRect(px + 2, py, plat.w - 4, 1);
      return;
    }

    // Default: 'ledge' — riveted timber-and-iron cliffside ledge with braces & chains
    ctx.fillStyle = '#1f1318';
    ctx.fillRect(px + 6, py + plat.h, 3, gy - (py + plat.h));
    ctx.fillRect(px + plat.w - 9, py + plat.h, 3, gy - (py + plat.h));
    ctx.fillStyle = '#473d4a';
    for (let cy = py + plat.h + 2; cy < gy; cy += 5) {
      ctx.fillRect(px + 7, cy, 1, 3);
      ctx.fillRect(px + plat.w - 8, cy, 1, 3);
    }
    ctx.fillStyle = '#140c14';
    ctx.fillRect(px, py, plat.w, plat.h);
    ctx.fillStyle = '#7d4a2d';
    ctx.fillRect(px + 1, py + 1, plat.w - 2, plat.h - 2);
    // Razor-bright rim highlight readable at speed against dark dusk/night skies
    ctx.fillStyle = palette.rimColor;
    ctx.fillRect(px + 1, py, plat.w - 2, 2);
    ctx.fillStyle = '#362d38';
    for (let x = px + 4; x < px + plat.w - 4; x += 14) {
      ctx.fillRect(x, py + 2, 2, 3);
    }
  }

  private drawLandmarkBackground(
    ctx: CanvasRenderingContext2D,
    palette: Palette,
    gy: number
  ): void {
    const id = palette.landmarkId;
    if (id === 'dunes') {
      // Sweeping golden rolling sand dunes + tiny oasis obelisk silhouettes
      const scroll = this.worldX * 0.05;
      ctx.fillStyle = palette.mesaFar;
      for (let x = 0; x < this.width; x += 4) {
        const ridge = Math.sin((x + scroll) * 0.014) * 20 + Math.sin((x + scroll) * 0.006) * 14;
        const topY = Math.round(gy - 42 - ridge);
        ctx.fillRect(x, topY, 4, gy - topY + 2);
      }
      ctx.fillStyle = palette.rimColor;
      ctx.globalAlpha = 0.28;
      for (let x = 0; x < this.width; x += 4) {
        const ridge = Math.sin((x + scroll) * 0.014) * 20 + Math.sin((x + scroll) * 0.006) * 14;
        const topY = Math.round(gy - 42 - ridge);
        ctx.fillRect(x, topY, 4, 2);
      }
      ctx.globalAlpha = 1;
      return;
    }

    if (id === 'mesa') {
      // Iconic wide flat-topped terraced sandstone mesas!
      const segW = 112;
      const scroll = this.worldX * 0.06;
      const offset = Math.floor(scroll) % segW;
      const startIdx = Math.floor(scroll / segW);
      for (let x = -offset - segW; x < this.width + segW; x += segW) {
        const idx = startIdx + Math.round((x + offset) / segW);
        const hHash = Math.abs(Math.sin(idx * 13.7 + 1.1));
        const topY = Math.round(gy - 58 - hHash * 38);
        const mw = Math.round(52 + hHash * 28);
        ctx.fillStyle = palette.mesaFar;
        ctx.fillRect(x + 12, topY, mw, gy - topY + 2);
        ctx.fillRect(x + 4, topY + 14, mw + 16, gy - topY);
        ctx.fillRect(x - 4, topY + 30, mw + 32, gy - topY);
        // Sunlit flat plateau rim
        ctx.fillStyle = palette.rimColor;
        ctx.globalAlpha = 0.34;
        ctx.fillRect(x + 12, topY, mw, 2);
        ctx.globalAlpha = 1;
      }
      return;
    }

    if (id === 'cliff') {
      // Dramatic jagged high-altitude cliff top spires & ruined moonlit battlements!
      const segW = 74;
      const scroll = this.worldX * 0.06;
      const offset = Math.floor(scroll) % segW;
      const startIdx = Math.floor(scroll / segW);
      for (let x = -offset - segW; x < this.width + segW; x += segW) {
        const idx = startIdx + Math.round((x + offset) / segW);
        const hHash = Math.abs(Math.sin(idx * 23.4 + 0.9));
        const peakH = Math.round(28 + hHash * 58);
        const topY = gy - 34 - peakH;
        ctx.fillStyle = palette.mesaFar;
        ctx.fillRect(x + 16, topY, 26, gy - topY + 2);
        ctx.fillRect(x + 6, topY + 18, 46, gy - topY);
        // Moonlit sharp silver edge highlight
        ctx.fillStyle = palette.rimColor;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(x + 16, topY, 2, gy - topY);
        ctx.globalAlpha = 1;
        if (hHash > 0.55) {
          ctx.fillStyle = 'rgba(130, 232, 255, 0.5)';
          ctx.fillRect(x + 26, topY + 12, 3, 5);
        }
      }
      return;
    }

    // 'canyon' — Towering sheer vertical canyon wall strata & distant citadel towers
    this.drawCitadelHorizon(ctx, palette.mesaFar, this.worldX * 0.06, gy - 58, 42);
  }

  private drawLandmarkMidground(
    ctx: CanvasRenderingContext2D,
    palette: Palette,
    gy: number
  ): void {
    const id = palette.landmarkId;
    if (id === 'dunes') {
      // Closer rolling ochre dunes + sparse swaying oasis palms
      const scroll = this.worldX * 0.14;
      ctx.fillStyle = palette.mesaMid;
      for (let x = 0; x < this.width; x += 4) {
        const ridge = Math.sin((x + scroll) * 0.021 + 1.5) * 13;
        const topY = Math.round(gy - 22 - ridge);
        ctx.fillRect(x, topY, 4, gy - topY + 2);
      }
      const span = 148;
      const off = Math.floor(scroll) % span;
      for (let x = -off - span; x < this.width + span; x += span) {
        // Silhouette desert palm trunk & fronds
        const px = x + 64;
        ctx.fillStyle = '#523020';
        ctx.fillRect(px, gy - 44, 3, 30);
        ctx.fillRect(px + 2, gy - 32, 2, 16);
        ctx.fillStyle = '#3b6640';
        ctx.fillRect(px - 8, gy - 48, 18, 4);
        ctx.fillRect(px - 12, gy - 45, 7, 3);
        ctx.fillRect(px + 8, gy - 45, 8, 3);
      }
      return;
    }

    if (id === 'mesa') {
      // Midground carved canyon arches & flat step-buttes
      const span = 140;
      const off = Math.floor(this.worldX * 0.15) % span;
      for (let x = -off - span; x < this.width + span; x += span) {
        ctx.fillStyle = palette.mesaMid;
        ctx.fillRect(x + 14, gy - 44, 62, 44);
        ctx.fillRect(x + 6, gy - 30, 78, 30);
        ctx.fillStyle = palette.rimColor;
        ctx.globalAlpha = 0.28;
        ctx.fillRect(x + 14, gy - 44, 62, 2);
        ctx.globalAlpha = 1;
        // Carved alcove cutout
        ctx.fillStyle = palette.mesaFar;
        ctx.fillRect(x + 34, gy - 26, 20, 26);
      }
      return;
    }

    if (id === 'cliff') {
      // Ruined windswept fortress battlements & open starry abyss gaps
      const span = 136;
      const off = Math.floor(this.worldX * 0.15) % span;
      for (let x = -off - span; x < this.width + span; x += span) {
        ctx.fillStyle = palette.mesaMid;
        ctx.fillRect(x, gy - 38, 86, 38);
        // Broken crenellations
        ctx.fillRect(x + 4, gy - 44, 10, 6);
        ctx.fillRect(x + 24, gy - 44, 10, 6);
        ctx.fillRect(x + 44, gy - 42, 12, 4);
        ctx.fillStyle = palette.rimColor;
        ctx.globalAlpha = 0.2;
        ctx.fillRect(x, gy - 38, 86, 1);
        ctx.globalAlpha = 1;
      }
      return;
    }

    // 'canyon' — Iconic ruined arched aqueduct viaducts
    this.drawViaductLayer(ctx, palette.mesaMid, palette.rimColor, this.worldX * 0.16, gy);
  }

  private drawCitadelHorizon(
    ctx: CanvasRenderingContext2D,
    color: string,
    scroll: number,
    baseY: number,
    amp: number
  ): void {
    const segW = 86;
    const offset = Math.floor(scroll) % segW;
    const startIdx = Math.floor(scroll / segW);
    ctx.fillStyle = color;

    for (let x = -offset - segW; x < this.width + segW; x += segW) {
      const idx = startIdx + Math.round((x + offset) / segW);
      const hHash = Math.abs(Math.sin(idx * 19.17 + 2.3));
      const peakH = Math.round(16 + hHash * amp);
      const topY = baseY - peakH;

      // Craggy mountain mesa + occasional distant castle keep turret!
      ctx.fillRect(x + 8, topY, segW - 14, this.groundY - topY + 2);
      ctx.fillRect(x, topY + 12, segW + 2, this.groundY - topY);

      if (hHash > 0.62) {
        // Distant fortress tower silhouette with crenellations
        const tx = x + 22;
        const th = 22;
        ctx.fillRect(tx, topY - th, 16, th + 2);
        ctx.fillRect(tx - 2, topY - th - 4, 4, 5);
        ctx.fillRect(tx + 6, topY - th - 4, 4, 5);
        ctx.fillRect(tx + 14, topY - th - 4, 4, 5);
        // Tiny warm glowing citadel window!
        ctx.fillStyle = 'rgba(255, 212, 112, 0.55)';
        ctx.fillRect(tx + 6, topY - th + 6, 3, 5);
        ctx.fillStyle = color;
      }
    }
  }

  private drawViaductLayer(
    ctx: CanvasRenderingContext2D,
    color: string,
    rimColor: string,
    scroll: number,
    gy: number
  ): void {
    const span = 128;
    const offset = Math.floor(scroll) % span;
    const topY = gy - 68;

    for (let x = -offset - span; x < this.width + span; x += span) {
      ctx.fillStyle = color;
      // Top stone aqueduct roadway
      ctx.fillRect(x, topY, span + 1, 10);
      // Warm rim light on top lip!
      ctx.fillStyle = rimColor;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(x, topY, span + 1, 2);
      ctx.globalAlpha = 1;
      ctx.fillStyle = color;

      // Arched masonry pillars
      for (let ax = 0; ax < span; ax += 42) {
        ctx.fillRect(x + ax, topY + 8, 12, gy - (topY + 8));
        // Stepped arch curve shoulders
        ctx.fillRect(x + ax + 12, topY + 10, 6, 6);
        ctx.fillRect(x + ax + 12, topY + 10, 3, 12);
        ctx.fillRect(x + ax + 36, topY + 10, 6, 6);
        ctx.fillRect(x + ax + 39, topY + 10, 3, 12);
      }
    }
  }

  private drawNearRuinsAndTorches(
    ctx: CanvasRenderingContext2D,
    palette: Palette,
    scroll: number,
    gy: number
  ): void {
    const span = 176;
    const offset = Math.floor(scroll) % span;

    for (let x = -offset - span; x < this.width + span; x += span) {
      // Weathered stone column with crumbling top
      const px = x + 30;
      const colH = 54;
      ctx.fillStyle = palette.mesaNear;
      ctx.fillRect(px, gy - colH, 12, colH);
      ctx.fillRect(px - 2, gy - colH - 3, 16, 4);
      ctx.fillStyle = palette.rimColor;
      ctx.globalAlpha = 0.22;
      ctx.fillRect(px + 10, gy - colH, 2, colH);
      ctx.globalAlpha = 1;

      // Flickering mounted iron brazier casting warm Dead Cells light pool!
      const bx = px + 6;
      const by = gy - 28;
      const flicker = Math.sin(this.time * 13 + x * 0.1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawAdditiveGlow(
        ctx,
        bx,
        by - 2,
        42 + flicker * 4,
        palette.torchRgb[0],
        palette.torchRgb[1],
        palette.torchRgb[2],
        0.26 + flicker * 0.04
      );
      if (this.isPcHigh()) {
        // Warm bounced light pool on the ground directly beneath the brazier
        drawAdditiveGlow(
          ctx,
          bx,
          gy - 1,
          34 + flicker * 3,
          palette.torchRgb[0],
          palette.torchRgb[1],
          palette.torchRgb[2],
          0.18 + flicker * 0.03
        );
      }
      ctx.restore();
      ctx.fillStyle = '#140c14';
      ctx.fillRect(bx - 3, by, 6, 4);
      ctx.fillStyle = `rgb(${palette.torchRgb[0]},${palette.torchRgb[1]},${palette.torchRgb[2]})`;
      ctx.fillRect(bx - 2, by - 4 - (flicker > 0 ? 1 : 0), 4, 5);
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(bx - 1, by - 2, 2, 3);

      // Tall spear pole with fluttering wind-whipped tattered banner!
      const poleX = x + 118;
      const poleTop = gy - 50;
      ctx.fillStyle = '#24161a';
      ctx.fillRect(poleX, poleTop, 2, 50);
      ctx.fillStyle = palette.bannerTrim;
      ctx.fillRect(poleX - 1, poleTop - 2, 4, 2);

      // Animated waving pennant segments
      for (let s = 0; s < 5; s++) {
        const wave = Math.sin(this.time * 9 + s * 0.8 + x * 0.05) * (s * 0.8);
        const bh = Math.max(2, 9 - s);
        ctx.fillStyle = palette.bannerColor;
        ctx.fillRect(poleX - (s + 1) * 4, poleTop + 2 + Math.round(wave), 5, bh);
        if (s < 3) {
          ctx.fillStyle = palette.bannerTrim;
          ctx.fillRect(poleX - (s + 1) * 4, poleTop + 2 + Math.round(wave), 5, 1);
        }
      }
    }
  }

  private drawGround(
    ctx: CanvasRenderingContext2D,
    palette: Palette,
    w: number,
    h: number,
    gy: number
  ): void {
    const roofY = this.tunnelRoofY;
    const floorY = this.tunnelFloorY;
    const tunnelH = floorY - roofY;
    const sortedGaps = [...this.gaps].sort((a, b) => a.x - b.x);

    // A. Subterranean Cavern Backdrop (ominous crimson warning tint at NIGHT!)
    ctx.fillStyle = palette.isNight ? '#240b13' : '#120c18';
    ctx.fillRect(0, roofY, w, tunnelH);
    // Subtle carved cavern stone rib pillars & ambient buried crystals
    const cavScroll = Math.floor(this.worldX * 0.48) % 64;
    for (let cx = -cavScroll - 64; cx < w + 64; cx += 64) {
      ctx.fillStyle = palette.isNight ? '#30101b' : '#1c1424';
      ctx.fillRect(cx + 8, roofY, 10, tunnelH);
      ctx.fillStyle = palette.isNight ? '#401422' : '#241a2e';
      ctx.fillRect(cx + 9, roofY, 2, tunnelH);
      // Small arched ceiling rib
      ctx.fillStyle = palette.isNight ? '#2b0d17' : '#191121';
      ctx.fillRect(cx + 18, roofY, 12, 4);
      ctx.fillRect(cx - 4, roofY, 12, 4);
      // Glowing mineral flecks (red warning pulse at night!)
      const glint = Math.sin(this.time * (palette.isNight ? 6 : 3) + cx * 0.1) > 0.25;
      ctx.fillStyle = palette.isNight
        ? glint
          ? 'rgba(255, 76, 82, 0.55)'
          : 'rgba(255, 76, 82, 0.2)'
        : glint
          ? 'rgba(93, 230, 255, 0.35)'
          : 'rgba(93, 230, 255, 0.14)';
      ctx.fillRect(cx + 38, roofY + 18, 2, 2);
      ctx.fillRect(cx + 41, roofY + 20, 1, 2);
      if (this.isPcHigh() && glint) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        if (palette.isNight) {
          drawAdditiveGlow(ctx, cx + 40, roofY + 19, 14, 255, 76, 82, 0.24);
        } else {
          drawAdditiveGlow(ctx, cx + 40, roofY + 19, 14, 93, 230, 255, 0.2);
        }
        ctx.restore();
      }
    }

    // Active layer highlight line inside tunnel when underground
    if (this.underground) {
      ctx.fillStyle = palette.isNight
        ? 'rgba(255, 68, 72, 0.13)'
        : 'rgba(93, 230, 255, 0.11)';
      ctx.fillRect(0, roofY, w, tunnelH);
    }
    if (palette.isNight) {
      const pulse = 0.22 + 0.12 * Math.sin(this.time * 5);
      ctx.fillStyle = `rgba(255, 64, 68, ${pulse.toFixed(2)})`;
      ctx.fillRect(0, roofY, w, 2);
    }

    // Subtle cavern ceiling stalactites
    const stalScroll = Math.floor(this.worldX * 0.85) % 40;
    ctx.fillStyle = '#291a24';
    for (let sx = -stalScroll - 40; sx < w + 40; sx += 40) {
      ctx.fillRect(sx + 6, roofY, 6, 4);
      ctx.fillRect(sx + 8, roofY + 4, 2, 3);
      ctx.fillRect(sx + 24, roofY, 4, 3);
    }

    // B. Surface Sandstone Crust Segments (gy .. roofY)
    let cursor = 0;
    const drawCrustSegment = (x0: number, x1: number) => {
      if (x1 <= x0) return;
      const sx = Math.floor(x0);
      const sw = Math.ceil(x1 - sx);
      ctx.fillStyle = '#120a10';
      ctx.fillRect(sx, gy - 1, sw, 1);
      ctx.fillStyle = palette.groundHighlight;
      ctx.fillRect(sx, gy, sw, 2);
      ctx.fillStyle = palette.groundTop;
      ctx.fillRect(sx, gy + 2, sw, 5);
      ctx.fillStyle = palette.groundMid;
      ctx.fillRect(sx, gy + 7, sw, Math.max(2, roofY - (gy + 7) - 1));
      // Underside rocky lip facing into the cavern
      ctx.fillStyle = '#140c14';
      ctx.fillRect(sx, roofY - 1, sw, 2);
    };

    for (const g of sortedGaps) {
      drawCrustSegment(cursor, g.x);
      // Skylight shaft pouring through surface chasm down into the underground cavern!
      ctx.fillStyle = palette.fog;
      ctx.fillRect(Math.floor(g.x), gy, Math.ceil(g.w), floorY - gy);
      ctx.fillStyle = 'rgba(255, 240, 196, 0.08)';
      ctx.fillRect(Math.floor(g.x) + 4, gy, Math.max(4, Math.ceil(g.w) - 8), floorY - gy);
      // Broken ledge chains hanging from gap sides
      ctx.fillStyle = '#140c14';
      ctx.fillRect(Math.floor(g.x) - 1, gy, 2, roofY - gy + 2);
      ctx.fillRect(Math.ceil(g.x + g.w) - 1, gy, 2, roofY - gy + 2);
      ctx.fillStyle = '#473d4a';
      for (let cy = gy + 3; cy < roofY + 14; cy += 4) {
        ctx.fillRect(Math.floor(g.x) + 3, cy, 2, 2);
        ctx.fillRect(Math.ceil(g.x + g.w) - 5, cy + 2, 2, 2);
      }
      cursor = g.x + g.w;
    }
    drawCrustSegment(cursor, w);

    // C. Underground Bedrock Floor (floorY .. h)
    ctx.fillStyle = '#0e0812';
    ctx.fillRect(0, floorY - 1, w, 1);
    ctx.fillStyle = this.underground ? '#526575' : '#4a3235';
    ctx.fillRect(0, floorY, w, 2);
    ctx.fillStyle = palette.groundDeep;
    ctx.fillRect(0, floorY + 2, w, 10);
    ctx.fillStyle = palette.groundCliff;
    ctx.fillRect(0, floorY + 12, w, Math.max(0, h - (floorY + 12)));

    // Scrolling ashlar masonry joints along bedrock floor
    const brickScroll = Math.floor(this.worldX) % 28;
    ctx.fillStyle = '#140c14';
    for (let bx = -brickScroll - 28; bx < w + 28; bx += 28) {
      ctx.fillRect(bx, floorY + 2, 1, 14);
      ctx.fillRect(bx + 14, floorY + 14, 1, Math.max(0, h - (floorY + 14)));
    }
    ctx.fillRect(0, floorY + 14, w, 1);

    // D. Surface flagstones, moss overhangs & windswept desert tufts
    for (const prop of this.groundProps) {
      const inGap = this.gaps.some((g) => prop.x > g.x - 4 && prop.x < g.x + g.w + 4);
      if (inGap) continue;
      const px = Math.round(prop.x);
      if (prop.kind === 'slab') {
        ctx.fillStyle = palette.groundHighlight;
        ctx.fillRect(px, gy, prop.w + 4, 2);
        ctx.fillStyle = '#140c14';
        ctx.fillRect(px + prop.w + 4, gy, 1, 6);
      } else if (prop.kind === 'tuft') {
        ctx.fillStyle = palette.moss;
        ctx.fillRect(px, gy - 3, 2, 3);
        ctx.fillRect(px + 2, gy - 4, 1, 4);
        ctx.fillRect(px + 3, gy - 2, 2, 2);
      } else if (prop.kind === 'moss') {
        ctx.fillStyle = palette.moss;
        ctx.fillRect(px, gy, prop.w, 3);
        ctx.fillRect(px + 1, gy + 3, 2, 3);
      } else if (prop.kind === 'crack') {
        ctx.fillStyle = '#140c14';
        ctx.fillRect(px, gy + 4, prop.w, 1);
        ctx.fillRect(px + 2, gy + 5, 2, 3);
      } else {
        ctx.fillStyle = palette.groundHighlight;
        ctx.fillRect(px, gy - 2, 4, 2);
        ctx.fillStyle = palette.groundMid;
        ctx.fillRect(px + 4, gy - 1, 2, 2);
      }
    }
  }

  private emitHud(): void {
    const { zoneName, palette } = this.getBlendedPalette();
    const highScore =
      this.save.mode === 'sudden' ? this.save.highScoreSudden : this.save.highScore;

    this.onHudUpdate({
      state: this.state,
      mode: this.save.mode,
      score: Math.floor(this.score),
      highScore,
      distance: Math.floor(this.distance),
      relics: this.relicsRun,
      totalRelics: this.save.totalRelics,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      combo: this.combo,
      bestCombo: this.bestComboRun,
      dashCharge: Math.floor(this.dashCharge),
      isDashing: this.dashTimer > 0,
      hasShield: this.hasShield,
      magnetTimer: this.magnetTimer,
      zoneName,
      speedKmh: Math.round(this.speed * 0.22),
      isNewRecord: this.isNewRecord,
      selectedSkin: this.save.selectedSkin,
      deathReason: this.deathReason,
      currentFps: this.currentFps,
      detectedHz: this.detectedHz,
      underground: this.underground,
      air: Math.round(this.air),
      isNight: palette.isNight,
      landmarkBanner: this.landmarkBanner,
      powerUpSlots: [this.powerUpSlots[0], this.powerUpSlots[1]],
      sandShieldActive: this.sandShieldActive,
    });
  }
}
