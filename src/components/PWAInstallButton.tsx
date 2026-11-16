import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#FACC15]/40 bg-[#0B1D13]/85 px-4 py-2 text-sm font-semibold text-[#FACC15] shadow-md transition-colors duration-150 hover:bg-[#193B27] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
      >
        <Download className="h-4 w-4" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#FACC15]/40 bg-[#0B1D13]/85 px-3.5 py-2 text-xs font-semibold text-[#FACC15] shadow-md transition-colors duration-150 hover:bg-[#193B27] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
        >
          <Smartphone className="h-4 w-4" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06100A]/80 p-4">
            <div className="w-full max-w-sm rounded-2xl border border-[#F7F9F2]/15 bg-[#0F2619] p-6 text-[#F7F9F2] shadow-2xl">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-lg font-bold text-[#FACC15]">
                  Install on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="rounded-lg p-1 text-[#D8E6D9] hover:bg-[#193B27]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#D8E6D9]">
                1. Tap the <strong>Share</strong> button in the Safari toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-[#FACC15] py-2.5 text-sm font-bold text-[#0B1D13] transition-colors hover:bg-[#FDE047]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
