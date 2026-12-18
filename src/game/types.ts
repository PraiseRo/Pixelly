export type GameMode = 'classic' | 'sudden';

export type GameState = 'TITLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type SkinId = 'scout' | 'nomad' | 'jade' | 'ember';

export interface RunnerSkin {
  id: SkinId;
  name: string;
  cost: number;
  cloakDark: string;
  cloakMain: string;
  cloakLight: string;
  cloakTrim: string;
  scarfMain: string;
  scarfDark: string;
  eyeGlow: string;
  skin: string;
  pants: string;
  boots: string;
}

export const RUNNER_SKINS: RunnerSkin[] = [
  {
    id: 'scout',
    name: 'Scout',
    cost: 0,
    cloakDark: '#0b4f54',
    cloakMain: '#128587',
    cloakLight: '#49d6cd',
    cloakTrim: '#f7c85c',
    scarfMain: '#f04438',
    scarfDark: '#9e1f1c',
    eyeGlow: '#fff3a8',
    skin: '#d99b6c',
    pants: '#2c2730',
    boots: '#1b161f',
  },
  {
    id: 'nomad',
    name: 'Nomad',
    cost: 60,
    cloakDark: '#692a17',
    cloakMain: '#bf5a28',
    cloakLight: '#f59f4c',
    cloakTrim: '#ffe599',
    scarfMain: '#38bdf8',
    scarfDark: '#0c5c8a',
    eyeGlow: '#e0f7ff',
    skin: '#cf8e61',
    pants: '#2a242c',
    boots: '#18131a',
  },
  {
    id: 'jade',
    name: 'Jade',
    cost: 150,
    cloakDark: '#1b472d',
    cloakMain: '#2f7d49',
    cloakLight: '#6ad984',
    cloakTrim: '#fae38c',
    scarfMain: '#f7a528',
    scarfDark: '#ad5e10',
    eyeGlow: '#d8ffd4',
    skin: '#dfb086',
    pants: '#232633',
    boots: '#14161f',
  },
  {
    id: 'ember',
    name: 'Ember',
    cost: 280,
    cloakDark: '#4f121e',
    cloakMain: '#a62238',
    cloakLight: '#f2555f',
    cloakTrim: '#ffda6b',
    scarfMain: '#fff4cf',
    scarfDark: '#c9a667',
    eyeGlow: '#ffbb33',
    skin: '#c48358',
    pants: '#211926',
    boots: '#140f17',
  },
];

export type ObstacleKind =
  | 'cactus_small'
  | 'cactus_tall'
  | 'crate'
  | 'boulder'
  | 'totem'
  | 'hawk_low'
  | 'hawk_high'
  | 'rock_ug'
  | 'scorpion';

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx?: number;
  vy?: number;
  baseY?: number;
  phase: number;
  smashed?: boolean;
  passed?: boolean;
  layer?: 'surface' | 'underground';
}

export interface Gap {
  id: number;
  x: number;
  w: number;
}

export type PlatformStyle = 'roof' | 'ledge' | 'mesa';

export interface Platform {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  style?: PlatformStyle;
}

export type PowerUpId = 'sand_shield' | 'dust_devil';

export type CollectibleKind =
  | 'relic'
  | 'shield'
  | 'magnet'
  | 'heart'
  | 'air'
  | 'sand_shield'
  | 'dust_devil';

export interface Collectible {
  id: number;
  kind: CollectibleKind;
  x: number;
  y: number;
  baseY: number;
  phase: number;
  collected?: boolean;
  layer?: 'surface' | 'underground';
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  glow?: boolean;
  rot?: number;
  vrot?: number;
}

export interface Shockwave {
  x: number;
  y: number;
  rx: number;
  ry: number;
  maxRx: number;
  maxRy: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  alpha: number;
}

export interface Afterimage {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  sliding: boolean;
  color: string;
  scaleX: number;
  scaleY: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export type QualityPreset = 'auto' | 'low' | 'medium' | 'high';
export type FpsCap = 30 | 60 | 90 | 'auto';
export type ParticleLevel = 'full' | 'reduced' | 'off';

export interface GraphicsSettings {
  quality: QualityPreset;
  fpsCap: FpsCap;
  lighting: boolean;
  particles: ParticleLevel;
  screenShake: boolean;
  vignette: boolean;
  showFps: boolean;
}

export interface SaveData {
  highScore: number;
  highScoreSudden: number;
  bestDistance: number;
  totalRelics: number;
  bestCombo: number;
  unlockedSkins: SkinId[];
  selectedSkin: SkinId;
  mode: GameMode;
  muted: boolean;
  musicEnabled: boolean;
  showTouchControls: boolean;
  graphics: GraphicsSettings;
}

export interface HudSnapshot {
  state: GameState;
  mode: GameMode;
  score: number;
  highScore: number;
  distance: number;
  relics: number;
  totalRelics: number;
  hearts: number;
  maxHearts: number;
  combo: number;
  bestCombo: number;
  dashCharge: number; // 0..100
  isDashing: boolean;
  hasShield: boolean;
  magnetTimer: number; // seconds left
  zoneName: string;
  speedKmh: number;
  isNewRecord: boolean;
  selectedSkin: SkinId;
  deathReason: string;
  currentFps: number;
  detectedHz: number;
  underground: boolean;
  air: number; // 0..100
  isNight: boolean;
  landmarkBanner: string; // non-empty briefly on section entry
  powerUpSlots: (PowerUpId | null)[];
  sandShieldActive: boolean;
}
