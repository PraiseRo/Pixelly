/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Home,
  Lock,
  Music,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { CanyonRunnerEngine } from './game/engine';
import {
  RUNNER_SKINS,
  type GameMode,
  type GraphicsSettings,
  type HudSnapshot,
  type SaveData,
  type SkinId,
} from './game/types';
import {
  PixelBoltIcon,
  PixelCoinIcon,
  PixelDustDevilIcon,
  PixelHeartIcon,
  PixelMagnetIcon,
  PixelRunnerBadge,
  PixelSandShieldIcon,
  PixelShieldIcon,
} from './components/PixelIcons';
import { PWAInstallButton } from './components/PWAInstallButton';
import { Runner25DOverlay } from './components/Runner25DOverlay';
import { SettingsModal } from './components/SettingsModal';
import { useOnlineStatus } from './hooks/usePWAInstall';

const INITIAL_HUD: HudSnapshot = {
  state: 'TITLE',
  mode: 'classic',
  score: 0,
  highScore: 0,
  distance: 0,
  relics: 0,
  totalRelics: 0,
  hearts: 3,
  maxHearts: 3,
  combo: 1,
  bestCombo: 1,
  dashCharge: 45,
  isDashing: false,
  hasShield: false,
  magnetTimer: 0,
  zoneName: 'Dunes',
  speedKmh: 36,
  isNewRecord: false,
  selectedSkin: 'scout',
  deathReason: '',
  currentFps: 60,
  detectedHz: 60,
  underground: false,
  air: 100,
  isNight: false,
  landmarkBanner: '',
  powerUpSlots: [null, null],
  sandShieldActive: false,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<CanyonRunnerEngine | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const touchSwipedRef = useRef<boolean>(false);
  const holdDashTimerRef = useRef<number | null>(null);
  const holdDashingRef = useRef<boolean>(false);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [save, setSave] = useState<SaveData | null>(null);
  const [skinNotice, setSkinNotice] = useState<string>('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [show25D, setShow25D] = useState(false);
  const show25DRef = useRef(false);
  const isOnline = useOnlineStatus();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new CanyonRunnerEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    setSave(engine.getSave());
    engine.start();

    const handleResize = () => engine.resize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat && (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW')) {
        return;
      }

      if (e.code === 'KeyM') {
        engine.toggleMute();
        setSave(engine.getSave());
        return;
      }

      if (show25DRef.current) return;

      if (e.code === 'Escape' || e.code === 'KeyP') {
        engine.togglePause();
        return;
      }

      if (hudStateRef.current === 'TITLE' || hudStateRef.current === 'GAME_OVER') {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyR') {
          e.preventDefault();
          engine.startGame();
        }
        return;
      }

      if (hudStateRef.current !== 'PLAYING') return;

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        engine.pressJump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        engine.setSlide(true);
      } else if (
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowRight' ||
        e.code === 'KeyE'
      ) {
        e.preventDefault();
        engine.triggerDash();
      } else if (e.code === 'Digit1') {
        e.preventDefault();
        engine.activatePowerUpSlot(0);
      } else if (e.code === 'Digit2') {
        e.preventDefault();
        engine.activatePowerUpSlot(1);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        engine.releaseJump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        engine.setSlide(false);
      }
    };

    const handleVisibility = () => {
      if (document.hidden && hudStateRef.current === 'PLAYING') {
        engine.togglePause();
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      document.removeEventListener('visibilitychange', handleVisibility);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Keep latest state in a ref for keyboard handler closure
  const hudStateRef = useRef(hud.state);
  useEffect(() => {
    hudStateRef.current = hud.state;
  }, [hud.state]);

  useEffect(() => {
    show25DRef.current = show25D;
  }, [show25D]);

  // Clear short skin unlock notice
  useEffect(() => {
    if (!skinNotice) return;
    const t = window.setTimeout(() => setSkinNotice(''), 1800);
    return () => window.clearTimeout(t);
  }, [skinNotice]);

  const clearHoldDashTimer = () => {
    if (holdDashTimerRef.current !== null) {
      window.clearTimeout(holdDashTimerRef.current);
      holdDashTimerRef.current = null;
    }
  };

  // One-hand tap controls:
  // - Tap anywhere to jump, double-tap to double jump (instant on surface!)
  // - Swipe down (forgiving 16px) to slide / dive underground
  // - Swipe up (forgiving 16px) while underground to burst out with boost
  // - Hold anywhere to dash; release to stop dashing
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (hud.state !== 'PLAYING' || !engineRef.current) return;
    touchStartYRef.current = e.clientY;
    touchSwipedRef.current = false;
    holdDashingRef.current = false;
    clearHoldDashTimer();

    // Instant zero-delay jump on surface; wait for tap/swipe-up underground so swipe-down doesn't erupt!
    if (!engineRef.current.isUnderground()) {
      engineRef.current.pressJump();
    }

    holdDashTimerRef.current = window.setTimeout(() => {
      holdDashTimerRef.current = null;
      if (!touchSwipedRef.current && hudStateRef.current === 'PLAYING' && engineRef.current) {
        holdDashingRef.current = true;
        engineRef.current.startHoldDash();
      }
    }, 175);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (
      hud.state !== 'PLAYING' ||
      !engineRef.current ||
      touchStartYRef.current === null ||
      touchSwipedRef.current
    ) {
      return;
    }
    const dy = e.clientY - touchStartYRef.current;
    if (dy > 16) {
      touchSwipedRef.current = true;
      clearHoldDashTimer();
      engineRef.current.stopHoldDash();
      engineRef.current.releaseJump();
      engineRef.current.setSlide(true);
    } else if (dy < -16) {
      touchSwipedRef.current = true;
      clearHoldDashTimer();
      engineRef.current.stopHoldDash();
      engineRef.current.pressJump();
    }
  };

  const handleCanvasPointerUp = () => {
    clearHoldDashTimer();
    if (!engineRef.current) return;
    const wasTap = touchStartYRef.current !== null && !touchSwipedRef.current && !holdDashingRef.current;
    touchStartYRef.current = null;

    if (holdDashingRef.current) {
      holdDashingRef.current = false;
      engineRef.current.stopHoldDash();
      engineRef.current.releaseJump();
    } else if (wasTap && hud.state === 'PLAYING' && engineRef.current.isUnderground()) {
      // Quick tap while underground bursts out cleanly
      engineRef.current.pressJump();
    } else {
      engineRef.current.releaseJump();
    }

    touchSwipedRef.current = false;
    engineRef.current.setSlide(false);
  };

  const handleModeChange = (mode: GameMode) => {
    engineRef.current?.setMode(mode);
    setSave(engineRef.current?.getSave() ?? null);
  };

  const handleSkinPick = (skinId: SkinId) => {
    if (!engineRef.current) return;
    const res = engineRef.current.selectOrUnlockSkin(skinId);
    setSave(engineRef.current.getSave());
    if (!res.ok && res.reason) {
      setSkinNotice(res.reason);
    }
  };

  const handleToggleMute = () => {
    engineRef.current?.toggleMute();
    setSave(engineRef.current?.getSave() ?? null);
  };

  const handleToggleMusic = () => {
    engineRef.current?.toggleMusic();
    setSave(engineRef.current?.getSave() ?? null);
  };

  const handleToggleTouch = () => {
    engineRef.current?.toggleTouchControls();
    setSave(engineRef.current?.getSave() ?? null);
  };

  const handleUpdateGraphics = (partial: Partial<GraphicsSettings>) => {
    engineRef.current?.updateGraphics(partial);
    setSave(engineRef.current?.getSave() ?? null);
  };

  const dashReady = hud.dashCharge >= 100;
  const stageIndex =
    hud.zoneName === 'Mesa'
      ? 2
      : hud.zoneName === 'Canyon Wall'
        ? 3
        : hud.zoneName === 'Cliff Top'
          ? 4
          : 1;
  const levelLabel = `1-${stageIndex}`;
  const healthPct = hud.maxHearts > 0 ? Math.min(100, Math.round((hud.hearts / hud.maxHearts) * 100)) : 0;
  const muted = save?.muted ?? false;
  const musicEnabled = save?.musicEnabled ?? true;
  const showTouchControls = save?.showTouchControls ?? true;
  const graphics: GraphicsSettings = save?.graphics ?? {
    quality: 'auto',
    fpsCap: 'auto',
    lighting: true,
    particles: 'full',
    screenShake: true,
    vignette: true,
    showFps: false,
  };
  const unlockedSkins = save?.unlockedSkins ?? ['scout'];

  return (
    <div className="fixed inset-0 h-[100dvh] w-full max-w-full overflow-hidden bg-[#1b263b] select-none touch-none">
      {/* Edge-to-Edge Retro Pixel Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        className="pixel-canvas block h-full w-full cursor-pointer"
        aria-label="Canyon Dash game arena"
      />

      {/* Active Play Top HUD (prominent hearts & health bar, compact secondary stats, 1-1 label) */}
      {hud.state !== 'TITLE' && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 px-2.5 sm:px-5 pt-[max(8px,env(safe-area-inset-top))] max-w-full overflow-hidden">
          {/* Left: Prominent Hearts + Health Bar + compact stats line */}
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-1" aria-label={`Hearts: ${hud.hearts} of ${hud.maxHearts}`}>
              {Array.from({ length: hud.maxHearts }).map((_, idx) => (
                <PixelHeartIcon key={idx} filled={idx < hud.hearts} className="w-5 h-5 sm:w-6 sm:h-6" />
              ))}
              {hud.hasShield && (
                <span className="ml-0.5 flex items-center text-[10px] font-bold text-[#ffe066] pixel-shadow-text">
                  <PixelShieldIcon className="w-4 h-4" />
                </span>
              )}
              {hud.sandShieldActive && (
                <span
                  className={`ml-0.5 flex items-center pixel-shadow-text ${
                    hud.underground ? 'opacity-100' : 'opacity-65'
                  }`}
                  title="Sand Shield armed for underground"
                >
                  <PixelSandShieldIcon className="w-4 h-4" />
                </span>
              )}
              {hud.magnetTimer > 0 && (
                <span className="ml-0.5 flex items-center gap-0.5 text-[10px] font-bold text-[#ff8787] tabular-nums pixel-shadow-text">
                  <PixelMagnetIcon className="w-4 h-4" />
                  {Math.ceil(hud.magnetTimer)}s
                </span>
              )}
            </div>

            {/* Prominent Health Bar */}
            <div className="h-2.5 w-28 sm:h-3 sm:w-40 bg-[#241412] p-[2px] shadow-[0_2px_0_rgba(0,0,0,0.5)]">
              <div
                className="h-full transition-[width] duration-150"
                style={{
                  width: `${healthPct}%`,
                  backgroundColor:
                    healthPct <= 34 ? '#ff4d4f' : healthPct <= 67 ? '#ff875c' : '#e63946',
                }}
              />
            </div>

            {/* Compact secondary readout (level 1-1, score, distance, relics, combo) */}
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[9px] sm:text-[10px] font-bold text-[#ffe9c2] tabular-nums pixel-shadow-text whitespace-nowrap">
              <span className="text-[#fff6e5]">{levelLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{hud.score.toLocaleString()}</span>
              <span aria-hidden="true">·</span>
              <span>{hud.distance}m</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5">
                <PixelCoinIcon className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                {hud.relics}
              </span>
              {hud.combo > 1 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#ffe066]">x{hud.combo}</span>
                </>
              )}
            </div>

            {/* Underground Air Meter */}
            {(hud.underground || hud.air < 100) && (
              <div className="flex items-center gap-1 min-w-0" aria-label={`Air: ${hud.air}%`}>
                <div className="h-2 w-20 sm:h-2.5 sm:w-28 shrink-0 bg-[#0d1c29] p-[1.5px] shadow-[0_2px_0_rgba(0,0,0,0.5)]">
                  <div
                    className={`h-full transition-[width] duration-75 ${hud.air <= 25 ? 'animate-pulse' : ''}`}
                    style={{
                      width: `${Math.min(100, hud.air)}%`,
                      backgroundColor:
                        hud.air <= 25 ? '#ff5252' : hud.air <= 50 ? '#ffb020' : '#36c9f0',
                    }}
                  />
                </div>
                <span
                  className={`text-[8px] sm:text-[9px] font-bold whitespace-nowrap tabular-nums pixel-shadow-text ${
                    hud.air <= 25 ? 'text-[#ff7878]' : 'text-[#8ceeff]'
                  }`}
                >
                  AIR
                </span>
              </div>
            )}
          </div>

          {/* Right: Audio & Pause buttons (>= 44px hit targets, ignored by canvas gestures) */}
          <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={handleToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="pixel-btn flex h-11 w-11 items-center justify-center bg-[#3d2b24]/95 hover:bg-[#523a31] text-[#fff6e5] cursor-pointer"
            >
              {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => engineRef.current?.togglePause()}
              aria-label={hud.state === 'PAUSED' ? 'Resume game' : 'Pause game'}
              className="pixel-btn flex h-11 w-11 items-center justify-center bg-[#3d2b24]/95 hover:bg-[#523a31] text-[#fff6e5] cursor-pointer"
            >
              {hud.state === 'PAUSED' ? (
                <Play className="w-5 h-5 fill-current" />
              ) : (
                <Pause className="w-5 h-5 fill-current" />
              )}
            </button>
          </div>
        </header>
      )}

      {/* Brief Landmark Entry Banner (non-blocking, fades cleanly on section entry) */}
      {hud.state === 'PLAYING' && hud.landmarkBanner && (
        <div
          key={hud.landmarkBanner}
          className="pointer-events-none fixed inset-x-0 top-16 sm:top-20 z-20 flex flex-col items-center px-3 text-center animate-landmark-banner"
          aria-live="polite"
        >
          <div
            className="text-sm sm:text-lg font-bold tracking-widest uppercase text-[#fff6e5] pixel-title-shadow"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {hud.landmarkBanner}
          </div>
          {hud.isNight && (
            <div className="mt-1 text-[10px] sm:text-xs font-bold text-[#ff8787] pixel-shadow-text">
              Night · Underground dangerous
            </div>
          )}
        </div>
      )}

      {/* Bottom-Corner Power-Up Slots (instant tap activation, thumb-reachable!) */}
      {hud.state === 'PLAYING' && (
        <div
          className={`pointer-events-none fixed inset-x-0 z-20 flex items-center justify-between px-3 sm:px-8 ${
            showTouchControls
              ? 'bottom-[calc(max(12px,env(safe-area-inset-bottom))+70px)] sm:bottom-[calc(24px+78px)]'
              : 'bottom-[max(12px,env(safe-area-inset-bottom))] sm:bottom-6'
          }`}
        >
          {([0, 1] as const).map((slotIdx) => {
            const item = hud.powerUpSlots[slotIdx];
            const isSand = item === 'sand_shield';
            const isDevil = item === 'dust_devil';
            const label = isSand ? 'SHIELD' : isDevil ? 'DEVIL' : `${slotIdx + 1}`;
            return (
              <button
                key={slotIdx}
                type="button"
                disabled={!item}
                onPointerDown={(e) => {
                  if (!item) return;
                  e.stopPropagation();
                  e.preventDefault();
                  engineRef.current?.activatePowerUpSlot(slotIdx);
                }}
                aria-label={
                  isSand
                    ? `Use Sand Shield in slot ${slotIdx + 1} (blocks one hit underground)`
                    : isDevil
                      ? `Use Dust Devil in slot ${slotIdx + 1} (clears cacti and rocks, drains air)`
                      : `Empty power-up slot ${slotIdx + 1}`
                }
                className={`pointer-events-auto pixel-btn flex h-12 w-12 sm:h-14 sm:w-14 flex-col items-center justify-center gap-0.5 transition-transform ${
                  item
                    ? isSand
                      ? 'bg-[#8f5728]/95 hover:bg-[#a66630] active:scale-95 text-[#ffe6a3] cursor-pointer ring-2 ring-[#5de6ff]/70'
                      : 'bg-[#b37126]/95 hover:bg-[#cc822e] active:scale-95 text-[#fff3cc] cursor-pointer ring-2 ring-[#ffe066]/75'
                    : 'bg-[#1f1312]/65 text-[#8a7568] opacity-65 cursor-default'
                }`}
              >
                {isSand ? (
                  <PixelSandShieldIcon className="w-6 h-6 sm:w-7 sm:h-7" />
                ) : isDevil ? (
                  <PixelDustDevilIcon className="w-6 h-6 sm:w-7 sm:h-7" />
                ) : (
                  <span className="h-5 w-5 sm:h-6 sm:w-6 border border-dashed border-[#6e5a4f]" />
                )}
                <span className="text-[8px] font-bold leading-none tracking-tight">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Optional Thumb-Zone Controls: matched SLIDE, DASH (bright + cooldown fill), JUMP */}
      {hud.state === 'PLAYING' && showTouchControls && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex max-w-full items-end justify-between gap-2 px-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-8 sm:pb-6">
          {/* Left Thumb: SLIDE (surface) / DUCK (underground) */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              engineRef.current?.setSlide(true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              engineRef.current?.setSlide(false);
            }}
            onPointerLeave={() => engineRef.current?.setSlide(false)}
            onPointerCancel={() => engineRef.current?.setSlide(false)}
            aria-label={hud.underground ? 'Duck underground' : 'Slide or burrow underground'}
            className={`pointer-events-auto pixel-btn flex h-14 w-[76px] sm:h-16 sm:w-24 flex-col items-center justify-center gap-0.5 text-[#fff6e5] cursor-pointer ${
              hud.underground
                ? 'bg-[#36294a]/95 active:bg-[#493763]'
                : 'bg-[#7d4a2d]/95 active:bg-[#965937]'
            }`}
          >
            <ChevronDown className="w-5 h-5 sm:w-6 sm:h-6 stroke-[3]" />
            <span className="text-[10px] sm:text-xs font-bold leading-none">
              {hud.underground ? 'DUCK' : 'SLIDE'}
            </span>
          </button>

          {/* Right Thumb: DASH (same size & style as JUMP, bright active state + recharge fill!) + JUMP */}
          <div className="pointer-events-auto flex items-end gap-2 sm:gap-3">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.triggerDash();
              }}
              disabled={!dashReady}
              aria-label={dashReady ? 'Sand dash ready' : `Sand dash recharging ${hud.dashCharge}%`}
              className={`pixel-btn relative overflow-hidden flex h-14 w-[76px] sm:h-16 sm:w-24 flex-col items-center justify-center gap-0.5 text-[10px] sm:text-xs font-bold leading-none ${
                dashReady
                  ? 'bg-[#ffbe0b] hover:bg-[#ffd23f] active:bg-[#f5b000] text-[#241412] ring-2 ring-[#fff6cc]/80 cursor-pointer'
                  : 'bg-[#2c1d18]/90 text-[#d4bfa9] cursor-not-allowed'
              }`}
            >
              {!dashReady && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 bg-[#f59f00]/45 transition-[width] duration-75"
                  style={{ width: `${Math.min(100, hud.dashCharge)}%` }}
                />
              )}
              <PixelBoltIcon className="relative z-10 w-5 h-5 sm:w-6 sm:h-6" />
              <span className="relative z-10">
                {dashReady ? 'DASH' : `${hud.dashCharge}%`}
              </span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.pressJump();
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                engineRef.current?.releaseJump();
              }}
              onPointerLeave={() => engineRef.current?.releaseJump()}
              onPointerCancel={() => engineRef.current?.releaseJump()}
              aria-label={hud.underground ? 'Erupt from sand with boost' : 'Jump or double jump'}
              className={`pixel-btn flex h-14 w-[76px] sm:h-16 sm:w-24 flex-col items-center justify-center gap-0.5 text-[#fff6e5] cursor-pointer ${
                hud.underground
                  ? 'bg-[#1a9cc4]/95 hover:bg-[#22b5e0]'
                  : 'bg-[#129891]/95 hover:bg-[#17ada5]'
              }`}
            >
              <ChevronUp className="w-5 h-5 sm:w-6 sm:h-6 stroke-[3]" />
              <span className="text-[10px] sm:text-xs font-bold leading-none">
                {hud.underground ? 'ERUPT!' : 'JUMP'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* TITLE OVERLAY (responsive & scrollable on tiny/landscape phones) */}
      {hud.state === 'TITLE' && (
        <div className="fixed inset-0 z-30 flex flex-col justify-between gap-3 overflow-y-auto overflow-x-hidden px-3 py-3 sm:p-6 pt-[max(12px,env(safe-area-inset-top))] pb-[max(12px,env(safe-area-inset-bottom))]">
          {/* Top quiet utility row */}
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-bold text-[#fff6e5] tabular-nums pixel-shadow-text whitespace-nowrap min-w-0">
              <span>Best {hud.highScore.toLocaleString()}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <PixelCoinIcon className="w-3.5 h-3.5" />
                {hud.totalRelics}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Open graphics and audio settings"
                className="pixel-btn flex h-11 w-11 items-center justify-center bg-[#3d2b24]/95 hover:bg-[#523a31] text-[#fff6e5] cursor-pointer"
              >
                <Settings className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="pixel-btn flex h-11 w-11 items-center justify-center bg-[#3d2b24]/95 hover:bg-[#523a31] text-[#fff6e5] cursor-pointer"
              >
                {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Center Hero Title + Primary Play Action */}
          <div className="mx-auto flex w-full max-w-md flex-col items-center text-center px-1">
            <div className="animate-pixel-float mb-1.5 sm:mb-2 flex items-center justify-center">
              <img
                src="/pwa-192x192.png"
                alt="Canyon Dash runner emblem"
                referrerPolicy="no-referrer"
                className="pixel-canvas h-12 w-12 sm:h-20 sm:w-20 shadow-[0_0_0_2px_#241412,0_5px_0_rgba(19,10,8,0.6)]"
              />
            </div>

            <h1
              className="text-xl sm:text-4xl font-bold leading-tight text-[#fff3bf] pixel-title-shadow"
              style={{ fontFamily: 'var(--font-pixel)', textWrap: 'balance' }}
            >
              CANYON
              <br />
              DASH
            </h1>

            <p className="mt-2 sm:mt-3 max-w-xs text-[11px] sm:text-sm font-bold text-[#fff6e5] pixel-shadow-text">
              Jump the surface or burrow below. Burst up for a boost.
            </p>

            {/* Primary CTA */}
            <button
              type="button"
              onClick={() => engineRef.current?.startGame()}
              className="pixel-btn mt-3.5 sm:mt-5 flex min-h-[48px] sm:min-h-[54px] w-full max-w-[220px] sm:max-w-[240px] items-center justify-center gap-2 bg-[#e6422e] hover:bg-[#f2523d] px-5 text-sm sm:text-base font-bold text-[#fff6e5] cursor-pointer"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
              PLAY
            </button>

            {/* Interactive Mode Toggle + 2.5D Mini-Game Entry */}
            <div className="mt-3 sm:mt-4 grid w-full max-w-[300px] sm:max-w-fit grid-cols-3 sm:flex items-center gap-1 bg-[#241412]/80 p-1 shadow-[0_3px_0_rgba(19,10,8,0.5)]">
              <button
                type="button"
                onClick={() => handleModeChange('classic')}
                className={`min-h-[40px] px-2 sm:px-3.5 text-[11px] sm:text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  hud.mode === 'classic'
                    ? 'bg-[#f4b961] text-[#241412]'
                    : 'text-[#ebd7be] hover:text-[#fff6e5]'
                }`}
              >
                <span className="sm:hidden">Classic</span>
                <span className="hidden sm:inline">Classic · 3 Hearts</span>
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('sudden')}
                className={`min-h-[40px] px-2 sm:px-3.5 text-[11px] sm:text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  hud.mode === 'sudden'
                    ? 'bg-[#e6422e] text-[#fff6e5]'
                    : 'text-[#ebd7be] hover:text-[#fff6e5]'
                }`}
              >
                Sudden
                <span className="hidden sm:inline"> Death</span>
              </button>
              <button
                type="button"
                onClick={() => setShow25D(true)}
                className="min-h-[40px] px-2 sm:px-3.5 text-[11px] sm:text-xs font-bold whitespace-nowrap cursor-pointer transition-colors bg-[#1a9cc4] hover:bg-[#22b5e0] text-[#fff6e5]"
              >
                2.5D
              </button>
            </div>
          </div>

          {/* Bottom Runner Wardrobe Strip */}
          <div className="mx-auto flex w-full max-w-md flex-col items-center gap-1.5 sm:gap-2 min-w-0">
            {skinNotice && (
              <div className="text-xs font-bold text-[#ffe066] pixel-shadow-text">
                {skinNotice}
              </div>
            )}
            <div className="grid w-full grid-cols-4 gap-1.5 sm:gap-2">
              {RUNNER_SKINS.map((skin) => {
                const isUnlocked = unlockedSkins.includes(skin.id);
                const isSelected = hud.selectedSkin === skin.id;
                const canAfford = hud.totalRelics >= skin.cost;
                return (
                  <button
                    key={skin.id}
                    type="button"
                    onClick={() => handleSkinPick(skin.id)}
                    className={`pixel-btn flex min-w-0 min-h-[60px] sm:min-h-[68px] flex-col items-center justify-center gap-0.5 p-1 sm:p-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-[#129891] text-[#fff6e5]'
                        : isUnlocked
                          ? 'bg-[#3d2b24]/92 hover:bg-[#523a31] text-[#fff6e5]'
                          : canAfford
                            ? 'bg-[#5c3c22]/92 hover:bg-[#704a2b] text-[#ffe066]'
                            : 'bg-[#2c1d18]/85 text-[#a68f80]'
                    }`}
                  >
                    <PixelRunnerBadge skin={skin} />
                    <span className="max-w-full truncate text-[9px] sm:text-[10px] font-bold leading-none">
                      {skin.name}
                    </span>
                    {!isUnlocked && (
                      <span className="inline-flex items-center gap-0.5 text-[9px] sm:text-[10px] leading-none tabular-nums">
                        <Lock className="w-2.5 h-2.5" />
                        {skin.cost}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:flex items-center gap-2 text-[11px] font-bold text-[#f5dec1] pixel-shadow-text">
              <span>Space / Up: Jump · Erupt</span>
              <span aria-hidden="true">·</span>
              <span>S / Down: Burrow</span>
              <span aria-hidden="true">·</span>
              <span>Shift: Dash</span>
            </div>
          </div>
        </div>
      )}

      {/* PAUSE OVERLAY */}
      {hud.state === 'PAUSED' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-black/60 p-3 sm:p-4">
          <div className="pixel-frame w-full max-w-xs bg-[#2c1d18] p-5 text-[#fff6e5]">
            <h2
              className="text-center text-lg font-bold text-[#ffe066]"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              PAUSED
            </h2>

            <div className="mt-3 grid grid-cols-3 gap-2 border-y border-[#4a332a] py-2.5 text-center tabular-nums">
              <div>
                <div className="text-[9px] text-[#c7ad94]">Stage</div>
                <div className="text-xs font-bold text-[#fff6e5]">{levelLabel}</div>
              </div>
              <div>
                <div className="text-[9px] text-[#c7ad94]">Distance</div>
                <div className="text-xs font-bold text-[#fff6e5]">{hud.distance}m</div>
              </div>
              <div>
                <div className="text-[9px] text-[#c7ad94]">Relics</div>
                <div className="text-xs font-bold text-[#ffe066]">{hud.relics}</div>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="pixel-btn min-h-[48px] w-full bg-[#129891] hover:bg-[#17ada5] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Resume
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.startGame()}
                className="pixel-btn min-h-[48px] w-full bg-[#d98236] hover:bg-[#e8964c] text-[#241412] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Restart
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="pixel-btn min-h-[44px] w-full bg-[#4a332a] hover:bg-[#5e4136] text-xs font-bold cursor-pointer"
              >
                Back to Title
              </button>
            </div>

            <div className="mt-4 border-t border-[#4a332a] pt-3 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex min-h-[44px] items-center justify-between px-2 text-xs font-bold hover:bg-[#3a261f] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Settings className="w-4 h-4 text-[#f4b961]" />
                  Graphics &amp; FPS
                </span>
                <span className="text-[#c7ad94] uppercase text-[10px]">
                  {graphics.fpsCap === 'auto' ? 'Auto' : `${graphics.fpsCap}`}
                </span>
              </button>
              <button
                type="button"
                onClick={handleToggleMusic}
                className="flex min-h-[44px] items-center justify-between px-2 text-xs font-bold hover:bg-[#3a261f] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Music className="w-4 h-4 text-[#f4b961]" />
                  Chiptune Music
                </span>
                <span className={musicEnabled ? 'text-[#59a966]' : 'text-[#a68f80]'}>
                  {musicEnabled ? 'On' : 'Off'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleToggleTouch}
                className="flex min-h-[44px] items-center justify-between px-2 text-xs font-bold hover:bg-[#3a261f] cursor-pointer"
              >
                <span>Touch Buttons</span>
                <span className={showTouchControls ? 'text-[#59a966]' : 'text-[#a68f80]'}>
                  {showTouchControls ? 'Shown' : 'Hidden'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER OVERLAY */}
      {hud.state === 'GAME_OVER' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-black/62 p-3 sm:p-4">
          <div className="pixel-frame w-full max-w-sm bg-[#2c1d18] p-5 text-[#fff6e5]">
            <div className="text-center">
              {hud.isNewRecord && (
                <div className="mb-2 text-xs font-bold text-[#ffe066]">
                  New Best Record!
                </div>
              )}
              <h2
                className="text-xl font-bold text-[#ff8773]"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                RUN OVER
              </h2>
              {hud.deathReason && (
                <p className="mt-1.5 text-xs text-[#ebd7be]">{hud.deathReason}</p>
              )}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-y border-[#4a332a] py-4 text-center tabular-nums">
              <div>
                <div className="text-[10px] text-[#c7ad94]">Score</div>
                <div
                  className="mt-1 text-base font-bold text-[#fff3bf]"
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  {hud.score.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#c7ad94]">Best</div>
                <div
                  className="mt-1 text-base font-bold text-[#f4b961]"
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  {hud.highScore.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#c7ad94]">Distance</div>
                <div className="mt-0.5 text-sm font-bold text-[#fff6e5]">
                  {hud.distance}m
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#c7ad94]">Relics · Combo</div>
                <div className="mt-0.5 flex items-center justify-center gap-1.5 text-sm font-bold text-[#ffe066]">
                  <PixelCoinIcon className="w-3.5 h-3.5" />
                  <span>{hud.relics}</span>
                  <span aria-hidden="true" className="text-[#c7ad94]">·</span>
                  <span>x{hud.bestCombo}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.startGame()}
                className="pixel-btn min-h-[52px] w-full bg-[#e6422e] hover:bg-[#f2523d] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                <RotateCcw className="w-4 h-4" />
                PLAY AGAIN
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToTitle()}
                  className="pixel-btn min-h-[44px] flex-1 bg-[#4a332a] hover:bg-[#5e4136] px-3 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Home className="w-4 h-4 shrink-0" />
                  <span>Home Screen</span>
                </button>
                <PWAInstallButton />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Optional FPS Counter (strictly off by default; controlled in Settings) */}
      {graphics.showFps && (
        <div className="pointer-events-none fixed left-3 bottom-20 sm:bottom-3 z-30 text-[10px] font-bold text-[#ffe066] tabular-nums pixel-shadow-text">
          {hud.currentFps} FPS
        </div>
      )}

      {/* Graphics & Audio Settings Modal */}
      {settingsOpen && (
        <SettingsModal
          graphics={graphics}
          detectedHz={hud.detectedHz}
          currentFps={hud.currentFps}
          muted={muted}
          musicEnabled={musicEnabled}
          showTouchControls={showTouchControls}
          onUpdateGraphics={handleUpdateGraphics}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onToggleTouch={handleToggleTouch}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* 2.5D Perspective Mini-Game */}
      {show25D && (
        <Runner25DOverlay
          skinId={hud.selectedSkin}
          muted={muted}
          musicEnabled={musicEnabled}
          showTouchControls={showTouchControls}
          graphics={graphics}
          onToggleMute={handleToggleMute}
          onExit={() => setShow25D(false)}
        />
      )}

      {/* Subtle Offline Indicator */}
      {!isOnline && (
        <div className="pointer-events-none fixed bottom-2 left-1/2 z-40 -translate-x-1/2 flex items-center gap-1.5 bg-[#241412]/90 px-3 py-1.5 text-[10px] font-bold text-[#ffe066]">
          <WifiOff className="w-3.5 h-3.5" />
          <span>Offline Ready</span>
        </div>
      )}
    </div>
  );
}
