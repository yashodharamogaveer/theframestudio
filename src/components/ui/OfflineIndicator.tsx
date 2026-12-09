import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 lg:bottom-4 left-4 right-4 sm:right-auto z-50 flex items-center gap-2 rounded-xl bg-[#162C22] border border-[#C9A962]/50 px-3.5 py-2 text-xs font-medium text-[#FCFBF8] shadow-xl"
    >
      <WifiOff className="w-4 h-4 text-[#C9A962] shrink-0" />
      <span>Offline Mode — Reconnect to sync changes with Supabase.</span>
    </div>
  );
}
