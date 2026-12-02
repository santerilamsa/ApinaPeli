import { t, useLang } from '../i18n';
import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  useLang();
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
        className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#FFD23F]/40 bg-[#24170F]/85 px-4 py-2 text-sm font-semibold text-[#FFD23F] shadow-md transition-colors duration-150 hover:bg-[#4A2F1F] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F]"
      >
        <Download className="h-4 w-4" />
        <span>{t('installApp')}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#FFD23F]/40 bg-[#24170F]/85 px-3.5 py-2 text-xs font-semibold text-[#FFD23F] shadow-md transition-colors duration-150 hover:bg-[#4A2F1F] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F]"
        >
          <Smartphone className="h-4 w-4" />
          <span>{t('installIOS')}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140C07]/80 p-4">
            <div className="w-full max-w-sm rounded-2xl border border-[#FFF6D8]/15 bg-[#2E1D14] p-6 text-[#FFF6D8] shadow-2xl">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-lg font-bold text-[#FFD23F]">
                  {t('installIOSTitle')}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={t('close')}
                  className="rounded-lg p-1 text-[#E9D9B8] hover:bg-[#4A2F1F]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#E9D9B8]">
                1. {t('installStep1')}
                <br />
                2. {t('installStep2')}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-[#FFD23F] py-2.5 text-sm font-bold text-[#24170F] transition-colors hover:bg-[#FFE07A]"
              >
                {t('gotIt')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
