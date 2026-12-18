import { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="pixel-btn min-h-[44px] px-2.5 sm:px-4 py-2 bg-[#129891] hover:bg-[#17ada5] text-[#fff6e5] text-[11px] sm:text-xs font-bold flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span className="sm:hidden">Install</span>
        <span className="hidden sm:inline">Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="pixel-btn min-h-[44px] px-2.5 sm:px-4 py-2 bg-[#3d2b24] hover:bg-[#4e382f] text-[#fff6e5] text-[11px] sm:text-xs font-bold flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Install</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="pixel-frame w-full max-w-xs bg-[#2c1d18] p-5 text-[#fff6e5]">
              <h3 className="font-bold text-sm text-[#f4b961]">Add to Home Screen</h3>
              <p className="mt-3 text-xs leading-relaxed text-[#ebd7be]">
                1. Tap the Share button in Safari.
                <br />
                2. Scroll down and tap Add to Home Screen.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="pixel-btn mt-4 w-full min-h-[44px] bg-[#d98236] hover:bg-[#e8964c] text-[#241412] text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
