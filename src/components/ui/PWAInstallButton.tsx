import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'topbar' | 'sidebar' | 'auth';
}

export function PWAInstallButton({ variant = 'topbar' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  const buttonClasses =
    variant === 'sidebar'
      ? 'w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium bg-[#B8974F]/15 text-[#DFC484] hover:bg-[#B8974F]/25 hover:text-[#FCFBF8] transition-colors cursor-pointer'
      : variant === 'auth'
        ? 'inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#162C22] text-[#FCFBF8] hover:bg-[#1E3A2F] border border-[#162C22] shadow-xs transition-colors cursor-pointer'
        : 'inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#162C22] text-[#FCFBF8] hover:bg-[#1E3A2F] transition-colors cursor-pointer shrink-0';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClasses}>
        {isIOS && !isInstallable ? (
          <Smartphone className="w-4 h-4 shrink-0 text-[#C9A962]" />
        ) : (
          <Download className="w-4 h-4 shrink-0 text-[#C9A962]" />
        )}
        <span>{isIOS && !isInstallable ? 'Install Admin App' : 'Install App'}</span>
      </button>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F18]/65 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#FCFBF8] border border-[#E4DED1] p-6 shadow-2xl text-[#16221B] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B8974F]">
                  iPhone & iPad Setup
                </p>
                <h3 id="ios-install-title" className="font-editorial text-2xl font-semibold text-[#16221B] mt-0.5">
                  Install FrameStudio Admin
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close installation instructions"
                className="min-h-[40px] min-w-[40px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-[#5E5B52] hover:bg-[#EFE9DC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-3 text-sm text-[#3F3D36] leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#162C22] text-[#FCFBF8] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  Tap the <strong className="inline-flex items-center gap-1 text-[#16221B]">Share <Share className="w-3.5 h-3.5" /></strong> button in Safari&apos;s toolbar.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#162C22] text-[#FCFBF8] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  Scroll down and tap <strong className="text-[#16221B]">Add to Home Screen</strong>, then confirm.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-[#162C22] text-[#FCFBF8] text-sm font-semibold hover:bg-[#1E3A2F] transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
