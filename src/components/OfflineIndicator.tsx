import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-[#FACC15]/30 bg-[#0B1D13]/90 px-3 py-1.5 text-xs font-semibold text-[#FACC15] shadow-lg backdrop-blur-sm">
      <WifiOff className="h-3.5 w-3.5" />
      <span>Offline Mode — Cached game ready</span>
    </div>
  );
}
