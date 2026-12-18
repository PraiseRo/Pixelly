import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Home,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Canyon25DEngine, type Hud25DSnapshot } from '../game/runner25d';
import type { GraphicsSettings, SkinId } from '../game/types';
import { PixelBoltIcon, PixelCoinIcon, PixelHeartIcon } from './PixelIcons';

const INITIAL_25D: Hud25DSnapshot = {
  state: 'PLAYING',
  score: 0,
  highScore: 0,
  distance: 0,
  relics: 0,
  hearts: 3,
  maxHearts: 3,
  combo: 1,
  dashCharge: 100,
  isDashing: false,
  zoneName: 'Dunes',
  isNewRecord: false,
  deathReason: '',
};

interface Props {
  skinId: SkinId;
  muted: boolean;
  musicEnabled: boolean;
  showTouchControls: boolean;
  graphics: GraphicsSettings;
  onToggleMute: () => void;
  onExit: () => void;
}

export function Runner25DOverlay({
  skinId,
  muted,
  musicEnabled,
  showTouchControls,
  graphics,
  onToggleMute,
  onExit,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Canyon25DEngine | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipedRef = useRef(false);

  const [hud, setHud] = useState<Hud25DSnapshot>(INITIAL_25D);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new Canyon25DEngine(
      canvas,
      skinId,
      muted,
      musicEnabled,
      graphics,
      setHud
    );
    engineRef.current = engine;
    engine.start();

    const onResize = () => engine.resize();
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        engine.moveLane(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        engine.moveLane(1);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        e.preventDefault();
        engine.jump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        engine.slide();
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') {
        e.preventDefault();
        engine.dash();
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        engine.togglePause();
      }
    };
    window.addEventListener('keydown', onKeyDown, { passive: false });

    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.removeEventListener('keydown', onKeyDown);
      engine.destroy();
      engineRef.current = null;
    };
  }, [skinId]);

  useEffect(() => {
    engineRef.current?.setMuted(muted);
  }, [muted]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (hud.state !== 'PLAYING') return;
    touchStartRef.current = { x: e.clientX, y: e.clientY };
    swipedRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!touchStartRef.current || swipedRef.current || hud.state !== 'PLAYING') return;
    const dx = e.clientX - touchStartRef.current.x;
    const dy = e.clientY - touchStartRef.current.y;
    if (Math.abs(dx) > 18 || Math.abs(dy) > 18) {
      swipedRef.current = true;
      if (Math.abs(dx) > Math.abs(dy)) {
        engineRef.current?.moveLane(dx < 0 ? -1 : 1);
      } else if (dy < 0) {
        engineRef.current?.jump();
      } else {
        engineRef.current?.slide();
      }
    }
  };

  const handlePointerUp = () => {
    if (touchStartRef.current && !swipedRef.current && hud.state === 'PLAYING') {
      engineRef.current?.jump();
    }
    touchStartRef.current = null;
    swipedRef.current = false;
  };

  const dashReady = hud.dashCharge >= 100;
  const healthPct = hud.maxHearts > 0 ? Math.round((hud.hearts / hud.maxHearts) * 100) : 0;

  return (
    <div className="fixed inset-0 z-40 h-[100dvh] w-full max-w-full overflow-hidden bg-[#1b263b] select-none touch-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="pixel-canvas block h-full w-full cursor-pointer"
        aria-label="Canyon Dash 2.5D mini-game"
      />

      {/* Top HUD */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 px-2.5 sm:px-5 pt-[max(8px,env(safe-area-inset-top))]">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1">
            {Array.from({ length: hud.maxHearts }).map((_, i) => (
              <PixelHeartIcon key={i} filled={i < hud.hearts} className="w-5 h-5 sm:w-6 sm:h-6" />
            ))}
          </div>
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
          <div className="flex flex-wrap items-center gap-x-1.5 text-[9px] sm:text-[10px] font-bold text-[#ffe9c2] tabular-nums pixel-shadow-text whitespace-nowrap">
            <span className="text-[#5de6ff]">2.5D</span>
            <span aria-hidden="true">·</span>
            <span>{hud.score.toLocaleString()}</span>
            <span aria-hidden="true">·</span>
            <span>{hud.distance}m</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-0.5">
              <PixelCoinIcon className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
              {hud.relics}
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="pixel-btn flex h-11 w-11 items-center justify-center bg-[#3d2b24]/95 hover:bg-[#523a31] text-[#fff6e5] cursor-pointer"
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => engineRef.current?.togglePause()}
            aria-label={hud.state === 'PAUSED' ? 'Resume 2.5D game' : 'Pause 2.5D game'}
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

      {/* Optional Thumb-Zone Controls */}
      {hud.state === 'PLAYING' && showTouchControls && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between gap-2 px-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-8 sm:pb-6">
          <div className="pointer-events-auto flex items-end gap-1.5 sm:gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.moveLane(-1);
              }}
              aria-label="Move left"
              className="pixel-btn flex h-14 w-12 sm:h-16 sm:w-16 items-center justify-center bg-[#3d2b24]/95 text-[#fff6e5] cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6 stroke-[3]" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.moveLane(1);
              }}
              aria-label="Move right"
              className="pixel-btn flex h-14 w-12 sm:h-16 sm:w-16 items-center justify-center bg-[#3d2b24]/95 text-[#fff6e5] cursor-pointer"
            >
              <ChevronRight className="w-6 h-6 stroke-[3]" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.slide();
              }}
              aria-label="Slide under beam"
              className="pixel-btn flex h-14 w-14 sm:h-16 sm:w-20 flex-col items-center justify-center bg-[#7d4a2d]/95 text-[#fff6e5] cursor-pointer"
            >
              <ChevronDown className="w-5 h-5 stroke-[3]" />
              <span className="text-[9px] font-bold">SLIDE</span>
            </button>
          </div>

          <div className="pointer-events-auto flex items-end gap-1.5 sm:gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.dash();
              }}
              disabled={!dashReady}
              aria-label="Dash forward"
              className={`pixel-btn relative overflow-hidden flex h-14 w-14 sm:h-16 sm:w-20 flex-col items-center justify-center text-[9px] font-bold ${
                dashReady
                  ? 'bg-[#ffbe0b] text-[#241412] ring-2 ring-[#fff6cc]/80 cursor-pointer'
                  : 'bg-[#2c1d18]/90 text-[#d4bfa9] cursor-not-allowed'
              }`}
            >
              {!dashReady && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 bg-[#f59f00]/45"
                  style={{ width: `${hud.dashCharge}%` }}
                />
              )}
              <PixelBoltIcon className="relative z-10 w-5 h-5" />
              <span className="relative z-10">{dashReady ? 'DASH' : `${hud.dashCharge}%`}</span>
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.jump();
              }}
              aria-label="Jump"
              className="pixel-btn flex h-14 w-14 sm:h-16 sm:w-20 flex-col items-center justify-center bg-[#129891]/95 text-[#fff6e5] cursor-pointer"
            >
              <ChevronUp className="w-5 h-5 stroke-[3]" />
              <span className="text-[9px] font-bold">JUMP</span>
            </button>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {hud.state === 'PAUSED' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4">
          <div className="pixel-frame w-full max-w-xs bg-[#2c1d18] p-5 text-[#fff6e5]">
            <h2
              className="text-center text-lg font-bold text-[#5de6ff]"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              2.5D PAUSED
            </h2>
            <div className="mt-3 grid grid-cols-3 gap-2 border-y border-[#4a332a] py-2.5 text-center tabular-nums">
              <div>
                <div className="text-[9px] text-[#c7ad94]">Score</div>
                <div className="text-xs font-bold">{hud.score.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[9px] text-[#c7ad94]">Distance</div>
                <div className="text-xs font-bold">{hud.distance}m</div>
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
                className="pixel-btn min-h-[48px] w-full bg-[#129891] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Resume
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.restart()}
                className="pixel-btn min-h-[48px] w-full bg-[#d98236] text-[#241412] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Restart
              </button>
              <button
                type="button"
                onClick={onExit}
                className="pixel-btn min-h-[44px] w-full bg-[#4a332a] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Home Screen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {hud.state === 'GAME_OVER' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/62 p-4">
          <div className="pixel-frame w-full max-w-sm bg-[#2c1d18] p-5 text-[#fff6e5]">
            <div className="text-center">
              {hud.isNewRecord && (
                <div className="mb-1.5 text-xs font-bold text-[#ffe066]">New 2.5D Best!</div>
              )}
              <h2
                className="text-xl font-bold text-[#5de6ff]"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                2.5D OVER
              </h2>
              {hud.deathReason && (
                <p className="mt-1.5 text-xs text-[#ebd7be]">{hud.deathReason}</p>
              )}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-y border-[#4a332a] py-3.5 text-center tabular-nums">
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
                <div className="text-[10px] text-[#c7ad94]">2.5D Best</div>
                <div
                  className="mt-1 text-base font-bold text-[#f4b961]"
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  {hud.highScore.toLocaleString()}
                </div>
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.restart()}
                className="pixel-btn min-h-[50px] w-full bg-[#e6422e] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                <RotateCcw className="w-4 h-4" />
                PLAY 2.5D AGAIN
              </button>
              <button
                type="button"
                onClick={onExit}
                className="pixel-btn min-h-[44px] w-full bg-[#4a332a] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Home Screen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
