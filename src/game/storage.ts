import {
  RUNNER_SKINS,
  type FpsCap,
  type GraphicsSettings,
  type ParticleLevel,
  type QualityPreset,
  type SaveData,
  type SkinId,
} from './types';

const STORAGE_KEY = 'canyon_dash_save_v1';

export const DEFAULT_GRAPHICS: GraphicsSettings = {
  quality: 'auto',
  fpsCap: 'auto',
  lighting: true,
  particles: 'full',
  screenShake: true,
  vignette: true,
  showFps: false,
};

const DEFAULT_SAVE: SaveData = {
  highScore: 0,
  highScoreSudden: 0,
  bestDistance: 0,
  totalRelics: 0,
  bestCombo: 1,
  unlockedSkins: ['scout'],
  selectedSkin: 'scout',
  mode: 'classic',
  muted: false,
  musicEnabled: true,
  showTouchControls: true,
  graphics: { ...DEFAULT_GRAPHICS },
};

function isValidSkinId(value: unknown): value is SkinId {
  return RUNNER_SKINS.some((skin) => skin.id === value);
}

function parseQuality(value: unknown): QualityPreset {
  if (value === 'low' || value === 'medium' || value === 'high' || value === 'auto') {
    return value;
  }
  return 'auto';
}

function parseFpsCap(value: unknown): FpsCap {
  if (value === 30 || value === 60 || value === 90 || value === 'auto') {
    return value;
  }
  return 'auto';
}

function parseParticleLevel(value: unknown): ParticleLevel {
  if (value === 'full' || value === 'reduced' || value === 'off') {
    return value;
  }
  return 'full';
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_SAVE, graphics: { ...DEFAULT_GRAPHICS } };
    }
    const parsed = JSON.parse(raw) as Partial<SaveData>;

    const unlocked: SkinId[] = Array.isArray(parsed.unlockedSkins)
      ? parsed.unlockedSkins.filter(isValidSkinId)
      : ['scout'];
    if (!unlocked.includes('scout')) {
      unlocked.unshift('scout');
    }

    const selected: SkinId =
      isValidSkinId(parsed.selectedSkin) && unlocked.includes(parsed.selectedSkin)
        ? parsed.selectedSkin
        : 'scout';

    const g = (parsed.graphics ?? {}) as Partial<GraphicsSettings>;

    return {
      highScore: Number.isFinite(parsed.highScore) ? Math.max(0, Math.floor(parsed.highScore!)) : 0,
      highScoreSudden: Number.isFinite(parsed.highScoreSudden)
        ? Math.max(0, Math.floor(parsed.highScoreSudden!))
        : 0,
      bestDistance: Number.isFinite(parsed.bestDistance)
        ? Math.max(0, Math.floor(parsed.bestDistance!))
        : 0,
      totalRelics: Number.isFinite(parsed.totalRelics)
        ? Math.max(0, Math.floor(parsed.totalRelics!))
        : 0,
      bestCombo: Number.isFinite(parsed.bestCombo)
        ? Math.max(1, Math.floor(parsed.bestCombo!))
        : 1,
      unlockedSkins: unlocked,
      selectedSkin: selected,
      mode: parsed.mode === 'sudden' ? 'sudden' : 'classic',
      muted: Boolean(parsed.muted),
      musicEnabled: parsed.musicEnabled !== undefined ? Boolean(parsed.musicEnabled) : true,
      showTouchControls:
        parsed.showTouchControls !== undefined ? Boolean(parsed.showTouchControls) : true,
      graphics: {
        quality: parseQuality(g.quality),
        fpsCap: parseFpsCap(g.fpsCap),
        lighting: g.lighting !== undefined ? Boolean(g.lighting) : true,
        particles: parseParticleLevel(g.particles),
        screenShake: g.screenShake !== undefined ? Boolean(g.screenShake) : true,
        vignette: g.vignette !== undefined ? Boolean(g.vignette) : true,
        showFps: g.showFps !== undefined ? Boolean(g.showFps) : false,
      },
    };
  } catch {
    return { ...DEFAULT_SAVE, graphics: { ...DEFAULT_GRAPHICS } };
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}
