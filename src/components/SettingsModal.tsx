import { X } from 'lucide-react';
import type {
  FpsCap,
  GraphicsSettings,
  ParticleLevel,
  QualityPreset,
} from '../game/types';

interface SettingsModalProps {
  graphics: GraphicsSettings;
  detectedHz: number;
  currentFps: number;
  muted: boolean;
  musicEnabled: boolean;
  showTouchControls: boolean;
  onUpdateGraphics: (partial: Partial<GraphicsSettings>) => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleTouch: () => void;
  onClose: () => void;
}

const QUALITY_OPTIONS: { value: QualityPreset; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Med' },
  { value: 'high', label: 'High' },
];

const FPS_OPTIONS: { value: FpsCap; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 30, label: '30' },
  { value: 60, label: '60' },
  { value: 90, label: '90' },
];

const PARTICLE_OPTIONS: { value: ParticleLevel; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'reduced', label: 'Low' },
  { value: 'full', label: 'Full' },
];

function ToggleRow({
  label,
  value,
  onToggle,
}: {
  label: string;
  value: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex min-h-[44px] w-full items-center justify-between px-2.5 text-xs font-bold hover:bg-[#3a261f] cursor-pointer transition-colors"
    >
      <span className="text-[#fff6e5]">{label}</span>
      <span className={value ? 'text-[#59c97a]' : 'text-[#9e8679]'}>
        {value ? 'On' : 'Off'}
      </span>
    </button>
  );
}

export function SettingsModal({
  graphics,
  detectedHz,
  currentFps,
  muted,
  musicEnabled,
  showTouchControls,
  onUpdateGraphics,
  onToggleMute,
  onToggleMusic,
  onToggleTouch,
  onClose,
}: SettingsModalProps) {
  const supports90 = detectedHz >= 82;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="pixel-frame flex max-h-[88dvh] w-full max-w-sm flex-col bg-[#24161a] text-[#fff6e5]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#4a332a] px-4 py-3">
          <h2
            className="text-sm font-bold text-[#ffe066]"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            SETTINGS
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="pixel-btn flex h-10 w-10 items-center justify-center bg-[#3d2b24] hover:bg-[#523a31] text-[#fff6e5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Options */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {/* Graphics Preset */}
          <div>
            <div className="mb-1.5 text-[11px] font-bold text-[#f2be63]">
              Graphics Quality
            </div>
            <div className="grid grid-cols-4 gap-1 bg-[#140c14] p-1">
              {QUALITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateGraphics({ quality: opt.value })}
                  className={`min-h-[40px] text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    graphics.quality === opt.value
                      ? 'bg-[#f2be63] text-[#140c14]'
                      : 'text-[#d9c3b0] hover:text-[#fff6e5]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Target Frame Rate */}
          <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <span className="text-[11px] font-bold text-[#f2be63]">
                Frame Rate Limit
              </span>
              <span className="text-[10px] text-[#c7ad94] tabular-nums whitespace-nowrap">
                {detectedHz} Hz · {currentFps} FPS
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1 bg-[#140c14] p-1">
              {FPS_OPTIONS.map((opt) => (
                <button
                  key={String(opt.value)}
                  type="button"
                  onClick={() => onUpdateGraphics({ fpsCap: opt.value })}
                  className={`min-h-[40px] text-xs font-bold whitespace-nowrap tabular-nums cursor-pointer transition-colors ${
                    graphics.fpsCap === opt.value
                      ? 'bg-[#129891] text-[#fff6e5]'
                      : 'text-[#d9c3b0] hover:text-[#fff6e5]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[10px] leading-snug text-[#b89f8d]">
              {supports90
                ? 'High-refresh screen detected. 90 FPS unlocked.'
                : 'Display appears capped at 60 Hz. 90 FPS activates on eligible screens.'}
            </p>
          </div>

          {/* Particles & Weather */}
          <div>
            <div className="mb-1.5 text-[11px] font-bold text-[#f2be63]">
              Particles &amp; Weather
            </div>
            <div className="grid grid-cols-3 gap-1 bg-[#140c14] p-1">
              {PARTICLE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateGraphics({ particles: opt.value })}
                  className={`min-h-[40px] text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    graphics.particles === opt.value
                      ? 'bg-[#f2be63] text-[#140c14]'
                      : 'text-[#d9c3b0] hover:text-[#fff6e5]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Visual Effect Toggles */}
          <div className="border-t border-[#4a332a] pt-2">
            <div className="mb-1 px-2.5 text-[10px] font-bold text-[#c7ad94]">
              Visual Effects
            </div>
            <ToggleRow
              label="Lighting & Glow"
              value={graphics.lighting}
              onToggle={() => onUpdateGraphics({ lighting: !graphics.lighting })}
            />
            <ToggleRow
              label="Vignette & Flash"
              value={graphics.vignette}
              onToggle={() => onUpdateGraphics({ vignette: !graphics.vignette })}
            />
            <ToggleRow
              label="Screen Shake"
              value={graphics.screenShake}
              onToggle={() =>
                onUpdateGraphics({ screenShake: !graphics.screenShake })
              }
            />
            <ToggleRow
              label="Show FPS Counter"
              value={graphics.showFps}
              onToggle={() => onUpdateGraphics({ showFps: !graphics.showFps })}
            />
          </div>

          {/* Audio & Controls */}
          <div className="border-t border-[#4a332a] pt-2">
            <div className="mb-1 px-2.5 text-[10px] font-bold text-[#c7ad94]">
              Audio &amp; Controls
            </div>
            <ToggleRow
              label="Sound Effects"
              value={!muted}
              onToggle={onToggleMute}
            />
            <ToggleRow
              label="Chiptune Music"
              value={musicEnabled}
              onToggle={onToggleMusic}
            />
            <ToggleRow
              label="Touch Buttons"
              value={showTouchControls}
              onToggle={onToggleTouch}
            />
          </div>
        </div>

        {/* Done Footer */}
        <div className="border-t border-[#4a332a] p-3">
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn min-h-[46px] w-full bg-[#e6422e] hover:bg-[#f2523d] text-xs font-bold text-[#fff6e5] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
