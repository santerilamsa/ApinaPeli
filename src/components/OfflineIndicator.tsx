import { t, useLang } from '../i18n';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  useLang();
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-[#FFD23F]/30 bg-[#24170F]/90 px-3 py-1.5 text-xs font-semibold text-[#FFD23F] shadow-lg backdrop-blur-sm">
      <WifiOff className="h-3.5 w-3.5" />
      <span>{t('offline')}</span>
    </div>
  );
}
